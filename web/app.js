/* صوت وصورة — app */
(function () {
  const THEME = (new URLSearchParams(location.search).get('theme') || '').toLowerCase();
  if (THEME === 'b' || THEME === 'c') document.body.dataset.theme = THEME;
  const LAYOUT = (new URLSearchParams(location.search).get('layout') || '').toLowerCase();
  if (LAYOUT) document.body.dataset.layout = LAYOUT;
  const D = window.APP_DATA;
  const X = window.LESSON_EXTRA || {};
  const app = document.getElementById('app');

  /* ---------- لوحات التابات: بتتبني مرة واحدة وتفضل في الـDOM، فالتبديل بيبقى فوري ---------- */
  const detail = document.createElement('div');
  detail.id = 'detail';
  app.appendChild(detail);
  const panes = {};        /* key -> { el, ver } */
  const paneOrder = [];
  let dataVer = 0;         /* أي تغيير في البيانات/التقدم بيبطّل اللوحات القديمة */
  const bumpData = () => { dataVer++; };
  const PANE_CAP = 8;

  function paneFor(key, build) {
    let p = panes[key];
    if (p && p.ver === dataVer) return p;
    const el = document.createElement('div');
    el.className = 'tabpane';
    el.innerHTML = build();
    if (p) { p.el.replaceWith(el); }
    else { app.insertBefore(el, detail); paneOrder.push(key); }
    p = panes[key] = { el: el, ver: dataVer };
    if (key.indexOf('shorts') === 0) mountShortsPane(el);
    while (paneOrder.length > PANE_CAP) {
      const k = paneOrder.shift();
      if (k === key) { paneOrder.push(k); continue; }
      const q = panes[k];
      if (q) { q.el.remove(); delete panes[k]; }
    }
    return p;
  }
  let currentEl = null;
  /* تبديل متصل: الشاشة الجديدة بتظهر في مكانها فورًا، والقديمة بتختفي بتلاشي فوقها — مفيش قطع ولا نطة */
  function swapTo(el) {
    window.__swaps = (window.__swaps || 0) + 1;
    if (!el) return;
    if (currentEl === el) { el.classList.add('on'); return; }
    const prev = currentEl;
    el.classList.add('on');
    /* حركة دخول للكروت (Web Animations — بتشتغل كل مرة من الأول) */
    try {
      if (document.documentElement.dataset.reduce !== '1') {
        const kids = el.querySelectorAll('.screen > .wrap > *, .screen .stagger > *');
        for (let i = 0; i < kids.length && i < 14; i++) {
          const k = kids[i];
          if (k.animate) {
            k.animate(
              [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
              { duration: 280, delay: Math.min(i, 6) * 35, easing: 'cubic-bezier(.22,.9,.25,1)', fill: 'both' }
            );
          }
        }
      }
    } catch (err) {}
    if (prev) {
      const y = window.scrollY || 0;
      prev.classList.add('leaving');
      prev.style.transform = y ? 'translateY(' + (-y) + 'px)' : '';
      setTimeout(function () {
        prev.classList.remove('leaving', 'on');
        prev.style.transform = '';
      }, 230);
    }
    currentEl = el;
  }

  function showPane(key, p) {
    swapTo(p.el);
    detail.classList.remove('on');
    const stale = p.el.querySelectorAll('.pending');
    for (let i = 0; i < stale.length; i++) { stale[i].classList.remove('pending'); stale[i].style.animation = ''; }
    if (!p.el.classList.contains('shown')) {
      clearTimeout(p.t);
      p.t = setTimeout(function () { p.el.classList.add('shown'); }, 800);
    }
    return p;
  }


  const tabbar = document.getElementById('tabbar');
  const sheetWrap = document.getElementById('sheet-wrap');
  const sheet = document.getElementById('sheet');

  /* ---------- helpers ---------- */
  const AR = ['0','1','2','3','4','5','6','7','8','9'];
  const ar = (v) => String(v);   /* أرقام لاتينية: الصفر العربي بيتقري كنقطة على الموبايل */
  const dur = (d) => d ? ar(d) : '';
  const pl = (n) => n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : (n <= 10 ? ar(n) + ' دروس' : ar(n) + ' درس');
  const thumb = (id) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const sThumb = (id) => `https://i.ytimg.com/vi/${id}/oar2.jpg`;
  const allLessons = () => D.topics.flatMap(t => t.lessons.map(l => Object.assign({}, l, { topic: t })));
  const findLesson = (id) => allLessons().find(l => l.id === id);
  const totalLessons = () => allLessons().length;

  const ICON = {
    home:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/></svg>',
    lessons:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="12.5" rx="2.4"/><path d="M8 21h8"/><path d="M10.4 8.6v4.4l3.6-2.2z" fill="currentColor" stroke="none"/></svg>',
    shorts:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="3"/><path d="M11 9.4v5.2l4-2.6z" fill="currentColor" stroke="none"/></svg>',
    bag:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    heart:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.3s-7.6-4.6-7.6-9.6A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.6 3.1c0 5-7.6 9.6-7.6 9.6z"/></svg>',
    mic:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3.5"/></svg>',
    camera:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="6.5" width="13.4" height="11" rx="2.6"/><path d="M16 11.2 21.4 8v8L16 12.8z"/></svg>',
    light:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.4 17.2a6 6 0 1 1 5.2 0v1.6H9.4z"/><path d="M10 21.2h4"/></svg>',
    scissors:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8.3 20 18.4"/><path d="M8.2 15.7 20 5.6"/></svg>',
    yt:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.9 2.9 0 0 0-2-2C17.8 4.8 12 4.8 12 4.8s-5.8 0-7.6.4a2.9 2.9 0 0 0-2 2A30 30 0 0 0 2 12a30 30 0 0 0 .4 4.8 2.9 2.9 0 0 0 2 2c1.8.4 7.6.4 7.6.4s5.8 0 7.6-.4a2.9 2.9 0 0 0 2-2A30 30 0 0 0 22 12a30 30 0 0 0-.4-4.8zM10.2 15.3V8.7L15.6 12z"/></svg>',
    tiktok:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 2.5h-3v12.2a2.6 2.6 0 1 1-2.2-2.6V9a5.6 5.6 0 1 0 5.2 5.6V9.4a6.6 6.6 0 0 0 3.7 1.2V7.6a3.7 3.7 0 0 1-3.7-3.7z"/></svg>',
    insta:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><circle cx="12" cy="12" r="4.1"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    share:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.4 10.7 15.6 6.8"/><path d="M8.4 13.3l7.2 3.9"/></svg>',
    play:'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>',
    tri:'<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>',
    playBig:'<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6L19 12z"/></svg>',
    chev:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 8.5 12l6 6"/></svg>',
    back:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg>',
    check:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5 9.5 17.5 20 6.5"/></svg>',
    checkBig:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5 9.5 17.5 20 6.5"/></svg>',
    x:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    copy:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M15 6.2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1.2"/></svg>',
    wa:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.6-.7c.1-.2.1-.3 0-.5l-.7-1.6c-.1-.3-.3-.3-.5-.3h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 3.9c1.6.6 2.2.6 3 .5a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.2-.2-.4-.3z"/></svg>',
    close:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    bagBig:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    user:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.2c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
    plan:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="5" width="17.2" height="15.4" rx="3"/><path d="M8 3.4v3.2M16 3.4v3.2M3.4 10h17.2"/><path d="M8.6 14.4l2 2 4-4"/></svg>',
    gear:'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    ext:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 10.5 13.5"/><path d="M18.5 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V7A1.5 1.5 0 0 1 5 5.5h4.5"/></svg>'
  };

  /* ---------- progress store (bound to the signed-in account) ---------- */
  const KEY = 'sws.v1';
  const blank = { done: {}, drills: {}, quiz: {} };
  const acctId = () => {
    try {
      const u = JSON.parse(localStorage.getItem('sws.user.v1') || 'null');
      return u && (u.gid || u.email) ? ':' + (u.gid || u.email) : '';
    } catch (e) { return ''; }
  };
  const storeKey = () => KEY + acctId();
  const loadS = () => {
    try { return Object.assign({}, blank, JSON.parse(localStorage.getItem(storeKey()) || '{}')); }
    catch (e) { return Object.assign({}, blank); }
  };
  let S = loadS();
  const reloadProgress = () => { S = loadS(); };
  const persist = () => { try { localStorage.setItem(storeKey(), JSON.stringify(S)); } catch (e) {} bumpData(); };
  const doneCount = () => Object.keys(S.done).filter(k => S.done[k]).length;
  const lessonDone = (id) => !!S.done[id];
  const drillDone = (id, d) => (S.drills[id] || []).indexOf(d) >= 0;
  const quizState = (id) => S.quiz[id] || { answers: [] };
  const quizFinished = (id) => {
    const x = X[id]; if (!x) return false;
    return quizState(id).answers.filter(a => a !== null && a !== undefined).length === x.quiz.length;
  };
  const drillsFinished = (id) => {
    const x = X[id]; if (!x) return false;
    return (S.drills[id] || []).length === x.drills.length;
  };
  const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const opens = (id) => (S.opens = S.opens || {})[id] || 0;
  function bumpOpen(id) { S.opens = S.opens || {}; S.opens[id] = (S.opens[id] || 0) + 1; persist(); }

  const hasWork = (id) => { const x = X[id]; return !!(x && ((x.drills && x.drills.length) || (x.quiz && x.quiz.length))); };

  function checkComplete(id) {
    const x = X[id]; if (!x || !hasWork(id)) return false;
    if (drillsFinished(id) && quizFinished(id) && !S.done[id]) {
      S.done[id] = true; persist(); return true;
    }
    return false;
  }

  /* ---------- confetti ---------- */
  function confetti(big) {
    const n = big ? 26 : 12;
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    const colors = ['#C9A64B', '#E6CE8C', '#124C3B', '#F3E7C6', '#0B3B2E'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.style.left = (6 + Math.random() * 88) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      s.style.animationDuration = (1.1 + Math.random() * 0.6) + 's';
      s.style.transform = 'rotate(' + (Math.random() * 180) + 'deg)';
      wrap.appendChild(s);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 2100);
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 240); }, 1600);
  }

  /* ---------- chrome ---------- */
  /* لو صورة المستخدم فشلت تتحمّل، بنشيلها وبنحط الحروف الأولى مكانها */
  window.__avFail = function (img) {
    if (!img) return;
    const p = img.parentNode;
    const ini = img.getAttribute('data-ini') || '؟';
    img.onerror = null;
    try { img.remove(); } catch (e) {}
    if (p) p.textContent = ini;
  };

  /* صورة المستخدم: بتتملا الصح داخل الدايرة، ولو مش موجودة أو فشل تحميلها بنعرض الحروف الأولى */
  function avatarHTML(u) {
    const ini = String(initials(u && u.name) || '؟').replace(/["'\\<>]/g, '').slice(0, 2) || '؟';
    if (u && u.picture) {
      return `<img src="${u.picture}" alt="" referrerpolicy="no-referrer" data-ini="${ini}" onerror="__avFail(this)">`;
    }
    if (u) return `<span>${ini}</span>`;
    return `<img src="assets/avatar.jpg" alt="" onerror="__avFail(this)">`;
  }

  function topbar() {
    const u = (typeof user !== 'undefined' && user) ? user : null;
    const av = avatarHTML(u);
    return `
    <header class="topbar">
      <div class="brand-txt">
        <h1>${D.brand.name}<span class="rec-dot"></span></h1>
      </div>
      <div style="flex:1"></div>
      <div class="avatar">${av}</div>
    </header>`;
  }

  function tabs(active) {
    active = active === 'store' ? 'bag' : active === 'support' ? 'heart' : active;
    const items = [
      ['home','حسابي','#/'],
      ['lessons','الدروس','#/lessons'],
      ['shorts','الشورتس','#/shorts'],
      ['plan','خطط يومك','#/plan'],
      ['bag','المتجر','#/store'],
      ['gear','الإعدادات','#/settings']
    ];
    const idx = Math.max(0, items.findIndex(([ic]) => ic === active));
    tabbar.innerHTML = `<span class="tabcap" style="transform:translateX(-${idx * 100}%)"></span>` +
      items.map(([ic,label,href],i) => `
      <a class="tab ${i===idx?'on':''}" href="${href}">
        <span class="tabic">${ICON[ic]}</span><span>${label}</span>
      </a>`).join('');
  }

  function progressBar(done, total) {
    const pct = total ? Math.round(done / total * 100) : 0;
    return `<div class="pbar"><i style="width:${pct}%"></i></div>`;
  }

  /* ---------- home ---------- */
  function screenHome() {
    const done = doneCount(), total = totalLessons();
    const op = S.opens || {};
    const lastId = Object.keys(op).sort((a, b) => op[b] - op[a])[0];
    const f = (lastId && findLesson(lastId)) || D.featured;
    const shorts = D.shorts.slice(0, 6);
    return `
    <div class="screen">
    ${topbar()}
    <div class="wrap">
      <div class="section">
        <a class="prog-card" href="#/lessons">
          <div class="prog-top">
            <span class="prog-lbl">${done ? 'تقدمك' : 'ابدأ من هنا'}</span>
            <span class="prog-num">${ar(done)} من ${ar(total)}</span>
          </div>
          ${progressBar(done, total)}
          <div class="prog-sub">${done ? (done === total ? 'خلّصت كل الدروس' : 'فاضل ' + pl(total - done)) : 'كل درس فيه ملخص وأسئلة وتمارين'}</div>
        </a>
      </div>

      <div class="section">
        <a class="feature" href="#/lesson/${f.id}">
          <div class="fimg">
            <img src="${thumb(f.id)}" alt="">
            <span class="play-dot">${ICON.playBig}</span>
          </div>
          <div class="fbody">
            <div class="ftop"><span class="badge">${done ? 'أكمل من حيث توقفت' : 'درس جديد'}</span><span class="fdur">${dur(f.dur)}</span></div>
            <h3>${f.title}</h3>
            <p class="fsub">${f.summary}</p>
            <span class="fcta">شاهد الدرس ${ICON.chev}</span>
          </div>
        </a>
      </div>

      <div class="section">
        <div class="section-head">
          <h2>المواضيع</h2>
          <span class="sub">${pl(total)} في 4 مواضيع</span>
        </div>
        <div class="topics stagger">
          ${D.topics.map((t,i) => {
            const d = t.lessons.filter(l => lessonDone(l.id)).length;
            return `
            <a class="topic-card" href="#/topic/${t.id}" style="--i:${i}">
              <span class="tint"></span>
              <div class="topic-icon">${ICON[t.icon]}</div>
              <h3>${t.title}</h3>
              <p>${t.desc}</p>
              <div class="count">${d ? 'خلصت ' + ar(d) + ' من ' + ar(t.lessons.length) : pl(t.lessons.length)}</div>
            </a>`;
          }).join('')}
        </div>
      </div>

      <div class="section">
        <div class="section-head">
          <h2>أحدث الشورتس</h2>
          <a class="more" href="#/shorts">الكل (${ar(D.shorts.length)})</a>
        </div>
      </div>
    </div>
    <div class="rail stagger">
      ${shorts.map((s,i) => shortCard(s, i)).join('')}
    </div>

    <div class="wrap">
      <div class="section">
        <a class="store-banner" href="#/store">
          <span class="sb-icon">${ICON.bagBig}</span>
          <span>
            <h3>باك القوالب والكتاب</h3>
            <p>اشتري من هنا — فودافون كاش</p>
          </span>
          <span class="chev">${ICON.chev}</span>
        </a>
      </div>
      <p class="footnote">صوت وصورة — ${D.brand.tagline}<br>كل الدروس من قناة يوتيوب الرسمية</p>
    </div>
    </div>`;
  }

  function shortCard(s, i) {
    /* نفس تامبلت كارت الدرس الموحّد */
    return `<a class="lesson short-row" href="#" data-watch="${s.id}" style="--i:${i||0}">
      <span class="lthumb">
        <span class="u-band"></span><span class="u-brand">صوت وصورة</span>
        <span class="lplay">${ICON.tri}</span>
      </span>
      <span class="lbody">
        <h3>${s.title}</h3>
        <p>شورت · أقل من دقيقة${s.fresh ? ' · جديد' : ''}</p>
      </span>
    </a>`;
  }

  /* ---------- lessons ---------- */
  function screenLessons(topicId) {
    const all = !topicId || topicId === 'all';
    const list = all ? D.topics : D.topics.filter(t => t.id === topicId);
    const done = doneCount(), total = totalLessons();
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title">
      <h1>الدروس</h1>
      <p>فيديوهات القناة مرتبة بالمواضيع، ومع كل درس ملخص وأسئلة وتمارين.</p>
    </div>
    <div class="wrap">
      <div class="mini-progress">
        <div class="mp-top"><span>خلّصت ${ar(done)} من ${ar(total)} درس</span><span>${total ? Math.round(done/total*100) : 0}%</span></div>
        ${progressBar(done, total)}
      </div>
      <div class="chips" id="chips">
        <button class="chip ${all?'on':''}" data-topic="all">الكل</button>
        ${D.topics.map(t => `<button class="chip ${topicId===t.id?'on':''}" data-topic="${t.id}">${t.title}</button>`).join('')}
      </div>
      ${list.map((t, ti) => `
        <div class="topic-block">
          <div class="tb-head">
            <span class="ic">${ICON[t.icon]}</span>
            <h2>${t.title}</h2>
            <span class="n">${pl(t.lessons.length)}</span>
          </div>
          <div class="stagger">
          ${t.lessons.map((l, i) => lessonRow(l, t, i)).join('')}
          </div>
        </div>`).join('')}
      <p class="footnote">${ar(D.topics.length)} قوائم تشغيل من قناة صوت وصورة${feedNote?"<br>"+feedNote:""}</p>
    </div>
    </div>`;
  }

  function lessonRow(l, t, i) {
    const isDone = lessonDone(l.id);
    const hasX = !!X[l.id];
    return `<a class="lesson ${isDone?'done':''}" href="#/lesson/${l.id}" style="--i:${i}">
      <span class="lthumb"><span class="u-band"></span><span class="u-brand">صوت وصورة</span><span class="lplay">${ICON.tri}</span>${l.dur?`<span class="dur">${dur(l.dur)}</span>`:''}</span>
      <span class="lbody">
        <h3>${l.title}</h3>
        <p>${l.summary}</p>
        ${hasX?`<span class="ltags"><span class="tag-q">أسئلة وتمارين</span></span>`:''}
      </span>
      ${isDone?`<span class="lcheck">${ICON.checkBig}</span>`:''}
    </a>`;
  }

  /* ---------- lesson page ---------- */
  function screenLesson(id) {
    bumpOpen(id);
    const l = findLesson(id);
    if (!l) return screenLessons('all');
    const x = X[id];
    if (hasWork(id) && drillsFinished(id) && quizFinished(id) && !S.done[id]) { S.done[id] = true; persist(); }
    const isDone = lessonDone(id);
    const st = quizState(id);
    const drills = x ? x.drills : [];
    const checked = (S.drills[id] || []).length;
    const answered = st.answers.filter(a => a !== null && a !== undefined).length;
    const score = x ? st.answers.reduce((n, a, i) => n + (a === x.quiz[i].a ? 1 : 0), 0) : 0;

    return `
    <div class="screen">
    ${topbar()}
    <div class="wrap">
      <a class="back" href="#/lessons">${ICON.back} الدروس</a>
      <div class="frame v16" data-play="${l.id}">
        <img class="poster" src="${thumb(l.id)}" alt="">
        <span class="bigplay">${ICON.playBig}</span>
      </div>
      <a class="yt-fallback" href="https://youtu.be/${l.id}" target="_blank" rel="noopener">${ICON.yt} الفيديو مش بيفتح؟ شغّله على يوتيوب</a>
      <div class="lkicker">${l.topic.title}${l.dur?' · '+dur(l.dur):''}</div>
      <h1 class="ltitle">${l.title}</h1>
      ${l.summary ? `<p class="lsum">${l.summary}</p>` : `<p class="lsum newless">الدرس ده نزل على القناة جديد — الملخص بيتكتب قريب.</p>`}

      ${x && drills.length ? `
      <div class="card drills">
        <div class="card-head">
          <h2>جرّب دلوقتي</h2>
          <span class="card-n">${ar(checked)} من ${ar(drills.length)}</span>
        </div>
        <p class="card-sub">خطوات من الدرس نفسه، جرّبها بالكاميرا أو المايك وعلّم عليها.</p>
        ${drills.map((d, i) => {
          const on = drillDone(id, d.id);
          return `<button class="drill ${on?'on':''}" data-drill="${d.id}" style="--i:${i}">
            <span class="box">${on?ICON.check:''}</span>
            <span class="dtext">${d.text}</span>
          </button>`;
        }).join('')}
      </div>` : ''}

      ${x && x.quiz.length ? `
      <div class="card quiz">
        <div class="card-head">
          <h2>اختبر نفسك</h2>
          <span class="card-n">${ar(answered)} من ${ar(x.quiz.length)}</span>
        </div>
        <p class="card-sub">${ar(x.quiz.length)} أسئلة من كلام الدرس نفسه.</p>
        ${x.quiz.map((q, qi) => {
          const chosen = st.answers[qi];
          const has = chosen !== null && chosen !== undefined;
          return `<div class="q" style="--i:${qi}">
            <div class="qtext">${qi+1}. ${q.q}</div>
            <div class="opts">
              ${q.options.map((o, oi) => {
                let cls = 'opt';
                if (has) {
                  if (oi === q.a) cls += ' right';
                  else if (oi === chosen) cls += ' wrong';
                  else cls += ' dim';
                }
                return `<button class="${cls}" data-ans="${qi}:${oi}" ${has?'disabled':''}>
                  <span class="omark">${has && oi === q.a ? ICON.check : (has && oi === chosen ? ICON.x : '')}</span>
                  <span>${o}</span>
                </button>`;
              }).join('')}
            </div>
            ${has?`<div class="why">${ICON.check} ${q.why}</div>`:''}
          </div>`;
        }).join('')}
        ${answered === x.quiz.length ? `
          <div class="result ${score===x.quiz.length?'perfect':''}">
            <div class="rnum">${ar(score)} / ${ar(x.quiz.length)}</div>
            <div class="rtxt">${score===x.quiz.length?'إجاباتك كلها صح':(score>=Math.ceil(x.quiz.length*0.6)?'قريب خالص — راجع اللي غلط':'رجع للدرس تاني وجرب')}</div>
            <button class="btn ghost small" data-retry="${id}">جرّب الأسئلة تاني</button>
          </div>`:''}
      </div>` : ''}

      ${isDone?`
      <div class="done-banner">${ICON.checkBig} خلّصت الدرس ده</div>`:`
      <div class="done-hint">${(x && x.quiz.length) ? 'علّم على التمارين وجاوب الأسئلة عشان الدرس يتحسب خلص.' : 'اتفرج على الدرس — أسئلته بتيجي قريب.'}</div>`}
      <p class="footnote">المحتوى من قناة صوت وصورة على يوتيوب</p>
    </div>
    </div>`;
  }

  /* ---------- shorts ---------- */
  const SHORTS_BATCH = 12;
  function shortsBatch(from, to) {
    return D.shorts.slice(from, to).map((s, i) => shortCard(s, from + i)).join('');
  }
  /* الشورتس بتتبني على دفعات: أول 12 بس، والباقي لما تقرب منه */
  function mountShortsPane(root) {
    const list = root.querySelector('[data-shorts-list]');
    const sentinel = root.querySelector('[data-shorts-sentinel]');
    if (!list || !sentinel) return;
    let shown = list.querySelectorAll('.short-row').length;
    const more = () => {
      if (shown >= D.shorts.length) { if (sentinel.parentNode) sentinel.remove(); return; }
      list.insertAdjacentHTML('beforeend', shortsBatch(shown, shown + SHORTS_BATCH));
      shown += SHORTS_BATCH;
      if (shown >= D.shorts.length && sentinel.parentNode) sentinel.remove();
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '700px' });
      io.observe(sentinel);
    } else { more(); }
  }

  function screenShorts() {
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title">
      <h1>الشورتس</h1>
      <p>${ar(D.shorts.length)} شورت — كل واحد مشكلة واحدة وحل واحد في دقيقة.</p>
    </div>
    <div class="wrap" style="margin-top:16px">
      <div class="stagger" data-shorts-list>
        ${shortsBatch(0, SHORTS_BATCH)}
      </div>
      <div data-shorts-sentinel style="height:1px"></div>
      <a class="btn ghost" href="${D.channel.shorts}" target="_blank" rel="noopener" style="margin-top:16px">${ICON.yt} افتح قناة الشورتس على يوتيوب</a>
      <p class="footnote">الشورتس من قناة صوت وصورة على يوتيوب${feedNote?"<br>"+feedNote:""}</p>
    </div>
    </div>`;
  }

  /* ---------- store ---------- */
  function screenStore() {
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title">
      <h1>المتجر</h1>
      <p>باك القوالب والكتاب — الدفع فودافون كاش.</p>
    </div>
    <div class="wrap" style="margin-top:16px">
      <div class="stagger">
      ${D.products.map((x,i) => `
        <div class="product" style="--i:${i}">
          <div class="cover">
            <span class="ctag">${i===0?'30 قالب':'68 صفحة'}</span>
            ${i===0
              ? `<div class="art art-pack"><span class="fr"></span><span class="fr"></span><span class="fr"></span><span class="fr"></span></div>`
              : `<div class="art art-book"><span class="bk"></span></div>`}
          </div>
          <div class="pbody">
            <div class="prow">
              <div>
                <h3>${x.name}</h3>
                <p class="psub">${x.sub}</p>
              </div>
              <span class="price">${ar(x.price)} ج.م</span>
            </div>
            <ul>${x.lines.map(li => `<li>${ICON.check}<span>${li}</span></li>`).join('')}</ul>
            <button class="btn gold" data-buy="${x.id}">اطلب ${x.name}</button>
          </div>
        </div>`).join('')}
      </div>

      <div class="howto">
        <h3>إزاي تشتري؟</h3>
        <div class="step"><span class="num">1</span><p>حوّل المبلغ على فودافون كاش على الرقم اللي تحت.</p></div>
        <div class="step"><span class="num">2</span><p>ابعت صورة التحويل على واتساب، وقول لنا المنتج اللي عايزه.</p></div>
        <div class="step"><span class="num">3</span><p>بعد ما التحويل يتأكد، الملف يوصلك على طول.</p></div>
        <div class="paybox">
          <div>
            <div class="plabel">${D.pay.method}</div>
            <div class="pnum">${D.pay.number}</div>
          </div>
          <button class="copy" data-copy="${D.pay.number}">${ICON.copy} كوبي</button>
        </div>
        <p style="margin:12px 0 0;font-size:11px;color:var(--muted);font-weight:600">الرد من ${D.pay.hours}</p>
        <a class="btn" href="${D.links.whatsapp}" target="_blank" rel="noopener">${ICON.wa} اطلب على واتساب</a>
        <a class="btn ghost" href="${D.links.products}" target="_blank" rel="noopener">${ICON.ext} صفحة المنتجات</a>
      </div>
      <p class="footnote">الدفع فودافون كاش فقط. مفيش دفع أونلاين جوه التطبيق.</p>
    </div>
    </div>`;
  }

  /* ---------- support ---------- */
  function screenSupport() {
    const L = D.socials;
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title">
      <h1>ادعم صوت وصورة</h1>
      <p>لو حابب تدعم القناة، ده اختياري خالص — وكل المحتوى مجاني.</p>
    </div>
    <div class="wrap" style="margin-top:16px">
      <div class="support-hero">
        <span class="sh-icon">${ICON.heart}</span>
        <div>
          <h2>دعم اختياري</h2>
          <p>الدعم بيساعد إن الدروس تفضل مجانية وتنزل كل يوم.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>فودافون كاش</h2></div>
        <p class="card-sub">لو عايز تدعم بمبلغ، حوّله على الرقم ده.</p>
        <div class="paybox">
          <div>
            <div class="plabel">فودافون كاش</div>
            <div class="pnum">${D.pay.number}</div>
          </div>
          <button class="copy" data-copy="${D.pay.number}">${ICON.copy} كوبي</button>
        </div>
        <p class="tiny">الدعم مش شرط لأي حاجة في التطبيق، ومفيش أي ميزة مدفوعة.</p>
      </div>

      <div class="card">
        <div class="card-head"><h2>تابع القناة</h2></div>
        <p class="card-sub">المتابعة والاشتراك ببلاش وبتفرق جداً.</p>
        <div class="follow">
          <a class="fbtn yt" href="${L.youtube}" target="_blank" rel="noopener">${ICON.yt}<span>اشترك في يوتيوب</span></a>
          <a class="fbtn tk" href="${L.tiktok}" target="_blank" rel="noopener">${ICON.tiktok}<span>تيك توك</span></a>
          <a class="fbtn ig" href="${L.instagram}" target="_blank" rel="noopener">${ICON.insta}<span>إنستجرام</span></a>
          <button class="fbtn share" data-share="1">${ICON.share}<span>شارك التطبيق</span></button>
        </div>
      </div>
      <p class="footnote">شكراً إنك هنا<br>صوت وصورة — ${D.brand.tagline}</p>
    </div>
    </div>`;
  }

  /* ---------- sheets ---------- */
  function openVideo(id) {
    const l = findLesson(id);
    if (l) { location.hash = '#/lesson/' + id; return; }
    const s = D.shorts.find(x => x.id === id);
    if (!s) return;
    sheet.innerHTML = `
      <div class="sheet-head"><span class="grab"></span><button class="close" data-close="1" aria-label="إغلاق">${ICON.close}</button></div>
      <div class="frame v916" data-play="${s.id}">
        <img class="poster" src="${sThumb(s.id)}" alt="">
        <span class="bigplay">${ICON.playBig}</span>
      </div>
      <div class="kicker">شورت</div>
      <h3>${s.title}</h3>
      <p class="lead">شورت من قناة صوت وصورة — مشكلة واحدة وحل واحد.</p>
      <div class="srow">
        <a class="btn ghost" href="https://youtu.be/${s.id}" target="_blank" rel="noopener">${ICON.ext} افتح في يوتيوب</a>
        <button class="btn" data-close="1">تمام</button>
      </div>`;
    show();
  }

  function openBuy(pid) {
    const p = D.products.find(x => x.id === pid);
    if (!p) return;
    sheet.innerHTML = `
      <div class="sheet-head"><span class="grab"></span><button class="close" data-close="1" aria-label="إغلاق">${ICON.close}</button></div>
      <div class="kicker">اطلب ${p.name}</div>
      <h3>${p.name} — ${p.price} ج.م</h3>
      <p class="lead">${p.sub}</p>
      <div class="step" style="margin-top:14px"><span class="num">1</span><p>حوّل ${p.price} ج.م على فودافون كاش: <b dir="ltr" style="display:inline-block">${D.pay.number}</b></p></div>
      <div class="step"><span class="num">2</span><p>ابعت صورة التحويل على واتساب وقول: عايز ${p.name}.</p></div>
      <div class="step"><span class="num">3</span><p>الملف يوصلك بعد تأكيد التحويل.</p></div>
      <div class="srow">
        <a class="btn" href="${D.links.whatsapp}" target="_blank" rel="noopener">${ICON.wa} واتساب</a>
        <button class="btn ghost" data-copy="${D.pay.number}">${ICON.copy} كوبي الرقم</button>
      </div>`;
    show();
  }

  function show() { sheetWrap.hidden = false; document.body.style.overflow = 'hidden'; }
  function hide() { sheetWrap.hidden = true; sheet.innerHTML = ''; document.body.style.overflow = ''; }

  /* ---------- router ---------- */
  const RANK = { '': 0, home: 0, lessons: 1, topic: 1, shorts: 1, store: 1, support: 1, settings: 1, plan: 1, lesson: 2 };
  let prevRank = 0;

  /* انتقال ناعم: الشاشة الجديدة بس هي اللي بتتحرك — مفيش تكدس ولا تصغير للشاشة اللي وراها */
  let navTimer = null;
  function animateNav(push, pop) {
    app.classList.remove('nav-push', 'nav-pop', 'nav-fade');
    if (navTimer) { clearTimeout(navTimer); navTimer = null; }
    if (!push && !pop && !app.innerHTML) return;
    void app.offsetWidth;                       /* restart the animation on the fresh DOM */
    const cls = push ? 'nav-push' : (pop ? 'nav-pop' : 'nav-fade');
    app.classList.add(cls);
    navTimer = setTimeout(function () {
      app.classList.remove(cls);
      navTimer = null;
    }, push ? 320 : (pop ? 280 : 220));
  }

  function route() {
    const hash = location.hash || '#/';
    const parts = hash.split('/');
    const path = parts[1] || '';
    const arg = parts[2];
    hide();
    document.body.dataset.route = path || 'home';
    const LR = (window.LAYOUT_RENDER || {})[LAYOUT];
    if (LR) {
      document.body.classList.remove('nav-back');
      if (path === '' || path === 'home') { app.innerHTML = screenAccount(); tabs('home'); window.scrollTo(0,0); return; }
      else if (path === 'lessons' || path === 'topic') app.innerHTML = LR.lessons(arg);
      else if (path === 'shorts') app.innerHTML = LR.shorts();
      else if (path === 'lesson') { app.innerHTML = screenLesson(arg); tabs('lessons'); window.scrollTo(0,0); return; }
      else if (path === 'store') { app.innerHTML = screenStore(); tabs('store'); window.scrollTo(0,0); return; }
      else if (path === 'support') { app.innerHTML = screenSupport(); tabs('support'); window.scrollTo(0,0); return; }
      else app.innerHTML = LR.home();
      tabs(path === 'shorts' ? 'shorts' : (path === 'lessons' || path === 'topic') ? 'lessons' : 'home');
      window.scrollTo(0, 0);
      setTimeout(scrollReveal, 30);
      return;
    }
    const rank = RANK[path] === undefined ? 1 : RANK[path];
    const isPush = rank > prevRank;
    const isPop = rank < prevRank;
    document.body.classList.toggle('nav-back', isPop);
    prevRank = rank;
    /* كل شاشة تاب بتبقى لوحة دائمة في الـDOM — التبديل بينها مش بيعيد بناء أي حاجة */
    if (path === 'lesson') {
      detail.innerHTML = screenLesson(arg);
      swapTo(detail);
      tabs('lessons');
    } else if (path === 'topic') {
      showPane('topic/' + (arg || ''), paneFor('topic/' + (arg || ''), () => screenLessons(arg)));
      tabs('lessons');
    } else if (path === 'lessons') {
      showPane('lessons', paneFor('lessons', () => screenLessons('all')));
      tabs('lessons');
    } else if (path === 'shorts') {
      showPane('shorts', paneFor('shorts', () => screenShorts()));
      tabs('shorts');
    } else if (path === 'store') {
      showPane('store', paneFor('store', () => screenStore()));
      tabs('store');
    } else if (path === 'support') {
      showPane('support', paneFor('support', () => screenSupport()));
      tabs('support');
    } else if (path === 'settings') {
      showPane('settings', paneFor('settings', () => screenSettings()));
      tabs('gear');
    } else if (path === 'plan') {
      showPane('plan', paneFor('plan', () => screenPlan()));
      tabs('plan');
    } else {
      showPane('home', paneFor('home', () => screenAccount()));
      tabs('home');
    }
    window.scrollTo(0, 0);
    /* الحركة بقت cross-fade بين اللوحات — مفيش تحريك للمكان */
    /* scrollReveal اتشال: الستاجر متعطّل في التصميم النهائي، وكان بيعمل layout sync كل تنقل */
  }


  /* ---------- local overrides (التعديل بقى من الشيت بس) ---------- */
  const own = () => (S.own = Object.assign({ sheetUrl: '', contentUrl: '' }, S.own || {}));

  function applyEdits() {
    const o = own();
    Object.keys(o.sum || {}).forEach(id => { const l = findLesson(id); if (l) l.summary = o.sum[id]; });
    ['drills','quiz'].forEach(k => {
      Object.keys(o[k] || {}).forEach(id => {
        if (!X[id]) X[id] = { drills: [], quiz: [] };
        X[id][k] = JSON.parse(JSON.stringify(o[k][id]));
      });
    });
  }


  /* ---------- المحتوى أونلاين (شيت جوجل) + كاش ---------- */
  const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1apZx9FinDDd4l02InRwF7w_vjaZUckNb5xAh5Zgk_M0/gviz/tq?tqx=out:csv';
  const CONTENT_KEY = 'sws.content.v1';
  const NEW_TOPIC = 'new';
  let contentNote = '';
  let feedNote = '';

  function sheetBaseFromUrl(v) {
    const raw = String(v || '').trim();
    if (!raw) return '';
    const m = raw.match(/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/);
    if (m) return 'https://docs.google.com/spreadsheets/d/' + m[1] + '/gviz/tq?tqx=out:csv';
    return raw;
  }
  const sheetUrl = () => sheetBaseFromUrl((S.own && S.own.sheetUrl) || SHEET_URL || '');

  const contentCache = () => { try { return JSON.parse(localStorage.getItem(CONTENT_KEY) || 'null'); } catch (e) { return null; } };
  const saveContentCache = (data) => { try { localStorage.setItem(CONTENT_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {} };

  let lastContentHash = '';
  function contentHash(d) {
    try {
      const str = JSON.stringify(d);
      let h = 0;
      for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
      return h + ':' + str.length;
    } catch (e) { return 'x:' + Date.now(); }
  }

  function applyContent(data) {
    if (!data || !Array.isArray(data.topics) || !data.topics.length) return false;
    ['brand', 'channel', 'pay', 'links', 'socials'].forEach(k => { if (data[k]) Object.assign(D[k], data[k]); });
    if (Array.isArray(data.products) && data.products.length) D.products = data.products;
    if (Array.isArray(data.shorts) && data.shorts.length) D.shorts = data.shorts.slice();
    D.topics = data.topics.map(t => ({
      id: t.id, title: t.title || '', desc: t.desc || '', icon: t.icon || 'mic',
      lessons: (t.lessons || []).map(l => {
        const id = l.id;
        if (!id) return null;
        const cur = X[id] || (X[id] = { drills: [], quiz: [] });
        if (Array.isArray(l.drills) && l.drills.length) cur.drills = l.drills.map((d, i) => ({ id: d.id || ('d' + (i + 1)), text: d.text || '' }));
        if (Array.isArray(l.quiz) && l.quiz.length) cur.quiz = l.quiz.map(q => ({ q: q.q || '', options: (q.options || []).slice(), a: q.a || 0, why: q.why || '' }));
        return { id: id, title: l.title || '', summary: l.summary || '', dur: l.dur || '' };
      }).filter(Boolean)
    })).filter(t => t.lessons.length);
    return true;
  }

  /* ---------- الشبكة: native bridge أولًا، بعدين fetch مباشر، بعدين بروكسي ---------- */
  const netWait = {};
  window.__netResult = function (url, text) { const r = netWait[url]; if (r) { delete netWait[url]; r(text || null); } };
  function nativeGet(url) {
    return new Promise(res => {
      if (!(window.AndroidNet && typeof window.AndroidNet.get === 'function')) return res(null);
      netWait[url] = res;
      try { window.AndroidNet.get(url); } catch (e) { delete netWait[url]; return res(null); }
      setTimeout(() => { if (netWait[url]) { delete netWait[url]; res(null); } }, 15000);
    });
  }
  async function fetchText(url) {
    const nat = await nativeGet(url);
    if (nat) return nat;
    const tries = [url,
      'https://api.allorigins.win/raw?url=' + encodeURIComponent(url),
      'https://corsproxy.io/?' + encodeURIComponent(url)];
    for (const u of tries) {
      try {
        const r = await fetch(u, { cache: 'no-store' });
        if (!r.ok) continue;
        const t = await r.text();
        if (t && t.length > 20) return t;
      } catch (e) {}
    }
    return null;
  }

  function parseCSV(txt) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(v => String(v).trim() !== ''));
  }
  function rowsToObjects(rows) {
    if (!rows.length) return [];
    const head = rows[0].map(h => String(h).trim().toLowerCase());
    return rows.slice(1).map(r => { const o = {}; head.forEach((h, i) => o[h] = String(r[i] === undefined ? '' : r[i]).trim()); return o; });
  }
  const sheetEndpoint = (base, name) => base.indexOf('{sheet}') >= 0 ? base.replace('{sheet}', name) : (base + '&sheet=' + name);
  async function fetchSheet(base, name) {
    const txt = await fetchText(sheetEndpoint(base, name));
    return txt ? rowsToObjects(parseCSV(txt)) : [];
  }

  async function loadSheets() {
    const base = sheetUrl();
    if (!base) return false;
    const [tRows, lRows, qRows, dRows] = await Promise.all([
      fetchSheet(base, 'topics'), fetchSheet(base, 'lessons'),
      fetchSheet(base, 'quiz'), fetchSheet(base, 'drills')
    ]);
    if (!lRows.length) return false;
    const topics = [], byId = {};
    tRows.forEach(r => {
      if (!r.id) return;
      const t = { id: r.id, title: r.title || '', desc: r.desc || '', icon: r.icon || 'mic', lessons: [] };
      byId[r.id] = t; topics.push(t);
    });
    const lessonById = {};
    lRows.forEach(r => {
      if (!r.video) return;
      const t = byId[r.topic] || topics[0];
      if (!t) return;
      const l = { id: r.video, title: r.title || '', summary: r.summary || '', dur: r.dur || '', drills: [], quiz: [] };
      lessonById[r.video] = l; t.lessons.push(l);
    });
    dRows.forEach(r => { const l = lessonById[r.video]; if (l && r.text) l.drills.push({ id: 'd' + (l.drills.length + 1), text: r.text }); });
    qRows.forEach(r => {
      const l = lessonById[r.video]; if (!l || !r.q) return;
      const options = [r.opt1, r.opt2, r.opt3].filter(v => v && v.trim());
      if (options.length < 2) return;
      const a = Math.max(0, Math.min(options.length - 1, (parseInt(r.correct, 10) || 1) - 1));
      l.quiz.push({ q: r.q, options: options, a: a, why: r.why || '' });
    });
    const data = { topics: topics.filter(t => t.lessons.length), shorts: D.shorts, products: D.products,
      pay: D.pay, links: D.links, socials: D.socials, brand: D.brand, channel: D.channel };
    if (!data.topics.length) return false;
    const h = contentHash(data);
    const changed = h !== lastContentHash;
    applyContent(data);
    saveContentCache(data);
    contentNote = '';
    applyEdits();
    if (changed) { lastContentHash = h; bumpData(); }   /* نفس المحتوى = مفيش إعادة بناء للتابات */
    const st = feedStore();
    if (st.items && st.items.length) applyFeed(st.items);
    if (feedPathActive()) route();
    return true;
  }

  async function fetchContent() {
    const ok = await loadSheets();
    if (ok) return;
    const cached = contentCache();
    if (cached && cached.data) {
      const h = contentHash(cached.data);
      applyContent(cached.data);
      if (h !== lastContentHash) { lastContentHash = h; bumpData(); }
    }
    const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    contentNote = offline ? 'النت مش متاح — المحتوى المحفوظ على الجهاز شغال.' : '';
    if (offline && feedPathActive()) route();
  }

  /* ---------- فيديوهات القناة الجديدة (RSS) ---------- */
  const CHANNEL_ID = 'UCjx5xSnj94D3uCi95kQ8GDw';
  const FEED_URL = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID;
  const FEED_KEY = 'sws.feed.v1';

  const feedStore = () => { try { return JSON.parse(localStorage.getItem(FEED_KEY) || '{}'); } catch (e) { return {}; } };
  const saveFeedStore = (o) => { try { localStorage.setItem(FEED_KEY, JSON.stringify(o)); } catch (e) {} };

  function parseFeed(xml) {
    let doc;
    try { doc = new DOMParser().parseFromString(xml, 'text/xml'); } catch (e) { return []; }
    const out = [];
    Array.from(doc.getElementsByTagName('entry')).forEach(e => {
      const vid = e.getElementsByTagName('yt:videoId')[0];
      const ti = e.getElementsByTagName('title')[0];
      if (!vid) return;
      out.push({ id: vid.textContent.trim(), title: ti ? ti.textContent.trim() : '' });
    });
    return out;
  }

  const isShortThumb = (id) => new Promise((res) => {
    let done = false;
    const im = new Image();
    const fin = (v) => { if (!done) { done = true; res(v); } };
    im.onload = () => fin(true); im.onerror = () => fin(false);
    im.src = 'https://i.ytimg.com/vi/' + id + '/oar2.jpg';
    setTimeout(() => fin(false), 5000);
  });

  async function applyFeed(items) {
    if (!items || !items.length) return false;
    const store = feedStore();
    const types = store.types || {};
    let changed = false;
    for (const it of items) {
      if (findLesson(it.id) || D.shorts.some(x => x.id === it.id)) continue;
      if (types[it.id] === undefined) types[it.id] = (await isShortThumb(it.id)) ? 1 : 0;
      if (types[it.id]) {
        D.shorts.unshift({ id: it.id, title: it.title, fresh: true });
      } else {
        let t = D.topics.find(x => x.id === NEW_TOPIC);
        if (!t) { t = { id: NEW_TOPIC, icon: 'mic', title: 'جديد على القناة', desc: 'آخر اللي نزل على القناة', lessons: [] }; D.topics.unshift(t); }
        t.lessons.unshift({ id: it.id, title: it.title, summary: '', dur: '' });
      }
      changed = true;
    }
    saveFeedStore({ ts: Date.now(), items: items, types: types });
    if (changed) bumpData();
    return changed;
  }

  function feedPathActive() {
    const p = (location.hash.replace(/^#\/?/, '').split('/')[0] || 'home');
    return ['home', 'lessons', 'topic', 'shorts'].indexOf(p) >= 0;
  }
  async function takeFeed(items) {
    const changed = await applyFeed(items);
    if (changed && feedPathActive()) route();
    return changed;
  }
  function feedFailed() {
    const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    feedNote = offline ? 'النت مش متاح — بتشوف آخر حاجة محفوظة.' : '';
    if (offline && feedPathActive()) route();
  }
  async function fetchFeed() {
    const txt = await fetchText(FEED_URL);
    if (txt && txt.indexOf('<entry') >= 0) { await takeFeed(parseFeed(txt)); return; }
    feedFailed();
  }
  function initFeed() {
    const st = feedStore();
    if (st.items && st.items.length) takeFeed(st.items);
    fetchFeed();
  }
  window.__feedNative = function (xml) {
    try { const items = parseFeed(xml || ''); if (items.length) takeFeed(items); else feedFailed(); } catch (e) {}
  };



  /* ---------- الدخول بجوجل ---------- */
  /* Google Cloud project "sout-wa-soura" — Android OAuth client for package com.soutwasoura.app.
     The AccountManager flow identifies the app by package + signing certificate, so this ID is not sent
     at runtime; it is kept here for the Credential Manager / server-client migration path. */
  const GOOGLE_ANDROID_CLIENT = '241269385781-e6913013c9pmjts76qjvlmt7mrld7k5g.apps.googleusercontent.com';
  /* Desktop-app OAuth client (loopback + PKCE) — بيتحط هنا أول ما يوصل من جوجل كلاود */
  const APP_VER = 'v9';
  const GOOGLE_CLIENT_ID = '241269385781-rs7395k7kbso2acn8vm5fcgoptcvs6i6.apps.googleusercontent.com';
  const GLOGO = '<svg class="glogo" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.2-.4-4.6H24v9.1h12.4c-.5 2.9-2.2 5.4-4.6 7l7.6 5.9c4.4-4.1 6.7-10.1 6.7-17.4z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.5-2 15.4-5.6l-7.6-5.9c-2.1 1.4-4.8 2.3-7.8 2.3-6.4 0-11.7-3.7-13.6-8.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

  function finishGoogle(g) {
    if (!g || !(g.email || g.gid)) { toast('مش عارف أقرا حسابك — جرب تاني'); return; }
    const prev = user || {};
    const nm = (g.name || '').trim() || (g.email || '').split('@')[0] || 'صاحب الحساب';
    user = {
      name: nm,
      email: g.email || '',
      picture: g.picture || '',
      gid: g.gid || g.email,
      since: prev.since || new Date().getFullYear(),
      bought: prev.bought || []
    };
    saveUser();
    reloadProgress();
    toast('أهلاً ' + nm);
    route();
  }

  function authLog(msg) {
    window.__authLog = msg || '';
    const el = document.getElementById('auth-log');
    if (el) el.textContent = window.__authLog;
    const b = document.querySelector('[data-google]');
    if (b) { b.disabled = false; const sp = b.querySelector('span'); if (sp) sp.textContent = 'الدخول بجوجل'; }
  }

  /* ===== المساعد: كل الردود من Apps Script (مفيش أي سر هنا) ===== */
  const AI_URL = 'https://script.google.com/macros/s/AKfycbyG9vPC-wIQke3bgA2IIt814zMTA7018SCEjJdrFwknUxZa_hcAtTXqXXJCuRvmeDiV/exec';
  function aiDevice() {
    let d = '';
    try { d = localStorage.getItem('sws.device') || ''; } catch (e) {}
    if (!d) {
      d = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { localStorage.setItem('sws.device', d); } catch (e) {}
    }
    return d;
  }
  function aiToken() {
    if (window.__gtoken) return window.__gtoken;
    try { return localStorage.getItem('sws.gtok') || ''; } catch (e) { return ''; }
  }
  function aiSystem() {
    return 'انت مساعد ذكي جوه تطبيق عربي اسمه «صوت وصورة» (دروس إعلام وتصوير وصوت). '
      + 'جاوب على أي سؤال عام: كتابة، حساب، أفكار، تنظيم وقت، تصوير، صوت، أو أي حاجة تانية — باختصار ووضوح وبالعامية المصرية الخفيفة. '
      + 'لو فيه درس في القناة يخص السؤال، قول إن فيه درس واذكر عنوانه. متكتبش أي محتوى غير لائق.';
  }
  function aiLessonContext() {
    try {
      const m = /^#\/lesson\/(.+)$/.exec(location.hash || '');
      if (!m) return '';
      const L = (window.__APP && window.__APP.findLesson) ? window.__APP.findLesson(decodeURIComponent(m[1])) : null;
      if (!L) return '';
      return 'الدرس المفتوح دلوقتي: ' + L.title + ' — id: ' + L.id + ' — ' + String(L.summary || '').slice(0, 300);
    } catch (e) { return ''; }
  }

  window.__googleResult = function (ok, payload) {
    let d = {};
    try { d = JSON.parse(payload || '{}'); } catch (e) { d = {}; }
    if (!ok) {
      const er = d.error || 'failed';
      const det = String(d.detail || '').toLowerCase();
      let msg;
      if (er === 'cancelled') msg = 'اتلغى الدخول';
      else if (er === 'noconfig') msg = 'تسجيل الدخول بجوجل لسه مش متظبط — جرب تاني بعد التحديث';
      else if (er === 'access_denied') msg = 'اتلغى الدخول';
      else if (det.indexOf('accessblocked') >= 0 || det.indexOf('access blocked') >= 0
               || det.indexOf('admin_policy') >= 0)
        msg = 'الحساب ده مش مسموح في مشروع جوجل — لازم يتضاف في Test users';
      else if (det.indexOf('redirect_uri_mismatch') >= 0) msg = 'إعداد جوجل مش مظبوط — كلّم الدعم';
      else if (det.indexOf('network') >= 0 || det.indexOf('unknownhost') >= 0) msg = 'النت وقع — جرب تاني';
      else if (er === 'userinfo') msg = 'دخل جوجل نجح بس قراءة بيانات الحساب فشلت — جرب تاني';
      else if (er === 'failed') msg = 'حصل خطأ داخلي في الدخول — جرب تاني';
      else msg = 'مش عارف أدخل بجوجل دلوقتي — جرب تاني';
      if (det) { try { console.warn('google sign-in:', d.detail); } catch (e) {} }
      authLog('كود الخطأ: ' + er + (d.detail ? ' — ' + String(d.detail).slice(0, 700) : ''));
      toast(msg);
      return;
    }
    let u = {};
    try { u = JSON.parse(d.userinfo || '{}'); } catch (e) { u = {}; }
    window.__authLog = '';
    try {
      window.__gtoken = d.token || '';
      if (d.token) localStorage.setItem('sws.gtok', d.token);
      if (d.refresh) localStorage.setItem('sws.grefresh', d.refresh);
    } catch (e) {}
    finishGoogle({ gid: u.sub, email: u.email, name: u.name, picture: u.picture });
  };

  window.__netAuthResult = function (url, body) {
    let p = {};
    try { p = JSON.parse(body || '{}'); } catch (e) { p = {}; }
    const pend = window.__googlePending || {};
    finishGoogle({
      gid: p.sub || pend.email,
      email: p.email || pend.email,
      name: p.name,
      picture: p.picture
    });
  };

  /* ---------- حساب المستخدم (محلي على الجهاز) ---------- */
  const USER_KEY = 'sws.user.v1';
  let user = (function () {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') || null; } catch (e) { return null; }
  })();
  const saveUser = () => { try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) {} bumpData(); };
  const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('');

  function screenAccount() {
    const done = doneCount(), total = totalLessons();
    if (!user) {
      return `
      <div class="screen">
      ${topbar()}
      <div class="wrap" style="margin-top:18px">
        <div class="card acc-login">
          <div class="acc-badge">${ICON.user}</div>
          <h2>ادخل على حسابك</h2>
          <p class="card-sub">سجّل بجوجل عشان اسمك وصورتك يظهروا، وتقدمك ومشترياتك يتحفظوا على حسابك.</p>
          <button class="btn gbtn" data-google>${GLOGO}<span>الدخول بجوجل</span></button>
          <p class="auth-log" id="auth-log">${window.__authLog ? window.__authLog : ''}</p>
          <div class="acc-or"><span>أو</span></div>
          <input class="field" id="acc-name" placeholder="اسمك" autocomplete="off">
          <button class="btn ghost" data-login>ابدأ من غير حساب</button>
          <p class="footnote">الدخول بجوجل بيعرّف التطبيق عليك بس — مفيش سيرفر، والتقدم متحفظ على جهازك.</p>
          <p class="appver" style="text-align:center;font-size:11px;letter-spacing:.4px;opacity:.55;margin:10px 0 0">الإصدار ${APP_VER}</p>
        </div>
      </div>
      </div>`;
    }
    return `
    <div class="screen">
    ${topbar()}
    <div class="wrap" style="margin-top:14px">
      <div class="acc-head">
        <div class="acc-av">${user.picture ? `<img src="${user.picture}" alt="" referrerpolicy="no-referrer" data-ini="${(initials(user.name) || '؟').replace(/["'\\<>]/g,'').slice(0,2)}" onerror="__avFail(this)">` : (initials(user.name) || ICON.user)}</div>
        <div class="acc-id">
          <h1>${user.name}</h1>
          <p>${user.email ? user.email : 'معانا من ' + ar(user.since || '')}</p>
          <span class="acc-chip">معانا من ${ar(user.since || '2026')}</span>
        </div>
        <button class="acc-out" data-logout>خروج</button>
      </div>

      <div class="acc-stats">
        <div class="stat"><b>${ar(done)}</b><span>درس خلصته</span></div>
        <div class="stat"><b>${ar(total - done)}</b><span>فاضل</span></div>
        <div class="stat"><b>${ar(Object.keys(S.opens || {}).length)}</b><span>درس فتحته</span></div>
      </div>

      <div class="card">
        <div class="card-head"><h2>تقدمك</h2><span class="card-n">${ar(done)} من ${ar(total)}</span></div>
        ${progressBar(done, total)}
        <p class="card-sub" style="margin-top:10px">${done ? (done === total ? 'خلّصت كل الدروس' : 'فاضل ' + pl(total - done)) : 'لسه مبدأناش — ابدأ من أول درس'}</p>
        <a class="btn ghost" href="#/plan">افتح خطة يومك</a>
      </div>

      <div class="card">
        <div class="card-head"><h2>مشترياتي</h2></div>
        <p class="card-sub">الشراء بيتم بفودافون كاش وبيتأكد على واتساب.</p>
        ${(user.bought && user.bought.length) ? user.bought.map(id => {
          const pr = D.products.find(p => p.id === id) || { name: id };
          return `<div class="acc-buy">${ICON.check} ${pr.name}</div>`;
        }).join('') : '<p class="acc-empty">لسه مفيش مشتريات.</p>'}
        <a class="btn ghost" href="#/store">روح المتجر</a>
      </div>

      <div class="card">
        <div class="card-head"><h2>حسابي</h2></div>
        ${user.gid
          ? `<p class="card-sub">الاسم والصورة جايين من حساب جوجل اللي سجلت بيه.</p>
             <button class="btn ghost" data-logout>الخروج من حساب جوجل</button>`
          : `<input class="field" id="acc-name2" value="${user.name}" placeholder="اسمك">
             <button class="btn ghost" data-savename>حفظ الاسم</button>`}
      </div>
      <p class="footnote">بياناتك على جهازك بس — مفيش سيرفر ولا كلمة سر.</p>
    </div>
    </div>`;
  }

  /* ---------- خطة يومك ---------- */
  function screenPlan() {
    const all = allLessons();
    const today = new Date();
    const key = 'sws.plan.' + today.toISOString().slice(0, 10);
    let pl2 = {};
    try { pl2 = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { pl2 = {}; }
    const remaining = all.filter(l => !lessonDone(l.id));
    const picks = (remaining.length ? remaining : all).slice(0, 3);
    const doneToday = Object.keys(pl2).filter(k => pl2[k]).length;
    const streak = (function () {
      let n = 0;
      for (let i = 0; i < 60; i++) {
        const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
        let st = null;
        try { st = JSON.parse(localStorage.getItem('sws.plan.' + d) || 'null'); } catch (e) {}
        if (st && Object.keys(st).some(k => st[k])) n++; else if (i > 0) break;
      }
      return n;
    })();
    const dayName = ['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'][today.getDay()];
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title"><h1>خطط يومك</h1><p>${dayName} — 3 خطوات صغيرة النهاردة.</p></div>
    <div class="wrap" style="margin-top:14px">
      <div class="plan-top">
        <div class="plan-ring" style="--p:${Math.round(doneToday / 3 * 100)}"><b>${ar(doneToday)}/3</b></div>
        <div><b class="plan-streak">${ar(streak)} يوم متواصل</b><p>${doneToday === 3 ? 'خلصت خطة النهاردة 🎯' : 'فاضل ' + ar(3 - doneToday) + ' خطوة'}</p></div>
      </div>
      <div class="card">
        <div class="card-head"><h2>خطوات النهاردة</h2></div>
        <p class="card-sub">علّم على اللي خلصته — الخطة بتتحفظ بتاريخ اليوم.</p>
        ${picks.map((l, i) => `
          <div class="plan-step ${pl2[l.id] ? 'on' : ''}">
            <button class="plan-check" data-plan="${l.id}">${pl2[l.id] ? ICON.check : ''}</button>
            <a class="plan-t" href="#/lesson/${l.id}">
              <b>${l.title}</b><i>${l.topic.title}${l.dur ? ' · ' + dur(l.dur) : ''}</i>
            </a>
          </div>`).join('')}
      </div>
      <a class="btn ghost" href="#/lessons">كل الدروس</a>
      <p class="footnote">الخطة بتتغير كل يوم لوحدها حسب اللي فاضل عندك.</p>
    </div>
    </div>`;
  }

  /* ---------- الإعدادات ---------- */
  const PREFS_KEY = 'sws.prefs.v1';
  const prefs = (function () {
    try { return Object.assign({ mode: 'light', fs: 'md', notify: true, reduce: false, onboarded: false }, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); }
    catch (e) { return { mode: 'light', fs: 'md', notify: true, reduce: false, onboarded: false }; }
  })();
  const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} };

  function applyPrefs() {
    const html = document.documentElement;
    const dark = prefs.mode === 'dark' || (prefs.mode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    html.dataset.mode = dark ? 'dark' : 'light';
    html.dataset.fs = prefs.fs;
    html.dataset.reduce = prefs.reduce ? '1' : '0';
  }

  function screenSettings() {
    const seg = (name, opts) => `<div class="seg">${opts.map(o => `<button class="seg-btn ${prefs[name] === o.v ? 'on' : ''}" data-pref="${name}" data-val="${o.v}">${o.t}</button>`).join('')}</div>`;
    return `
    <div class="screen">
    ${topbar()}
    <div class="page-title"><h1>الإعدادات</h1><p>كل حاجة تخص حسابك والدعم في مكان واحد.</p></div>
    <div class="wrap" style="margin-top:14px">
      ${user ? `
      <a class="acc-head" href="#/" style="text-decoration:none;display:flex;align-items:center;gap:14px">
        <div class="acc-av">${user.picture ? `<img src="${user.picture}" alt="" referrerpolicy="no-referrer" data-ini="${(initials(user.name) || '؟').replace(/["'\\<>]/g,'').slice(0,2)}" onerror="__avFail(this)">` : (initials(user.name) || ICON.user)}</div>
        <div class="acc-id" style="flex:1">
          <h1>${user.name}</h1>
          <p>${user.email || 'حساب على الجهاز'}</p>
          <span class="acc-chip">معانا من ${ar(user.since || '2026')}</span>
        </div>
      </a>` : `
      <a class="card" href="#/" style="text-decoration:none;display:block;text-align:center">
        <b style="font-family:var(--font-head);font-size:16px">ادخل على حسابك</b>
        <p class="card-sub" style="margin:6px 0 0">عشان تقدمك ومشترياتك يتحفظوا</p>
      </a>`}
      <div class="card">
        <div class="card-head"><h2>المظهر</h2></div>
        <p class="card-sub">الوضع الليلي بيتطبق على كل الشاشات.</p>
        ${seg('mode', [{ v: 'light', t: 'نهاري' }, { v: 'dark', t: 'ليلي' }, { v: 'auto', t: 'حسب النظام' }])}
      </div>
      <div class="card">
        <div class="card-head"><h2>حجم الخط</h2></div>
        <p class="card-sub">لو الكلام صغير عليك أو كبير.</p>
        ${seg('fs', [{ v: 'sm', t: 'صغير' }, { v: 'md', t: 'عادي' }, { v: 'lg', t: 'كبير' }])}
      </div>
      <div class="card">
        <div class="card-head"><h2>تقليل الشفافية والحركة</h2></div>
        <p class="card-sub">الزجاج يبقى شبه مصمت والحركات تقف — أسرع على الموبايلات الضعيفة.</p>
        <div class="seg">
          <button class="seg-btn ${prefs.reduce ? 'on' : ''}" data-pref="reduce" data-val="on">مفتاح</button>
          <button class="seg-btn ${!prefs.reduce ? 'on' : ''}" data-pref="reduce" data-val="off">قفل</button>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>إشعارات الدروس الجديدة</h2></div>
        <p class="card-sub">نعلّم على تاب الدروس بنقطة ذهبية لما ينزل درس جديد على القناة.</p>
        <div class="seg">
          <button class="seg-btn ${prefs.notify ? 'on' : ''}" data-pref="notify" data-val="on">مفتاح</button>
          <button class="seg-btn ${!prefs.notify ? 'on' : ''}" data-pref="notify" data-val="off">قفل</button>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>التقدم</h2></div>
        <p class="card-sub">خلصت ${ar(doneCount())} من ${ar(totalLessons())} درس. مسح التقدم بيرجّع كل حاجة من الأول.</p>
        <button class="btn ghost" data-clear>امسح التقدم</button>
        <button class="btn ghost" data-replay>اعرض شاشة الترحيب تاني</button>
      </div>
      <div class="card">
        <div class="card-head"><h2>عن التطبيق</h2></div>
        <p class="card-sub">صوت وصورة — ${D.brand.tagline}. تطبيق يجمع دروس القناة مرتبة بالمواضيع، مع ملخص وأسئلة وتمارين لكل درس، ومكتبة شورتس. النسخة 1٫0</p>
        <a class="btn ghost" href="${D.channel.youtube}" target="_blank" rel="noopener">${ICON.yt} قناة صوت وصورة على يوتيوب</a>
      </div>
      <div class="card">
        <div class="card-head"><h2>تواصل ودعم</h2></div>
        <p class="card-sub">الدعم اختياري والمحتوى مجاني.</p>
        <a class="btn ghost" href="${D.links.whatsapp}" target="_blank" rel="noopener">${ICON.wa} واتساب</a>
        <div class="paybox">
          <div><div class="plabel">${D.pay.method}</div><div class="pnum">${D.pay.number}</div></div>
          <button class="copy" data-copy="${D.pay.number}">${ICON.copy} كوبي</button>
        </div>
      </div>
      <button class="btn gold" data-share>${ICON.share} شارك التطبيق</button>
      <p class="footnote">صوت وصورة — ${D.brand.tagline}</p>
    </div>
    </div>`;
  }

  /* ---------- شاشة الترحيب ---------- */
  const ONB = [
    { t: 'إيه هو صوت وصورة؟', d: 'دروس قصيرة وعملية في الإلقاء والتصوير والمونتاج — كل درس فكرة واحدة تنفّذها النهاردة.', art: 'mic' },
    { t: 'هتلاقي إيه جوه؟', d: 'دروس مرتبة بالمواضيع + ملخص وأسئلة وتمارين لكل درس + مكتبة شورتس.', art: 'grid' },
    { t: 'ابدأ من هنا', d: 'افتح أي درس، علّم على التمارين، وجاوب الأسئلة — والتقدم بيتحفظ لوحده.', art: 'play' }
  ];

  function onboardHTML(i) {
    const s = ONB[i];
    const art = s.art === 'mic'
      ? `<svg viewBox="0 0 120 120" width="120" height="120" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="46" y="26" width="28" height="46" rx="14"/><path d="M34 58a26 26 0 0 0 52 0"/><path d="M60 84v14"/></svg>`
      : s.art === 'grid'
      ? `<svg viewBox="0 0 120 120" width="120" height="120" fill="none" stroke="currentColor" stroke-width="3"><rect x="18" y="20" width="38" height="34" rx="7"/><rect x="64" y="20" width="38" height="34" rx="7"/><rect x="18" y="62" width="38" height="34" rx="7"/><rect x="64" y="62" width="38" height="34" rx="7"/></svg>`
      : `<svg viewBox="0 0 120 120" width="120" height="120" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><circle cx="60" cy="60" r="40"/><path d="M52 44l28 16-28 16z" fill="currentColor" stroke="none"/></svg>`;
    return `<div class="onb">
      <div class="onb-art">${art}</div>
      <h2>${s.t}</h2>
      <p>${s.d}</p>
      <div class="onb-dots">${ONB.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="onb-btns">
        <button class="btn gold" data-onbnext>${i === ONB.length - 1 ? 'يلا نبدأ' : 'التالي'}</button>
        <button class="btn ghost" data-onbskip>تخطي</button>
      </div>
    </div>`;
  }

  let onbIndex = 0;
  function showOnboarding(reset) {
    /* بقى تور تفاعلي على الشاشات الحقيقية بدل الفيديو */
    if (window.__tourStart) window.__tourStart();
  }
  function closeOnboarding() {
    const el = document.getElementById('onb');
    if (el) el.remove();
    if (window.__tourStop) window.__tourStop();
    prefs.onboarded = true; savePrefs();
  }

  /* ---------- scroll reveal ---------- */
  let revealIO = null;
  function scrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (!revealIO) {
      revealIO = new IntersectionObserver((es) => {
        es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
      }, { threshold: 0.06, rootMargin: '0px 0px -4% 0px' });
    }
    const scope = (app.querySelector('.tabpane.on') || document.body);
    Array.from(scope.querySelectorAll('.stagger > *')).forEach(el => {
      if (el.offsetParent === null) return;      /* جوه تاب مخفي — منلمسوش */
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight - 24) {
        el.classList.add('pending');
        el.style.animation = 'none';
        revealIO.observe(el);
      }
    });
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) { location.hash = chip.dataset.topic === 'all' ? '#/lessons' : '#/topic/' + chip.dataset.topic; return; }

    const w = e.target.closest('[data-watch]');
    if (w) { e.preventDefault(); openVideo(w.dataset.watch); return; }

    const fr = e.target.closest('[data-play]');
    if (fr) {
      const vid = fr.dataset.play;
      const org = (location.protocol === 'https:') ? '&origin=' + encodeURIComponent(location.origin) : '';
      const openYT = () => { window.location.href = 'https://youtu.be/' + vid; };
      fr.innerHTML = `<iframe id="ytf" src="https://www.youtube.com/embed/${vid}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1${org}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      let alive = false, failed = false;
      const onMsg = (ev) => {
        const fromYT = /youtube\.com$/.test(ev.origin || '') || /youtube-nocookie\.com$/.test(ev.origin || '');
        if (!fromYT) return;
        let raw = '';
        try { raw = typeof ev.data === 'string' ? ev.data : JSON.stringify(ev.data); } catch (e) { return; }
        if (/playerError|"onError"|onError/.test(raw)) { if (!failed) { failed = true; cleanup(); openYT(); } return; }
        if (/onReady|infoDelivery|onStateChange|initialDelivery/.test(raw)) alive = true;
      };
      const t = setTimeout(() => {
        if (alive || failed) return;
        const box = fr.parentNode.querySelector('.yt-fallback');
        if (box) { box.classList.add('loud'); box.textContent = 'الفيديو مش بيفتح جوه التطبيق — اضغط هنا وشغّله على يوتيوب'; }
      }, 10000);
      const cleanup = () => { window.removeEventListener('message', onMsg); clearTimeout(t); };
      window.addEventListener('message', onMsg);
      return;
    }

    const dr = e.target.closest('[data-drill]');
    if (dr) {
      const card = dr.closest('.drills');
      const id = (location.hash.split('/')[2] || '');
      const did = dr.dataset.drill;
      const list = S.drills[id] || [];
      const idx = list.indexOf(did);
      if (idx >= 0) list.splice(idx, 1); else list.push(did);
      S.drills[id] = list; persist();
      const on = idx < 0;
      dr.classList.toggle('on', on);
      dr.querySelector('.box').innerHTML = on ? ICON.check : '';
      const x = X[id];
      if (x) card.querySelector('.card-n').textContent = ar(list.length) + ' من ' + ar(x.drills.length);
      if (on && x && list.length === x.drills.length) {
        if (checkComplete(id)) { confetti(true); }
      }
      return;
    }

    const ans = e.target.closest('[data-ans]');
    if (ans) {
      const id = (location.hash.split('/')[2] || '');
      const [qi, oi] = ans.dataset.ans.split(':').map(Number);
      const st = quizState(id);
      if (st.answers[qi] !== null && st.answers[qi] !== undefined) return;
      st.answers[qi] = oi; S.quiz[id] = st; persist();
      const correct = X[id] && X[id].quiz[qi].a === oi;
      if (correct && navigator.vibrate && !reducedMotion()) { try { navigator.vibrate(20); } catch (err) {} }
      route();
      if (correct) confetti(false);
      const idAfter = id;
      setTimeout(() => {
        if (checkComplete(idAfter)) { confetti(true); route(); }
      }, 250);
      return;
    }

    const retry = e.target.closest('[data-retry]');
    if (retry) {
      const id = retry.dataset.retry;
      S.quiz[id] = { answers: [] }; S.done[id] = false; persist(); route();
      return;
    }

    const buy = e.target.closest('[data-buy]');
    if (buy) { openBuy(buy.dataset.buy); return; }

    const cp = e.target.closest('[data-copy]');
    if (cp) {
      const v = cp.dataset.copy;
      const done = () => toast('اتكوبي: ' + v);
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done).catch(() => toast('مش عارف أنسخ — اكتبه بإيدك'));
      else toast('مش عارف أنسخ — اكتبه بإيدك');
      return;
    }

    const sh = e.target.closest('[data-share]');
    if (sh) {
      const url = location.origin + location.pathname;
      if (navigator.share) navigator.share({ title: 'صوت وصورة', text: 'تطبيق صوت وصورة — من المايك للكاميرا', url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('اتكوبي لينك التطبيق'));
      return;
    }


    const gb = e.target.closest('[data-google]');
    if (gb) {
      if (!window.AndroidGoogle || !AndroidGoogle.signIn) { toast('الدخول بجوجل شغال في نسخة الأندرويد'); return; }
      gb.disabled = true;
      const sp = gb.querySelector('span');
      if (sp) sp.textContent = 'بنوصلك بحسابك…';
      authLog('');
      try { AndroidGoogle.signIn(GOOGLE_CLIENT_ID); }
      catch (err) { authLog('كود الخطأ: local — ' + err); toast('حصلت مشكلة — جرب تاني'); }
      return;
    }
    if (e.target.closest('[data-login]')) {
      const el = document.getElementById('acc-name');
      const n = ((el && el.value) || '').trim();
      if (!n) { toast('اكتب اسمك الأول'); return; }
      user = { name: n, since: new Date().getFullYear(), bought: [] };
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      reloadProgress();
      toast('أهلاً ' + n); route(); return;
    }
    if (e.target.closest('[data-logout]')) {
      try { if (window.AndroidGoogle && AndroidGoogle.signOut) AndroidGoogle.signOut(); } catch (err) {}
      localStorage.removeItem(USER_KEY); user = null; reloadProgress(); toast('خرجت من حسابك'); route(); return;
    }
    if (e.target.closest('[data-savename]')) {
      const el = document.getElementById('acc-name2');
      const n = ((el && el.value) || '').trim();
      if (!n || !user) return;
      user.name = n; saveUser(); toast('الاسم اتحفظ'); route(); return;
    }
    const pstep = e.target.closest('[data-plan]');
    if (pstep) {
      const id = pstep.dataset.plan;
      const k = 'sws.plan.' + new Date().toISOString().slice(0, 10);
      let st = {};
      try { st = JSON.parse(localStorage.getItem(k) || '{}'); } catch (err) { st = {}; }
      st[id] = !st[id];
      try { localStorage.setItem(k, JSON.stringify(st)); } catch (err) {}
      bumpData(); route(); return;
    }

    const pf = e.target.closest('[data-pref]');
    if (pf) {
      const k = pf.dataset.pref, v = pf.dataset.val;
      prefs[k] = (k === 'notify' || k === 'reduce') ? (v === 'on') : v;
      savePrefs(); applyPrefs();
      /* رد فعل فوري على الضغط: الزرار بيتعلّم قبل إعادة الرسم */
      try {
        const box = pf.parentNode;
        if (box && box.querySelectorAll) box.querySelectorAll('.seg-btn').forEach(function (b) { b.classList.remove('on'); });
        pf.classList.add('on');
      } catch (err) {}
      bumpData(); route(); return;
    }
    if (e.target.closest('[data-clear]')) {
      if (window.confirm('متأكد إنك عايز تمسح كل التقدم؟')) {
        S = { done: {}, drills: {}, quiz: {}, opens: {}, own: S.own }; persist();
        toast('التقدم اتمسح'); route();
      }
      return;
    }
    if (e.target.closest('[data-replay]')) { showOnboarding(true); return; }
    if (e.target.closest('[data-onbnext]')) {
      if (onbIndex < ONB.length - 1) { onbIndex++; document.getElementById('onb').innerHTML = onboardHTML(onbIndex); }
      else closeOnboarding();
      return;
    }
    if (e.target.closest('[data-onbskip]')) { closeOnboarding(); return; }

    if (e.target.closest('[data-close]')) { hide(); return; }
  });


  applyEdits();
  window.__APP = { D: D, X: X, ICON: ICON, ar: ar, thumb: thumb, sThumb: sThumb, pl: pl, dur: dur,
    doneCount: doneCount, totalLessons: totalLessons, lessonDone: lessonDone, progressBar: progressBar,
    allLessons: allLessons, findLesson: findLesson };

  /* ---------- تمرير: الهيدر يصغر والبقع تتحرك أبطأ من المحتوى ---------- */
  let scrollTick = false;
  window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      document.body.classList.toggle('scrolled', y > 48);
      document.body.style.setProperty('--blob-y', Math.min(24, Math.round(y / 3)));
      scrollTick = false;
    });
  }, { passive: true });

  /* ---------- المساعد الذكي: واجهة فقط (ردود وهمية للمراجعة) ---------- */
  function mountAssistant() {
    if (document.getElementById('ai-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'ai-fab';
    fab.className = 'ai-fab';
    fab.setAttribute('aria-label', 'المساعد');
    const SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3l1.8 4.6L18.4 9l-4.6 1.4L12 15l-1.8-4.6L5.6 9l4.6-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg>';
    fab.innerHTML = SPARK;
    document.body.appendChild(fab);

    const sheet = document.createElement('div');
    sheet.className = 'ai-sheet';
    sheet.id = 'ai-sheet';
    sheet.innerHTML = `
      <div class="ai-scrim" data-ai-close></div>
      <div class="ai-panel">
        <div class="ai-head">
          <span class="ai-dot">${SPARK}</span>
          <span><b>مساعد صوت وصورة</b><small>أي سؤال — ولو ليه درس في القناة هدلّك عليه</small></span>
          <button class="ai-x" data-ai-close aria-label="إغلاق">×</button>
        </div>
        <div class="ai-body" id="ai-body">
          <div class="ai-msg a"><div class="ai-bub">أهلاً${user && user.name ? ' يا ' + user.name.split(' ')[0] : ''} — اسألني أي حاجة: كتابة، حساب، أفكار، تنظيم وقت… أو أي حاجة في التصوير والصوت. ولو سؤالك ليه درس في القناة هحطلك زرار يفتحه.</div></div>
          <div class="ai-chips">
            <button class="ai-chip" data-ai-q="اكتبلي رسالة اعتذار قصيرة">اكتبلي رسالة اعتذار قصيرة</button>
            <button class="ai-chip" data-ai-q="إزاي أحسب نسبة الخصم؟">إزاي أحسب نسبة الخصم؟</button>
            <button class="ai-chip" data-ai-q="اقترحلي فكرة فيديو">اقترحلي فكرة فيديو</button>
            <button class="ai-chip" data-ai-q="إزاي أظبط الصوت؟">إزاي أظبط الصوت؟</button>
          </div>
        </div>
        <div class="ai-foot">
          <input class="ai-input" id="ai-input" placeholder="اكتب سؤالك…" autocomplete="off">
          <button class="ai-send" id="ai-send" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12L4 5l3 7-3 7z"/></svg></button>
        </div>
      </div>`;
    document.body.appendChild(sheet);

    const body = sheet.querySelector('#ai-body');
    const open = () => { sheet.classList.add('on'); };
    const close = () => { sheet.classList.remove('on'); };
    fab.addEventListener('click', open);
    sheet.querySelectorAll('[data-ai-close]').forEach(el => el.addEventListener('click', close));

    function bubble(text, mine) {
      const row = document.createElement('div');
      row.className = 'ai-msg ' + (mine ? 'u' : 'a');
      const b = document.createElement('div');
      b.className = 'ai-bub';
      b.textContent = text;
      row.appendChild(b);
      body.appendChild(row);
      body.scrollTop = body.scrollHeight;
      return b;
    }
    let aiHistory = [];
    function ask(q) {
      if (!q) return;
      bubble(q, true);
      const typing = document.createElement('div');
      typing.className = 'ai-msg a';
      typing.innerHTML = '<div class="ai-bub"><span class="ai-typing"><i></i><i></i><i></i></span></div>';
      body.appendChild(typing);
      body.scrollTop = body.scrollHeight;
      aiHistory.push({ role: 'user', content: String(q) });
      if (aiHistory.length > 10) aiHistory = aiHistory.slice(-10);

      const done = (txt, lesson) => {
        typing.remove();
        aiHistory.push({ role: 'assistant', content: txt });
        const b = bubble(txt, false);
        if (lesson && lesson.id) {
          const a = document.createElement('a');
          a.className = 'ai-lesson';
          a.href = '#/lesson/' + lesson.id;
          a.innerHTML = (ICON.play || '') + '<span>افتح الدرس: ' + (lesson.title || 'الدرس') + '</span>';
          a.addEventListener('click', close);
          b.appendChild(a);
        }
        body.scrollTop = body.scrollHeight;
      };
      const fail = (msg) => { typing.remove(); bubble(msg, false); };

      const token = aiToken();
      if (!token) { fail('سجّل دخول بحسابك الأول عشان المساعد يشتغل.'); return; }

      fetch(AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'chat',
          access_token: token,
          device: aiDevice(),
          messages: aiHistory,
          system: aiSystem(),
          lesson_context: aiLessonContext()
        })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || j.ok === false) {
          const er = (j && j.error) || 'error';
          if (er === 'unauthorized') { fail('انتهت صلاحية الدخول — اعمل دخول تاني من الإعدادات.'); return; }
          if (er === 'limit' || er === 'quota') { fail('وصلت الحد اليومي (' + (j.limit || 20) + ' رسالة). يرجع تاني بكرة.'); return; }
          fail('المساعد مش متاح دلوقتي — جرب تاني بعد شوية.');
          return;
        }
        done(String(j.text || '').trim() || 'مفيش رد', j.lesson || null);
      }).catch(function () {
        fail('مش قادر أوصل للمساعد — اتأكد من النت وجرب تاني.');
      });
    }
    sheet.querySelectorAll('[data-ai-q]').forEach(el => el.addEventListener('click', function () { ask(el.getAttribute('data-ai-q')); }));
    const input = sheet.querySelector('#ai-input');
    const send = () => { const v = input.value.trim(); if (!v) return; input.value = ''; ask(v); };
    sheet.querySelector('#ai-send').addEventListener('click', send);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
  }

  applyPrefs();          /* الوضع الليلي لازم يتطبق من أول لحظة، مش بس لما تغيّر الإعداد */
  window.addEventListener('hashchange', route);
  route();
  setTimeout(() => { initFeed(); fetchContent(); }, 250);
  /* بناء باقي التابات مقدماً (مرة واحدة، في الخلفية) عشان أول تبديل يبقى فوري */
  function prebuildPanes() {
    const jobs = [
      ['home', () => screenAccount()],
      ['lessons', () => screenLessons('all')],
      ['shorts', () => screenShorts()],
      ['plan', () => screenPlan()],
      ['store', () => screenStore()],
      ['settings', () => screenSettings()]
    ];
    let i = 0;
    const step = () => {
      if (i >= jobs.length) return;
      const job = jobs[i++];
      if (!panes[job[0]] || panes[job[0]].ver !== dataVer) {
        const wasOn = panes[job[0]] && panes[job[0]].el.classList.contains('on');
        const p = paneFor(job[0], job[1]);
        if (wasOn) p.el.classList.add('on');
      }
      setTimeout(step, 40);
    };
    setTimeout(step, 600);
  }
  prebuildPanes();
  mountAssistant();
  const SKIP_ONB = new URLSearchParams(location.search).get('skiponb') === '1';
  if (!prefs.onboarded && !SKIP_ONB) setTimeout(() => showOnboarding(true), 400);
  const q = new URLSearchParams(location.search);
  if (q.get('v')) openVideo(q.get('v'));
  if (q.get('buy')) openBuy(q.get('buy'));
})();

/* ================= تور تفاعلي على الشاشات الحقيقية (بدل فيديو التعليم) ================= */
(function () {
  var DONE_KEY = 'sws.tour.done.v1';
  var PREF_KEY = 'sws.prefs.v1';
  var STEPS = [
    { hash: '#/', label: 'حسابك', find: function () { return document.querySelector('.screen .acc-head') || document.querySelector('.screen .wrap > *'); },
      text: 'ده حسابك: اسمك وتقدمك ومشترياتك في مكان واحد.' },
    { hash: '#/lessons', tab: 'الدروس', label: 'الدروس',
      text: 'الدروس: كل درس بفيديو وملخص وأسئلة وتمارين.' },
    { hash: '#/shorts', tab: 'الشورتس', label: 'الشورتس',
      text: 'الشورتس: فيديو قصير لكل فكرة — مشكلة وحل في دقيقة.' },
    { hash: '#/plan', tab: 'خطط يومك', label: 'خطط يومك',
      text: 'خطط يومك: خطة جاهزة تفتحها كل يوم وتعلّم عليها.' },
    { hash: '#/store', tab: 'المتجر', label: 'المتجر',
      text: 'المتجر: باك القوالب ١٠ ج.م والكتاب ٢٥ ج.م — الدفع فودافون كاش.' },
    { hash: '#/settings', tab: 'الإعدادات', label: 'الإعدادات',
      text: 'الإعدادات: الوضع الليلي وحجم الخط وشرح التطبيق تاني.' },
    { hash: '#/', fab: true, label: 'المساعد',
      text: 'المساعد: اسأله أي حاجة — ولو فيه درس يخص سؤالك هيفتحه لك.' },
    { hash: '#/', label: 'يلا نبدأ', final: true,
      text: 'كل حاجة جاهزة. يلا نبدأ.' }
  ];
  var i = 0, spot = null, card = null, open = false;

  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }

  function findTab(name) {
    var tabs = [].slice.call(document.querySelectorAll('.tabbar .tab, .tabbar a'));
    for (var k = 0; k < tabs.length; k++) if ((tabs[k].textContent || '').trim().indexOf(name) === 0) return tabs[k];
    return null;
  }

  function targetOf(s) {
    if (s.final) return null;
    if (s.fab) return document.querySelector('#ai-fab');
    if (s.tab) return findTab(s.tab);
    return s.find ? s.find() : null;
  }

  function place() {
    var s = STEPS[i];
    var t = targetOf(s);
    var vw = window.innerWidth, vh = window.innerHeight;
    var r = t ? t.getBoundingClientRect() : null;
    if (r && (r.width < 2 || r.height < 2)) r = null;
    if (r) {
      var pad = 8;
      spot.style.left = (r.left - pad) + 'px';
      spot.style.top = (r.top - pad) + 'px';
      spot.style.width = (r.width + pad * 2) + 'px';
      spot.style.height = (r.height + pad * 2) + 'px';
      spot.classList.add('on');
    } else {
      /* خطوة من غير عنصر (النهاية): الغطاء الغامق يفضل على الشاشة كلها */
      spot.style.left = '-400px'; spot.style.top = '-400px';
      spot.style.width = '10px'; spot.style.height = '10px';
      spot.classList.add('on');
    }
    /* الكارت: تحت العنصر لو فيه مكان، وإلا فوقه، وإلا تحت الشاشة */
    var ch = card.offsetHeight || 160;
    var top;
    if (r && (r.bottom + 16 + ch) < (vh - 12)) top = r.bottom + 16;
    else if (r && (r.top - 16 - ch) > 70) top = r.top - 16 - ch;
    else top = Math.max(70, Math.min(vh - ch - 96, (vh - ch) / 2));
    card.style.top = top + 'px';
    card.classList.add('on');
  }

  function paint() {
    var s = STEPS[i];
    card.innerHTML =
      '<div class="t-dots">' + STEPS.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<p class="t-step">' + (i + 1) + ' من ' + STEPS.length + ' · ' + s.label + '</p>' +
      '<p class="t-txt">' + s.text + '</p>' +
      '<div class="t-row">' +
        '<button class="t-next" data-tour-next>' + (i === STEPS.length - 1 ? 'يلا نبدأ' : 'التالي') + '</button>' +
        '<button class="t-skip" data-tour-skip>تخطي</button>' +
      '</div>';
    if (s.hash && location.hash !== s.hash) location.hash = s.hash;
    [120, 260, 420, 700, 1100, 1600].forEach(function (t) { setTimeout(place, t); });
  }

  function stop() {
    open = false;
    if (spot) { spot.remove(); spot = null; }
    if (card) { card.remove(); card = null; }
  }
  function finish() {
    try { localStorage.setItem(DONE_KEY, '1'); } catch (e) {}
    try {
      var p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
      p.onboarded = true; localStorage.setItem(PREF_KEY, JSON.stringify(p));
    } catch (e) {}
    stop();
  }
  function go(n) {
    if (n >= STEPS.length) { finish(); return; }
    i = n; paint();
  }
  function start() {
    stop();
    open = true; i = 0;
    spot = el('div'); spot.id = 'tour-spot'; document.body.appendChild(spot);
    card = el('div'); card.id = 'tour-card'; document.body.appendChild(card);
    card.addEventListener('click', function (e) {
      if (e.target.closest('[data-tour-next]')) { e.preventDefault(); go(i + 1); return; }
      if (e.target.closest('[data-tour-skip]')) { e.preventDefault(); finish(); return; }
    });
    paint();
  }
  window.__tourStart = start;
  window.__tourStop = finish;
  window.addEventListener('resize', function () { if (open && card) place(); });
  /* أول تشغيل بس */
  try {
    if (!localStorage.getItem(DONE_KEY) && !/skiponb=1/.test(location.search)) {
      var tries = 0;
      var maybeStart = function () {
        if (document.getElementById('tour-card')) return;
        /* لو شاشة الدخول لسه ظاهرة، استنى لحد ما يدخل */
        if (document.querySelector('[data-google]') && tries++ < 120) { setTimeout(maybeStart, 700); return; }
        start();
      };
      setTimeout(maybeStart, 900);
    }
  } catch (e) {}
})();
