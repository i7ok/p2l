"""Выгрузка стартап-сценария по семестрам в js/finance-data.js и сводка для слайдов.
Запуск из корня репозитория: python3 model/export_semesters.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import semesters as M

r = M.run()
rows = r['rows']
sem = lambda p: (p - 1) // 6 + 1 if p else None
half = M.run(new=[x * .5 for x in M.NEW]); none2 = M.run(new=[0, 0] + M.NEW[2:])
print('по семестрам:')
for s in range(6):
    seg = rows[s*6:(s+1)*6]
    print(f"  {s+1}: новых предметов {M.NEW[s]:>2}, предметов с услугой к концу {seg[-1]['active']:.1f}, людей {sum(rr[s] for _, rr in M.TEAM.values()):.1f}")
years = []
for y in range(3):
    seg = rows[y*12:(y+1)*12]
    t = sum(x['team'] * (1 + (M.RES if x['m'] > 6 else 0)) for x in seg)
    v = sum(x['var'] * (1 + (M.RES if x['m'] > 6 else 0)) for x in seg)
    k = sum(x['mk'] * (1 + (M.RES if x['m'] > 6 else 0)) for x in seg)
    e = sum(x['e'] for x in seg); i = sum(x['inc'] for x in seg)
    years.append(dict(team=t, var=v, mk=k, other=e - t - v - k, exp=e, inc=i))
    print(f"год {y+1}: расходы {e/1e6:.1f} (команда {t/1e6:.1f}, серверы/ИИ {v/1e6:.1f}, продвижение {k/1e6:.1f}, прочее {(e-t-v-k)/1e6:.1f}), выручка {i/1e6:.1f}")
tot = {k: sum(y[k] for y in years) for k in years[0]}
# оплаченные семестры: ИТМО 3 раза + каждая когорта с продлениями
cohort_paid = 0.0
for s in range(6):
    n = M.NEW[s] / 6
    for j in range(6):
        st = s * 6 + j + 1
        k = 0
        while st + 12 * k + 1 <= 36:
            cohort_paid += n * M.RENEW ** k; k += 1
paid = 3 + cohort_paid
print(f"3 года: расходы {tot['exp']/1e6:.1f}, выручка {tot['inc']/1e6:.1f}, оплаченных юнитов (предмет × семестр) {paid:.1f}")
per = {k: tot[k] / paid for k in ['team', 'var', 'mk', 'other']}
print('на один семестр:', {k: round(v) for k, v in per.items()}, 'итого', round(sum(per.values())))
print('окупаемость: месяц', r['pay'], 'семестр', sem(r['pay']), '| нужно сверх ИТМО', round(r['need']), '| вдвое меньше продаж — семестр', sem(half['pay']), '| без продаж во 2-м семестре — семестр', sem(none2['pay']))
d = dict(months=36, price=M.PRICE, itmoPrice=M.ITMO_PRICE, payback=r['pay'], need=round(r['need']),
         expensesCum=[round(x['ce']) for x in rows], incomeCum=[round(x['ci']) for x in rows],
         balance=[round(x['bal']) for x in rows], active=[round(x['active'], 1) for x in rows])
out = os.path.join(os.path.dirname(__file__), '..', 'js', 'finance-data.js')
open(out, 'w').write('''/* Play2Learn как стартап-услуга: 36 месяцев (6 семестров), плавный рост.
   Считает model/semesters.py (python3 model/export_semesters.py): юнит — 1 предмет в 1 семестр за 2,2 млн ₽
   (предмет идёт раз в год), ИТМО — 1,33 млн ₽, новых предметов по семестрам 0/4/6/8/10/12,
   продление 70%, оплата вперёд с лагом 1 мес. Это учебные гипотезы, не продажи. */
window.FINANCE = ''' + json.dumps(d, ensure_ascii=False) + ';\n')
