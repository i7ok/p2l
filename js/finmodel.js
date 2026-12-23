/* Финансовая модель для раздела «Финансовая модель». Повторяет model/semesters.py — ту же модель, по которой сделаны слайды.
 * Единица расчёта — 1 предмет в 1 семестр. Поменялись допущения в semesters.py — поменяйте их здесь и на слайдах. */
(() => {
  'use strict';
  const INPUT = {
    price: 2200000, itmoPrice: 1330000,
    renewal: 0.7, tax: 0.06, lag: 1,
    overhead: 0.3, reserve: 0.1,       // резерв — со 2-го семестра
    perSubject: 30000,                 // серверы и ИИ-места на один предмет, ₽ в месяц
    months: 36,
  };
  const TEAM = [ // роль, ₽ на руки в месяц, ставки по семестрам
    ['Геймдизайнер-методист', 150000, [0.5, 1, 1, 1.5, 2, 2]],
    ['Тестировщик', 150000, [0.5, 0.5, 1, 1, 1.5, 2]],
    ['Разработчик', 200000, [0.5, 1, 1, 1.5, 1.5, 2]],
    ['Продажи и сопровождение', 120000, [0, 0.5, 1, 1, 1.5, 2]],
    ['Эксперт по алгоритмам', 100000, [0, 0.1, 0.1, 0.2, 0.2, 0.2]],
  ];
  // ₽ в месяц по семестрам
  const SERVERS = [18000, 30000, 35000, 40000, 45000, 50000];
  const MARKETING = [0, 100000, 150000, 200000, 250000, 300000];
  const OTHER = [142000 / 6, 26000, 28000, 30000, 33000, 35000];
  // Новые предметы за семестр, кроме ИТМО
  const SCENARIOS = {
    base: { name: 'План', fresh: [0, 4, 6, 8, 10, 12] },
    half: { name: 'Продаж вдвое меньше', fresh: [0, 2, 3, 4, 5, 6] },
    late: { name: '2-й семестр без продаж', fresh: [0, 0, 6, 8, 10, 12] },
  };
  // Из чего складывается цена одного предмета (слайд «Что нужно»)
  const UNIT = [
    ['Методика: команда на полставки', [
      ['Геймдизайнер-методист', 585000, '150 000 ₽ в месяц на руки'],
      ['Тестировщик игр и методики', 585000, '150 000 ₽ в месяц на руки'],
      ['Разработчик сервиса', 780000, '200 000 ₽ в месяц на руки'],
    ]],
    ['Сервис и материалы', [
      ['Серверы, хостинг и развёртывание', 108000, ''],
      ['Корпоративная ИИ-подписка для команд', 72000, ''],
      ['Материалы, оценка результатов, мероприятия', 70000, ''],
    ]],
  ];
  const sum = list => list.reduce((a, b) => a + b, 0);
  const teamMonth = s => sum(TEAM.map(([, pay, rate]) => pay * rate[s])) * (1 + INPUT.overhead);

  function calc(key) {
    const { name, fresh } = SCENARIOS[key];
    const cohorts = [], rows = [];
    let balance = 0, units = 0;
    for (let m = 1; m <= INPUT.months; m++) {
      const s = Math.floor((m - 1) / 6), n = fresh[s] / 6;
      if (n) cohorts.push([m, n]);
      const active = 1 + sum(cohorts.map(([st, c]) => c * INPUT.renewal ** Math.floor((m - st) / 12)));
      let paid = 0; // оплаченные предметы, кроме ИТМО
      for (const [st, c] of cohorts) {
        const age = m - INPUT.lag - st;
        if (age >= 0 && age % 12 === 0) paid += c * INPUT.renewal ** (age / 12);
      }
      const itmo = (m - 1) % 12 === 0 ? 1 : 0;
      const income = paid * INPUT.price * (1 - INPUT.tax) + itmo * INPUT.itmoPrice;
      const k = s ? 1 + INPUT.reserve : 1;
      const team = teamMonth(s) * k;
      const servers = (SERVERS[s] + INPUT.perSubject * (m <= 6 ? active - 1 : active)) * k;
      const marketing = MARKETING[s] * k, other = OTHER[s] * k;
      const cost = team + servers + marketing + other;
      balance += income - cost; units += paid + itmo;
      rows.push({ m, s, active, income, team, servers, marketing, other, cost, balance });
    }
    const min = rows.reduce((a, r) => (r.balance < a.balance ? r : a));
    const payback = (rows.find(r => r.m > min.m && r.balance >= 0) || {}).m || null;
    const total = f => sum(rows.map(r => r[f]));
    return { name, fresh, rows, units, min, payback, total, bySemester: f => [0, 1, 2, 3, 4, 5].map(s => sum(rows.filter(r => r.s === s).map(r => r[f]))) };
  }

  const api = { INPUT, TEAM, SERVERS, MARKETING, OTHER, SCENARIOS, UNIT, calc, sum };
  if (typeof module !== 'undefined') module.exports = api;
  else window.FINMODEL = api;
})();
