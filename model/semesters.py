"""Стартап-сценарий Play2Learn по семестрам: плавный рост, горизонт 3 учебных года (6 семестров).

Единица расчёта (юнит) — 1 предмет в 1 семестр за PRICE (оплата вперёд, лаг 1 мес.). Предмет идёт раз в год
и через год продлевается с вероятностью RENEW. Рост считаем в предметах (вуз может взять несколько). ИТМО платит ITMO_PRICE в 1-м, 13-м и 25-м месяце. Месяцы 1–6 — пилот в ИТМО.
Все числа — учебные гипотезы, а не продажи."""
OVER, RES, KEEP = 1.3, 0.1, 0.94
PRICE, ITMO_PRICE, RENEW = 2_200_000, 1_330_000, 0.7
VAR = 30_000            # серверы и ИИ-места на один активный предмет, ₽ в месяц
NEW = [0, 4, 6, 8, 10, 12]   # новых предметов за семестр (кроме ИТМО)
TEAM = {  # на руки, ставки по семестрам 1..6
    'Геймдизайнер-методист':   (150_000, [0.5, 1, 1, 1.5, 2, 2]),
    'Тестировщик':             (150_000, [0.5, 0.5, 1, 1, 1.5, 2]),
    'Разработчик':             (200_000, [0.5, 1, 1, 1.5, 1.5, 2]),
    'Продажи и сопровождение': (120_000, [0, 0.5, 1, 1, 1.5, 2]),
    'Эксперт по алгоритмам':   (100_000, [0, 0.1, 0.1, 0.2, 0.2, 0.2]),
}
SERVERS = [18_000, 30_000, 35_000, 40_000, 45_000, 50_000]   # база, ₽ в месяц; в 1-м — серверы, хостинг и развёртывание пилота
OTHER = [(72_000 + 70_000) / 6, 26_000, 28_000, 30_000, 33_000, 35_000]  # ИИ команды, бух/юрист, связь; в 1-м — строки пилота
MARKETING = [0, 100_000, 150_000, 200_000, 250_000, 300_000]

def run(new=NEW, price=PRICE, months=36):
    cohorts = []          # (месяц старта, размер)
    rows, bal, ce, ci, low = [], 0.0, 0.0, 0.0, (0.0, 0)
    for m in range(1, months + 1):
        s = (m - 1) // 6
        n = new[s] / 6
        if n: cohorts.append((m, n))
        active = 1 + sum(c * RENEW ** ((m - st) // 12) for st, c in cohorts)   # +1 — ИТМО
        inc = sum(c * RENEW ** ((m - 1 - st) // 12) * price * KEEP for st, c in cohorts if m - 1 >= st and (m - 1 - st) % 12 == 0)
        if (m - 1) % 12 == 0: inc += ITMO_PRICE
        team = sum(sal * r[s] for sal, r in TEAM.values()) * OVER
        var = VAR * (active - 1 if m <= 6 else active)
        e = team + SERVERS[s] + OTHER[s] + MARKETING[s] + var
        if s > 0: e *= 1 + RES
        bal += inc - e; ce += e; ci += inc
        if bal < low[0]: low = (bal, m)
        rows.append(dict(m=m, e=e, inc=inc, bal=bal, ce=ce, ci=ci, active=active, team=team, var=var + SERVERS[s], mk=MARKETING[s]))
    pay = next((r['m'] for r in rows if r['m'] > low[1] and r['bal'] >= 0), None)
    return dict(rows=rows, pay=pay, need=-low[0], low_m=low[1], ce=ce, ci=ci)

if __name__ == '__main__':
    r = run()
    print('1-й семестр расходы', round(sum(x['e'] for x in r['rows'][:6])))
    for s in range(6):
        seg = r['rows'][s*6:(s+1)*6]
        print(f"сем {s+1}: новых {NEW[s]:>2}  вузов с услугой к концу {seg[-1]['active']:.1f}  расходы {sum(x['e'] for x in seg)/1e6:.1f}  выручка {sum(x['inc'] for x in seg)/1e6:.1f}  люди {sum(rr[s] for _, rr in TEAM.values()):.1f}")
    print('окупаемость мес', r['pay'], 'сем', (r['pay']-1)//6+1 if r['pay'] else None, 'нужно', round(r['need']/1e6,2), 'дно м', r['low_m'], 'расх', round(r['ce']/1e6,1), 'выр', round(r['ci']/1e6,1))
    for name, k in [('продаж вдвое меньше', .5), ('вчетверо меньше', .25)]:
        rr = run(new=[x*k for x in NEW]); print(name, 'окуп мес', rr['pay'], 'сем', (rr['pay']-1)//6+1 if rr['pay'] else None, 'нужно', round(rr['need']/1e6,2))
    rr = run(new=[0,0]+NEW[2:]); print('2-й семестр без продаж', 'окуп мес', rr['pay'], 'сем', (rr['pay']-1)//6+1 if rr['pay'] else None, 'нужно', round(rr['need']/1e6,2))
