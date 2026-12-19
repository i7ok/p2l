# Стартап-сценарий Play2Learn как услуги: быстрый рост, горизонт 3 года
OVER=1.3; RES=0.1
def stage(m): return 0 if m<=6 else 1 if m<=12 else 2 if m<=24 else 3
NEW_PER_MONTH={0:0,1:1,2:2,3:3}          # новые вузы в месяц
TEAM={ # на руки, людей по этапам: пилот (1-й семестр), 2-й семестр, 2-й учебный год, 3-й учебный год
 'Методист-тестировщик':(150000,(1,1,2,3)),
 'Разработчик':(200000,(.5,1,2,3)),
 'Продажи и сопровождение':(120000,(0,1,2,3)),
 'Эксперт по алгоритмам':(100000,(0,.1,.2,.2)),
}
SERV_BASE={0:0,1:30000,2:40000,3:50000}
OTHER={0:(72000+108000+70000)/6, 1:15000+8000+3000, 2:20000+10000+5000, 3:25000+12000+5000}  # П1 = строки пилота: ИИ 72к, хостинг/серверы/развёртывание 108к, материалы+пилот+мероприятия 70к; дальше ИИ команды, бух/юрист, связь
MARKETING={0:0,1:100000,2:200000,3:300000}
def run(price=2200000, var=30000, renew=.7, keep=.94, itmo_price=1330000, months=36, new=NEW_PER_MONTH, team=TEAM):
    cohorts=[]  # (start, size)
    rows=[]; bal=0; ce=ci=0; low=(0,0); op0=None
    for m in range(1,months+1):
        s=stage(m)
        if new[s]: cohorts.append((m,new[s]))
        # активные вузы и выручка: когорта платит в месяц старта+1 (лаг), затем каждые 12 мес с вероятностью продления
        active=sum(n*renew**((m-c)//12) for c,n in cohorts)
        inc=sum(n*renew**((m-1-c)//12)*price*keep for c,n in cohorts if m-1>=c and (m-1-c)%12==0)
        if (m-1)%12==0: inc+=itmo_price   # ИТМО: пилот в 1-м месяце, дальше та же цена каждый год
        tc=sum(sal*r[s] for sal,r in team.values())*OVER
        e=tc+SERV_BASE[s]+OTHER[s]+MARKETING[s]+var*(active+(1 if m>6 else 0))
        if s>0: e*=1+RES
        bal+=inc-e; ce+=e; ci+=inc
        if bal<low[0]: low=(bal,m)
        if op0 is None and m>6 and inc>=e: op0=m
        rows.append(dict(m=m,e=e,inc=inc,bal=bal,ce=ce,ci=ci,active=active))
    pay=next((r['m'] for r in rows if r['m']>low[1] and r['bal']>=0),None)
    return dict(pay=pay,need=-low[0],low_m=low[1],op0=op0,ce=ce,ci=ci,end_active=rows[-1]['active'],rows=rows)
if __name__=='__main__':
    for price in [600000,900000,1200000]:
        r=run(price)
        print(price,'окупаемость м',r['pay'],'инвестиции',round(r['need']/1e6,2),'млн (дно м',r['low_m'],') расх',round(r['ce']/1e6,1),'прих',round(r['ci']/1e6,1),'вузов к 36 мес',round(r['end_active'],1))
