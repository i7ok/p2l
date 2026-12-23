/* Разделы сайта и листы финансовой модели. Работает и из файла (file://). */
(() => {
  'use strict';
  const M = window.FINMODEL;
  const $ = id => document.getElementById(id);

  /* ---------- Финансовая модель ---------- */
  const fmt = v => (Math.round(v) || 0).toLocaleString('ru-RU').replace('-', '−');
  const rub = v => fmt(v) + ' ₽';
  const dec = v => v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  const pct = v => dec(v * 100) + '%';
  const mln = v => (v / 1e6).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' млн ₽';
  const semester = m => (m ? `${Math.ceil(m / 6)}-й семестр` : 'позже 3 лет');
  const money = v => `<td${v < 0 ? ' class="neg"' : ''}>${Math.round(v) ? fmt(v) : '—'}</td>`;
  const row = (name, cells, cls = '') => `<tr class="${cls}"><th scope="row">${name}</th>${cells}</tr>`;
  const line = (name, value, comment = '', cls = '') => row(name, `<td>${value}</td><td class="wide">${comment}</td>`, cls);
  const group = (name, span) => `<tr class="group"><th scope="colgroup" colspan="${span}">${name}</th></tr>`;
  const head = cols => `<thead><tr>${cols.map(c => `<th scope="col"${c.text ? ' class="text"' : ''}>${c.text || c}</th>`).join('')}</tr></thead>`;
  const table = (cols, body) => `<table>${head(cols)}<tbody>${body}</tbody></table>`;
  const I = M.INPUT;
  const semesters = [1, 2, 3, 4, 5, 6].map(n => `${n}-й сем.`);
  const active = (r, m) => Math.round(r.rows[m - 1].active);

  const SHEETS = {
    summary: ['Итоги', r => `<dl class="kpis">
          <div><dt>Окупаемость</dt><dd>${semester(r.payback)}</dd></div>
          <div><dt>Предметов к концу 3-го года</dt><dd>${active(r, I.months)}</dd></div>
          <div><dt>Выручка за 3 года</dt><dd>${mln(r.total('income'))}</dd></div>
          <div><dt>Расходы за 3 года</dt><dd>${mln(r.total('cost'))}</dd></div>
        </dl>` + table(['Показатель', 'Значение', { text: 'Как считается' }],
        group('Цена', 3)
        + line('1 предмет в 1 семестр', rub(I.price), 'Единица расчёта, услуга под ключ')
        + line('Цена для ИТМО', rub(I.itmoPrice), 'Скидка 40% — навсегда, если ИТМО поддержит проект')
        + group('Рост', 3)
        + [1, 2, 3].map(y => line(`Предметов к концу ${y}-го года`, active(r, y * 12), y === 1 ? 'Включая предмет ИТМО' : '')).join('')
        + line('Оплаченных предметов за 3 года', Math.round(r.units), 'С продлениями и ИТМО')
        + group('Деньги', 3)
        + line('Окупаемость', `<span class="words">${semester(r.payback)}</span>`, r.payback ? `Месяц ${r.payback}: выручка нарастающим итогом обгоняет расходы` : 'Выручка не обгоняет расходы за 36 месяцев')
        + line('Минимальный остаток', `<span class="neg">${rub(r.min.balance)}</span>`, `Месяц ${r.min.m}: столько нужно сверх полученных оплат`)
        + line('Остаток к концу 3-го года', rub(r.rows[I.months - 1].balance)))],
    unit: ['1 предмет', r => {
      const per = f => r.total(f) / r.units, tax = I.price * I.tax;
      const share = v => pct(Math.round(v / I.price * 1000) / 1000);
      const part = (name, v, cls) => line(name, rub(v), share(v), cls);
      return table(['1 предмет в 1 семестр', 'Сумма', { text: 'Комментарий' }],
        group('Что входит в цену на пилоте', 3)
        + M.UNIT.map(([, items]) => items.map(([n, v, c]) => line(n, rub(v), c)).join('')).join('')
        + line('Итого', rub(I.price), 'За семестр, зарплаты с налогами и накладными 30%', 'sum')
        + group('На что уйдёт цена в среднем за 3 года', 3)
        + part('Команда', per('team')) + part('Серверы и ИИ-места для команд', per('servers'))
        + part('Продвижение', per('marketing')) + part('Прочее и резерв', per('other'))
        + part('Налог', tax) + part('Пойдёт на рост', I.price - tax - per('cost'), 'sum'));
    }],
    inputs: ['Допущения', r => table(['Параметр', ...semesters],
        group('Новые предметы за семестр', 7)
        + row('Кроме ИТМО', r.fresh.map(v => `<td>${v || '—'}</td>`).join(''))
        + group('₽ в месяц', 7)
        + row('Серверы и хостинг', M.SERVERS.map(money).join(''))
        + row('Серверы и ИИ-места на предмет', [0, 1, 2, 3, 4, 5].map(s => money(s ? I.perSubject : 0)).join(''))
        + row('Продвижение', M.MARKETING.map(money).join(''))
        + row('Прочее', M.OTHER.map(money).join('')))
      + table(['Общие', 'Значение', { text: 'Комментарий' }],
        line('Продление', pct(I.renewal), 'Предмет идёт раз в год и через год продлевается')
        + line('Оплата', 'вперёд', 'За семестр, деньги приходят через месяц; ИТМО платит сразу')
        + line('Налог с выручки', pct(I.tax), 'Вычтен из оплат других вузов')
        + line('Налоги и накладные на зарплату', pct(I.overhead), 'Сверх суммы на руки')
        + line('Резерв', pct(I.reserve), 'Со 2-го семестра, включён в расходы'))],
    team: ['Команда', () => table(['Ставки по семестрам', 'На руки, ₽ в месяц', ...semesters],
        M.TEAM.map(([name, pay, rate]) => row(name, money(pay) + rate.map(v => `<td>${v ? dec(v) : '—'}</td>`).join(''))).join('')
        + row('Итого ставок', '<td></td>' + semesters.map((_, s) => `<td>${dec(M.sum(M.TEAM.map(t => t[2][s])))}</td>`).join(''), 'sum'))],
    costs: ['Расходы', r => {
      const item = (name, f, cls) => row(name, r.bySemester(f).map(money).join('') + money(r.total(f)), cls);
      const years = f => [0, 1, 2].map(y => `<td colspan="2">${fmt(M.sum(r.bySemester(f).slice(y * 2, y * 2 + 2)))}</td>`).join('') + money(r.total(f));
      return table(['Статья, ₽ за семестр', ...semesters, 'За 3 года'],
        item('Команда', 'team') + item('Серверы и ИИ-места', 'servers') + item('Продвижение', 'marketing') + item('Прочее', 'other')
        + item('Итого расходы', 'cost', 'sum') + item('Выручка', 'income', 'sum')
        + `<tr class="group"><th scope="row">По учебным годам</th>${[1, 2, 3].map(y => `<th scope="col" colspan="2">${y}-й год</th>`).join('')}<th></th></tr>`
        + row('Расходы', years('cost')) + row('Выручка', years('income')));
    }],
    cash: ['Движение денег', r => {
      let body = '';
      for (let q = 0; q < I.months / 3; q++) {
        const part = r.rows.slice(q * 3, q * 3 + 3), last = part[2];
        const income = M.sum(part.map(x => x.income)), cost = M.sum(part.map(x => x.cost));
        body += row(`<span class="nowrap">${last.s + 1}-й сем., месяцы ${part[0].m}–${last.m}</span>`,
          `<td>${Math.round(last.active)}</td>` + money(income) + money(cost) + money(income - cost) + money(last.balance));
      }
      return table(['Период, ₽', 'Предметов с услугой', 'Выручка', 'Расходы', 'Чистый поток', 'Остаток на конец'], body);
    }],
  };

  let scenario = 'base', sheet = 'summary';
  const scenarioBox = document.querySelector('.scenario'), tabs = document.querySelector('.tabs');
  const button = (box, key, text, attrs, onclick) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick });
    b.dataset.key = key;
    for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v);
    box.append(b);
  };
  for (const [key, s] of Object.entries(M.SCENARIOS)) button(scenarioBox, key, s.name, {}, () => { scenario = key; render(); });
  for (const [key, [name]] of Object.entries(SHEETS)) button(tabs, key, name, { role: 'tab', id: 'tab-' + key, 'aria-controls': 'sheet' }, () => { sheet = key; render(); $('sheet').scrollTo(0, 0); });
  tabs.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const all = [...tabs.children], next = all[(all.findIndex(b => b.dataset.key === sheet) + d + all.length) % all.length];
    next.click(); next.focus();
  });
  function render() {
    for (const b of scenarioBox.children) b.setAttribute('aria-pressed', String(b.dataset.key === scenario));
    for (const b of tabs.children) {
      const on = b.dataset.key === sheet;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    $('sheet').setAttribute('aria-labelledby', 'tab-' + sheet);
    $('sheet').innerHTML = SHEETS[sheet][1](M.calc(scenario));
  }
  render();

  /* ---------- Презентация ---------- */
  const deck = $('deck');
  $('deck-full').onclick = () => { deck.requestFullscreen?.(); deck.focus(); };
  // «В новой вкладке» открывает тот же слайд; из file:// адрес окошка не прочитать — тогда с начала.
  $('deck-tab').addEventListener('click', e => { try { e.currentTarget.href = deck.contentWindow.location.href; } catch {} });
  deck.addEventListener('load', () => { if (!$('view-presentation').hidden) deck.focus(); });

  /* ---------- Разделы ---------- */
  const VIEWS = ['tasks', 'finance', 'presentation'];
  function route() {
    const hash = location.hash.slice(1);
    const slide = (hash.match(/^(?:presentation\/)?(\d+)$/) || [])[1];   // #5 — старые ссылки на слайды
    const name = slide ? 'presentation' : VIEWS.includes(hash) ? hash : 'tasks';
    for (const v of VIEWS) $('view-' + v).hidden = v !== name;
    document.querySelectorAll('.chat').forEach(a => {
      if (a.dataset.view === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (name === 'presentation') {
      if (slide) deck.src = 'presentation.html#' + slide;
      else if (!deck.getAttribute('src')) deck.src = 'presentation.html';
      else deck.focus();
    }
  }
  addEventListener('hashchange', route);
  route();
})();
