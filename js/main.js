// 기사 이미지는 Cloudflare R2(img.tmhub.co.kr/carprism/)에서 서빙한다
const IMG_BASE = "https://img.tmhub.co.kr/carprism/";
function escapeAttr(str) {
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─────────────────────────────────────────────
//  홈페이지 히어로 슬라이더 / 최신 기사 리스트 자동 렌더링
//  (js/articles-data.js 기준 — 반드시 이 reveal 애니메이션 스캔보다 먼저 실행되어야 함)
// ─────────────────────────────────────────────
(function() {
  const data = window.ARTICLES_DATA;
  if (!data) return;

  const sortedByDate = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));

  // 히어로 슬라이더
  const track = document.getElementById('sliderTrack');
  const dotsWrap = document.getElementById('sliderDots');
  if (track) {
    const HERO_COUNT = 8;
    // 국내여행 기사는 홈 히어로/최신 기사에서 제외 (여행 섹션·여행 페이지에서만 노출)
    const heroItems = sortedByDate.filter((item) => !(item.categories || []).includes('travel')).slice(0, HERO_COUNT);

    // scripts/prerender-lists.js가 이미 같은 내용을 정적으로 채워둔 경우
    // (정상 배포 상태) innerHTML을 다시 만들지 않고 기존 마크업에 이벤트만 건다.
    if (track.children.length === 0) {
      track.innerHTML = heroItems.map((item, i) => `
      <div class="slide" role="group" aria-label="슬라이드 ${i + 1}" data-href="articles/${item.slug}.html" tabindex="0">
        <div class="slide-image">
          <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
        </div>
        <div class="slide-content">
          <span class="slide-cat slide-cat--${item.badgeClass === 'cat-sales' ? 'gold' : 'blue'}">${item.badge}</span>
          <h2 class="slide-title">${item.title}</h2>
          <p class="slide-desc">${item.desc}</p>
          <p class="slide-meta">편집팀 &nbsp;·&nbsp; ${item.date.replace(/-/g, '.')}${item.badge === 'TEST DRIVE' ? ` &nbsp;·&nbsp; <span class="slide-source">원문: ${item.source}</span>` : ''}</p>
          <a href="articles/${item.slug}.html" class="slide-btn">기사 읽기 →</a>
        </div>
      </div>
    `).join('');

      if (dotsWrap) {
        dotsWrap.innerHTML = heroItems.map((_, i) => `
        <button class="dot${i === 0 ? ' dot--active' : ''}" id="dot-${i}" role="tab" aria-selected="${i === 0}" aria-label="슬라이드 ${i + 1}"></button>
      `).join('');
      }
    }

    // 슬라이드 영역 어디를 눌러도 해당 기사로 이동 (버튼/링크 자체 클릭은 기본 동작에 맡김)
    // — 정적 마크업이든 방금 새로 그린 마크업이든 이 바인딩은 항상 실행한다.
    track.querySelectorAll('.slide').forEach(slide => {
      slide.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        window.location.href = slide.dataset.href;
      });
      slide.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('a')) {
          e.preventDefault();
          window.location.href = slide.dataset.href;
        }
      });
    });
  }

  // 최신 기사 리스트 (운전 상식·팁 기사, 국내여행 기사는 별도 섹션에서만 노출, 여기서는 제외)
  const latestList = document.querySelector('#articles .article-list');
  if (latestList && latestList.children.length === 0) {
    const LATEST_COUNT = 15;
    const LATEST_EXCLUDE_BADGES = ['DRIVING TIPS', 'POLICY UPDATE', 'EV POLICY'];
    const latestItems = sortedByDate.filter((item) => !LATEST_EXCLUDE_BADGES.includes(item.badge) && !(item.categories || []).includes('travel')).slice(0, LATEST_COUNT);

    latestList.innerHTML = latestItems.map((item) => `
      <li>
        <a href="articles/${item.slug}.html" class="article-row reveal">
          <div class="row-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy" width="120" height="80">
          </div>
          <div class="row-info">
            <span class="cat-label ${item.badgeClass}">${item.badge}</span>
            <h3 class="row-title">${item.title}</h3>
            <p class="row-meta">${item.date.replace(/-/g, '.')}${item.badge === 'TEST DRIVE' ? ` · 원문: ${item.source}` : ''}</p>
          </div>
        </a>
      </li>
    `).join('');
  }

  // 홈 카테고리 미리보기 (전기차/뉴스/국산차/수입차/리뷰 — 카드 2개 + 리스트 4개)
  const CAT_PREVIEW_KEYS = ['electric', 'news', 'domestic', 'import', 'reviews'];
  CAT_PREVIEW_KEYS.forEach((cat) => {
    const cardsWrap = document.getElementById(`cat-preview-${cat}-cards`);
    const listWrap = document.getElementById(`cat-preview-${cat}-list`);
    if (!cardsWrap || !listWrap) return;
    if (cardsWrap.children.length > 0 && listWrap.children.length > 0) return;

    const items = sortedByDate.filter((item) => item.categories.includes(cat)).slice(0, 6);
    const cardItems = items.slice(0, 2);
    const listItems = items.slice(2, 6);

    cardsWrap.innerHTML = cardItems.map((item) => `
      <a href="articles/${item.slug}.html" class="featured-card reveal">
        <div class="card-thumb">
          <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
          <span class="card-cat ${item.badgeClass}">${item.badge}</span>
        </div>
        <div class="card-info">
          <h3 class="card-title">${item.title}</h3>
          <p class="card-date">${item.date.replace(/-/g, '.')}</p>
        </div>
      </a>
    `).join('');

    listWrap.innerHTML = listItems.map((item) => `
      <li>
        <a href="articles/${item.slug}.html" class="article-row reveal">
          <div class="row-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy" width="120" height="80">
          </div>
          <div class="row-info">
            <span class="cat-label ${item.badgeClass}">${item.badge}</span>
            <h3 class="row-title">${item.title}</h3>
            <p class="row-meta">${item.date.replace(/-/g, '.')}</p>
          </div>
        </a>
      </li>
    `).join('');
  });

  // 운전 상식과 팁 리스트 (DRIVING TIPS·POLICY UPDATE·EV POLICY 기사 최신순)
  const tipsList = document.querySelector('#driving-tips .article-list');
  if (tipsList && tipsList.children.length === 0) {
    const TIPS_BADGES = ['DRIVING TIPS', 'POLICY UPDATE', 'EV POLICY'];
    const tipsItems = sortedByDate.filter((item) => TIPS_BADGES.includes(item.badge)).slice(0, 15);

    tipsList.innerHTML = tipsItems.map((item) => `
      <li>
        <a href="articles/${item.slug}.html" class="article-row reveal">
          <div class="row-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy" width="120" height="80">
          </div>
          <div class="row-info">
            <span class="cat-label ${item.badgeClass}">${item.badge}</span>
            <h3 class="row-title">${item.title}</h3>
            <p class="row-meta">${item.date.replace(/-/g, '.')}${item.badge === 'TEST DRIVE' ? ` · 원문: ${item.source}` : ''}</p>
          </div>
        </a>
      </li>
    `).join('');
  }
})();

// ─────────────────────────────────────────────
//  태그 페이지 (tag.html?t=태그명) — 기사 태그 클릭 시 해당 태그가 달린
//  기사를 모아 보여준다. 페이지네이션은 아래 공통 로직이 자동 적용됨.
// ─────────────────────────────────────────────
(function() {
  const list = document.getElementById('tag-article-list');
  const data = window.ARTICLES_DATA;
  if (!list || !data) return;

  const params = new URLSearchParams(location.search);
  const tag = (params.get('t') || '').trim();

  const titleEl = document.getElementById('tag-title');
  const pageTitleEl = document.getElementById('tag-page-title');
  const countEl = document.getElementById('tag-count');
  const emptyEl = document.getElementById('tag-empty');

  if (!tag) {
    if (titleEl) titleEl.innerHTML = '<span class="section-title-bar"></span>태그 검색';
    if (emptyEl) emptyEl.style.display = 'block';
    return;
  }

  if (titleEl) titleEl.innerHTML = `<span class="section-title-bar"></span>#${escapeAttr(tag)}`;
  if (pageTitleEl) pageTitleEl.textContent = `#${tag} 태그 기사 모음 | CarPrism`;

  const matches = data
    .filter((item) => (item.tags || []).includes(tag))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (countEl) countEl.textContent = `${matches.length}건의 기사`;

  if (matches.length === 0) {
    if (emptyEl) emptyEl.style.display = 'block';
    return;
  }

  list.innerHTML = matches.map((item) => {
    const sourceLine = item.badge === 'TEST DRIVE' ? ` · 원문: ${item.source}` : '';
    return `
      <li>
        <a href="articles/${item.slug}.html" class="article-row reveal">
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
  }).join('');
})();

// ─────────────────────────────────────────────
//  카테고리 페이지: 상단 3개 카드 + 나머지 리스트 자동 렌더링
//  (js/articles-data.js 기준 — electric.html/news.html/domestic.html/import.html/reviews.html)
// ─────────────────────────────────────────────
(function() {
  const data = window.ARTICLES_DATA;
  const section = document.querySelector('#category-articles[data-category]');
  const cardsWrap = document.getElementById('category-top3');
  const list = section ? section.querySelector('ul.article-list') : null;
  if (!data || !section || !cardsWrap || !list) return;

  // scripts/prerender-lists.js가 발행 시마다 이 영역을 정적 HTML로 미리 채워둔다.
  // 이미 내용이 있으면(정상 배포 상태) 굳이 같은 내용을 다시 그리지 않고
  // 그대로 사용해 무거운 articles-data.js 순회·innerHTML 재작성을 건너뛴다.
  // (정적 스냅샷이 비어 있는 예외 상황에서만 JS로 대체 렌더링)
  if (cardsWrap.children.length > 0 && list.children.length > 0) return;

  const category = section.getAttribute('data-category');
  const items = [...data]
    .filter((item) => category === 'all' || item.categories.includes(category))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const topItems = items.slice(0, 3);
  const restItems = items.slice(3);

  cardsWrap.innerHTML = topItems.map((item) => `
    <a href="articles/${item.slug}.html" class="featured-card reveal">
      <div class="card-thumb">
        <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
        <span class="card-cat ${item.badgeClass}">${item.badge}</span>
      </div>
      <div class="card-info">
        <h3 class="card-title">${item.title}</h3>
        <p class="card-date">${item.date.replace(/-/g, '.')}</p>
      </div>
    </a>
  `).join('');

  list.innerHTML = restItems.map((item) => `
    <li>
      <a href="articles/${item.slug}.html" class="article-row reveal">
        <div class="row-thumb">
          <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy" width="120" height="80">
        </div>
        <div class="row-info">
          <span class="cat-label ${item.badgeClass}">${item.badge}</span>
          <h3 class="row-title">${item.title}</h3>
          <p class="row-meta">${item.date.replace(/-/g, '.')}</p>
        </div>
      </a>
    </li>
  `).join('');
})();

// 스크롤 진행률 바
const progressBar = document.getElementById('progressBar');
window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = percent + '%';
});

// 섹션 등장 애니메이션
// .reveal 은 CSS에서 opacity:0 이므로, is-visible 이 붙지 않으면 콘텐츠가 보이지 않는다.
// 따라서 어떤 경우에도 반드시 표시되도록 세 겹으로 보호한다.
const revealEls = document.querySelectorAll('.reveal');
const showAllReveal = () => revealEls.forEach((el) => el.classList.add('is-visible'));

if (!('IntersectionObserver' in window)) {
  // (1) 미지원 브라우저: 애니메이션 없이 즉시 표시
  showAllReveal();
} else {
  // (2) threshold 는 반드시 0 이어야 한다.
  //     기사 본문(.article-body)처럼 뷰포트보다 몇 배 긴 요소는
  //     화면을 가득 채워도 자기 높이의 10%를 넘기지 못해,
  //     threshold 0.1 에서는 영영 is-visible 이 붙지 않고 통째로 숨는다.
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0 });
  revealEls.forEach((el) => observer.observe(el));

  // (3) 최후 안전장치: 관찰이 어떤 이유로든 발동하지 않아도 콘텐츠는 노출되어야 한다.
  window.setTimeout(showAllReveal, 2500);
}

// 모바일 메뉴 토글
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileNav    = document.getElementById('mobileNav');
if (mobileMenuBtn && mobileNav) {
  mobileMenuBtn.addEventListener('click', () => {
    mobileNav.classList.toggle('is-open');
    mobileMenuBtn.setAttribute('aria-expanded', mobileNav.classList.contains('is-open'));
  });
  document.addEventListener('click', (e) => {
    if (!mobileMenuBtn.contains(e.target) && !mobileNav.contains(e.target)) {
      mobileNav.classList.remove('is-open');
    }
  });
}

// ─────────────────────────────────────────────
//  히어로 슬라이더
// ─────────────────────────────────────────────
(function () {
  const track    = document.getElementById('sliderTrack');
  const prevBtn  = document.getElementById('sliderPrev');
  const nextBtn  = document.getElementById('sliderNext');
  const dotsWrap = document.getElementById('sliderDots');
  const progBar  = document.getElementById('sliderProgressBar');

  if (!track) return;

  const slides  = track.querySelectorAll('.slide');
  const total   = slides.length;
  const DURATION = 5000; // ms
  let current   = 0;
  let autoTimer = null;

  /* 슬라이드 이동 */
  function goTo(idx) {
    current = (idx + total) % total;
    track.style.transform = `translateX(-${current * 100}%)`;

    // 도트 업데이트
    dotsWrap.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('dot--active', i === current);
      d.setAttribute('aria-selected', i === current ? 'true' : 'false');
    });

    resetProgress();
  }

  /* 진행 바 애니메이션 */
  function resetProgress() {
    progBar.style.transition = 'none';
    progBar.style.width = '0%';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        progBar.style.transition = `width ${DURATION}ms linear`;
        progBar.style.width = '100%';
      });
    });
  }

  /* 자동 재생 */
  function startAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => goTo(current + 1), DURATION);
    resetProgress();
  }
  function stopAuto() {
    clearInterval(autoTimer);
    progBar.style.transition = 'none';
  }

  // 화살표 버튼
  prevBtn.addEventListener('click', () => { stopAuto(); goTo(current - 1); startAuto(); });
  nextBtn.addEventListener('click', () => { stopAuto(); goTo(current + 1); startAuto(); });

  // 도트 버튼
  dotsWrap.querySelectorAll('.dot').forEach((dot, i) => {
    dot.addEventListener('click', () => { stopAuto(); goTo(i); startAuto(); });
  });

  // 마우스 오버 시 일시정지
  const heroEl = track.closest('.hero-slider');
  heroEl.addEventListener('mouseenter', stopAuto);
  heroEl.addEventListener('mouseleave', startAuto);

  // 터치/드래그 스와이프
  let startX = 0, swiped = false;
  track.addEventListener('dragstart', (e) => e.preventDefault());
  track.addEventListener('pointerdown', (e) => { startX = e.clientX; swiped = false; stopAuto(); });
  track.addEventListener('pointerup',   (e) => {
    const diff = startX - e.clientX;
    if (Math.abs(diff) > 50) { swiped = true; goTo(diff > 0 ? current + 1 : current - 1); }
    startAuto();
  });
  track.addEventListener('pointercancel', () => startAuto());
  // 스와이프로 넘긴 직후에는 슬라이드 링크 클릭(기사 이동)을 막는다
  track.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);

  // 초기화
  startAuto();
})();

// ─────────────────────────────────────────────
//  기사 목차(H2 4개 이상) + 맨 위로 버튼
// ─────────────────────────────────────────────
(function() {
  const body = document.querySelector('.article-body');
  if (!body) return;
  const heads = Array.from(body.querySelectorAll('h2')).filter((h) => h.textContent.trim() && !/^(함께 보면 좋은|관련 기사|인기 태그)/.test(h.textContent.trim()));
  if (heads.length >= 4) {
    const used = new Set(Array.from(document.querySelectorAll('[id]')).map((e) => e.id));
    heads.forEach((h, i) => {
      if (!h.id) { let id = 'sec-' + (i + 1); while (used.has(id)) id += '_'; h.id = id; used.add(id); }
    });
    const nav = document.createElement('nav');
    nav.className = 'article-toc';
    nav.setAttribute('aria-label', '기사 목차');
    nav.innerHTML = '<details open><summary>목차 <span class="toc-count">' + heads.length + '개 섹션</span></summary><ol>' +
      heads.map((h) => '<li><a href="#' + h.id + '">' + h.textContent.trim().replace(/^\d+\.\s*/, '').replace(/</g, '&lt;') + '</a></li>').join('') +
      '</ol></details>';
    heads[0].parentNode.insertBefore(nav, heads[0]);
    if (window.matchMedia('(max-width: 720px)').matches) nav.querySelector('details').open = false;
  }
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'back-to-top';
  top.setAttribute('aria-label', '맨 위로');
  top.textContent = '↑';
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(top);
  window.addEventListener('scroll', () => top.classList.toggle('show', window.scrollY > 1500), { passive: true });
})();

// ─────────────────────────────────────────────
//  기사 리스트 페이지네이션 (페이지 내 모든 .article-list 공통 적용)
// ─────────────────────────────────────────────
(function() {
  const ITEMS_PER_PAGE = 5;

  document.querySelectorAll('.article-list').forEach((list) => {
    // 카테고리·아카이브 목록은 정적 HTML 페이지(news-2.html …)로 분할되어 있으므로 클라이언트 페이지네이션을 적용하지 않는다.
    if (list.closest('#category-articles')) return;
    const items = Array.from(list.children).filter((el) => el.tagName === 'LI');
    const totalPages = Math.ceil(items.length / ITEMS_PER_PAGE);
    if (totalPages <= 1) return;

    let currentPage = 1;

    const pagination = document.createElement('div');
    pagination.className = 'pagination';
    pagination.setAttribute('role', 'navigation');
    pagination.setAttribute('aria-label', '페이지 이동');
    pagination.innerHTML =
      '<a href="#" class="page-prev" style="display:none; margin-right: 12px;">← 이전</a>' +
      '<span class="page-info"></span>' +
      '<a href="#" class="page-next" style="margin-left: 12px;">다음 →</a>';
    list.insertAdjacentElement('afterend', pagination);

    const prevBtn = pagination.querySelector('.page-prev');
    const nextBtn = pagination.querySelector('.page-next');
    const infoText = pagination.querySelector('.page-info');

    function showPage(page) {
      currentPage = page;
      const start = (page - 1) * ITEMS_PER_PAGE;
      const end = start + ITEMS_PER_PAGE;

      items.forEach((item, idx) => {
        item.style.display = (idx >= start && idx < end) ? 'block' : 'none';
      });

      infoText.textContent = `${currentPage} / ${totalPages}페이지`;
      prevBtn.style.display = currentPage === 1 ? 'none' : 'inline-block';
      nextBtn.style.display = currentPage === totalPages ? 'none' : 'inline-block';
    }

    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (currentPage > 1) {
        showPage(currentPage - 1);
        list.scrollIntoView({ behavior: 'smooth' });
      }
    });
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (currentPage < totalPages) {
        showPage(currentPage + 1);
        list.scrollIntoView({ behavior: 'smooth' });
      }
    });

    showPage(1);
  });
})();

// ─────────────────────────────────────────────
//  사이드바 인기 기사 랜덤 셔플
// ─────────────────────────────────────────────
(function() {
  const hotList = document.querySelector('.hot-list');
  if (!hotList) return;

  const items = Array.from(hotList.querySelectorAll('li'));
  
  // Fisher-Yates Shuffle
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  // Re-append to DOM in random order
  items.forEach(item => hotList.appendChild(item));
})();

// ─────────────────────────────────────────────
//  검색 오버레이 (헤더 검색 버튼)
// ─────────────────────────────────────────────
(function() {
  const searchBtn = document.getElementById('searchBtn');
  const data = window.ARTICLES_DATA;
  if (!searchBtn || !data) return;

  const inArticles = location.pathname.includes('/articles/');
  const prefix = inArticles ? '../' : '';

  const style = document.createElement('style');
  style.textContent = `
    .search-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 9999; display: none; align-items: flex-start; justify-content: center; padding: 8vh 20px; }
    .search-overlay.is-open { display: flex; }
    .search-panel { background: #fff; width: 100%; max-width: 560px; border-radius: 12px; padding: 20px; max-height: 74vh; display: flex; flex-direction: column; }
    .search-panel-head { display: flex; align-items: center; gap: 10px; }
    .search-panel-head input { flex: 1; border: 1px solid #ddd; border-radius: 8px; padding: 10px 14px; font-size: 15px; font-family: inherit; }
    .search-panel-close { border: none; background: none; font-size: 20px; cursor: pointer; line-height: 1; padding: 4px 8px; }
    .search-results { margin-top: 14px; overflow-y: auto; }
    .search-result-item { display: flex; gap: 12px; padding: 10px 4px; text-decoration: none; color: inherit; border-radius: 8px; }
    .search-result-item:hover { background: #f5f5f5; }
    .search-result-item img { width: 72px; height: 48px; object-fit: cover; border-radius: 6px; flex-shrink: 0; }
    .search-result-title { display: block; font-size: 14px; font-weight: 600; line-height: 1.4; }
    .search-result-date { display: block; font-size: 12px; color: #888; margin-top: 4px; }
    .search-empty { padding: 20px 4px; color: #888; font-size: 14px; text-align: center; }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'search-overlay';
  overlay.id = 'searchOverlay';
  overlay.innerHTML = `
    <div class="search-panel">
      <div class="search-panel-head">
        <input type="text" id="searchInput" placeholder="기사 제목, 태그로 검색" aria-label="기사 검색">
        <button type="button" class="search-panel-close" id="searchClose" aria-label="검색 닫기">✕</button>
      </div>
      <div class="search-results" id="searchResults"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('#searchInput');
  const results = overlay.querySelector('#searchResults');
  const closeBtn = overlay.querySelector('#searchClose');

  function render(query) {
    const q = query.trim().toLowerCase();
    if (!q) { results.innerHTML = ''; return; }

    const matches = data.filter((item) => {
      if (item.title.toLowerCase().includes(q)) return true;
      return item.tags.some((tag) => tag.toLowerCase().includes(q));
    }).slice(0, 8);

    if (matches.length === 0) {
      results.innerHTML = '<p class="search-empty">검색 결과가 없습니다.</p>';
      return;
    }

    results.innerHTML = matches.map((item) => `
      <a class="search-result-item" href="${prefix}articles/${item.slug}.html">
        <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
        <span>
          <span class="search-result-title">${item.title}</span>
          <span class="search-result-date">${item.date.replace(/-/g, '.')}</span>
        </span>
      </a>
    `).join('');
  }

  function openOverlay() {
    overlay.classList.add('is-open');
    input.value = '';
    results.innerHTML = '';
    setTimeout(() => input.focus(), 0);
  }
  function closeOverlay() {
    overlay.classList.remove('is-open');
  }

  searchBtn.addEventListener('click', openOverlay);
  closeBtn.addEventListener('click', closeOverlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeOverlay(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlay(); });
  input.addEventListener('input', () => render(input.value));
})();

// ─────────────────────────────────────────────
//  관련 기사 자동 렌더링 (사이드바 + 본문 하단 인라인)
//
//  모바일에서는 .article-sidebar가 본문 전체 아래로 밀려나기 때문에
//  사이드바 "관련 기사"만으로는 대부분의 방문자가 그걸 보기도 전에
//  이탈한다. 그래서 같은 추천 로직을 본문(article-body) 안쪽,
//  마지막 광고 바로 아래에도 카드 형태로 노출한다.
// ─────────────────────────────────────────────
(function() {
  const articleEl = document.querySelector('.article-main[data-slug]');
  const data = window.ARTICLES_DATA;
  if (!articleEl || !data) return;

  const currentSlug = articleEl.getAttribute('data-slug');
  const current = data.find((item) => item.slug === currentSlug);
  if (!current) return;

  // 제목·slug에서 뽑은 키워드(지역명·차종·시설명)가 겹치는 기사를 높이 친다.
  // 어디서나 흔한 단어는 IDF로 눌러서, 드문 키워드를 공유할수록 점수가 커진다.
  const SLUG_STOP = new Set(['guide', 'winter', 'hours', 'ticket', 'with', 'from', 'korea', 'view', 'price', 'spec', 'compare', 'test', 'drive', 'tips', 'best', 'review']);
  const JOSA = /(에서|으로|에는|에도|까지|부터|보다|이라|입니다|이다|의|은|는|이|가|을|를|에|와|과|도|로)$/;
  function tokensOf(item) {
    const out = new Set();
    (item.title.match(/[가-힣]{2,}|[A-Za-z][A-Za-z0-9]{2,}/g) || []).forEach((w) => {
      w = w.toLowerCase();
      if (/[가-힣]/.test(w) && w.length >= 3) w = w.replace(JOSA, '');
      if (w.length >= 2) out.add(w);
    });
    item.slug.split('-').forEach((w) => { if (w.length >= 4 && !/^\d+$/.test(w) && !SLUG_STOP.has(w)) out.add(w); });
    (item.tags || []).forEach((t) => out.add(String(t).toLowerCase()));
    return out;
  }
  const toks = new Map(data.map((item) => [item.slug, tokensOf(item)]));
  const df = new Map();
  toks.forEach((set) => set.forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const N = data.length;
  const idf = (w) => { const d = df.get(w) || 0; return d < 2 || d > N * 0.06 ? 0 : Math.log(N / d); };
  const curToks = toks.get(currentSlug);

  function relevanceScore(item) {
    let kw = 0;
    toks.get(item.slug).forEach((w) => { if (curToks.has(w)) kw += idf(w); });
    const sharedTags = (item.tags || []).filter((t) => (current.tags || []).includes(t)).length;
    const sharedCategories = item.categories.filter((cat) => current.categories.includes(cat)).length;
    const sameBadge = item.badge && current.badge && item.badge === current.badge ? 1 : 0;
    return Math.min(kw, 18) * 1.5 + sharedTags * 3 + sameBadge + sharedCategories * 2;
  }

  const ranked = data
    .filter((item) => item.slug !== currentSlug)
    .map((item) => [item, relevanceScore(item)])
    .sort((a, b) => (b[1] - a[1]) || (new Date(b[0].date) - new Date(a[0].date)))
    .map((pair) => pair[0]);

  window.__cpRelated = ranked; /* 하단 '다음 글' 바에서 쓴다 */
  const track = (kind, slug) => { if (typeof gtag === 'function') gtag('event', 'select_content', { content_type: kind, item_id: slug }); };

  // 사이드바(모바일에서는 본문 아래): 상위 4개
  const relatedList = document.getElementById('related-list');
  if (relatedList) {
    relatedList.innerHTML = ranked.slice(0, 4).map((item) => `
      <li>
        <a href="${item.slug}.html" class="related-item" data-rel="sidebar">
          <div class="related-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
          </div>
          <div class="related-info">
            <span class="related-title">${item.title}</span>
            <span class="related-date">${item.date.replace(/-/g, '.')}</span>
          </div>
        </a>
      </li>
    `).join('');
  }

  // 본문 하단: 5~10위 6개
  const inlineGrid = document.getElementById('related-inline-grid');
  if (inlineGrid) {
    const inlineRelated = ranked.slice(4, 10);
    if (inlineRelated.length) {
      inlineGrid.innerHTML = inlineRelated.map((item) => `
        <a href="${item.slug}.html" class="related-inline-card" data-rel="end">
          <div class="related-inline-thumb">
            <img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy">
          </div>
          <span class="related-inline-card-title">${item.title}</span>
        </a>
      `).join('');
    } else {
      const inlineBlock = document.getElementById('related-inline');
      if (inlineBlock) inlineBlock.style.display = 'none';
    }
  }

  // 본문 안 추천 카드: 모바일 방문자 다수가 본문 끝까지 내려오지 않으므로(90% 스크롤 도달 약 9%),
  //  - early: 30초 요약 박스 바로 아래(첫 번째 본문 섹션 앞, 모바일 기준 약 2화면 지점)에 1위 기사를 노출한다.
  //  - mid: 섹션이 5개 이상인 긴 기사에서만 중반에 2위 기사를 한 번 더 노출한다.
  // 요약 박스(.kp-title)와 맨 끝 정리(.summary-box) 제목은 섹션으로 세지 않는다.
  const body = document.querySelector('.article-body');
  const sections = body ? Array.from(body.querySelectorAll('h2')).filter((h) => {
    if (h.classList.contains('kp-title') || h.closest('.summary-box, .related-inline, .kp-box')) return false;
    return !/^(함께 보면 좋은|관련 기사|인기 태그)/.test(h.textContent.trim());
  }) : [];
  function makeMid(item, rel, label) {
    const a = document.createElement('a');
    a.href = item.slug + '.html';
    a.className = 'related-mid';
    a.setAttribute('data-rel', rel);
    a.innerHTML = `
      <span class="related-mid-thumb"><img src="${IMG_BASE}${item.image}" alt="${escapeAttr(item.title)}" loading="lazy"></span>
      <span class="related-mid-text">${label ? `<span class="related-mid-label">${label}</span>` : ''}<span class="related-mid-title">${item.title}</span></span>`;
    return a;
  }
  // early: 첫 섹션 앞에 1~3위 3개를 묶어서 보여 준다(예전에는 1개). 대부분 독자가 이 지점까지는 내려온다.
  if (sections.length >= 1 && ranked[0]) {
    const box = document.createElement('div');
    box.className = 'related-early';
    box.innerHTML = '<p class="related-early-title">이어 읽기</p>';
    ranked.slice(0, 3).forEach((item) => box.appendChild(makeMid(item, 'early', '')));
    sections[0].parentNode.insertBefore(box, sections[0]);
  }
  if (sections.length >= 5 && ranked[3]) {
    const target = sections[Math.floor(sections.length * 0.55)];
    target.parentNode.insertBefore(makeMid(ranked[3], 'mid', '함께 읽기'), target);
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-rel]');
    if (a) track('related_' + a.getAttribute('data-rel'), a.getAttribute('href').replace(/\.html$/, ''));
  });
})();


/* 모바일 표 카드 변환 준비
   3열 이상 .spec-table 에 셀별 data-label 을 붙이고, 문장이 긴 표는 .is-cards 를 붙인다.
   카드로 보이는 것은 css/article.css 의 600px 이하 미디어쿼리뿐이라 데스크톱 표는 그대로다.
   짧은 숫자 표는 일반 표로 두되, 좁은 화면에서 가로 스크롤이 생기면 카드로 바꾼다.
   병합 셀(colspan/rowspan)·머리글 2줄 이상·열 수가 어긋난 표는 구조가 깨지므로 건드리지 않는다. */
(function () {
  const candidates = [];

  document.querySelectorAll('.spec-table').forEach((table) => {
    const headRows = table.querySelectorAll('thead tr');
    if (headRows.length !== 1) return;
    const labels = Array.from(headRows[0].children).map((cell) => cell.textContent.trim());
    if (labels.length < 3 || labels.some((label) => !label)) return;
    if (table.querySelector('[colspan], [rowspan]')) return;
    const rows = Array.from(table.querySelectorAll('tbody tr'));
    if (rows.length < 2) return;

    let total = 0;
    let count = 0;
    let longest = 0;
    for (const row of rows) {
      if (row.children.length !== labels.length) return;
      for (const cell of row.children) {
        const length = cell.textContent.trim().length;
        total += length;
        count += 1;
        if (length > longest) longest = length;
      }
    }

    rows.forEach((row) => {
      Array.from(row.children).forEach((cell, index) => cell.setAttribute('data-label', labels[index]));
    });
    // 평균 9자 이상이거나 한 셀이 28자를 넘으면 좁은 화면에서 열이 눌린다.
    if (total / count >= 9 || longest >= 28) table.classList.add('is-cards');
    else candidates.push(table);
  });

  if (!candidates.length || !window.matchMedia) return;
  const narrow = window.matchMedia('(max-width: 600px)');
  const fallbackToCards = () => {
    if (!narrow.matches) return;
    candidates.forEach((table) => {
      const wrap = table.parentElement;
      if (wrap && wrap.classList.contains('spec-table-wrap') && wrap.scrollWidth > wrap.clientWidth + 2) {
        table.classList.add('is-cards');
      }
    });
  };
  fallbackToCards();
  window.addEventListener('load', fallbackToCards);
  if (narrow.addEventListener) narrow.addEventListener('change', fallbackToCards);
})();


/* 본문 광고 자리 보강 (2026-12-12)
   기존 기사 2,500여 편을 다시 빌드하지 않고 런타임에 광고 자리를 더한다.
   - 첫 광고: 도입 문단 2개 뒤(첫 섹션 앞). 그 자리가 관련 기사 카드나 다른 광고와 바로 붙으면 첫 섹션 끝으로 미룬다.
     이미 도입부나 첫 섹션 안에 광고가 있는 기사는 건드리지 않는다.
   - 긴 글: 광고 없이 섹션 3개가 이어지면 다음 섹션 앞에 하나 넣는다. 본문 디스플레이 광고는 최대 5개.
   - 광고가 관련 기사 카드·CTA 박스와 맞붙지 않게 한다(콘텐츠로 오인되지 않도록, 애드센스 배치 정책).
   - 채워지지 않은 광고(data-ad-status="unfilled")는 CSS에서 자리를 접는다. */
(function () {
  const article = document.querySelector('.article-main[data-slug]');
  const body = article && article.querySelector('.article-body');
  if (!body) return;

  const AD_CLIENT = 'ca-pub-7327562206502398';
  const AD_SLOT = '7157835634';
  const MAX_DISPLAY = 5;
  const GAP = 3;

  const isAd = (el) => !!el && el.matches('ins.adsbygoogle, .ad-slot');
  const isLinkBlock = (el) => !!el && el.matches('.related-mid, .related-early, .cta-box, .related-inline, .hub-link');
  const kids = () => Array.from(body.children).filter((el) => el.tagName !== 'SCRIPT');
  const prevEl = (el) => { let p = el.previousElementSibling; while (p && p.tagName === 'SCRIPT') p = p.previousElementSibling; return p; };
  const canPlaceBefore = (ref) => {
    if (!ref) return false;
    const prev = prevEl(ref);
    return !isAd(ref) && !isLinkBlock(ref) && !isAd(prev) && !isLinkBlock(prev);
  };

  let count = body.querySelectorAll('ins.adsbygoogle:not([data-ad-format="autorelaxed"])').length;
  function place(ref) {
    const wrap = document.createElement('div');
    wrap.className = 'ad-slot';
    wrap.innerHTML = `<ins class="adsbygoogle" style="display:block" data-ad-client="${AD_CLIENT}" data-ad-slot="${AD_SLOT}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    ref.parentNode.insertBefore(wrap, ref);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* 광고 차단 등 */ }
    count++;
  }

  const list = kids();
  const h2s = list.filter((el) => el.tagName === 'H2');
  if (!h2s.length) return;

  /* 1) 첫 광고 */
  const firstIdx = list.indexOf(h2s[0]);
  const secondIdx = h2s[1] ? list.indexOf(h2s[1]) : list.length;
  const hasEarlyAd = list.slice(0, secondIdx).some(isAd);
  if (!hasEarlyAd && count < MAX_DISPLAY) {
    const introPs = list.slice(0, firstIdx).filter((el) => el.tagName === 'P' && el.textContent.trim().length > 40);
    const anchor = introPs[1] || introPs[0];
    let ref = anchor ? anchor.nextElementSibling : null;
    while (ref && ref.tagName === 'SCRIPT') ref = ref.nextElementSibling;
    if (ref && canPlaceBefore(ref)) place(ref);
    else if (h2s[1] && canPlaceBefore(h2s[1])) place(h2s[1]);
  }

  /* 2) 긴 글 광고 간격 */
  let since = 0;
  for (const el of kids()) {
    if (isAd(el)) { since = 0; continue; }
    if (el.tagName !== 'H2') continue;
    if (since >= GAP && count < MAX_DISPLAY && canPlaceBefore(el)) { place(el); since = 0; }
    since++;
  }
})();


/* GA4 이벤트 (2026-12-12)
   - article_scroll: 기사 본문(.article-body)의 50%·90% 지점까지 읽었을 때 한 번씩
   - share: 공유 버튼 클릭(method: kakao / twitter / copy)
   - tool_use: 계산기 페이지에서 계산 버튼을 눌렀을 때
   관련 기사 클릭은 위 관련 기사 블록의 select_content(content_type: related_*)로 이미 보낸다.
   GA4 관리 화면에서 select_content, tool_use 를 '주요 이벤트'로 표시하면 된다. */
(function () {
  const send = (name, params) => { if (typeof gtag === 'function') gtag('event', name, params); };
  const article = document.querySelector('.article-main[data-slug]');
  const slug = article ? article.getAttribute('data-slug') : location.pathname;

  const body = article && article.querySelector('.article-body');
  if (body) {
    const marks = [50, 90];
    const sent = new Set();
    const onScroll = () => {
      const r = body.getBoundingClientRect();
      if (r.height <= 0) return;
      const pct = ((window.innerHeight - r.top) / r.height) * 100;
      marks.forEach((m) => {
        if (pct >= m && !sent.has(m)) { sent.add(m); send('article_scroll', { percent: m, item_id: slug }); }
      });
      if (sent.size === marks.length) window.removeEventListener('scroll', onScroll);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : null;
    if (!t) return;
    const share = t.closest('#share-kakao, #share-twitter, #share-copy');
    if (share) send('share', { method: share.id.replace('share-', ''), item_id: slug });
    if (t.closest('#calcBtn')) send('tool_use', { tool: location.pathname.replace(/^\/|\.html$/g, '') });
  });
})();


/* 사이트 내비 보강 (2026-12-12)
   - 상단·모바일 메뉴 끝에 '계산기'(tools.html) 링크
   - 모바일(720px 이하): 헤더 바로 아래 가로 스크롤 카테고리 칩. 현재 카테고리는 강조
   - 기사 페이지 모바일: 본문 절반을 지난 뒤 위로 스크롤하면 헤더 아래에 '다음 글' 바가 내려온다.
     하단은 애드센스 앵커 광고 자리라 겹치지 않게 위쪽에 둔다. 닫으면 이번 방문 동안 다시 띄우지 않는다. */
(function () {
  const inArticles = /\/articles\//.test(location.pathname);
  const P = inArticles ? '../' : '';
  const css = document.createElement('style');
  css.textContent = `
    .cat-chips { display: none; }
    @media (max-width: 720px) {
      .cat-chips { display: flex; gap: 8px; overflow-x: auto; padding: 10px 14px; background: var(--surface, #fff); border-bottom: 1px solid var(--border, #e5e7eb); scrollbar-width: none; -webkit-overflow-scrolling: touch; }
      .cat-chips::-webkit-scrollbar { display: none; }
      .cat-chips a { flex: 0 0 auto; padding: 6px 13px; border: 1px solid var(--border, #e5e7eb); border-radius: 999px; font-size: 13px; font-weight: 600; color: var(--text, #111); text-decoration: none; white-space: nowrap; background: transparent; }
      .cat-chips a.on { background: var(--accent, #1d4ed8); border-color: var(--accent, #1d4ed8); color: #fff; }
    }
    .next-bar { position: fixed; left: 0; right: 0; z-index: 90; display: flex; align-items: center; gap: 10px; padding: 9px 12px; background: var(--surface, #fff); border-bottom: 1px solid var(--border, #e5e7eb); box-shadow: 0 4px 14px rgba(0,0,0,0.12); transform: translateY(-140%); transition: transform 0.25s ease; }
    .next-bar.show { transform: translateY(0); }
    .next-bar a { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; color: var(--text, #111); text-decoration: none; }
    .next-bar img { flex: 0 0 56px; width: 56px; height: 40px; object-fit: cover; border-radius: 6px; }
    .next-bar-text { display: flex; flex-direction: column; min-width: 0; }
    .next-bar-label { font-size: 11px; font-weight: 800; color: var(--accent, #1d4ed8); }
    .next-bar-title { font-size: 13px; font-weight: 600; line-height: 1.35; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .next-bar-close { flex: 0 0 auto; border: 0; background: none; font-size: 18px; line-height: 1; padding: 6px; color: #888; cursor: pointer; }
    @media (min-width: 721px) { .next-bar { display: none; } }
  `;
  document.head.appendChild(css);

  document.querySelectorAll('.main-nav, .mobile-nav').forEach((nav) => {
    if (nav.querySelector('a[href$="tools.html"]')) return;
    const a = document.createElement('a');
    a.href = P + 'tools.html';
    a.className = 'nav-link';
    a.textContent = '계산기';
    nav.appendChild(a);
  });

  const header = document.querySelector('.site-header');
  if (header && !document.querySelector('.cat-chips')) {
    const CATS = [['index.html', '홈'], ['tools.html', '계산기'], ['electric.html', '전기차'], ['news.html', '자동차 뉴스'], ['domestic.html', '국산차'],
      ['import.html', '수입차'], ['reviews.html', '리뷰'], ['travel.html', '국내여행'], ['life.html', '생활정보']];
    let active = (location.pathname.split('/').pop() || 'index.html').replace(/-\d+\.html$/, '.html');
    if (inArticles) {
      const bc = document.querySelector('.breadcrumb a:nth-of-type(2)');
      active = bc ? bc.getAttribute('href').replace('../', '') : '';
    } else if (/calculator\.html$/.test(active)) {
      active = 'tools.html';
    }
    const bar = document.createElement('nav');
    bar.className = 'cat-chips';
    bar.setAttribute('aria-label', '카테고리');
    bar.innerHTML = CATS.map(([h, l]) => `<a href="${P}${h}"${h === active ? ' class="on" aria-current="page"' : ''}>${l}</a>`).join('');
    header.insertAdjacentElement('afterend', bar);
    const on = bar.querySelector('.on');
    if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - 40);
  }

  const body = document.querySelector('.article-main[data-slug] .article-body');
  const pool = window.__cpRelated || [];
  const item = pool[4] || pool[0];
  let closed = false;
  try { closed = sessionStorage.getItem('cpNextBarClosed') === '1'; } catch (e) { /* 저장소 차단 */ }
  if (!body || !item || closed) return;

  const nb = document.createElement('div');
  nb.className = 'next-bar';
  nb.innerHTML = `<a href="${item.slug}.html" data-rel="nextbar"><img src="${IMG_BASE}${item.image}" alt="" loading="lazy">` +
    `<span class="next-bar-text"><span class="next-bar-label">다음 글</span><span class="next-bar-title">${item.title}</span></span></a>` +
    `<button type="button" class="next-bar-close" aria-label="다음 글 닫기">✕</button>`;
  document.body.appendChild(nb);
  nb.querySelector('.next-bar-close').addEventListener('click', () => {
    nb.remove();
    try { sessionStorage.setItem('cpNextBarClosed', '1'); } catch (e) { /* 저장소 차단 */ }
  });

  let lastY = window.scrollY;
  const place = () => { const h = header ? header.getBoundingClientRect().bottom : 0; nb.style.top = Math.max(0, h) + 'px'; };
  window.addEventListener('scroll', () => {
    if (!nb.isConnected) return;
    const y = window.scrollY;
    const r = body.getBoundingClientRect();
    const half = (window.innerHeight - r.top) / r.height >= 0.5;
    const nearEnd = r.bottom < window.innerHeight * 0.6;
    const up = y < lastY - 4;
    const down = y > lastY + 4;
    if (half && up && !nearEnd) { place(); nb.classList.add('show'); }
    else if (down || nearEnd || !half) nb.classList.remove('show');
    lastY = y;
  }, { passive: true });
})();
