import sys, json; sys.path.insert(0, sys.argv[1])
import startup as S
FAST={0:0,1:2,2:3,3:4}; SLOW={0:0,1:1,2:2,3:3}
r=S.run(price=2200000,var=30000,new=FAST); slow=S.run(price=2200000,var=30000,new=SLOW)
# категории расходов за 36 мес
cat={'Команда':0,'Серверы и ИИ-места для вузов':0,'Продвижение':0,'Прочее и резерв':0}
for m in range(1,37):
    s=S.stage(m); row=r['rows'][m-1]
    tc=sum(sal*rr[s] for sal,rr in S.TEAM.values())*S.OVER
    var=30000*(row['active']+(1 if m>6 else 0))+S.SERV_BASE[s]
    mk=S.MARKETING[s]
    cat['Команда']+=tc; cat['Серверы и ИИ-места для вузов']+=var; cat['Продвижение']+=mk
    cat['Прочее и резерв']+=row['e']-tc-var-mk
print({k:round(v/1e6,2) for k,v in cat.items()}, round(sum(cat.values())/1e6,2))
print('pay',r['pay'],'inv',round(r['need']),'low',r['low_m'],'exp',round(r['ce']),'inc',round(r['ci']),'active',round(r['end_active'],1))
print('slow pay',slow['pay'],'inv',round(slow['need']))
team=[sum(rr[s] for _,rr in S.TEAM.values()) for s in range(4)]
print('team people by stage',team)
new_by_year=[sum(FAST[S.stage(m)] for m in range(a,b+1)) for a,b in [(1,12),(13,24),(25,36)]]
print('new by year',new_by_year)
d=dict(months=36,price=2200000,itmoPrice=1330000,pilot=1330000,payback=r['pay'],slowPayback=slow['pay'],need=round(r['need']),
 expensesCum=[round(x['ce']) for x in r['rows']],incomeCum=[round(x['ci']) for x in r['rows']],balance=[round(x['bal']) for x in r['rows']],
 active=[round(x['active'],1) for x in r['rows']])
open(sys.argv[2],'w').write('''/* Play2Learn как стартап-услуга: 36 месяцев, быстрый рост.
   Посчитано скриптом по допущениям из README («Стартап-сценарий»): цена 2,2 млн ₽ за семестр (вуз запускает курс раз в год),
   ИТМО — 1,33 млн ₽ за семестр (пилот и дальше та же цена, −40%), новых вузов 2/3/4 в месяц (2-е полугодие / 2-й год / 3-й год),
   продление 70%, оплата за год вперёд с лагом 1 мес. Месяцы 1–6 — пилот в ИТМО за 1 330 000 ₽.
   Это учебные гипотезы, не продажи. */
window.FINANCE = '''+json.dumps(d,ensure_ascii=False)+';\n')
