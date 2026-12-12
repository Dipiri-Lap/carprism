"""
CarPrism 뉴스 수집 파이프라인 (RSS 전용, 원문 적재 버전)
- RSS 16개 수집 (죽은 피드 4개 제외: 데일리카/카미디어/오토뷰/Autoblog)
- Firestore로 URL 해시 중복제거 (Notion 적재 성공 후에만 seen 기록)
- Notion DB에 원문 그대로 적재
- Cloud Run + Cloud Scheduler(0 */4 * * *)로 4시간마다 실행

필요 패키지: feedparser, google-cloud-firestore, notion-client, flask, gunicorn
환경변수:
  NOTION_TOKEN, NOTION_DATABASE_ID
  (Firestore는 Cloud Run 기본 서비스계정 인증 사용)
"""

import os
import time
import hashlib
import datetime as dt
from flask import Flask

import feedparser
from google.cloud import firestore
from notion_client import Client as NotionClient
from notion_client.errors import APIResponseError, RequestTimeoutError

app = Flask(__name__)

# 소스 정의
RSS_FEEDS = {
    # 국내 8
    "모터그래프":     "https://www.motorgraph.com/rss/allArticle.xml",
    "오토헤럴드":     "https://www.autoherald.co.kr/rss/allArticle.xml",
    "탑라이더":       "https://www.top-rider.com/rss/allArticle.xml",
    "카가이":         "https://www.carguy.kr/rss/allArticle.xml",
    "오토트리뷴":     "https://www.autotribune.co.kr/rss/allArticle.xml",
    "지피코리아":     "https://www.gpkorea.com/rss/allArticle.xml",
    "모토야":         "https://www.motoya.co.kr/rss/allArticle.xml",
    # 해외 9
    "Motor1":         "https://www.motor1.com/rss/news/all/",
    "Carscoops":      "https://www.carscoops.com/feed/",
    "CarBuzz":        "https://carbuzz.com/feed/",
    "InsideEVs":      "https://insideevs.com/rss/news/all/",
    "Electrek":       "https://electrek.co/feed/",
    "The Autopian":   "https://www.theautopian.com/feed/",
    "Autoevolution":  "https://www.autoevolution.com/rss/news.xml",
    "CnEVPost":       "https://cnevpost.com/feed/",
    "Car and Driver": "https://www.caranddriver.com/rss/all.xml/",
}

USER_AGENT = "Mozilla/5.0 (compatible; CarPrismBot/1.0)"
MAX_PER_FEED = 30
NOTION_MIN_INTERVAL = 0.35   # Notion 제한 평균 3 req/s 준수
NOTION_MAX_RETRIES = 4       # 최초 시도 후 최대 4회 재시도
NOTION_BACKOFF_BASE = 1.0    # 1s, 2s, 4s, 8s (Retry-After 있으면 우선)

db = firestore.Client()
COLLECTION = "carprism_seen"

notion = NotionClient(auth=os.environ["NOTION_TOKEN"])
NOTION_DB = os.environ["NOTION_DATABASE_ID"]


def url_hash(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()[:24]


_last_notion_call = 0.0


def is_seen(h: str) -> bool:
    """Firestore에 완료 기록이 있는지만 확인한다 (기록은 하지 않음)."""
    return db.collection(COLLECTION).document(h).get().exists


def mark_seen(h: str, url: str):
    """Notion 적재가 성공한 뒤에만 호출한다."""
    db.collection(COLLECTION).document(h).set(
        {"ts": firestore.SERVER_TIMESTAMP, "url": url, "status": "done"}
    )


def _retry_delay(err, attempt: int) -> float:
    headers = getattr(err, "headers", None)
    if headers:
        try:
            return min(float(headers.get("Retry-After")), 60.0)
        except (TypeError, ValueError):
            pass
    return NOTION_BACKOFF_BASE * (2 ** attempt)


def add_to_notion(title, url, source, published):
    """Notion 페이지 생성. 429/5xx/타임아웃은 백오프 재시도, 그 외 오류는 즉시 예외."""
    global _last_notion_call
    for attempt in range(NOTION_MAX_RETRIES + 1):
        wait = NOTION_MIN_INTERVAL - (time.monotonic() - _last_notion_call)
        if wait > 0:
            time.sleep(wait)
        _last_notion_call = time.monotonic()
        try:
            notion.pages.create(
                parent={"database_id": NOTION_DB},
                properties={
                    "제목":   {"title": [{"text": {"content": title[:200]}}]},
                    "출처":   {"select": {"name": source}},
                    "분류":   {"select": {"name": "RSS"}},
                    "URL":    {"url": url},
                    "수집일": {"date": {"start": published or dt.datetime.utcnow().isoformat()}},
                },
            )
            return
        except (APIResponseError, RequestTimeoutError) as e:
            status = getattr(e, "status", None)
            retryable = isinstance(e, RequestTimeoutError) or status == 429 or (status or 0) >= 500
            if not retryable or attempt >= NOTION_MAX_RETRIES:
                raise
            delay = _retry_delay(e, attempt)
            print(f"[NOTION RETRY] {source} {url} status={status} {attempt + 1}/{NOTION_MAX_RETRIES} {delay:.1f}s 후 재시도")
            time.sleep(delay)


def collect_rss():
    added, errors, failed = 0, [], 0
    for source, feed_url in RSS_FEEDS.items():
        try:
            parsed = feedparser.parse(feed_url, agent=USER_AGENT)
            if parsed.bozo and not parsed.entries:
                errors.append(source)
                continue
            for entry in parsed.entries[:MAX_PER_FEED]:
                link = entry.get("link")
                if not link:
                    continue
                h = url_hash(link)
                try:
                    if is_seen(h):
                        continue
                    published = None
                    if entry.get("published_parsed"):
                        published = dt.datetime(*entry.published_parsed[:6]).isoformat()
                    add_to_notion(
                        title=entry.get("title", "(제목없음)"),
                        url=link,
                        source=source,
                        published=published,
                    )
                except Exception as e:
                    # 아이템 단위 실패: seen 미기록 -> 다음 실행(4시간 뒤)에 자동 재시도
                    failed += 1
                    print(f"[ITEM ERROR] {source} {link}: {type(e).__name__}: {e}")
                    continue
                added += 1
                try:
                    mark_seen(h, link)
                except Exception as e:
                    # Notion에는 이미 들어감. 다음 실행 때 중복 가능성 있음 -> 명확히 로그
                    print(f"[SEEN-MARK ERROR] Notion 적재됨, Firestore 기록 실패(중복 위험) {source} {link}: {e}")
        except Exception as e:
            print(f"[RSS ERROR] {source}: {e}")
            errors.append(source)
    return added, errors, failed

@app.route("/", methods=["GET", "POST"])
def run():
    added, errors, failed = collect_rss()
    msg = f"완료: 신규 {added}건 추가"
    if failed:
        msg += f" | 아이템 실패 {failed}건(다음 실행에서 재시도)"
    if errors:
        msg += f" | 실패 피드: {', '.join(errors)}"
    print(msg)
    return msg, 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))
