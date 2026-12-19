/* Навигация презентации.
 * Слайды — <section class="slide" data-act="I" data-title="...">. Если на странице есть <nav id="nav">, меню слева строится из них само.
 * Шаги: элементы с data-step="k" появляются сами, по одному в секунду, как только слайд открылся.
 * «Далее» (→, пробел, левый клик по экрану; «Назад» — ←, правый клик) до конца шагов сразу показывает все оставшиеся, после — переключает слайд. Заметки к слайду — <aside class="notes">, показываются по N.
 * Адрес #5 открывает пятый слайд. Работает из файла (file://) без сервера. */
(() => {
  'use strict';

  const W = 1920, H = 1080;
  document.documentElement.classList.add('js');

  const stage = document.querySelector('.stage');
  const viewport = document.querySelector('.viewport');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const counter = document.querySelector('.counter');
  const bar = document.querySelector('.progress i');
  const nav = document.getElementById('nav');
  const notesPanel = document.querySelector('.notes-panel');
  const btn = id => document.getElementById(id);
  const baseTitle = document.title;
  const ACTS = {
    I: 'Будущее образования',
    II: 'Новая образовательная философия',
    III: 'От философии к практике',
    IV: 'Что это даёт ИТМО',
    V: 'Что нужно для пилота',
    VI: 'Перспектива'
  };
  let current = -1;
  let step = 0;

  const clean = el => el.textContent.replace(/\s+/g, ' ').trim();
  const info = slides.map((s, i) => ({
    title: s.dataset.title || clean(s.querySelector('h1, h2')) || 'Слайд ' + (i + 1),
    act: s.dataset.act || '',
    steps: Array.from(s.querySelectorAll('[data-step]')).reduce((m, el) => Math.max(m, parseInt(el.dataset.step, 10) || 0), 0),
    notes: Array.from(s.querySelectorAll('aside.notes p')).map(clean)
  }));

  // ---------- Меню ----------
  const links = [];
  let lastAct = null;
  if (nav) info.forEach((sl, i) => {
    if (sl.act && sl.act !== lastAct) {
      const label = document.createElement('div');
      label.className = 'act-label';
      label.innerHTML = '<b>Акт ' + sl.act + '</b> · ' + (ACTS[sl.act] || '');
      nav.appendChild(label);
      lastAct = sl.act;
    }
    const a = document.createElement('a');
    a.href = '#' + (i + 1);
    a.innerHTML = '<i>' + String(i + 1).padStart(2, '0') + '</i><span></span>';
    a.querySelector('span').textContent = sl.title;
    a.addEventListener('click', e => { e.preventDefault(); go(i, 0); document.body.classList.remove('nav-open'); syncMenuBtn(); a.blur(); });
    nav.appendChild(a);
    links.push(a);
  });

  // ---------- Масштаб ----------
  function fit() {
    const s = Math.min(viewport.clientWidth / W, viewport.clientHeight / H);
    stage.style.setProperty('--s', s);
  }

  // ---------- Порядок появления при входе на слайд ----------
  const ENTRY = '.eyebrow, h1, h2, .lead, .cover .sub, .cover .meta, .finale .mission, .finale .sub';
  slides.forEach(sl => {
    let i = 0;
    sl.querySelectorAll(ENTRY).forEach(el => {
      if (el.closest('[data-step]')) return;
      el.setAttribute('data-in', '');
      el.style.setProperty('--i', i++);
    });
  });

  // Общий надзаголовок раздела: если у соседних слайдов он одинаковый («Планы на развитие»),
  // он стоит на месте и не мигает при смене слайда — его рисует один общий элемент поверх сцены.
  const sectionLabel = document.createElement('div');
  sectionLabel.className = 'section-label';
  sectionLabel.setAttribute('aria-hidden', 'true');
  stage.appendChild(sectionLabel);
  const eyebrowText = sl => { const e = sl.querySelector(':scope > .eyebrow'); return e && !sl.classList.contains('theme-cover') ? clean(e) : ''; };
  slides.forEach((sl, i) => {
    const t = eyebrowText(sl);
    if (t && ((i > 0 && eyebrowText(slides[i - 1]) === t) || (i < slides.length - 1 && eyebrowText(slides[i + 1]) === t))) {
      sl.classList.add('shared-eyebrow');
      sl.dataset.section = t;
    }
  });
  function syncSection(sl) {
    const t = sl.dataset.section || '';
    if (t) sectionLabel.textContent = t;
    sectionLabel.classList.toggle('on', !!t);
  }

  function applySteps(slide, s) {
    slide.querySelectorAll('[data-step]').forEach(el => {
      el.classList.toggle('on', (parseInt(el.dataset.step, 10) || 0) <= s);
    });
  }

  function renderNotes() {
    if (notesPanel.hidden) return;
    notesPanel.textContent = '';
    const h = document.createElement('h4');
    h.textContent = 'Речь · слайд ' + (current + 1) + (info[current].steps ? ' · шаг ' + step + '/' + info[current].steps : '');
    notesPanel.appendChild(h);
    (info[current].notes.length ? info[current].notes : ['Нет заметок.']).forEach(t => {
      const p = document.createElement('p');
      p.textContent = t;
      notesPanel.appendChild(p);
    });
  }

  // Автопоказ шагов: первый — сразу после входа на слайд, дальше по одному в секунду
  const STEP_MS = 1000;
  let auto = null;
  function stopAuto() { clearTimeout(auto); auto = null; }
  function autoStep() {
    auto = null;
    if (step < info[current].steps) {
      go(current, step + 1, true);
      if (step < info[current].steps) auto = setTimeout(autoStep, STEP_MS);
    }
  }

  function go(n, s, fromAuto) {
    if (!fromAuto) stopAuto();
    n = Math.min(Math.max(Number(n) || 0, 0), slides.length - 1);
    s = Math.min(Math.max(Number(s) || 0, 0), info[n].steps);
    if (n === current && s === step) return;
    const entered = n !== current;
    if (n !== current) {
      // откуда пришли: после фиолетового слайда светлый ждёт, пока уйдёт фон
      document.body.dataset.prev = current >= 0 && slides[current].classList.contains('theme-cover') ? 'cover' : 'light';
      if (current >= 0) {
        slides[current].classList.remove('active');
        slides[current].setAttribute('aria-hidden', 'true');
      }
      current = n;
      slides[n].classList.add('active');
      slides[n].removeAttribute('aria-hidden');
      links.forEach((a, i) => a.setAttribute('aria-current', String(i === n)));
      if (links[n]) links[n].scrollIntoView({ block: 'nearest' });
      counter.textContent = (n + 1) + '/' + slides.length;
      bar.style.width = ((n + 1) / slides.length * 100) + '%';
      const hash = '#' + (n + 1);
      if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
      document.title = info[n].title + ' · ' + baseTitle;
      syncSection(slides[n]);
      document.dispatchEvent(new CustomEvent('slidechange', { detail: { index: n, slide: slides[n] } }));
    }
    step = s;
    applySteps(slides[current], step);
    btn('prev').disabled = current === 0 && step === 0;
    btn('next').disabled = current === slides.length - 1 && step === info[current].steps;
    renderNotes();
    // первый шаг — почти сразу; на слайде можно задать свою паузу: data-first-step="1200" (мс)
    if (entered && s === 0 && info[current].steps > 0) auto = setTimeout(autoStep, parseInt(slides[current].dataset.firstStep, 10) || 200);
  }

  const next = () => step < info[current].steps ? go(current, info[current].steps) : go(current + 1, 0);
  const prev = () => current > 0 ? go(current - 1, info[current - 1].steps) : go(0, 0);

  function toggleNotes() {
    notesPanel.hidden = !notesPanel.hidden;
    btn('notes').setAttribute('aria-pressed', String(!notesPanel.hidden));
    renderNotes();
  }
  const narrow = matchMedia('(max-width: 1000px)');
  const menuShown = () => narrow.matches ? document.body.classList.contains('nav-open') : !document.body.classList.contains('nav-hidden');
  const syncMenuBtn = () => { if (btn('menu')) btn('menu').setAttribute('aria-pressed', String(menuShown())); };
  function toggleMenu() {
    if (!nav) return;
    document.body.classList.toggle(narrow.matches ? 'nav-open' : 'nav-hidden');
    syncMenuBtn();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }

  // В полноэкранном режиме меню прячется, после выхода — возвращается как было
  let menuBeforeFs = null;
  document.addEventListener('fullscreenchange', () => {
    const fs = !!document.fullscreenElement;
    btn('fullscreen').setAttribute('aria-pressed', String(fs));
    if (fs) { menuBeforeFs = document.body.classList.contains('nav-hidden'); document.body.classList.add('nav-hidden'); }
    else if (menuBeforeFs !== null) { document.body.classList.toggle('nav-hidden', menuBeforeFs); menuBeforeFs = null; }
    syncMenuBtn();
  });

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
        e.preventDefault(); e.shiftKey && e.key === ' ' ? prev() : next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        e.preventDefault(); prev(); break;
      case 'Home': e.preventDefault(); go(0, 0); break;
      case 'End': e.preventDefault(); go(slides.length - 1, 0); break;
      case 'f': case 'F': case 'а': case 'А': toggleFullscreen(); break;
      case 'n': case 'N': case 'т': case 'Т': toggleNotes(); break;
      case 'm': case 'M': case 'ь': case 'Ь': toggleMenu(); break;
      case 'Escape': document.body.classList.remove('nav-open'); syncMenuBtn(); break;
    }
  });

  // Свайп на тачскринах
  let tx = null, ty = null;
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('.side')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) dx < 0 ? next() : prev();
  }, { passive: true });

  const click = fn => e => { fn(); e.currentTarget.blur(); };
  btn('prev').addEventListener('click', click(prev));
  btn('next').addEventListener('click', click(next));
  btn('notes').addEventListener('click', click(toggleNotes));
  btn('fullscreen').addEventListener('click', click(toggleFullscreen));
  if (btn('menu')) btn('menu').addEventListener('click', click(toggleMenu));
  // Клик мышью в любом месте экрана — следующий слайд (как →).
  // Ссылки, кнопки и панель речи работают как обычно; открытое на телефоне меню клик просто закрывает.
  document.querySelector('main.main').addEventListener('click', e => {
    if (e.button !== 0) return;
    if (document.body.classList.contains('nav-open')) {
      if (!e.target.closest('#menu')) { document.body.classList.remove('nav-open'); syncMenuBtn(); }
      return;
    }
    if (e.target.closest('a, button, input, textarea, select, video, .notes-panel, .controls')) return;
    if (window.getSelection && String(window.getSelection())) return;   // выделяли текст — не листаем
    next();
  });
  // Правый клик — предыдущий слайд, без контекстного меню (на ссылках и в панели речи меню остаётся)
  document.querySelector('main.main').addEventListener('contextmenu', e => {
    if (e.target.closest('a, input, textarea, .notes-panel')) return;
    e.preventDefault();
    prev();
  });

  // Кнопки внизу видны, только пока двигают мышью: на проекторе ничего лишнего
  let uiTimer = null;
  const showUi = () => {
    document.body.classList.add('ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => document.body.classList.remove('ui'), 2200);
  };
  document.addEventListener('mousemove', showUi, { passive: true });
  document.addEventListener('touchstart', showUi, { passive: true });

  // Пересчитать масштаб, когда меню открылось или закрылось (ширина сцены меняется плавно)
  new ResizeObserver(fit).observe(viewport);
  window.addEventListener('hashchange', () => {
    const m = location.hash.match(/(\d+)/);
    if (m) go(parseInt(m[1], 10) - 1, 0);
  });
  slides.forEach(s => s.setAttribute('aria-hidden', 'true'));
  narrow.addEventListener('change', syncMenuBtn);
  syncMenuBtn();
  fit();
  const m = location.hash.match(/(\d+)/);
  go(m ? parseInt(m[1], 10) - 1 : 0, 0);
})();
