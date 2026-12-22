/* ---------- demo tenure: every tenant has lived here 5-10 years ----------
   m = months lived (60-120), p = share of months paid in full, q = share paid partially (rest overdue) */
(function seedTenure(){
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const PROFILE={
    'A2-KAM':{m:110,p:.90,q:.08}, 'A3-KAM':{m:79,p:.70,q:.20}, 'B1-KAM':{m:63,p:.62,q:.20}, 'B2-KAM':{m:118,p:.96,q:.03},
    'C1-MWA':{m:89,p:.94,q:.05},  'C2-MWA':{m:105,p:.93,q:.05}, 'C3-MWA':{m:61,p:.60,q:.30},
    'D1-NJO':{m:82,p:.66,q:.14},  'D2-NJO':{m:114,p:.97,q:.02}, 'D3-NJO':{m:85,p:.92,q:.06},
    'A1-KAM':{m:115,p:0.72,q:0.2},
    'C4-MWA':{m:92,p:0.97,q:0.04},
    'D4-NJO':{m:105,p:0.6,q:0.2},
    'E1-OTI':{m:105,p:0.97,q:0.04},
    'E2-OTI':{m:72,p:0.97,q:0.04},
    'E3-OTI':{m:83,p:0.6,q:0.2},
    'E4-OTI':{m:113,p:0.88,q:0.04},
    'F1-OTI':{m:113,p:0.97,q:0.04},
    'F2-OTI':{m:69,p:0.97,q:0.04},
    'F3-OTI':{m:75,p:0.6,q:0.2},
    'F4-OTI':{m:104,p:0.72,q:0.2},
    'G1-OTI':{m:65,p:0.6,q:0.2},
    'G2-OTI':{m:60,p:0.72,q:0.2},
    'H1-WAM':{m:61,p:0.88,q:0.04},
    'H2-WAM':{m:69,p:0.92,q:0.04},
    'H3-WAM':{m:62,p:0.97,q:0.04},
    'H4-WAM':{m:101,p:0.72,q:0.2},
    'H5-WAM':{m:115,p:0.97,q:0.04},
    'J1-KIP':{m:89,p:0.95,q:0.04},
    'J2-KIP':{m:74,p:0.92,q:0.04},
    'J3-KIP':{m:114,p:0.6,q:0.2},
    'J4-KIP':{m:96,p:0.92,q:0.04},
    'K1-KIP':{m:66,p:0.92,q:0.04},
    'K2-KIP':{m:78,p:0.88,q:0.04},
    'K3-KIP':{m:66,p:0.88,q:0.04},
    'K4-KIP':{m:80,p:0.95,q:0.04},
    'L1-AKI':{m:87,p:0.72,q:0.2},
    'L2-AKI':{m:112,p:0.6,q:0.2},
    'L3-AKI':{m:109,p:0.95,q:0.04},
    'M1-AKI':{m:70,p:0.88,q:0.04},
    'M2-AKI':{m:87,p:0.88,q:0.04},
    'M3-AKI':{m:94,p:0.92,q:0.04},
    'N1-MAI':{m:94,p:0.72,q:0.2},
    'N2-MAI':{m:101,p:0.88,q:0.04},
    'N3-MAI':{m:90,p:0.6,q:0.2},
    'N4-MAI':{m:105,p:0.6,q:0.2},
    'N5-MAI':{m:82,p:0.6,q:0.2},
    'N6-MAI':{m:91,p:0.72,q:0.2},
    'N7-MAI':{m:94,p:0.6,q:0.2}
  };
  let seed=11; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
  const r500=n=>Math.max(4000,Math.round(n/500)*500);
  DATA.landlords.forEach(l=>l.tenants.forEach(t=>{
    const pr=PROFILE[t.acct]; if(!pr||t.since||!t.history||!t.history.length) return;
    const h=t.history;
    h[0].paid=t.paid; h[0].status=t.status; if(t.status==='overdue') delete h[0].date;   // newest month always matches the tenant's current figures
    const old=h[h.length-1], base=old.due, dd=t.due||((t.acct.charCodeAt(1)%7)+2);
    let mi=MON.indexOf(old.month.split(' ')[0]), y=+old.month.split(' ')[1];
    for(let k=1; h.length<pr.m; k++){
      mi--; if(mi<0){ mi=11; y--; }
      const due=r500(base/Math.pow(1.06,Math.floor((k-1)/12)));        // rent was lower in earlier years
      const x=rnd(), status=x<pr.p?'paid':x<pr.p+pr.q?'partial':'overdue';
      let paid=status==='paid'?due:status==='partial'?r500(due*(.3+rnd()*.55)):0;
      if(status==='partial'&&paid>=due) paid=due-500;
      const rec={month:MON[mi]+' '+y,due,paid,status};
      if(status!=='overdue'){
        const day=dd+(status==='paid'?Math.floor(rnd()*5)-1:3+Math.floor(rnd()*14));
        rec.date=MON[mi]+' '+Math.min(28,Math.max(1,day));
      }
      h.push(rec);
    }
    t.since=h[h.length-1].month;
  }));
})();

// houses is derived from the landlord's plots so older code keeps working
//#if app
DATA.landlords.forEach(l=>{ l.houses = (l.plots||[]).reduce((a,p)=>a+p.houses,0); if(typeof l.commissionRate!=='number'||isNaN(l.commissionRate)) l.commissionRate=0.1; });
//#else
DATA.landlords.forEach(l=>{ l.houses = (l.plots||[]).reduce((a,p)=>a+p.houses,0); l.commissionRate=(JSON.parse(localStorage.getItem('rf_host_rates')||'{}')[l.id])||0; });
//#endif
