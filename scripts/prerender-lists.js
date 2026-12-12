// 발행 시마다 실행: js/articles-data.js를 기준으로 홈페이지·카테고리 페이지의
// "최신 기사/운전 상식과 팁/카테고리 미리보기/카테고리 전체 목록" 정적 HTML 스냅샷을
// 각 파일의 <!-- STATIC:...:START/END --> 마커 사이에 채워 넣는다.
//
// 목적: 지금까지는 이 목록들이 client-side JS(js/main.js)로만 렌더링되어
// 구글이 1차 크롤링(원본 HTML)하는 시점엔 홈/카테고리 페이지가 사실상 빈 페이지로 보였다.
// 이 스크립트는 JS 렌더링을 대체하는 게 아니라(그대로 두고), JS 실행 전에도
// 같은 내용이 원본 HTML에 이미 존재하도록 "미리 구워두는" 것 — 브라우저에서는
// 로드 후 js/main.js가 동일한 데이터로 다시 덮어써서 사용자 경험은 변화 없음.
//
// scripts/validate-articles-data.js와 마찬가지로 수동 실행 스크립트다(빌드 훅 없음).
// 새 기사를 articles-data.js에 추가한 뒤 반드시 `node scripts/prerender-lists.js`를 실행할 것.

const IMG_BASE = require('./cdn.js').BASE;
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function loadArticlesData() {
  const code = fs.readFileSync(path.join(root, 'js', 'articles-data.js'), 'utf8');
  const sandbox = {};
  sandbox.window = sandbox;
  new Function('window', code)(sandbox);
  return sandbox.ARTICLES_DATA;
}

function escapeAttr(str) {
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function heroSlide(item, i) {
  const catClass = item.badgeClass === 'cat-sales' ? 'gold' : 'blue';
  const sourceLine = item.badge === 'TEST DRIVE'
    ? ` &nbsp;·&nbsp; <span class="slide-source">원문: ${item.source}</span>`
    : '';
  return `
      <div class="slide" role="group" aria-label="슬라이드 ${i + 1}" data-href="articles/${item.slug}.html" tabindex="0">
        <div class="slide-image">
          <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
        </div>
        <div class="slide-content">
          <span class="slide-cat slide-cat--${catClass}">${item.badge}</span>
          <h2 class="slide-title">${item.title}</h2>
          <p class="slide-desc">${item.desc}</p>
          <p class="slide-meta">편집팀 &nbsp;·&nbsp; ${item.date.replace(/-/g, '.')}${sourceLine}</p>
          <a href="articles/${item.slug}.html" class="slide-btn">기사 읽기 →</a>
        </div>
      </div>`;
}

function heroDot(_, i) {
  return `
      <button class="dot${i === 0 ? ' dot--active' : ''}" id="dot-${i}" role="tab" aria-selected="${i === 0}" aria-label="슬라이드 ${i + 1}"></button>`;
}

function articleRow(item, prefix = '') {
  const sourceLine = item.badge === 'TEST DRIVE' ? ` · 원문: ${item.source}` : '';
  return `
      <li>
        <a href="${prefix}articles/${item.slug}.html" class="article-row reveal">
          <div class="row-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy" width="120" height="80">
          </div>
          <div class="row-info">
            <span class="cat-label ${item.badgeClass}">${item.badge}</span>
            <h3 class="row-title">${item.title}</h3>
            <p class="row-meta">${item.date.replace(/-/g, '.')}${sourceLine}</p>
          </div>
        </a>
      </li>`;
}

function featuredCard(item, prefix = '') {
  return `
    <a href="${prefix}articles/${item.slug}.html" class="featured-card reveal">
      <div class="card-thumb">
        <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
        <span class="card-cat ${item.badgeClass}">${item.badge}</span>
      </div>
      <div class="card-info">
        <h3 class="card-title">${item.title}</h3>
        <p class="card-date">${item.date.replace(/-/g, '.')}</p>
      </div>
    </a>`;
}

function fillMarkers(html, filename, blocks) {
  blocks.forEach(([name, content]) => {
    const start = `<!-- STATIC:${name}:START -->`;
    const end = `<!-- STATIC:${name}:END -->`;
    const re = new RegExp(`${start}[\\s\\S]*?${end}`);
    if (!re.test(html)) {
      throw new Error(`${filename}: 마커 ${name}를 찾지 못함`);
    }
    html = html.replace(re, `${start}${content}\n    ${end}`);
  });
  return html;
}

const data = loadArticlesData();
const sortedByDate = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));
const CAT_KEYS = ['electric', 'news', 'domestic', 'import', 'reviews', 'travel', 'life'];

// ── index.html ──
{
  const file = path.join(root, 'index.html');
  let html = fs.readFileSync(file, 'utf8');

  const isTravel = (i) => (i.categories || []).includes('travel');
  // 국내여행 기사는 히어로/최신 기사에서 제외하고 여행 섹션에서만 노출
  const heroItems = sortedByDate.filter((i) => !isTravel(i)).slice(0, 8);
  const TIPS_BADGES = ['DRIVING TIPS', 'POLICY UPDATE', 'EV POLICY'];
  // 운전 상식·팁 기사는 최신 기사 목록에서 제외하고 TIPS 섹션에서만 노출
  const latestItems = sortedByDate.filter((i) => !TIPS_BADGES.includes(i.badge) && !isTravel(i)).slice(0, 15);
  const tipsItems = sortedByDate.filter((i) => TIPS_BADGES.includes(i.badge)).slice(0, 15); // 전체는 생활정보 페이지에서

  const blocks = [
    ['HERO', heroItems.map(heroSlide).join('')],
    ['HERO-DOTS', heroItems.map(heroDot).join('')],
    ['LATEST', latestItems.map((i) => articleRow(i)).join('')],
    ['TIPS', tipsItems.map((i) => articleRow(i)).join('')],
  ];

  CAT_KEYS.forEach((cat) => {
    const items = sortedByDate.filter((i) => i.categories.includes(cat)).slice(0, 6);
    const cardItems = items.slice(0, 2);
    const listItems = items.slice(2, 6);
    const key = cat.toUpperCase();
    blocks.push([`CAT-${key}-CARDS`, cardItems.map((i) => featuredCard(i)).join('')]);
    blocks.push([`CAT-${key}-LIST`, listItems.map((i) => articleRow(i)).join('')]);
  });

  html = fillMarkers(html, 'index.html', blocks);
  fs.writeFileSync(file, html);
  console.log('index.html: 정적 스냅샷 갱신 완료');
}

// ── 카테고리 페이지 5개 + 전체 기사 아카이브 ──
const CATEGORY_FILES = {
  electric: 'electric.html',
  news: 'news.html',
  domestic: 'domestic.html',
  import: 'import.html',
  reviews: 'reviews.html',
  travel: 'travel.html',
  life: 'life.html',
  all: 'archive.html',
};

// 카테고리·아카이브 목록은 페이지당 PAGE_SIZE개씩 정적 HTML 파일로 분할한다.
// news.html(1페이지) → news-2.html, news-3.html … 각 페이지는 실제 <a> 링크로 서로 연결되어
// 크롤러가 순서대로 따라 들어갈 수 있다. (기존에는 한 페이지에 전체 링크를 넣고 JS로만 5개씩 보여줬다.)
const PAGE_SIZE = 30;
const SITE_ORIGIN = 'https://carprism.tmhub.co.kr';

function pageFileName(filename, n) {
  return n === 1 ? filename : filename.replace(/\.html$/, `-${n}.html`);
}

function pagerHtml(filename, page, totalPages) {
  if (totalPages <= 1) return '';
  const nums = new Set([1, totalPages]);
  for (let d = -2; d <= 2; d++) {
    const n = page + d;
    if (n >= 1 && n <= totalPages) nums.add(n);
  }
  const sorted = [...nums].sort((a, b) => a - b);
  let out = '';
  if (page > 1) out += `<a href="${pageFileName(filename, page - 1)}" class="page-prev" rel="prev">← 이전</a>`;
  let prev = 0;
  sorted.forEach((n) => {
    if (prev && n - prev > 1) out += '<span class="page-gap">…</span>';
    out += n === page
      ? `<span class="page-cur" aria-current="page">${n}</span>`
      : `<a href="${pageFileName(filename, n)}" class="page-num">${n}</a>`;
    prev = n;
  });
  if (page < totalPages) out += `<a href="${pageFileName(filename, page + 1)}" class="page-next" rel="next">다음 →</a>`;
  return out;
}

// 2페이지 이상의 <head>·JSON-LD 를 1페이지 템플릿에서 파생한다.
function derivePageHtml(template, filename, page) {
  const pageUrl = `${SITE_ORIGIN}/${pageFileName(filename, page)}`;
  let html = template.split(`${SITE_ORIGIN}/${filename}`).join(pageUrl);
  html = html.replace(/(<title>[^<]*?)( \| CarPrism<\/title>)/, `$1 ${page}페이지$2`);
  html = html.replace(/(<meta property="og:title" content="[^"]*?)( \| CarPrism")/, `$1 ${page}페이지$2`);
  html = html.replace(/(<meta name="twitter:title" content="[^"]*?)( \| CarPrism")/, `$1 ${page}페이지$2`);
  html = html.replace(/(<meta name="description" content="[^"]*)"/, `$1 (${page}페이지)"`);
  html = html.replace(/(<meta property="og:description" content="[^"]*)"/, `$1 (${page}페이지)"`);
  html = html.replace(/(<meta name="twitter:description" content="[^"]*)"/, `$1 (${page}페이지)"`);
  // 1페이지 JSON-LD 의 hasPart(최신 기사 일부)는 2페이지 이상에는 맞지 않으므로 제거
  html = html.replace(/,\s*"hasPart":\s*\[[\s\S]*?\r?\n\s{2}\]/, '');
  return html;
}

Object.entries(CATEGORY_FILES).forEach(([cat, filename]) => {
  const file = path.join(root, filename);
  const template = fs.readFileSync(file, 'utf8');

  const items = [...data]
    .filter((i) => cat === 'all' || i.categories.includes(cat))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const topItems = items.slice(0, 3);
  const restItems = items.slice(3);
  const totalPages = Math.max(1, Math.ceil(restItems.length / PAGE_SIZE));

  for (let page = 1; page <= totalPages; page++) {
    const out = pageFileName(filename, page);
    const pageItems = restItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const base = page === 1 ? template : derivePageHtml(template, filename, page);
    const html = fillMarkers(base, out, [
      ['TOP3', page === 1 ? topItems.map((i) => featuredCard(i)).join('') : ''],
      ['LIST', pageItems.map((i) => articleRow(i)).join('')],
      ['PAGER', pagerHtml(filename, page, totalPages)],
    ]);
    fs.writeFileSync(path.join(root, out), html);
  }

  // 페이지 수가 줄었을 때 남은 옛 파일 정리 (예: news-26.html)
  const stem = filename.replace(/\.html$/, '');
  const stale = new RegExp(`^${stem}-(\\d+)\\.html$`);
  fs.readdirSync(root).forEach((f) => {
    const m = f.match(stale);
    if (m && Number(m[1]) > totalPages) fs.unlinkSync(path.join(root, f));
  });

  console.log(`${filename}: 정적 스냅샷 갱신 완료 (${items.length}개 기사, ${totalPages}페이지)`);
});

// ── RSS 피드 (feed.xml) ──
{
  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // enclosure: R2에 올라간 이미지는 CDN 주소와 파일 크기(r2-manifest.json), 아니면 사이트 로컬 경로.
  // (2026-12-12 수정: 예전에는 https://carprism.tmhub.co.kr/https://img... 처럼 도메인이 겹쳤고 length 가 없었다)
  const R2 = require('./cdn.js').loadManifest();
  const encUrl = (img) => (R2[img] ? IMG_BASE + img : `https://carprism.tmhub.co.kr/images/${img}`);
  const encLen = (img) => {
    if (R2[img] && R2[img].size) return R2[img].size;
    try { return fs.statSync(path.join(root, 'images', img)).size; } catch (e) { return 0; }
  };

  const RSS_COUNT = 30;
  const feedItems = sortedByDate.slice(0, RSS_COUNT).map((item) => {
    const link = `https://carprism.tmhub.co.kr/articles/${item.slug}.html`;
    const pubDate = new Date(`${item.date}T09:00:00+09:00`).toUTCString();
    return `
    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(item.desc)}</description>
      <enclosure url="${encUrl(item.image)}" length="${encLen(item.image)}" type="image/webp"/>
    </item>`;
  }).join('');

  const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CarPrism — 자동차 뉴스를 감각적으로 읽다</title>
    <link>https://carprism.tmhub.co.kr/</link>
    <description>카프리즘의 최신 기사 ${RSS_COUNT}건을 최신순으로 제공하는 RSS 피드입니다.</description>
    <language>ko</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${feedItems}
  </channel>
</rss>
`;

  fs.writeFileSync(path.join(root, 'feed.xml'), feedXml);
  console.log(`feed.xml: RSS 피드 갱신 완료 (최신 ${RSS_COUNT}건)`);
}

// ── 기사 페이지용 경량 데이터 (js/articles-lite.js) ──
// 기사 페이지는 관련 기사·검색에만 데이터를 쓰므로 desc·source·badgeClass 를 뺀 배열을 따로 둔다(2026-12-12).
// 2.26MB → 약 0.84MB. 기사 HTML 은 ../js/articles-lite.js 를 불러온다(scripts/build-article.js).
{
  const all = loadArticlesData();
  const rows = all.map((a) => [a.slug, a.title, a.date, a.image, a.categories || [], a.tags || [], a.badge || '']);
  const lite = '/* 기사 페이지용 경량 메타데이터 (관련 기사·검색만 사용). js/articles-data.js 에서 desc·source·badgeClass 를 뺀 것.\n' +
    '   scripts/prerender-lists.js 가 발행 때마다 다시 만든다. 직접 고치지 말 것. */\n' +
    'window.ARTICLES_DATA=' + JSON.stringify(rows) +
    '.map(function(a){return{slug:a[0],title:a[1],date:a[2],image:a[3],categories:a[4],tags:a[5],badge:a[6]};});\n';
  fs.writeFileSync(path.join(root, 'js', 'articles-lite.js'), lite);
  console.log(`js/articles-lite.js: ${rows.length}건, ${Buffer.byteLength(lite)} bytes`);
}
