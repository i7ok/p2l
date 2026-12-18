/* График слайда «Финансовая модель»: приход и расходы нарастающим итогом по месяцам.
   Данные — window.FINANCE из finance-data.js (выгрузка из Play2Learn_финмодель.xlsx). */
(() => {
  'use strict';
  const F = window.FINANCE;
  const svg = document.getElementById('cash');
  if (!F || !svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 1040, H = 400, L = 70, R = 20, T = 20, B = 46;
  const maxY = 40e6;
  const x = m => L + (m - 1) / (F.months - 1) * (W - L - R);
  const y = v => T + (1 - v / maxY) * (H - T - B);
  const el = (name, attrs, text) => {
    const e = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    svg.appendChild(e);
    return e;
  };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<linearGradient id="inc-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6008c4" stop-opacity=".22"/><stop offset="1" stop-color="#6008c4" stop-opacity="0"/></linearGradient>';
  svg.appendChild(defs);

  for (let v = 0; v <= maxY; v += 10e6) {
    el('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) });
    el('text', { x: L - 12, y: y(v) + 6, 'text-anchor': 'end' }, v ? (v / 1e6) + ' млн' : '0');
  }
  for (let yr = 1; yr <= 6; yr++) {
    const m = yr * 12;
    el('text', { x: x(m), y: H - 12, 'text-anchor': 'middle' }, yr + (yr === 1 ? ' год' : yr < 5 ? ' года' : ' лет'));
  }

  const pts = arr => arr.map((v, i) => `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  el('polygon', { class: 'inc-area', points: `${x(1)},${y(0)} ${pts(F.incomeCum)} ${x(F.months)},${y(0)}` });
  el('polyline', { class: 'exp', points: pts(F.expensesCum) });
  el('polyline', { class: 'inc', points: pts(F.incomeCum) });

  // Окупаемость: первый месяц, когда приход нарастающим ≥ расходов нарастающим (как в модели)
  const pb = F.incomeCum.findIndex((v, i) => v >= F.expensesCum[i]) + 1;
  if (pb !== F.paybackMonth) console.warn('Месяц окупаемости по данным', pb, '≠ указанному', F.paybackMonth);
  el('line', { class: 'mark', x1: x(pb), x2: x(pb), y1: T, y2: y(0) });
  el('circle', { class: 'dot', cx: x(pb), cy: y(F.incomeCum[pb - 1]), r: 9 });
  el('text', { class: 'mark-label', x: x(pb) + 12, y: T + 18 }, 'Окупаемость · ' + pb + '-й мес.');
  el('line', { class: 'mark', x1: x(F.salesStartMonth), x2: x(F.salesStartMonth), y1: y(16e6), y2: y(0) });
  el('text', { class: 'mark-label', x: x(F.salesStartMonth) + 10, y: y(16e6) + 4 }, 'Старт продаж · ' + F.salesStartMonth + '-й мес.');

  const last = F.months;
  el('text', { class: 'line-label', x: x(last) - 4, y: y(F.incomeCum[last - 1]) - 14, 'text-anchor': 'end', fill: '#6008c4', style: 'fill:#6008c4' },
    'Приход: ' + (F.incomeCum[last - 1] / 1e6).toFixed(1).replace('.', ',') + ' млн ₽');
  el('text', { class: 'line-label', x: x(last) - 4, y: y(F.expensesCum[last - 1]) + 32, 'text-anchor': 'end', style: 'fill:#3b2a52' },
    'Расходы: ' + (F.expensesCum[last - 1] / 1e6).toFixed(1).replace('.', ',') + ' млн ₽');
})();
