/* ---------- Risk analysis ---------- */
let riskLandlordId = null, riskFilter = 'all';
const RISK_LEVELS = {
  low:  {k:'low',  label:'Low',    color:'var(--teal)'},
  med:  {k:'med',  label:'Medium', color:'var(--amber)'},
  high: {k:'high', label:'High',   color:'var(--red)'}
};
function riskLevel(score){ return score>=55 ? RISK_LEVELS.high : score>=30 ? RISK_LEVELS.med : RISK_LEVELS.low; }
function rkShort(m){ return m.due ? Math.max(0, 1 - m.paid/m.due) : 0; }

/* Score a tenant 0-100 (higher = riskier) from their payment history. Every point is explained in `factors`. */
function tenantRisk(t, l){
  const h = t.history || [], n = h.length, factors = [];
  const add = (label, detail, pts, max) => factors.push({label, detail, pts: Math.round(pts*10)/10, max});

  // 1. recent months, newest weighted most
  const W = [1,.85,.7,.55,.4,.3], rec = h.slice(0,6);
  const wsum = W.slice(0,rec.length).reduce((a,b)=>a+b,0) || 1;
  const recShort = rec.reduce((a,m,i)=>a+rkShort(m)*W[i],0) / wsum;
  const missed6 = rec.filter(m=>m.status!=='paid').length;
  add('Recent payments', rec.length ? `${missed6} of the last ${rec.length} months not paid in full` : 'No recent history', recShort*40, 40);

  // 2. this month
  const curShort = t.rent ? Math.max(0, 1 - t.paid/t.rent) : 0;
  const cur = t.status==='overdue' ? 20 : t.status==='partial' ? 8 + 8*curShort : 0;
  add('This month', t.status==='overdue' ? 'Nothing paid yet' : t.status==='partial' ? `${money(t.paid)} of ${money(t.rent)} paid` : 'Paid in full', cur, 20);

  // 3. months behind in a row
  let streak = 0; for(const m of h){ if(m.status!=='paid') streak++; else break; }
  add('Months behind in a row', streak ? `${streak} month${streak>1?'s':''} in a row` : 'Not behind', Math.min(5,streak)*3, 15);

  // 4. whole tenancy
  const unpaid = h.filter(m=>m.status!=='paid').length, rate = n ? unpaid/n : 0;
  add('Whole tenancy', n ? `${unpaid} of ${n} months not paid in full` : 'No history', Math.min(15, rate*30), 15);

  // 5. paying late
  const dueDay = t.due || 5, lates = [];
  h.slice(0,12).forEach(m=>{ const d = m.date && parseInt(m.date.split(' ')[1],10); if(d) lates.push(Math.max(0, d - dueDay)); });
  const avgLate = lates.length ? lates.reduce((a,b)=>a+b,0)/lates.length : 0;
  add('Pays late', avgLate>=1 ? `About ${Math.round(avgLate)} day${Math.round(avgLate)===1?'':'s'} after the ${dueDay}${ordinalSuffix(dueDay)}${t.due?'':' (due date not set)'}` : 'Pays on time', Math.min(10, avgLate*1.2), 10);

  // 6. trend: last 6 months vs the 18 before that
  const prior = h.slice(6,24);
  const priorShort = prior.length ? prior.reduce((a,m)=>a+rkShort(m),0)/prior.length : recShort;
  const delta = recShort - priorShort;
  let trend = 'steady', tp = 0;
  if(delta > .12){ trend = 'worse';  tp =  5*Math.min(1, delta/.4); }
  if(delta < -.12){ trend = 'better'; tp = -5*Math.min(1, -delta/.4); }
  add('Trend', trend==='worse' ? 'Getting worse than before' : trend==='better' ? 'Improving on before' : 'Steady', tp, 5);

  // 7. long tenancy is a protective factor
  const tp2 = n>=96 ? -4 : n>=60 ? -2 : 0;
  add('Length of tenancy', n ? `Lived here ${tenureLabel(n)}` : 'New tenant', tp2, 4);

  const raw = factors.reduce((a,f)=>a+f.pts,0);
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const level = riskLevel(score);
  const arrears12 = h.slice(0,12).reduce((a,m)=>a+Math.max(0,m.due-m.paid),0);
  const onTime12 = h.slice(0,12).length ? Math.round(h.slice(0,12).filter(m=>m.status==='paid').length/h.slice(0,12).length*100) : 100;
  const recommend = level.k==='high'
    ? (t.status==='overdue' ? 'Contact them today and agree a payment date. If arrears pass two months, consider a written notice.'
                            : 'Offer a payment plan and send a reminder three days before the due date.')
    : level.k==='med' ? 'Send an automatic reminder before the due date and keep an eye on the next two months.'
                      : 'No action needed. This tenant pays reliably.';
  return {t, l, score, level, trend, factors, streak, avgLate, arrears12, onTime12, recommend};
}

/* Risk for one landlord's portfolio */
function landlordRisk(l){
  const tenants = l.tenants.map(t=>tenantRisk(t,l));
  const rentTotal = l.tenants.reduce((a,t)=>a+t.rent,0), paidTotal = l.tenants.reduce((a,t)=>a+t.paid,0);
  const expTotal = l.expenses.reduce((a,e)=>a+e.amount,0);
  const wScore = rentTotal ? tenants.reduce((a,r)=>a+r.score*r.t.rent,0)/rentTotal : 0;
  const atRisk = tenants.filter(r=>r.level.k==='high').reduce((a,r)=>a+r.t.rent,0);
  const occupied = l.tenants.length, vacant = Math.max(0, l.houses - occupied);
  const vacantPct = l.houses ? vacant/l.houses : 0;
  const avgRent = occupied ? rentTotal/occupied : 0;
  const collectionRate = rentTotal ? paidTotal/rentTotal : 1;
  const expRatio = paidTotal ? expTotal/paidTotal : 0;
  const score = Math.max(0, Math.min(100, Math.round(wScore*.65 + vacantPct*35 + (collectionRate<.85 ? (.85-collectionRate)*60 : 0) + (expRatio>.2 ? (expRatio-.2)*40 : 0))));
  return {l, tenants, rentTotal, paidTotal, expTotal, wScore, atRisk, atRiskPct: rentTotal? atRisk/rentTotal : 0,
          occupied, vacant, vacantLoss: Math.round(vacant*avgRent), collectionRate, expRatio, score, level: riskLevel(score),
          commissionAtRisk: Math.round(atRisk*l.commissionRate)};
}

/* Whole-portfolio picture + auto-detected alerts */
function portfolioRisk(landlords){
  const lr = landlords.map(landlordRisk);
  const tenants = lr.flatMap(x=>x.tenants);
  const rent = lr.reduce((a,x)=>a+x.rentTotal,0);
  const score = rent ? Math.round(lr.reduce((a,x)=>a+x.score*x.rentTotal,0)/rent) : 0;
  const count = {low:0, med:0, high:0}; tenants.forEach(r=>count[r.level.k]++);
  const alerts = [];
  const sev = {high:0, med:1, low:2};
  tenants.forEach(r=>{
    const t=r.t;
    if(r.streak>=2) alerts.push({sev:'high', tenant:r, title:`${t.name} is ${r.streak} months behind`, detail:`${money(r.arrears12)} unpaid in the last 12 months · Unit ${t.unit}, ${r.l.name}`});
    else if(r.level.k==='high') alerts.push({sev:'high', tenant:r, title:`${t.name} is high risk (score ${r.score})`, detail:`${r.factors[0].detail} · Unit ${t.unit}, ${r.l.name}`});
    else if(r.trend==='worse' && r.level.k!=='low') alerts.push({sev:'med', tenant:r, title:`${t.name}'s payments are getting worse`, detail:`Compared with the past year or two · Unit ${t.unit}, ${r.l.name}`});
    if(r.avgLate>=7 && r.streak<2) alerts.push({sev:'med', tenant:r, title:`${t.name} usually pays late`, detail:`About ${Math.round(r.avgLate)} days after the due date · Unit ${t.unit}, ${r.l.name}`});
  });
  lr.forEach(x=>{
    const l=x.l;
    const top = [...x.tenants].sort((a,b)=>b.t.rent-a.t.rent)[0];
    x.tenants.filter(r=>r.level.k==='high' && x.rentTotal && r.t.rent/x.rentTotal>=.25).forEach(r=>
      alerts.push({sev:'high', landlord:x, title:`${l.name} relies on a high-risk tenant`, detail:`${r.t.name} pays ${Math.round(r.t.rent/x.rentTotal*100)}% of this landlord's rent`}));
    if(x.vacant>0) alerts.push({sev: x.vacant/l.houses>=.3 ? 'med' : 'low', landlord:x, title:`${l.name}: ${x.vacant} of ${l.houses} units vacant`, detail:`About ${money(x.vacantLoss)} a month not coming in`});
    if(x.collectionRate<.6) alerts.push({sev:'high', landlord:x, title:`${l.name}: only ${Math.round(x.collectionRate*100)}% of rent collected`, detail:`${money(x.rentTotal-x.paidTotal)} still outstanding this month`});
    else if(x.collectionRate<.8) alerts.push({sev:'med', landlord:x, title:`${l.name}: ${Math.round(x.collectionRate*100)}% of rent collected`, detail:`${money(x.rentTotal-x.paidTotal)} still outstanding this month`});
    if(x.expRatio>.25) alerts.push({sev:'med', landlord:x, title:`${l.name}: expenses are ${Math.round(x.expRatio*100)}% of collections`, detail:`${money(x.expTotal)} of ${money(x.paidTotal)} collected`});
  });
  alerts.sort((a,b)=>sev[a.sev]-sev[b.sev]);
  return {lr, tenants, rent, score, level: riskLevel(score), count, alerts,
          atRisk: lr.reduce((a,x)=>a+x.atRisk,0), commissionAtRisk: lr.reduce((a,x)=>a+x.commissionAtRisk,0),
          vacant: lr.reduce((a,x)=>a+x.vacant,0), vacantLoss: lr.reduce((a,x)=>a+x.vacantLoss,0)};
}

