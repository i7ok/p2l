/* График слайда «Окупаемость»: выручка и расходы нарастающим итогом по месяцам.
   Данные — window.FINANCE из finance-data.js (стартап-сценарий, см. README и model/). */
(() => {
  'use strict';
  const F = window.FINANCE;
  const svg = document.getElementById('cash');
  if (!F || !svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 1040, H = 400, L = 80, R = 20, T = 20, B = 46;
  const top = Math.max(...F.incomeCum, ...F.expensesCum);
  const step = top > 100e6 ? 40e6 : top > 40e6 ? 20e6 : 10e6;
  const maxY = Math.ceil(top / step) * step;
  const x = m => L + (m - 1) / (F.months - 1) * (W - L - R);
  const y = v => T + (1 - v / maxY) * (H - T - B);
  const el = (name, attrs, text) => {
    const e = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    svg.appendChild(e);
    return e;
  };
  const mln = v => (v / 1e6).toFixed(0) + ' млн';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<linearGradient id="inc-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6008c4" stop-opacity=".22"/><stop offset="1" stop-color="#6008c4" stop-opacity="0"/></linearGradient>';
  svg.appendChild(defs);

  // Пилот в ИТМО — первые 6 месяцев
  el('rect', { x: x(1), y: T, width: x(6.5) - x(1), height: y(0) - T, fill: '#eee2fb' });
  el('text', { class: 'mark-label', x: x(1) + 10, y: T + 22 }, 'Пилот ИТМО');

  for (let v = 0; v <= maxY; v += step) {
    el('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) });
    el('text', { x: L - 12, y: y(v) + 6, 'text-anchor': 'end' }, v ? mln(v) : '0');
  }
  // Подписи по семестрам: середина каждого полугодия
  for (let k = 1; k * 6 <= F.months; k++) {
    el('line', { class: 'grid', x1: x(k * 6 + .5), x2: x(k * 6 + .5), y1: y(0), y2: y(0) + 8 });
    el('text', { x: x(k * 6 - 2.5), y: H - 12, 'text-anchor': 'middle' }, k + '-й сем.');
  }

  const pts = arr => arr.map((v, i) => `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  el('polygon', { class: 'inc-area', points: `${x(1)},${y(0)} ${pts(F.incomeCum)} ${x(F.months)},${y(0)}` });
  el('polyline', { class: 'exp', points: pts(F.expensesCum) });
  el('polyline', { class: 'inc', points: pts(F.incomeCum) });

  // Окупаемость: после самой глубокой точки остаток снова ≥ 0
  let low = 0;
  F.balance.forEach((b, i) => { if (b < F.balance[low]) low = i; });
  const pb = F.balance.findIndex((b, i) => i > low && b >= 0) + 1;
  if (pb !== F.payback) console.warn('Месяц окупаемости по данным', pb, '≠ указанному', F.payback);
  el('line', { class: 'mark', x1: x(pb), x2: x(pb), y1: T, y2: y(0) });
  el('circle', { class: 'dot', cx: x(pb), cy: y(F.incomeCum[pb - 1]), r: 9 });
  el('text', { class: 'mark-label', x: x(pb) + 12, y: T + 56 }, 'Окупаемость · ' + Math.ceil(pb / 6) + '-й семестр');

  const last = F.months;
  el('text', { class: 'line-label', x: x(last) - 4, y: y(F.incomeCum[last - 1]) - 14, 'text-anchor': 'end', style: 'fill:#6008c4' }, 'Выручка: ' + mln(F.incomeCum[last - 1]) + ' ₽');
  el('text', { class: 'line-label', x: x(last) - 4, y: y(F.expensesCum[last - 1]) + 78, 'text-anchor': 'end', style: 'fill:#3b2a52' }, 'Расходы: ' + mln(F.expensesCum[last - 1]) + ' ₽');
})();
