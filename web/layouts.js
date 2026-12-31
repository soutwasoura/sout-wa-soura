/* ثلاث مفاهيم بنيوية مختلفة — تتغيّر بـ ?layout=feed|magazine|path */
(function () {
  const A = window.__APP || {};
  const D = A.D, ICON = A.ICON, ar = A.ar, thumb = A.thumb, sThumb = A.sThumb, pl = A.pl, dur = A.dur;
  const doneCount = A.doneCount, totalLessons = A.totalLessons, lessonDone = A.lessonDone;

  const feat = () => D.featured || D.topics[0].lessons[0];
  const poster = (id) => `<span class="poster"><img class="pb" src="${thumb(id)}" alt=""><img class="pf" src="${thumb(id)}" alt=""></span>`;
  const posterS = (id) => `<span class="poster"><img class="pb" src="${sThumb(id)}" alt=""><img class="pf" src="${sThumb(id)}" alt=""></span>`;

  /* ================= 1) فيد: الشورتس هي الشاشة الأولى ================= */
  const feed = {
    home() {
      const list = D.shorts.slice(0, 8);
      return `<div class="fd">
        <div class="fd-top">
          <img src="assets/avatar.jpg" alt="">
          <span>صوت وصورة</span>
          <a class="fd-lessons" href="#/lessons">الدروس ${ICON.chev}</a>
        </div>
        <div class="fd-scroll">
          ${list.map((s, i) => `<a class="fd-slide" href="#" data-watch="${s.id}">
            <span class="fd-frame">
              <img src="${sThumb(s.id)}" alt="">
              <span class="fd-play">${ICON.playBig}</span>
            </span>
            <span class="fd-cap">${s.title}</span>
            <span class="fd-n">${ar(i + 1)} / ${ar(list.length)}</span>
          </a>`).join('')}
        </div>
        <div class="fd-bar">
          <a href="#/lessons" class="fd-btn">الدروس</a>
          <a href="#/store" class="fd-btn ghost">المتجر</a>
        </div>
      </div>`;
    },
    lessons(topicId) {
      return `<div class="fd-lessons-page">
        <div class="fdl-head"><h1>الدروس</h1><span>${ar(totalLessons())} درس</span></div>
        ${D.topics.map(t => `<div class="fdl-topic">
          <h2>${t.title}</h2>
          ${t.lessons.map(l => `<a class="fdl-row ${lessonDone(l.id) ? 'done' : ''}" href="#/lesson/${l.id}">
            <span class="fdl-dot"></span><span class="fdl-t">${l.title}</span>
            <span class="fdl-go">${ICON.chev}</span>
          </a>`).join('')}
        </div>`).join('')}
      </div>`;
    },
    shorts() {
      return `<div class="fd">
        <div class="fd-top"><img src="assets/avatar.jpg" alt=""><span>الشورتس</span><a class="fd-lessons" href="#/lessons">الدروس ${ICON.chev}</a></div>
        <div class="fd-scroll">
          ${D.shorts.map((s, i) => `<a class="fd-slide" href="#" data-watch="${s.id}">
            <span class="fd-frame">
              <img src="${sThumb(s.id)}" alt="">
              <span class="fd-play">${ICON.playBig}</span>
            </span>
            <span class="fd-cap">${s.title}</span>
            <span class="fd-n">${ar(i + 1)} / ${ar(D.shorts.length)}</span>
          </a>`).join('')}
        </div>
        <div class="fd-bar"><a href="#/lessons" class="fd-btn">الدروس</a><a href="#/store" class="fd-btn ghost">المتجر</a></div>
      </div>`;
    }
  };

  /* ================= 2) مجلة: صفحة تحريرية ================= */
  const magazine = {
    home() {
      const f = feat();
      return `<div class="mg">
        <div class="mg-kicker">صوت وصورة · العدد ${ar(13)}</div>
        <h1 class="mg-title">من المايك<br>للكاميرا</h1>
        <p class="mg-stand">دروس قصيرة وعملية في الإلقاء والتصوير والمونتاج — كل درس فكرة واحدة تنفّذها النهاردة.</p>
        <a class="mg-hero" href="#/lesson/${f.id}">
          <span class="mg-shot"><img src="${thumb(f.id)}" alt=""></span>
          <span class="mg-hero-cap"><b>${f.title}</b><i>${f.summary}</i></span>
        </a>
        <div class="mg-sec">
          <h2><span>01</span> المواضيع</h2>
          ${D.topics.map((t, i) => `<a class="mg-topic" href="#/topic/${t.id}">
            <b class="mg-num">${ar(i + 1)}</b>
            <span class="mg-tt"><strong>${t.title}</strong><em>${t.desc}</em></span>
            <span class="mg-count">${ar(t.lessons.length)}</span>
          </a>`).join('')}
        </div>
        <div class="mg-sec">
          <h2><span>02</span> شورتس</h2>
          <div class="mg-shorts">
            ${D.shorts.slice(0, 4).map(s => `<a class="mg-short" href="#" data-watch="${s.id}">
              <span class="mg-shot sm"><img src="${sThumb(s.id)}" alt=""></span><span>${s.title}</span></a>`).join('')}
          </div>
        </div>
        <div class="mg-end">المحتوى من قناة صوت وصورة على يوتيوب</div>
      </div>`;
    },
    lessons() {
      return `<div class="mg">
        <div class="mg-kicker">فهرس الدروس</div>
        <h1 class="mg-title">كل الدروس</h1>
        ${D.topics.map((t, ti) => `<div class="mg-sec">
          <h2><span>${ar(ti + 1)}</span> ${t.title}</h2>
          ${t.lessons.map((l, i) => `<a class="mg-lesson ${lessonDone(l.id) ? 'done' : ''}" href="#/lesson/${l.id}">
            <b>${ar(i + 1)}</b><span>${l.title}</span><i>${l.dur ? dur(l.dur) : ''}</i>
          </a>`).join('')}
        </div>`).join('')}
      </div>`;
    },
    shorts() {
      return `<div class="mg">
        <div class="mg-kicker">شورتس</div>
        <h1 class="mg-title">دقيقة واحدة</h1>
        ${D.shorts.slice(0, 12).map((s, i) => `<a class="mg-shortrow" href="#" data-watch="${s.id}">
          <span class="mg-shot xs"><img src="${sThumb(s.id)}" alt=""></span><span><b>${s.title}</b><i>شورت ${ar(i + 1)}</i></span>
        </a>`).join('')}
      </div>`;
    }
  };

  /* ================= 3) مسار: خريطة تقدم ================= */
  const path = {
    home() {
      const done = doneCount(), total = totalLessons();
      return `<div class="pt">
        <div class="pt-top">
          <div class="pt-ring"><b>${ar(Math.round(done / Math.max(1, total) * 100))}٪</b></div>
          <div><h1>مسارك</h1><p>خلصت ${ar(done)} من ${ar(total)} درس</p></div>
        </div>
        <div class="pt-line">
          ${D.topics.map((t, ti) => `<div class="pt-topic">
            <div class="pt-topic-head"><span class="pt-tn">${ar(ti + 1)}</span><h2>${t.title}</h2></div>
            ${t.lessons.map((l, li) => {
              const isDone = lessonDone(l.id);
              return `<a class="pt-stop ${isDone ? 'done' : ''}" href="#/lesson/${l.id}">
                <span class="pt-dot">${isDone ? ICON.check : ''}</span>
                <span class="pt-body"><b>${l.title}</b><i>${isDone ? 'خلصته' : 'جاي عليك'}</i></span>
              </a>`;
            }).join('')}
          </div>`).join('')}
        </div>
        <div class="pt-shorts">
          <div class="pt-shorts-head"><h3>شورتس سريعة</h3><a href="#/shorts">الكل</a></div>
          <div class="pt-strip">${D.shorts.slice(0, 10).map(s => `<a class="pt-chip" href="#" data-watch="${s.id}"><img src="${sThumb(s.id)}" alt=""><span>${s.title}</span></a>`).join('')}</div>
        </div>
      </div>`;
    },
    lessons() {
      return `<div class="pt">
        <div class="pt-top"><div class="pt-ring"><b>${ar(doneCount())}</b></div><div><h1>الدروس</h1><p>مسار كامل من ${ar(totalLessons())} محطة</p></div></div>
        <div class="pt-line">
          ${D.topics.map((t, ti) => `<div class="pt-topic">
            <div class="pt-topic-head"><span class="pt-tn">${ar(ti + 1)}</span><h2>${t.title}</h2></div>
            ${t.lessons.map(l => `<a class="pt-stop ${lessonDone(l.id) ? 'done' : ''}" href="#/lesson/${l.id}">
              <span class="pt-dot">${lessonDone(l.id) ? ICON.check : ''}</span>
              <span class="pt-body"><b>${l.title}</b><i>${l.dur ? dur(l.dur) : 'درس'}</i></span>
            </a>`).join('')}
          </div>`).join('')}
        </div>
      </div>`;
    },
    shorts() {
      return `<div class="pt">
        <div class="pt-top"><div class="pt-ring"><b>${ar(D.shorts.length)}</b></div><div><h1>الشورتس</h1><p>دقيقة واحدة لكل فكرة</p></div></div>
        <div class="pt-shorts" style="padding:0">
          <div class="pt-strip wrap-strip">${D.shorts.map(s => `<a class="pt-chip" href="#" data-watch="${s.id}"><img src="${sThumb(s.id)}" alt=""><span>${s.title}</span></a>`).join('')}</div>
        </div>
      </div>`;
    }
  };


  /* ================= 4) شبكة حجرية ================= */
  const masonry = {
    home() {
      const items = [];
      D.topics.forEach(t => t.lessons.forEach(l => items.push({ l: l, t: t })));
      return `<div class="ms">
        <div class="ms-head">
          <h1>صوت وصورة</h1>
          <span>${ar(totalLessons())} درس · ${ar(D.shorts.length)} شورت</span>
        </div>
        <div class="ms-grid">
          ${items.map((x, i) => `<a class="ms-tile h${i % 3}" href="#/lesson/${x.l.id}">
            <span class="ms-shot"><img src="${thumb(x.l.id)}" alt=""><span class="ms-n">${ar(i + 1)}</span></span>
            <span class="ms-band"><b>${x.l.title}</b><i>${x.t.title}</i></span>
          </a>`).join('')}
          ${D.shorts.slice(0, 8).map((s, i) => `<a class="ms-tile short h${(i + 1) % 3}" href="#" data-watch="${s.id}">
            <span class="ms-shot"><img src="${sThumb(s.id)}" alt=""><span class="ms-n gold">${ICON.play}</span></span>
            <span class="ms-band"><b>${s.title}</b><i>شورت</i></span>
          </a>`).join('')}
        </div>
      </div>`;
    },
    lessons() { return masonry.home(); },
    shorts() {
      return `<div class="ms">
        <div class="ms-head"><h1>الشورتس</h1><span>${ar(D.shorts.length)} شورت</span></div>
        <div class="ms-grid">
          ${D.shorts.map((s, i) => `<a class="ms-tile short h${i % 3}" href="#" data-watch="${s.id}">
            <span class="ms-shot"><img src="${sThumb(s.id)}" alt=""><span class="ms-n gold">${ICON.play}</span></span>
            <span class="ms-band"><b>${s.title}</b></span>
          </a>`).join('')}
        </div>
      </div>`;
    }
  };

  window.LAYOUT_RENDER = { feed: feed, magazine: magazine, path: path, masonry: masonry };
  setTimeout(() => { window.dispatchEvent(new Event('hashchange')); }, 0);
})();
