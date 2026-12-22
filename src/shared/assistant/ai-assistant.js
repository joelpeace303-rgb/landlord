(function(){
  if(window.__ai) return;
  const $=(s,r)=>(r||document).querySelector(s);
  const sum=(a,f)=>a.reduce((x,y)=>x+f(y),0), pc=(a,b)=>b?Math.round(a/b*100):0;
  const coll=l=>sum(l.tenants,t=>t.paid), due=l=>sum(l.tenants,t=>t.rent), exps=l=>sum(l.expenses,e=>e.amount);
  const agentCut=l=>Math.round(coll(l)*l.commissionRate), caretCut=l=>Math.round(coll(l)*l.caretakerRate);
  const scope=()=>session&&(session.role==='landlord'||session.role==='caretaker')?DATA.landlords.filter(l=>l.id===session.landlordId):DATA.landlords;
  const isAgent=()=>session&&session.role==='agent';
  const first=()=>((session&&session.name)||'').split(' ')[0]||'there';
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const TABS=[[/overview|home|dashboard/,'Overview'],[/collection/,'Collections'],[/earning/,'Earnings'],[/expense/,'Expenses'],[/financ|balance sheet|ledger|books|accounting/,'Finance'],[/risk/,'Risk analysis'],[/setting|preferences|profile/,'Settings'],[/payout|breakdown/,'Payout breakdown'],[/landlord/,'Landlords']];
  const navItems=()=>[...document.querySelectorAll('#navItems .nav-item')];
  const myTabs=()=>navItems().map(n=>n.textContent.trim());
  function goTab(label){ const el=navItems().find(n=>n.textContent.trim().toLowerCase()===label.toLowerCase()); if(!el) return false; el.click(); return true; }
  const sm=(open)=>{ const s=document.getElementById('sidebar'); if(s&&s.classList.contains('open')&&window.closeSidebar) closeSidebar(); };

  /* forgiving tab matching: typos and partial words ("finanace", "fin", "colections") */
  const TABKW={overview:'Overview',dashboard:'Overview',collections:'Collections',collection:'Collections',earnings:'Earnings',expenses:'Expenses',finance:'Finance',financial:'Finance',finances:'Finance',settings:'Settings',preferences:'Settings',profile:'Settings',payout:'Payout breakdown',breakdown:'Payout breakdown',risk:'Risk analysis',landlords:'Landlords',landlord:'Landlords'};
  const _lev=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t;}}return d[b.length];};
  function fuzzyTab(q){
    const ws=q.trim().split(' ').filter(w=>w.length>=3), ks=Object.keys(TABKW);
    for(const w of ws){ for(const k of ks){ if(k.startsWith(w)||(w.length>=4&&_lev(w,k)<=(k.length>6?2:1))) return [null,TABKW[k]]; } }
    return null;
  }
  /* typo repair: "expsense" -> "expense", "colections" -> "collections" before any intent is matched */
  const VOCAB=['morning','afternoon','evening','goodbye','thanks','welcome','congrats','motivate','motivation','encourage','joke','funny','tired','stressed','asante','mzuri','habari','hujambo','expense','expenses','spent','spend','bills','collection','collections','collected','earning','earnings','commission','payout','tenant','tenants','landlord','landlords','vacant','vacancy','vacancies','occupancy','occupied','outstanding','overdue','unpaid','arrears','defaulter','finance','financial','overview','dashboard','settings','preferences','profile','risky','riskiest','liabilities','liability','assets','equity','payables','caretaker','caretakers','breakdown','balance','profit','income','revenue','position','navigate','analysis'];
  function fixTypos(q){
    const names=new Set(); try{ DATA.landlords.forEach(l=>{ l.name.toLowerCase().split(/\s+/).forEach(w=>names.add(w)); l.tenants.forEach(t=>t.name.toLowerCase().replace(/\./g,'').split(/\s+/).forEach(w=>names.add(w))); }); }catch(e){}
    return q.split(' ').map(w=>{
      if(w.length<5||VOCAB.includes(w)||names.has(w)||/\d/.test(w)) return w;
      let best=null,bd=9;
      for(const k of VOCAB){ if(Math.abs(k.length-w.length)>2) continue; const d=_lev(w,k); if(d<bd){bd=d;best=k;} }
      const max=w.length>=7?2:1;
      return best&&bd<=max?best:w;
    }).join(' ');
  }
  /* ---------- "brief me" as a flowchart: expected -> collected -> paid / part / none -> outstanding -> who to chase -> next step ---------- */
  function briefFlow(S,ll,c,d){
    const nm=t=>t.name.replace(/\.$/,'');
    const all=S.flatMap(l=>l.tenants.map(t=>({t,l})));
    if(!all.length) return null;
    const cnt=k=>all.filter(x=>x.t.status===k).length, np=cnt('paid'), npt=cnt('partial'), nov=cnt('overdue');
    const owing=all.filter(x=>x.t.status!=='paid').sort((a,b)=>(b.t.rent-b.t.paid)-(a.t.rent-a.t.paid));
    const owedOf=st=>all.filter(x=>x.t.status===st).reduce((a,x)=>a+(x.t.rent-x.t.paid),0);
    const plots=S.reduce((a,l)=>a+(l.plots?l.plots.length:0),0), p=pc(c,d), today=new Date().getDate();
    const soon=owing.filter(x=>x.t.due&&x.t.due>=today&&x.t.due<=today+3);
    const TEAL='#5ED3A8', AMB='#F0B45A', RED='#FF7A6B', BLUE='#6f9bff';
    const tn=n=>n+' tenant'+(n===1?'':'s');
    const levels=[];
    levels.push({t:'node',item:{l:'Rent expected',v:money(d),s:(plots?plots+' plot'+(plots===1?'':'s')+' · ':'')+tn(all.length),c:BLUE}});
    levels.push({t:'node',item:{l:'Collected so far',v:money(c),s:p+'% of the rent',p:p,c:TEAL}});
    levels.push({t:'split',items:[
      {l:'Paid in full',v:String(np),s:tn(np).replace(/^\d+ /,''),p:pc(np,all.length),c:TEAL},
      {l:'Part paid',v:String(npt),s:npt?money(owedOf('partial'))+' left':'none',p:pc(npt,all.length),c:AMB},
      {l:'Nothing paid',v:String(nov),s:nov?money(owedOf('overdue'))+' owed':'none',p:pc(nov,all.length),c:RED}]});
    let top=null;
    if(owing.length){
      top=owing[0];
      levels.push({t:'node',item:{l:'Still outstanding',v:money(d-c),s:'across '+tn(owing.length),c:owing.some(x=>x.t.status==='overdue')?RED:AMB}});
      const sp=[{l:'Biggest balance',v:money(top.t.rent-top.t.paid),s:nm(top.t)+(S.length>1?' · '+top.l.name.split(' ')[0]:''),c:RED}];
      try{ const P=portfolioRisk(S); sp.push({l:'Risk watch',v:P.count.high+' high',s:P.count.med+' medium · '+money(P.atRisk)+' at risk',c:P.count.high?RED:P.count.med?AMB:TEAL}); }catch(e){}
      sp.push({l:'Due in 3 days',v:String(soon.length),s:soon.length?soon.slice(0,2).map(x=>nm(x.t).split(' ')[0]).join(', ')+(soon.length>2?' +'+(soon.length-2):''):'nobody unpaid',c:soon.length?AMB:TEAL});
      levels.push({t:'split',items:sp});
      const cut=isAgent()?sum(S,agentCut):0;
      levels.push({t:'node',item:{l:'Next step',v:'Follow up with '+nm(top.t).split(' ')[0],s:'Start with the biggest balance'+(isAgent()?' · your commission so far '+money(cut):''),c:TEAL,end:1}});
    } else {
      levels.push({t:'node',item:{l:'All paid up',v:'Nothing outstanding',s:'Every tenant has paid in full',c:TEAL,end:1}});
    }
    const text=`${ll?ll.name+': ':''}${money(c)} of ${money(d)} is collected, ${p}%. ${owing.length?`${money(d-c)} is still outstanding across ${tn(owing.length)}, the biggest balance being ${nm(top.t)} at ${money(top.t.rent-top.t.paid)}.`:'Everyone is paid up.'}`;
    return {text,viz:{type:'flow',title:ll?ll.name:'Your portfolio',levels}};
  }
  /* ---------- intent engine (works offline on live app data) ---------- */
  /* ---------- lookups: a tenant, a plot, a landlord or a unit, by name ---------- */
  const act=(label,fn)=>({label,fn});
  const LSTOP=new Set('the a an of for about info information details detail tell me show give what whats is are how hows who whos status tenant tenants landlord landlords plot plots per by their his her name summary profile history payments payment on in at to and please can you display see view check get list all every want need i my own paid owes owe from with under under properties property houses house collections collection collected collect performance data doing numbers figures overview much has have got this month tenant\'s landlord\'s'.split(' '));
  const ltoks=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  const lmatch=(q,e)=>e===q||(q.length>=3&&e.startsWith(q));
  const ord=n=>{ n=Number(n); if(!n) return ''; const s=['th','st','nd','rd'], v=n%100; return n+(s[(v-20)%10]||s[v]||s[0]); };
  const SC={paid:'#5ED3A8',partial:'#F0B45A',overdue:'#FF7A6B'};
  const owedOf=t=>Math.max(0,(t.rent||0)-(t.paid||0));
  /* which tenants belong to a plot: by id, by name, or all of them when the landlord has one plot */
  const inPlot=(l,p,t)=>{ if((l.plots||[]).length===1) return true; if(t.plot&&(t.plot===p.id||ltoks(t.plot).join(' ')===ltoks(p.name).join(' '))) return true; return !!p.name&&plotName(l,t)===p.name; };
  const plotTenants=(l,p)=>l.tenants.filter(t=>inPlot(l,p,t));
  const loose=l=>l.tenants.filter(t=>!(l.plots||[]).some(p=>inPlot(l,p,t)));
  function tenantAnswer(l,t){
    const r=tenantRisk(t,l), pl=plotName(l,t), bal=owedOf(t), h=(t.history||[]).slice(0,6);
    const nPaid=h.filter(m=>m.status==='paid').length, nPart=h.filter(m=>m.status==='partial').length, nNone=h.filter(m=>m.status==='overdue').length;
    const st=t.status==='paid'?'has paid in full this month':t.status==='partial'?`has paid ${money(t.paid)} of ${money(t.rent)}`:'has not paid yet this month';
    const dep=t.deposit&&Number(t.deposit.amount)>0?` Deposit held is ${money(t.deposit.amount)}.`:'';
    const text=`${t.name} lives in unit ${t.unit}${pl?' at '+pl:''}, under ${l.name}. Rent is ${money(t.rent)} a month, due on the ${ord(t.due)||'5th'}. ${t.name.split(' ')[0]} ${st}${bal?`, so ${money(bal)} is still owed`:''}.`
      +(h.length?` In the last ${h.length} month${h.length>1?'s':''}: ${nPaid} paid in full${nPart?`, ${nPart} part-paid`:''}${nNone?`, ${nNone} with nothing paid`:''}.`:'')
      +` Risk is ${r.level.label.toLowerCase()} at ${r.score} out of 100.${dep}${t.phone?` Phone ${t.phone}.`:''} Account number ${t.acct}.`;
    const acts=[act('Payment history',()=>showTenantHistory(t.acct)),act('Risk details',()=>openRiskModal(t.acct))];
    if(isAgent()) acts.push(act('Open '+l.name.split(' ')[0],()=>{ renderLandlordDrilldown(l.id); sm(); }));
    return {title:t.name,text,actions:acts,viz:{type:'months',rows:(t.history||[]).slice(0,12).reverse().map(m=>({l:(m.month||'').slice(0,1),p:pc(m.paid,m.due),c:m.status==='paid'?'#5ED3A8':m.status==='partial'?'#F0B45A':'#FF7A6B'}))}};
  }
  function tenantRows(arr,max){ return arr.slice().sort((a,b)=>owedOf(b.t)-owedOf(a.t)).slice(0,max||12).map(x=>{ const q=pc(x.t.paid,x.t.rent); return {l:x.t.name.replace(/\.$/,'')+(x.t.unit?' · '+x.t.unit:''),v:q+'%',p:Math.max(2,q),c:SC[x.t.status]||'#5ED3A8'}; }); }
  function plotAnswer(l,p){
    const ts=plotTenants(l,p), houses=Number(p.houses)||ts.length, vac=Math.max(0,houses-ts.length), lo=loose(l);
    const c=sum(ts,t=>t.paid||0), d=sum(ts,t=>t.rent||0), unpaid=ts.filter(t=>t.status!=='paid').sort((a,b)=>owedOf(b)-owedOf(a));
    const text=`${p.name} belongs to ${l.name}${p.county?' ('+p.county+' County)':''}. It has ${houses} house${houses===1?'':'s'}, ${ts.length} let and ${vac} vacant. This month ${money(c)} of ${money(d)} is collected, ${pc(c,d)} percent.`
      +(unpaid.length?` ${unpaid.length} tenant${unpaid.length>1?'s have':' has'} not settled: ${unpaid.slice(0,4).map(t=>t.name.replace(/\.$/,'')+' '+money(owedOf(t))).join(', ')}${unpaid.length>4?' and others':''}.`:' Everyone here has paid in full.')+(lo.length&&(l.plots||[]).length>1?` Note: ${lo.length} of ${l.name.split(' ')[0]}'s tenants are not assigned to a plot yet, so they are not counted here.`:'');
    const pacts=isAgent()?[act('Open '+l.name.split(' ')[0],()=>{ renderLandlordDrilldown(l.id); sm(); })]:[]; if(lo.length&&(l.plots||[]).length>1) pacts.unshift(act('See all '+l.name.split(' ')[0]+'\'s tenants',()=>{ const r=landlordAnswer(l,true); msg(r.text,'bot',r.actions,r.viz); }));
    return {title:p.name,text,actions:pacts,show:isAgent()?()=>renderLandlordDrilldown(l.id):undefined,viz:ts.length?{type:'bars',rows:tenantRows(ts.map(t=>({t})))}:undefined};
  }
  function landlordAnswer(l,wantTenants){
    const ts=l.tenants, c=coll(l), d=due(l), unpaid=ts.filter(t=>t.status!=='paid').sort((a,b)=>owedOf(b)-owedOf(a)), ex=sum(l.expenses||[],e=>e.amount);
    const text=`${l.name} has ${l.plots.length} plot${l.plots.length===1?'':'s'} and ${ts.length} tenant${ts.length===1?'':'s'}. This month ${money(c)} of ${money(d)} is collected, ${pc(c,d)} percent.`
      +(isAgent()?` Your commission is ${money(agentCut(l))}.`:'')+(ex?` Expenses so far are ${money(ex)}.`:'')
      +(unpaid.length?` ${unpaid.length} tenant${unpaid.length>1?'s':''} still owe, the biggest being ${unpaid[0].name.replace(/\.$/,'')} at ${money(owedOf(unpaid[0]))}.`:' Everyone has paid in full.');
    const plotRows=l.plots.map(p=>{ const pt=plotTenants(l,p), pcC=pc(sum(pt,t=>t.paid||0),sum(pt,t=>t.rent||0)); return {l:p.name,v:pcC+'%',p:Math.max(2,pcC),n:pt.length}; });
    if(l.plots.length>1){ const lo=loose(l); if(lo.length){ const pcC=pc(sum(lo,t=>t.paid||0),sum(lo,t=>t.rent||0)); plotRows.push({l:'No plot assigned',v:pcC+'%',p:Math.max(2,pcC),n:lo.length}); } }
    const acts=[]; if(isAgent()){ acts.push(act('Open '+l.name.split(' ')[0],()=>{ renderLandlordDrilldown(l.id); sm(); })); if(window.rfReport) acts.push(act('Monthly report',()=>rfReport(l.id))); }
    const brk=plotRows.length>1?' By plot: '+plotRows.map(r=>r.l+' '+r.v+' ('+r.n+' tenants)').join('; ')+'.':'';
    const trows=tenantRows(ts.map(t=>({t})),22), cm=sum(ts,t=>Math.round((t.paid||0)*l.commissionRate)), D=d||1;
    const money3=[{l:'Collected',v:money(c),p:Math.max(2,pc(c,D))},{l:'Still owed',v:money(Math.max(0,d-c)),p:Math.max(2,pc(Math.max(0,d-c),D))}].concat(isAgent()?[{l:'Your commission',v:money(cm),p:Math.max(2,pc(cm,D))}]:[]).concat(ex?[{l:'Expenses',v:money(ex),p:Math.max(2,pc(ex,D))}]:[]);
    const modes=[]; if(plotRows.length>1) modes.push({k:'By plot',rows:plotRows,text}); modes.push({k:'By tenant',rows:trows,text}); modes.push({k:'Money',rows:money3,text});
    const main=modes[0];
    return {title:l.name,text:text+brk,actions:acts,show:isAgent()?()=>renderLandlordDrilldown(l.id):'Collections',viz:{type:'bars',rows:main.rows,modes:modes.length>1?modes:undefined}};
  }
  function deliver(r){
    if(r.viz&&window.rfs) r.actions=[{label:'Full-page chart',fn:()=>rfs.show(r)}].concat(r.actions||[]);
    msg(r.text,'bot',r.actions,r.viz); cap('Assistant',r.text);
    if(autoShow&&r.viz&&window.rfs) rfs.show(r);
    if(autoShow&&r.show){ try{ typeof r.show==='string'?goTab(r.show):r.show(); sm(); }catch(e){} }
    hist.push({role:'assistant',content:r.text}); speak(r.text);
  }
  /* ---------- trends and projections: last N months, per landlord / plot / tenant ---------- */
  const TSTOP=new Set('trend trends projection projections project predict forecast statistics stats static statics performance progress month months last past previous next each per by compare comparison how has have been doing done over for in the and'.split(' '));
  const regress=ys=>{ const n=ys.length; if(n<2) return {slope:0,next:ys[0]||0}; const xm=(n-1)/2, ym=ys.reduce((a,b)=>a+b,0)/n; let nu=0,de=0; ys.forEach((y,i)=>{ nu+=(i-xm)*(y-ym); de+=(i-xm)*(i-xm); }); const sl=de?nu/de:0; return {slope:sl,next:Math.max(0,Math.min(100,ym+sl*(n-xm)))}; };
  const monthsOf=(ts,N)=>ovMonthly(ts,N).filter(m=>m.due>0);
  function trendFor(name,ts,N,scopeTxt){
    const ms=monthsOf(ts,N); if(ms.length<2) return {title:name,text:`There is not enough payment history for ${name} to show a trend yet.`};
    const pcs=ms.map(m=>pc(m.paid,m.due)), tp=sum(ms,m=>m.paid), td=sum(ms,m=>m.due), avg=pc(tp,td), best=ms[pcs.indexOf(Math.max(...pcs))], worst=ms[pcs.indexOf(Math.min(...pcs))];
    const rg=regress(pcs), nxt=Math.round(rg.next), last=ms[ms.length-1], nextLbl=OV_MON[(OV_MON.indexOf(last.label)+1)%12], curDue=sum(ts,t=>t.rent||0), nxtAmt=Math.round(curDue*nxt/100);
    const dir=Math.abs(rg.slope)<1.5?'steady':rg.slope>0?'improving':'falling', pts=Math.abs(Math.round(rg.slope));
    const short=ms.length<N?` (only ${ms.length} months of history exist)`:'';
    const text=`Over the last ${ms.length} months${short}, ${name==='Your whole portfolio'?'your whole portfolio':name} collected ${avg} percent on average: ${money(tp)} of ${money(td)}. Best month was ${best.label} at ${Math.max(...pcs)} percent, weakest ${worst.label} at ${Math.min(...pcs)}. The trend is ${dir}${dir==='steady'?'':' by about '+pts+' point'+(pts===1?'':'s')+' a month'}. If it continues, ${nextLbl} should land near ${nxt} percent, about ${money(nxtAmt)} of ${money(curDue)}. This is an estimate from past months, not a promise.`;
    const col=v=>v>=80?'#5ED3A8':v>=50?'#F0B45A':'#FF7A6B';
    const rowsPct=ms.map((m,i)=>({l:m.label+' '+String(m.year).slice(2),v:pcs[i]+'%',p:Math.max(2,pcs[i]),c:col(pcs[i])}));
    const rowsAmt=ms.map(m=>({l:m.label+' '+String(m.year).slice(2),v:money(m.paid),p:Math.max(2,pc(m.paid,Math.max(...ms.map(x=>x.due)))),c:col(pc(m.paid,m.due))}));
    const rowsProj=rowsPct.concat([{l:nextLbl+' (est.)',v:nxt+'%',p:Math.max(2,nxt),c:'#6f9bff'}]);
    const modes=[{k:'Collection %',rows:rowsPct,text},{k:'Collected KSh',rows:rowsAmt,text},{k:'With projection',rows:rowsProj,text}];
    return {title:name+' · last '+ms.length+' months',text,viz:{type:'bars',rows:rowsPct,modes}};
  }
  function groupTrend(label,groups,N){
    /* groups: [{name,ts}] -> one row each, average % over the window and the direction */
    const out=groups.map(g=>{ const ms=monthsOf(g.ts,N); if(ms.length<2) return null; const pcs=ms.map(m=>pc(m.paid,m.due)), rg=regress(pcs); return {name:g.name,avg:pc(sum(ms,m=>m.paid),sum(ms,m=>m.due)),slope:Math.round(rg.slope),next:Math.round(rg.next),n:ms.length,g}; }).filter(Boolean).sort((a,b)=>a.avg-b.avg);
    if(!out.length) return {title:label,text:`There is not enough history to compare ${label.toLowerCase()} yet.`};
    const col=v=>v>=80?'#5ED3A8':v>=50?'#F0B45A':'#FF7A6B', arrow=s=>s>=2?' ↑':s<=-2?' ↓':' →';
    const rows=out.map(o=>({l:o.name,v:o.avg+'%'+arrow(o.slope),p:Math.max(2,o.avg),c:col(o.avg)}));
    const proj=out.map(o=>({l:o.name,v:o.next+'%',p:Math.max(2,o.next),c:'#6f9bff'}));
    const worst=out[0], best=out[out.length-1], fall=out.filter(o=>o.slope<=-2).sort((a,b)=>a.slope-b.slope)[0];
    const text=`${label} over the last ${out[0].n} months, lowest to highest. ${worst.name} is weakest at ${worst.avg} percent on average, and ${best.name} is strongest at ${best.avg}.${fall?` ${fall.name} is slipping fastest, about ${Math.abs(fall.slope)} points a month.`:''} The projection tab shows where each is heading next month if the trend continues.`;
    return {title:label+' · last '+out[0].n+' months',text,viz:{type:'bars',rows:rows,modes:[{k:'Average %',rows,text},{k:'Next month (est.)',rows:proj,text}]}};
  }
  /* ---------- agent insights: debt, rankings, comparisons, earnings outlook, today, priorities ---------- */
  const MN3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const curLab=()=>{ const d=new Date(); return MN3[d.getMonth()]+' '+d.getFullYear(); };
  function debtOf(t){ const cl=curLab(); let prior=0,n=0; (t.history||[]).filter(h=>h.month!==cl).slice(0,12).forEach(h=>{ const s=Math.max(0,(+h.due||0)-(+h.paid||0)); if(s>0){ prior+=s; n++; } }); const now=Math.max(0,(+t.rent||0)-(+t.paid||0)); return {prior,priorN:n,now,total:prior+now}; }
  const rcol=v=>v>=80?'#5ED3A8':v>=50?'#F0B45A':'#FF7A6B';
  const nm=t=>String(t.name||'').replace(/\.$/,'');
  const notifs=()=>{ try{ return (window.rfNotifItems&&rfNotifItems())||[]; }catch(e){ return []; } };
  function agentInsight(raw){
    let low=String(raw).toLowerCase().replace(/[?!.]+$/,'').trim(), L=scope(); if(!L.length||low.length>170) return null;
    low=low.replace(/\b(unites?|uniets?|untis|unts?|unitz|houssess?|housess)\b/g,m=>/^h/.test(m)?'houses':'units');
    /* "who wants to leave", "anyone moving out?", "who gave notice": same as "who is leaving" when no name is mentioned */
    if(/\b(leave|leaves|leaving|vacate|vacating|vacates|move out|moves out|moving out|moved out|gave notice|given notice|give notice|giving notice|on notice|quit|quitting|evacuate|evacuating|evacuation)\b/.test(low)){
      const GEN=new Set('who whom whose anyone anybody any all which what are is was were be been being the a an of to in on at for me my us our we you your do does did will would can could should shall may might has have had want wants wanted wanting plan plans planning planned going about intend intends intending tenant tenants people person persons house houses unit units flat flats leave leaves leaving vacate vacating vacates move moves moving moved out quit quitting evacuate evacuating evacuation gave given give giving notice currently now today soon this month next week right there here list show tell see check how many much and or please pls kindly their they them it thats that s'.split(' '));
      const left=String(low).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w&&!GEN.has(w));
      if(!left.length) low='who is leaving';
    }
    const T=L.flatMap(l=>l.tenants.map(t=>({t,l,d:debtOf(t)}))), cap=(s)=>s.charAt(0).toUpperCase()+s.slice(1);
    const mTop=low.match(/\btop\s*(\d{1,2})\b/), N=Math.max(3,Math.min(12,mTop?+mTop[1]:5));
    const remind=()=>window.rfRemNext?[act('Send reminders',()=>{ try{ rfRemNext(); }catch(e){} })]:[];

    /* "how many units does Wanjiru have", "which are vacant", "show rentals": each rental with its location, how many are let, and the vacant units with their account numbers */
    if(/\b(units?|rentals?|houses?|plots?|propert(?:y|ies)|vacan\w*|empty|flats?|rooms?)\b/.test(low)&&/\b(how many|number of|count|list|show|which|what|where|any|tell me|give me|has|have|own|owns|got)\b/.test(low)&&!/\b(deposit|rent of|statement|stk|account number|accounts|move|leaving|tenants? (?:who|that)|add|create|register|set|change|lives?|living|stays?|staying|which unit is|what unit (?:is|does)|unit does)\b/.test(low)&&window.rfPlotSummary){
      const SWU=new Set('how many much number of count list show which what where any tell me give has have own owns got does do is are the a an in on at for to with and or please pls can you units unit rentals rental houses house plots plot property properties vacant vacancies vacancy empty flat flats room rooms landlord landlords let occupied each their his her my our all there left available free'.split(' '));
      const tq=ltoks(low).filter(w=>!LSTOP.has(w)&&!SWU.has(w)&&!/^\d+$/.test(w));
      const _lev=(a,b)=>{ const m=a.length,n=b.length,d=[]; for(let i=0;i<=m;i++){ d[i]=[i]; } for(let j=1;j<=n;j++) d[0][j]=j; for(let i=1;i<=m;i++) for(let j=1;j<=n;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[m][n]; };
      let lm2=tq.length?L.filter(l=>{ const et=ltoks(l.name); return tq.every(q=>et.some(e=>lmatch(q,e))); }):[], fuzzyUsed=false;
      if(tq.length&&!lm2.length){   /* a typo in the name: "wanjiku" is Wanjiru. These questions are about landlords, never tenants. */
        const sc=l=>{ const et=ltoks(l.name); let tot=0; for(const q of tq){ let best=99; for(const e of et){ const d=lmatch(q,e)?0:(q.length>=4&&e.length>=4?_lev(q,e):99); if(d<best) best=d; } if(best>(q.length>=6?2:1)) return 99; tot+=best; } return tot; };
        const ranked=L.map(l=>({l,d:sc(l)})).filter(x=>x.d<99).sort((a,b)=>a.d-b.d);
        if(ranked.length&&(ranked.length===1||ranked[1].d>ranked[0].d)){ lm2=[ranked[0].l]; fuzzyUsed=true; }
        else if(ranked.length>1) return {title:'Which landlord?',text:'Did you mean '+ranked.slice(0,4).map(x=>x.l.name).join(' or ')+'?',actions:ranked.slice(0,4).map(x=>act(x.l.name,()=>send('how many units does '+x.l.name+' have')))};
        else return {title:'Landlord not found',text:'I could not find a landlord called "'+tq.join(' ')+'". Your landlords: '+L.slice(0,8).map(l=>l.name).join(', ')+'.',actions:L.slice(0,5).map(l=>act(l.name,()=>send('how many units does '+l.name+' have')))};
      }
      const only=/\bvacan\w*|empty|available|free|left\b/.test(low);
      if(!tq.length||lm2.length){
        const group=lm2.length?lm2:L, one=group.length===1?group[0]:null;
        if(!group.length) return null;
        if(one){
          const ps=rfPlotSummary(one), tot=ps.reduce((a,x)=>a+x.total,0), let_=ps.reduce((a,x)=>a+x.let,0), vac=tot-let_;
          const lines=ps.map(x=>'• '+x.plot.name+(x.county?' ('+x.county+' County)':'')+': '+x.total+' unit'+(x.total===1?'':'s')+', '+x.let+' let'+(x.vacant.length?', '+x.vacant.length+' vacant: '+x.vacant.map(u=>u.unit+' ['+u.acct+']').join(', '):', none vacant'));
          return {title:one.name+' · units',text:(fuzzyUsed?'(Showing landlord '+one.name+'.) ':'')+one.name+' has '+tot+' unit'+(tot===1?'':'s')+' across '+ps.length+' rental'+(ps.length===1?'':'s')+': '+let_+' let and '+vac+' vacant.\n'+(only?lines.filter(x=>/vacant:/.test(x)).join('\n')||'Every unit is let.':lines.join('\n'))+(vac?'\nVacant units already have account numbers, shown in [brackets].':''),
            viz:{type:'bars',rows:ps.map(x=>({l:x.plot.name+(x.county?' · '+x.county:'')+' · '+x.let+'/'+x.total+' let',v:x.let+' of '+x.total,p:x.total?Math.max(4,Math.round(x.let*100/x.total)):4,c:'#5ED3A8',k:x.let}))},
            actions:[act('Open '+one.name.split(' ')[0],()=>{ try{ renderLandlordDrilldown(one.id); }catch(e){} })]};
        }
        const rows=group.map(l=>{ const ps=rfPlotSummary(l), tot=ps.reduce((a,x)=>a+x.total,0), lt=ps.reduce((a,x)=>a+x.let,0); return {l,tot,lt,vac:tot-lt,np:ps.length}; });
        const T0=rows.reduce((a,r)=>a+r.tot,0), L0=rows.reduce((a,r)=>a+r.lt,0);
        return {title:'Units by landlord',text:'Across '+rows.length+' landlords there are '+T0+' units: '+L0+' let and '+(T0-L0)+' vacant.\n'+rows.filter(r=>!only||r.vac).map(r=>'• '+r.l.name+': '+r.tot+' units in '+r.np+' rental'+(r.np===1?'':'s')+', '+r.lt+' let, '+r.vac+' vacant').join('\n')+'\nAsk about one landlord, for example "how many units does '+group[0].name.split(' ')[0]+' have", for each rental and the vacant account numbers.',
          viz:{type:'bars',rows:rows.map(r=>({l:r.l.name+' · '+r.lt+'/'+r.tot+' let',v:r.lt+' of '+r.tot,p:r.tot?Math.max(4,Math.round(r.lt*100/r.tot)):4,c:'#5ED3A8',k:r.lt}))}};
      }
    }

    /* "send stk to Otieno", "request 5000 from Achieng": opens the M-Pesa request sheet, ready to confirm */
    if(/\b(stk|m-?pesa (?:prompt|request|push)|payment request|request(?:s|ing)? (?:a |the |some )?(?:payment|rent|money)|request(?:s|ing)?\s+(?:ksh\s*|kes\s*)?[\d,]{3,}\s+(?:from|for|of)|(?:ask|prompt|remind|charge|bill)\b.*\b(?:to pay|for rent|rent)|send (?:an? )?(?:payment|m-?pesa|prompt))\b/.test(low)&&window.rfMpesaRequest&&!/\b(how|why|what is|explain|set ?up|configure|credentials|paybill number)\b/.test(low)){
      const mAmt=low.match(/\b(\d{1,3}(?:,\d{3})+|\d{3,7})\b(?![-a-z])/), amt=mAmt?+mAmt[1].replace(/,/g,''):0;
      const SW2=new Set('stk push m mpesa pesa prompt request requests requesting payment payments send sending an a the some to from for of rent money ask asking remind charge bill pay paying please pls can you i want need ksh kes tenant with by on and now amount balance full unit'.split(' '));
      const tk=ltoks(low).filter(w=>!LSTOP.has(w)&&!SW2.has(w)&&!/^\d{3,7}$/.test(w));
      const hit=tk.length?T.filter(x=>{ const et=ltoks(x.t.name).concat(ltoks(x.t.acct)); return tk.every(q=>et.some(e=>lmatch(q,e))); }):[];
      if(hit.length===1){ const x=hit[0]; return {title:'Request M-Pesa payment',text:'Ready to send an M-Pesa prompt to '+x.t.name+' (unit '+x.t.unit+', '+x.l.name+')'+(amt?' for KSh '+amt.toLocaleString('en-KE'):', balance KSh '+Math.max(0,(x.t.rent||0)-(x.t.paid||0)).toLocaleString('en-KE'))+'. Tap to review and send.',actions:[act('Send M-Pesa prompt',()=>rfMpesaRequest(x.t.acct,amt||undefined))]}; }
      if(hit.length>1) return {title:'Request M-Pesa payment',text:'Which tenant? '+hit.slice(0,5).map(x=>x.t.name+' ('+x.t.unit+')').join(', ')+'.',actions:hit.slice(0,5).map(x=>act(x.t.name,()=>rfMpesaRequest(x.t.acct,amt||undefined)))};
      return {title:'Request M-Pesa payment',text:tk.length?'I could not find a tenant matching "'+tk.join(' ')+'".':'Who should I send the prompt to? For example "send stk to Otieno" or "request 5000 from Achieng".'};
    }

    /* "who is account A2-KAM", "whose account is a2kam": find the tenant behind an M-Pesa account number, even when typed loosely */
    if(/\b(acc(?:ount)?s?|acct|a\/c|bill ?ref\w*|reference)\b/.test(low)&&!/\b(change|set|edit|update|create|generate|new|rename)\b/.test(low)&&/\d/.test(low)&&window.rfAcctFind){
      const SW=new Set('who whom whose which tenant tenants is it this that the a an of for to with by in on has have owns own belongs belong find search look up lookup check show me tell account accounts acct number no num ref reference bill mpesa m pesa paid payment paybill unit under from came sent used using named called'.split(' '));
      const _tk=String(low).replace(/[^a-z0-9\- ]/g,' ').split(/\s+/).filter(Boolean), cand=_tk.filter((w,i)=>!SW.has(w)||((w==='a'||w==='m')&&/^\d/.test(_tk[i+1]||''))).join('');
      if(cand.length>=2){
        const Kf=n=>'KSh '+Math.round(+n||0).toLocaleString('en-KE'), r=rfAcctFind(cand,L);
        if(r.hit){ const t=r.hit.t, l=r.hit.l, bal=Math.max(0,(t.rent||0)-(t.paid||0)), pb=l.paybill?' Pay to Paybill '+l.paybill+', account '+t.acct+'.':'';
          return {title:t.acct+' · '+t.name,text:(r.how==='close'?'"'+cand.toUpperCase()+'" is not exact, but the closest account is ':'Account '+t.acct+' belongs to ')+t.name+', unit '+t.unit+', '+l.name+'. Rent '+Kf(t.rent)+', paid '+Kf(t.paid)+(bal?', balance '+Kf(bal):', fully paid')+'.'+pb+(r.how==='close'?' Check this before you credit a payment.':''),actions:[act('Open '+t.name.split(' ')[0],()=>showTenantHistory(t.acct))]}; }
        if(r.near.length) return {title:'Account not found',text:'No account matches "'+cand.toUpperCase()+'". Closest: '+r.near.map(x=>x.t.acct+' ('+x.t.name+')').join(', ')+'.',actions:r.near.map(x=>act(x.t.acct,()=>showTenantHistory(x.t.acct)))};
        return {title:'Account not found',text:'No tenant has the account number "'+cand.toUpperCase()+'". If a payment arrived with this reference, it may have been mistyped, so ask the payer for the unit.'};
      }
    }

    /* landlord statement by chat: "print statement for Wanjiru", "my statement for october 2025" */
    if(/\b(statements?|statment\w*|stmt|payout (?:sheet|report|summary)|print\w*|pdf)\b/.test(low)&&window.rfStatement&&!/\b(bank|mpesa|m-pesa|account)\b/.test(low)){
      const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'], nowD=new Date();
      let mon='', mm=low.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(?:of\s*)?(\d{4})?\b/);
      if(mm){ const yy=mm[2]||nowD.getFullYear(); mon=mm[1].charAt(0).toUpperCase()+mm[1].slice(1)+' '+yy; }
      else if(/\blast month\b/.test(low)){ const d=new Date(nowD.getFullYear(),nowD.getMonth()-1,1); mon=d.toLocaleString('en',{month:'short'})+' '+d.getFullYear(); }
      const sq=ltoks(low).filter(w=>!LSTOP.has(w)&&!/^(statements?|statment\w*|stmt|print\w*|pdf|download\w*|save|export|as|in|generate|make|create|give|get|send|share|show|payout|sheet|report|summary|for|of|the|me|my|a|an|landlord|landlords|month|last|this|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|\d+|please|pls|can|you|i|want|need|to|and|all)$/.test(w));
      const wantPdf=/\b(pdf|download\w*|save|export)\b/.test(low), wantPrint=!wantPdf&&/\bprint\w*\b/.test(low);
      let lm=sq.length?L.filter(l=>{ const et=ltoks(l.name); return sq.every(q=>et.some(e=>lmatch(q,e))); }):[];
      if(!lm.length&&L.length===1) lm=[L[0]];
      if(lm.length===1){ const l=lm[0]; let miss=''; try{ if(mon&&rfStatementMonths(l).indexOf(mon)<0){ miss=mon; mon=''; } }catch(e){}
        const pre=(miss?'There are no records for '+miss+' for '+l.name+', so I am using the current month. ':''), per=mon||'current month';
        const pr=()=>{ rfStatement(l.id,mon); setTimeout(()=>{ try{ window.print(); }catch(e){} },700); };
        const dl=()=>rfStatementPdf(l.id,mon).catch(()=>{ alert('Could not create the PDF. Check your internet connection and try again.'); });
        const acts=[act('Download PDF',dl),act('Print',pr),act('Open statement',()=>rfStatement(l.id,mon))];
        if(wantPdf){ setTimeout(dl,350); return {title:l.name+' · statement',text:pre+'Downloading the PDF statement for '+l.name+' ('+per+').',actions:acts}; }
        if(wantPrint){ setTimeout(pr,350); return {title:l.name+' · statement',text:pre+'Opening the print dialog for the '+per+' statement for '+l.name+'.',actions:acts}; }
        setTimeout(()=>{ try{ rfStatement(l.id,mon); }catch(e){} },350);
        return {title:l.name+' · statement',text:pre+'Opening the '+per+' statement for '+l.name+'. Use Download PDF or Print, or pick another month from the list.',actions:acts}; }
      if(lm.length>1) return {title:'Statement',text:'Which landlord? '+lm.slice(0,5).map(l=>l.name).join(', ')+'.',actions:lm.slice(0,5).map(l=>act(l.name,()=>rfStatement(l.id,mon)))};
      if(sq.length) return {title:'Statement',text:'I could not find a landlord called "'+sq.join(' ')+'". Try the full name.',actions:L.slice(0,5).map(l=>act(l.name,()=>rfStatement(l.id,mon)))};
      return {title:'Statement',text:'Which landlord should I print the statement for? Say "statement for" and a name, for example "statement for '+L[0].name.split(' ')[0]+'".',actions:L.slice(0,5).map(l=>act(l.name,()=>rfStatement(l.id,mon)))};
    }

    /* deposits: totals, one tenant, one landlord, who is leaving */
    if(/\b(deposits?|move[- ]?outs?|moving out|leaving|evacuat\w*|vacat\w*)\b/.test(low)&&!/\b(record|add|save|set)\b.*\bdeposit\b/.test(low)&&window.rfDepInfo){
      const Kf=n=>'KSh '+Math.round(+n||0).toLocaleString('en-KE'), info=T.map(x=>Object.assign({x},rfDepInfo(x.t.acct))).filter(i=>i&&i.t);
      const held=i=>Number(i.d&&i.d.amount)||0, qt=ltoks(low).filter(w=>!LSTOP.has(w)&&!/^(deposits?|held|holding|refunds?|move|outs?|moving|out|leaving|leave|evacuat\w*|vacat\w*|total|does|did|many|much|amount|worth|kept|keeping|security|paid|pay|who|whose|which|any|there|now|currently|right|today|s|we|hold|do|our|me|us|all)$/.test(w));
      const rowsOf=arr=>arr.map(i=>({l:i.t.name+' · '+i.t.unit,v:Kf(held(i)),p:Math.max(2,held(i)),c:'#5ED3A8',k:held(i)}));
      const bars=r=>{ const mx=Math.max(1,...r.map(z=>z.p)); r.forEach(z=>z.p=Math.max(4,Math.round(z.p*100/mx))); return r; };
      if(/\b(leaving|moving out|move[- ]?outs?|evacuat\w*|vacat\w*)\b/.test(low)&&!qt.length){
        const lv=info.filter(i=>i.m&&i.m.status!=='refunded');
        if(!lv.length) return {title:'Move-outs',text:'Nobody is moving out right now.',actions:window.renderMoveouts?[act('Open Move-outs',()=>renderMoveouts())]:[]};
        return {title:'Moving out',text:lv.length+' tenant'+(lv.length===1?' is':'s are')+' moving out. '+lv.slice(0,4).map(i=>i.t.name+' (unit '+i.t.unit+') gets back '+Kf(i.c.refund)+' of '+Kf(held(i))+(i.m.status==='evacuated'?', evacuated':', waiting for confirmation')).join('. ')+'.',viz:{type:'bars',rows:bars(rowsOf(lv))},actions:window.renderMoveouts?[act('Open Move-outs',()=>renderMoveouts())]:[]}; }
      if(!qt.length){
        const hs=info.filter(i=>held(i)>0).sort((a,b)=>held(b)-held(a)), tot=hs.reduce((a,i)=>a+held(i),0);
        if(!hs.length) return {title:'Deposits',text:'No deposits are recorded yet. The caretaker, landlord or agency can add one from the Deposits or Move-outs page.',actions:window.renderMoveouts?[act('Record a deposit',()=>renderMoveouts())]:[]};
        return {title:'Deposits held',text:Kf(tot)+' is held in deposits for '+hs.length+' of '+info.length+' tenants. The biggest is '+hs[0].t.name+' at '+Kf(held(hs[0]))+'.'+(info.length-hs.length?' '+(info.length-hs.length)+' tenant'+(info.length-hs.length===1?' has':'s have')+' no deposit recorded.':''),viz:{type:'bars',rows:bars(rowsOf(hs.slice(0,8)))},actions:window.renderMoveouts?[act('Open Move-outs',()=>renderMoveouts())]:[]}; }
      const tm=info.filter(i=>{ const et=ltoks(i.t.name); return qt.every(q=>et.some(e=>lmatch(q,e))); }), lm=L.filter(l=>{ const et=ltoks(l.name); return qt.every(q=>et.some(e=>lmatch(q,e))); });
      if(tm.length===1||(tm.length>1&&!lm.length&&tm.length<=4)){
        if(tm.length>1) return {title:'Deposits',text:tm.map(i=>i.t.name+' (unit '+i.t.unit+'): '+(held(i)?Kf(held(i)):'no deposit recorded')).join('. ')+'. Tell me the full name for the breakdown.'};
        const i=tm[0], d=i.d||{}, ds=d.deductions||[];
        if(!held(i)) return {title:i.t.name+' · deposit',text:'No deposit is recorded for '+i.t.name+' (unit '+i.t.unit+', '+i.l.name+') yet.',actions:window.renderMoveouts?[act('Record a deposit',()=>renderMoveouts())]:[]};
        return {title:i.t.name+' · deposit',text:i.t.name+' (unit '+i.t.unit+', '+i.l.name+') has a deposit of '+Kf(held(i))+(d.paidOn?', paid on '+d.paidOn:'')+(d.by?', recorded by '+d.by:'')+'. '+(ds.length?'Damage: '+ds.map(z=>z.r+' '+Kf(z.a)).join(', ')+'. ':'No damage recorded. ')+(i.m?(i.m.status==='refunded'?'Refund of '+Kf(i.m.refund)+' was paid.':'Moving out'+(i.m.status==='evacuated'?' and evacuated':', evacuation not confirmed yet')+'. Refund due '+Kf(i.c.refund)+(i.c.ur?' after '+Kf(i.c.ur)+' unpaid rent':'')+'.'):'Not moving out.'),viz:{type:'bars',rows:bars([{l:'Deposit',v:Kf(held(i)),p:held(i),c:'#5ED3A8'},{l:'Damage',v:Kf(i.c.ded),p:i.c.ded,c:'#FF7A6B'},{l:'Unpaid rent',v:Kf(i.c.ur),p:i.c.ur,c:'#F0B45A'},{l:'Refund due',v:Kf(i.c.refund),p:i.c.refund,c:'#7FD6C2'}])}}; }
      if(lm.length===1&&!tm.length){ const li=info.filter(i=>i.l===lm[0]), hs=li.filter(i=>held(i)>0).sort((a,b)=>held(b)-held(a)), tot=hs.reduce((a,i)=>a+held(i),0);
        return {title:lm[0].name+' · deposits',text:hs.length?Kf(tot)+' is held in deposits for '+hs.length+' of '+li.length+' of '+lm[0].name+"'s tenants.":'No deposits are recorded for '+lm[0].name+"'s tenants yet.",viz:hs.length?{type:'bars',rows:bars(rowsOf(hs.slice(0,8)))}:undefined}; }
    }

    /* set rent due day by chat: one tenant, one landlord's tenants, or everyone */
    { const dm=low.match(/\b(?:due|deadline|pay(?:s|ing)?\s+(?:by|on|before)|pays?\s+every)\b.*?\b(\d{1,2})(?:st|nd|rd|th)?\b/)||low.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b.*?\b(?:due date|due day|as (?:the )?due)\b/);
      if(dm&&/\b(set|change|make|move|update|put|let|should)\b|\bpay(?:s)?\s+(?:by|on|before)\b/.test(low)&&/\b(due|deadline|pay(?:s)?\s+(?:by|on|before|every))\b/.test(low)&&!/\b(rent is|rent of|ksh|kes|late fee|reminder)\b/.test(low)){
        const day=+dm[1]; if(day<1||day>31) return {title:'Due day',text:'A due day must be between 1 and 31. Which day should it be?'};
        const sfx=d=>d%10===1&&d!==11?'st':d%10===2&&d!==12?'nd':d%10===3&&d!==13?'rd':'th';
        const stop=new Set('set change make move update put let should due date day deadline pay pays paying by on before every of for to the a all my our everyone everybody each tenant tenants landlord landlords s month their his her is be as from under at please can you i want need'.split(' '));
        const qt=ltoks(low).filter(w=>!stop.has(w)&&!/^\d+(st|nd|rd|th)?$/.test(w));
        const everyone=/\b(everyone|everybody|all (?:my |the |our )?tenants|every tenant|all of them)\b/.test(low)&&!qt.length;
        let targets=[],label='';
        if(everyone){ targets=T; label='all '+T.length+' tenants'; }
        else if(qt.length){
          const tm=T.filter(x=>{ const et=ltoks(x.t.name); return qt.every(q=>et.some(e=>lmatch(q,e))); });
          const lm=L.filter(l=>{ const et=ltoks(l.name); return qt.every(q=>et.some(e=>lmatch(q,e))); });
          if(tm.length&&!lm.length){ targets=tm; label=tm.length===1?tm[0].t.name:tm.length+' tenants named '+qt.join(' '); }
          else if(lm.length===1&&!tm.length){ targets=T.filter(x=>x.l===lm[0]); label=lm[0].name+"'s "+targets.length+' tenants'; }
          else if(tm.length&&lm.length) { targets=tm; label=tm.length===1?tm[0].t.name:tm.length+' tenants'; }
          else return {title:'Who?',text:'I could not match "'+qt.join(' ')+'" to a tenant or landlord. Try the full name, or say "everyone".'};
        } else return {title:'Who?',text:'Which tenant or landlord should get the '+day+sfx(day)+' as the due day? You can also say "everyone".'};
        if(!targets.length) return {title:'Due day',text:'No tenants matched.'};
        const apply=()=>{ targets.forEach(x=>{ x.t.due=day; }); try{ rfSaveData(); }catch(e){} try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){} const n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); try{ sToast('Due day set to the '+day+sfx(day)); }catch(e){} };
        if(targets.length===1){ apply(); return {title:'Due day set',text:targets[0].t.name+' now pays by the '+day+sfx(day)+' of each month. Reminders and late fees follow this date.'}; }
        return {title:'Set due day?',text:'This will set the '+day+sfx(day)+' of the month as the due date for '+label+'. Confirm to apply.',actions:[act('Yes, set the '+day+sfx(day),()=>{ apply(); }),act('Cancel',()=>{})]}; } }

    /* waiting for confirmation / new messages from tenants */
    if(/\b(waiting|pending|unconfirmed|to confirm|need(?:s)? confirm|claims?|new messages|tenant messages|unread)\b/.test(low)&&/\b(pay|payment|payments|claims?|messages?|requests?|updates?|notifications?)\b/.test(low)){
      const it=notifs().filter(n=>!n.read_at&&/payment|maintenance/.test(n.kind||'')).slice(0,8);
      if(!it.length) return {title:'Nothing waiting',text:'Nothing is waiting for you. No unconfirmed payments and no new tenant messages.'};
      return {title:'Waiting for you',text:`${it.length} update${it.length===1?'':'s'} from tenants waiting in your bell. `+it.slice(0,3).map(n=>n.text).join(' '),actions:[act('Open the bell',()=>{ const b=document.querySelector('.rf-bell:not(.desktop-bell)')||document.querySelector('.rf-bell'); if(b) b.click(); })]};
    }

    /* who paid today / recently */
    if(/\b(who paid|paid today|payments? today|recent payments?|latest payments?|paid this week|paid yesterday|who has paid)\b/.test(low)){
      const days=/\btoday\b/.test(low)?1:/\byesterday\b/.test(low)?2:7, since=new Date(); since.setHours(0,0,0,0); since.setDate(since.getDate()-(days-1));
      const rows=[]; T.forEach(x=>(x.t.history||[]).forEach(h=>{ const mm=String(h.month||'').match(/^([A-Za-z]{3})\w*\s+(\d{4})$/), dm=String(h.date||'').match(/^([A-Za-z]{3})\w*\s+(\d{1,2})/); if(!mm||!dm||!(+h.paid>0)) return; const d=new Date(+mm[2],MN3.indexOf(dm[1]),+dm[2]); if(d>=since) rows.push({x,h,d}); }));
      rows.sort((a,b)=>b.d-a.d);
      const label=days===1?'today':days===2?'since yesterday':'in the last 7 days';
      if(!rows.length) return {title:'Recent payments',text:`No payments are recorded ${label}.`};
      const tot=sum(rows,r=>+r.h.paid||0);
      const vr=rows.slice(0,10).map(r=>({l:nm(r.x.t)+' · '+r.x.t.unit,v:money(+r.h.paid)+' · '+r.h.date,p:Math.max(4,pc(+r.h.paid,Math.max(...rows.map(q=>+q.h.paid)))),c:'#5ED3A8'}));
      return {title:'Payments '+label,text:`${rows.length} payment${rows.length===1?'':'s'} ${label}, KSh ${tot.toLocaleString()} in total. Latest: ${nm(rows[0].x.t)} paid ${money(+rows[0].h.paid)} on ${rows[0].h.date}.`,viz:{type:'bars',rows:vr}};
    }

    /* debt / arrears */
    const lateN=low.match(/\b(?:late|behind|unpaid|owing|overdue)\s+(?:for\s+)?(\d{1,2})\s*\+?\s*months?\b/)||low.match(/\b(\d{1,2})\s*\+?\s*months?\s+(?:late|behind|unpaid|overdue|in arrears)\b/);
    if(lateN||/\b(who owes|owes the most|owe the most|owe me|biggest debt|biggest debtors?|debtors?|arrears|total debt|how much debt|in debt|carrying debt|top\s*\d+.*(?:owe|debt|arrears)|worst payers?|chronic)/.test(low)){
      let list=T.filter(x=>x.d.total>0);
      if(lateN){ const k=+lateN[1]; list=list.filter(x=>x.d.priorN+(x.d.now>0?1:0)>=k); }
      list.sort((a,b)=>b.d.total-a.d.total);
      if(!list.length) return {title:'Debt',text:lateN?`No tenant has been behind for ${lateN[1]} months or more.`:'Nobody owes anything right now. Every tenant is fully paid.'};
      const tot=sum(list,x=>x.d.total), prior=sum(list,x=>x.d.prior), now=sum(list,x=>x.d.now), mx=list[0].d.total;
      const byL={}; list.forEach(x=>{ byL[x.l.name]=(byL[x.l.name]||0)+x.d.total; });
      const ll=Object.entries(byL).sort((a,b)=>b[1]-a[1]), maxL=ll[0][1];
      const rowsT=list.slice(0,N).map(x=>({l:nm(x.t)+' · '+x.t.unit,v:money(x.d.total)+(x.d.priorN?' · '+(x.d.priorN+(x.d.now>0?1:0))+' mo':''),p:Math.max(4,pc(x.d.total,mx)),c:x.d.priorN>=3?'#FF7A6B':x.d.priorN>=1?'#F0B45A':'#6f9bff'}));
      const rowsL=ll.slice(0,10).map(([n,v])=>({l:n,v:money(v),p:Math.max(4,pc(v,maxL)),c:'#FF7A6B'}));
      const text=`${list.length} tenant${list.length===1?' is':'s are'} ${lateN?`${lateN[1]}+ months behind`:'carrying debt'}, KSh ${tot.toLocaleString()} in total (KSh ${prior.toLocaleString()} from earlier months, KSh ${now.toLocaleString()} this month). The largest is ${nm(list[0].t)} in ${list[0].t.unit} (${list[0].l.name}) at ${money(mx)}. ${ll[0][0]} has the most debt in total at ${money(maxL)}.`;
      return {title:'Debt and arrears',text,viz:{type:'bars',rows:rowsT,modes:[{k:'Top '+Math.min(N,list.length)+' tenants',rows:rowsT,text},{k:'By landlord',rows:rowsL,text}]},actions:remind().concat([act('Risk analysis',()=>{ goTab('Risk analysis'); })])};
    }

    /* compare two landlords */
    if(/\b(compare|versus|vs\.?|against|difference between)\b/.test(low)){
      const qt=ltoks(low).filter(w=>!LSTOP.has(w)&&w.length>2);
      const hits=L.filter(l=>ltoks(l.name).some(e=>qt.some(q=>lmatch(q,e))));
      if(hits.length>=2){
        const [a,b]=hits.slice(0,2), mk=l=>{ const c=sum(l.tenants,t=>+t.paid||0), d=sum(l.tenants,t=>+t.rent||0), debt=sum(l.tenants,t=>debtOf(t).total); return {l,c,d,rate:pc(c,d),debt,cm:Math.round(c*l.commissionRate),n:l.tenants.length}; };
        const A=mk(a),B=mk(b), better=A.rate>=B.rate?A:B, worse=A.rate>=B.rate?B:A;
        const text=`${better.l.name} is collecting better: ${better.rate} percent against ${worse.rate} for ${worse.l.name} this month. Collected ${money(A.c)} against ${money(B.c)}. Debt carried is ${money(A.debt)} for ${A.l.name} and ${money(B.debt)} for ${B.l.name}. Your commission is ${money(A.cm)} and ${money(B.cm)}.`;
        const pair=(k,fa,fb,pf)=>({k,rows:[{l:A.l.name,v:fa,p:Math.max(3,pf(A)),c:'#5ED3A8'},{l:B.l.name,v:fb,p:Math.max(3,pf(B)),c:'#6f9bff'}],text});
        const mxc=Math.max(A.c,B.c,1), mxd=Math.max(A.debt,B.debt,1), mxm=Math.max(A.cm,B.cm,1);
        const modes=[pair('Collection %',A.rate+'%',B.rate+'%',x=>x.rate),pair('Collected',money(A.c),money(B.c),x=>pc(x.c,mxc)),pair('Debt',money(A.debt),money(B.debt),x=>pc(x.debt,mxd)),pair('Your commission',money(A.cm),money(B.cm),x=>pc(x.cm,mxm))];
        return {title:a.name+' vs '+b.name,text,viz:{type:'bars',rows:modes[0].rows,modes}};
      }
    }

    /* landlord ranking */
    if(/\b(worst|best|weakest|strongest|lowest|highest|top|bottom|ranking|ranked|rank|performing|performance)\b/.test(low)&&/\blandlords?\b/.test(low)&&!/\b(commission|earn)/.test(low)){
      const rk=L.map(l=>{ const c=sum(l.tenants,t=>+t.paid||0), d=sum(l.tenants,t=>+t.rent||0); return {l,rate:pc(c,d),c,d}; }).sort((a,b)=>a.rate-b.rate);
      const rows=rk.map(r=>({l:r.l.name,v:r.rate+'% · '+money(r.c),p:Math.max(3,r.rate),c:rcol(r.rate)})), w=rk[0], bst=rk[rk.length-1];
      return {title:'Landlords ranked',text:`${w.l.name} is the weakest this month at ${w.rate} percent collected (${money(w.c)} of ${money(w.d)}). ${bst.l.name} is the strongest at ${bst.rate} percent. ${rk.filter(r=>r.rate<50).length?rk.filter(r=>r.rate<50).length+' landlord'+(rk.filter(r=>r.rate<50).length===1?' is':'s are')+' below 50 percent.':'Nobody is below 50 percent.'}`,viz:{type:'bars',rows:rows},actions:[act('Open '+w.l.name,()=>{ try{ renderLandlordDrilldown(w.l.id); sm(); }catch(e){} })]};
    }

    /* commission this year */
    if(/\b(commission|earned|earnings|income)\b/.test(low)&&/\b(this year|year to date|ytd|so far this year|for the year|annual|to date)\b/.test(low)){
      const Y=String(new Date().getFullYear());
      const rows=L.map(l=>{ let paid=0; l.tenants.forEach(t=>(t.history||[]).forEach(h=>{ if(String(h.month).slice(-4)===Y) paid+=+h.paid||0; })); return {l,paid,cm:Math.round(paid*l.commissionRate)}; }).sort((a,b)=>b.cm-a.cm);
      const tot=sum(rows,r=>r.cm), tp=sum(rows,r=>r.paid), mx=Math.max(1,rows[0].cm);
      return {title:'Commission in '+Y,text:`So far in ${Y} you have earned ${money(tot)} in commission, from ${money(tp)} collected. ${rows[0].l.name} brings in the most at ${money(rows[0].cm)}.`,viz:{type:'bars',rows:rows.map(r=>({l:r.l.name,v:money(r.cm),p:Math.max(3,pc(r.cm,mx)),c:'#5ED3A8'}))}};
    }

    /* earnings outlook */
    if(/\b(earn|commission|income|make|expect)\b/.test(low)&&/\b(next month|projection|forecast|outlook|coming month|expect)\b/.test(low)){
      const ms=monthsOf(L.flatMap(l=>l.tenants),6), pcs=ms.map(m=>pc(m.paid,m.due)), rg=regress(pcs), proj=Math.round(rg.next), avg=pcs.length?Math.round(pcs.reduce((a,b)=>a+b,0)/pcs.length):0;
      const full=sum(L,l=>Math.round(sum(l.tenants,t=>+t.rent||0)*l.commissionRate)), est=Math.round(full*proj/100), low2=Math.round(full*Math.min(proj,avg)/100), hi=Math.round(full*Math.max(proj,avg)/100);
      const rows=L.map(l=>({l:l.name,v:money(Math.round(sum(l.tenants,t=>+t.rent||0)*l.commissionRate*proj/100)),p:Math.max(3,pc(sum(l.tenants,t=>+t.rent||0)*l.commissionRate,Math.max(1,...L.map(q=>sum(q.tenants,t=>+t.rent||0)*q.commissionRate)))),c:'#5ED3A8'}));
      return {title:'Next month outlook',text:`If collections follow the trend (about ${proj} percent), your commission next month should be near ${money(est)}, somewhere between ${money(low2)} and ${money(hi)}. With every rent paid it would be ${money(full)}. This is an estimate from the last ${ms.length} months.`,viz:{type:'bars',rows:rows}};
    }

    /* what should I do today */
    if(/\b(what should i do|what do i need to do|summary of today|today'?s summary|today summary|priorit(?:y|ies)|to-?do|catch me up|what needs (?:my )?attention|what'?s? (?:up|new|happening)|anything (?:urgent|new)|daily briefing|morning briefing)\b/.test(low)){
      const owing=T.filter(x=>x.d.now>0), nothing=T.filter(x=>(+x.t.paid||0)===0&&(+x.t.rent||0)>0), debtT=T.filter(x=>x.d.prior>0), waiting=notifs().filter(n=>!n.read_at&&/payment|maintenance/.test(n.kind||'')).length;
      const top=T.slice().sort((a,b)=>b.d.total-a.d.total)[0];
      const items=[]; const add=(l,v,c,a)=>items.push({l,v,p:50,c,a});
      if(waiting) add('Tenant updates waiting',String(waiting),'#6f9bff');
      add('Paid nothing this month',nothing.length+' tenants','#FF7A6B');
      add('Still owing this month',owing.length+' · '+money(sum(owing,x=>x.d.now)),'#F0B45A');
      add('Carrying older debt',debtT.length+' · '+money(sum(debtT,x=>x.d.prior)),'#FF7A6B');
      const text=`Here is where things stand. ${nothing.length} tenant${nothing.length===1?' has':'s have'} paid nothing this month and ${owing.length} still owe ${money(sum(owing,x=>x.d.now))}. ${debtT.length} carry older debt of ${money(sum(debtT,x=>x.d.prior))}.${top&&top.d.total>0?` The biggest balance is ${nm(top.t)} in ${top.t.unit} (${top.l.name}) at ${money(top.d.total)}.`:''}${waiting?` ${waiting} tenant update${waiting===1?' is':'s are'} waiting in your bell.`:''} Good next steps: remind the tenants who paid nothing, then review the highest-risk accounts.`;
      return {title:'Today',text,viz:{type:'bars',rows:items.map(i=>({l:i.l,v:i.v,p:i.p,c:i.c}))},actions:remind().concat([act('Show debts',()=>{ send('who owes the most'); }),act('Risk analysis',()=>{ goTab('Risk analysis'); })])};
    }
    return null;
  }
  function trendAnswer(raw){
    const low=String(raw).toLowerCase(), L=scope(); if(!L.length||low.length>140) return null;
    const mN=low.match(/\b(\d{1,2})\s*(?:-\s*)?months?\b/), ask=/\b(trend|trends|projection|projections|project|projected|forecast|predict|statistics|stats|static|statics|performance|progress|how have|how has|month by month|over time|compare)\b/.test(low);
    if(!(mN&&(ask||/\b(last|past|previous|over)\b/.test(low)))&&!/\b(projection|forecast|trend|trends)\b/.test(low)) return null;
    if(/\b(monthly report|send|email|invoice|remind)\b/.test(low)) return null;
    const N=Math.max(2,Math.min(12,mN?+mN[1]:6));
    const wantL=/\b(each|every|per|by|all)\s+landlords?\b|\blandlords?\s+(?:comparison|ranking)\b|\bcompare\s+(?:the\s+)?landlords\b/.test(low), wantT=/\b(each|every|per|by)\s+tenants?\b/.test(low), wantP=/\b(each|every|per|by)\s+plots?\b/.test(low);
    const qt=ltoks(low).filter(w=>!LSTOP.has(w)&&!TSTOP.has(w)&&!/^\d+$/.test(w)&&!/^(each|every|all|show|give|me|tell|please|statistics|stats)$/.test(w));
    if(wantL&&!qt.length) return groupTrend('Landlords',L.map(l=>({name:l.name,ts:l.tenants})),N);
    if(!qt.length){ const all=L.flatMap(l=>l.tenants); return trendFor(L.length===1?L[0].name:'Your whole portfolio',all,N); }
    const fit=etoks=>{ if(!etoks.length) return 0; if(!qt.every(q=>etoks.some(e=>lmatch(q,e)))) return 0; return etoks.filter(e=>qt.some(q=>lmatch(q,e))).length/etoks.length; };
    const cands=[];
    L.forEach(l=>{ const sl=fit(ltoks(l.name)); if(sl) cands.push({k:'landlord',l,s:sl,label:l.name+' (landlord)'});
      l.plots.forEach(p=>{ const s=fit(ltoks(p.name)); if(s) cands.push({k:'plot',l,p,s,label:p.name+' (plot)'}); });
      l.tenants.forEach(t=>{ const s=fit(ltoks(t.name)); if(s) cands.push({k:'tenant',l,t,s,label:t.name.replace(/\.$/,'')+' (tenant, unit '+t.unit+')'}); }); });
    if(!cands.length) return null;
    cands.sort((a,b)=>b.s-a.s); const top=cands.filter(c=>c.s>=cands[0].s-.05);
    const run=c=>{
      if(c.k==='tenant') return trendFor(c.t.name.replace(/\.$/,''),[c.t],N);
      if(c.k==='plot'){ const pt=plotTenants(c.l,c.p); return wantT?groupTrend('Tenants of '+c.p.name,pt.map(t=>({name:t.name.replace(/\.$/,'')+' · '+t.unit,ts:[t]})),N):trendFor(c.p.name,pt,N); }
      if(wantT) return groupTrend('Tenants of '+c.l.name,c.l.tenants.map(t=>({name:t.name.replace(/\.$/,'')+' · '+t.unit,ts:[t]})),N);
      if(wantP) return groupTrend('Plots of '+c.l.name,c.l.plots.map(p=>({name:p.name,ts:plotTenants(c.l,p)})),N);
      return Object.assign(trendFor(c.l.name,c.l.tenants,N),{show:isAgent()?()=>renderLandlordDrilldown(c.l.id):undefined});
    };
    if(top.length===1) return run(top[0]);
    if(top.length>6) return null;
    return {title:'Which one?',text:`I found ${top.length} matches. Which do you mean?`,actions:top.map(c=>act(c.label,()=>{ deliver(run(c)); }))};
  }
  function lookup(raw){
    const low=String(raw).toLowerCase().trim(), L=scope(); if(!L.length||low.length>90) return null;
    let m;
    /* indexes: "list plots", "show all landlords" */
    const idxW=ltoks(low).filter(w=>!/^(please|me|all|the|my|of|list|show|view|see|display|give|what|are|is|whats|every|our|can|you|do|i|have|how|many|here|there|a)$/.test(w));
    if(idxW.length===1&&/^(plots|plot|landlords|properties)$/.test(idxW[0])&&low.split(' ').length<=6){ m=[null,idxW[0]==='landlords'?'landlords':'plots'];
      if(m[1]==='plots'){ const rows=L.flatMap(l=>l.plots.map(p=>{ const pt=plotTenants(l,p), c=pc(sum(pt,t=>t.paid||0),sum(pt,t=>t.rent||0)); return {l:p.name+(L.length>1?' · '+l.name.split(' ')[0]:''),v:c+'% · '+pt.length+' tenants',p:Math.max(2,c),c:c>=80?'#5ED3A8':c>=50?'#F0B45A':'#FF7A6B',k:c}; })).sort((a,b)=>a.k-b.k);
        return {title:'Your plots',text:`You have ${rows.length} plot${rows.length===1?'':'s'}. The lowest collection is ${rows[0]?rows[0].l.split(' · ')[0]+' at '+rows[0].k+' percent':'n/a'}. Tell me a plot name to see its tenants.`,viz:{type:'bars',rows:rows.slice(0,14)}}; }
      const rows=L.map(l=>{ const c=pc(coll(l),due(l)); return {l:l.name,v:c+'% · '+l.tenants.length+' tenants',p:Math.max(2,c),c:c>=80?'#5ED3A8':c>=50?'#F0B45A':'#FF7A6B',k:c}; }).sort((a,b)=>a.k-b.k);
      return {title:'Your landlords',text:`You have ${rows.length} landlord${rows.length===1?'':'s'}. The lowest collection is ${rows[0].l} at ${rows[0].k} percent. Tell me a landlord's name for the full picture.`,viz:{type:'bars',rows:rows.slice(0,14)}};
    }
    const unitQ=low.match(/\b(?:unit|house|room)\s+([a-z]?-?\d+[a-z]?)\b/)||low.match(/^(?:who(?:'s| is) in\s+)?([a-z]\d{1,3})\??$/);
    const wantType=/\bplot\b/.test(low)?'plot':/\blandlord\b/.test(low)?'landlord':/\btenants?\s+(?:of|under|for|in|at)\b/.test(low)||/\b(?:who|which)\b.*\b(?:live|lives|stays|stay)\b/.test(low)?'group':/\btenant\b/.test(low)?'tenant':null;
    const wantList=/\btenants?\s+(?:of|under|for|in|at)\b|\ball (?:the )?tenants\b|\bwho (?:lives|stays|are)\b/.test(low);
    const cands=[];
    if(unitQ){ const u=unitQ[1].toUpperCase(); L.forEach(l=>l.tenants.forEach(t=>{ if(String(t.unit).toUpperCase()===u) cands.push({k:'tenant',l,t,s:3,label:`${t.name} (unit ${t.unit}, ${l.name})`}); })); if(cands.length){ if(cands.length===1) return tenantAnswer(cands[0].l,cands[0].t); } }
    const qt=ltoks(low).filter(w=>!LSTOP.has(w)&&!(unitQ&&unitQ[1].toLowerCase()===w)); if(!cands.length&&!qt.length) return null;
    if(!cands.length){
      const fit=etoks=>{ if(!etoks.length) return 0; if(!qt.every(q=>etoks.some(e=>lmatch(q,e)))) return 0; const hit=etoks.filter(e=>qt.some(q=>lmatch(q,e))).length; return hit/etoks.length+(qt.length===etoks.length?.5:0); };
      L.forEach(l=>{
        if(!wantType||wantType==='tenant'){ l.tenants.forEach(t=>{ const s=fit(ltoks(t.name)); if(s) cands.push({k:'tenant',l,t,s,label:`${t.name.replace(/\.$/,'')} (tenant, unit ${t.unit}, ${l.name.split(' ')[0]})`}); }); }
        if(!wantType||wantType==='plot'||wantType==='group'){ l.plots.forEach(p=>{ const s=fit(ltoks(p.name)); if(s) cands.push({k:'plot',l,p,s,label:`${p.name} (plot, ${l.name.split(' ')[0]})`}); }); }
        if(!wantType||wantType==='landlord'||wantType==='group'){ const s=fit(ltoks(l.name)); if(s) cands.push({k:'landlord',l,s,label:`${l.name} (landlord)`}); }
      });
    }
    if(!cands.length) return null;
    cands.sort((a,b)=>b.s-a.s);
    const top=cands.filter(c=>c.s>=cands[0].s-.05), one=top.length===1?top[0]:null;
    const render=c=>c.k==='tenant'?tenantAnswer(c.l,c.t):c.k==='plot'?plotAnswer(c.l,c.p):landlordAnswer(c.l,wantList);
    if(one) return render(one);
    if(top.length>6) return null;
    return {title:'Which one?',text:`I found ${top.length} matches for "${raw.trim()}". Which do you mean?`,actions:top.map(c=>act(c.label,()=>{ deliver(render(c)); }))};
  }
  function intent(raw){
    try{ if(window.rfFixRaw) raw=window.rfFixRaw(raw); }catch(e){}
    const q=' '+fixTypos(raw.toLowerCase().replace(/[^a-z0-9%\s]/g,' ').replace(/\s+/g,' ').trim())+' ';
    const has=r=>r.test(q), words=q.trim().split(' ').length;
    const L=scope(), all=L.flatMap(l=>l.tenants.map(t=>({t,l})));
    const ll=L.find(l=>l.name.toLowerCase().split(' ').some(w=>w.length>2&&q.includes(' '+w+' ')));
    const tn=all.find(x=>x.t.name.toLowerCase().replace(/\./g,'').split(' ').some(w=>w.length>2&&q.includes(' '+w+' ')));
    const navV=has(/\b(go to|open|take me|show me|navigate|switch to|bring up|head to|jump to|launch|pull up|let s see|see the)\b/);
    const S=ll?[ll]:L, c=sum(S,coll), d=sum(S,due);
    if(window.rfMoveBot){ try{ const MBr=window.rfMoveBot(raw); if(MBr) return MBr; }catch(e){} }
    const act=(label,fn)=>({label,fn});
    try{ if(window.rfSmart){ const sm=window.rfSmart(raw,q,first()); if(sm) return sm; } }catch(e){ console.warn('smart',e); }
    try{ const ai=agentInsight(raw); if(ai) return ai; }catch(e){ console.warn('insight',e); }
    if(window.rfChat){ try{ const cc=window.rfChat(raw,q,first()); if(cc) return cc; }catch(e){} }
    try{ const tr=trendAnswer(raw); if(tr) return tr; }catch(e){ console.warn('trend',e); }
    try{ const lk=lookup(raw); if(lk) return lk; }catch(e){ console.warn('lookup',e); }
    if(words<=4&&has(/^ (hi|hello|hey|hiya|yo|hallo|helo)( there| rentflow| ai| assistant)? $/)) return {title:'',text:window.rfGreet(true),actions:[act('Brief me',()=>send('brief me')),act('Who is risky?',()=>send('who is risky')),act("Who hasn't paid?",()=>send("who hasn't paid"))]};
    if(has(/^ (hi|hello|hey|yo|hiya|sup|good (morning|afternoon|evening|night))\b/)||has(/\b(how are you|how s it going|how are things|what s up|whats up)\b/)){
      const h=new Date().getHours(), tod=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
      const lead=has(/\b(how are you|how s it going|how are things)\b/)?`I'm doing well, thanks for asking, ${first()}.`:`${tod}, ${first()}.`;
      const all=S.flatMap(l=>l.tenants.map(t=>({t,r:tenantRisk(t,l)}))), none=all.filter(x=>x.t.status==='overdue').length, hr=all.filter(x=>x.r.level.k==='high').length;
      return {text:`${lead} So far this month ${money(c)} of ${money(d)} is collected, which is ${pc(c,d)}%. ${none?`${none} tenant${none>1?'s have':' has'} paid nothing`:'Everyone has paid something'}${hr?`, and ${hr} ${hr>1?'are':'is'} high risk`:''}. What would you like to look at?`,
        actions:[act('Who is risky?',()=>send('who is risky')),act("Who hasn't paid?",()=>send("who hasn't paid")),act('Brief me',()=>send('brief me')),act('Brief me out loud',()=>{ if(window.__lvBrief) window.__lvBrief(); })]};
    }
    if(window.rfDailyBrief&&has(/\b(br(?:ie|ei|ee)f me|br(?:ie|ei|ee)fing|daily br(?:ie|ei|ee)f|morning br(?:ie|ei|ee)f|any news|news today|what s new|whats new|what did i miss|past briefs|brief history)\b/)){ try{ const DBr=window.rfDailyBrief(raw); if(DBr) return DBr; }catch(e){} }
    if(has(/\b(br(?:ie|ei|ee)f me|br(?:ie|ei|ee)fing|catch me up|what s happening|what did i miss|update me|give me a summary)\b/)){
      try{ const F=briefFlow(S,ll,c,d); if(F) return {title:'Your briefing',text:F.text,viz:F.viz,actions:[act('Brief me out loud',()=>{ if(window.__lvBrief) window.__lvBrief(); }),act('Who is risky?',()=>send('who is risky')),act('Open Collections',()=>goTab('Collections'))]}; }catch(e){}
      if(window.__rfBrief){ try{ const Bt=window.__rfBrief(S,ll); return {title:'Your briefing',text:Bt.map(b=>b.s).join(' '),actions:[act('Who is risky?',()=>send('who is risky')),act('Open Collections',()=>goTab('Collections'))]}; }catch(e){} }
      const all=S.flatMap(l=>l.tenants.map(t=>({t,l,r:tenantRisk(t,l)}))), owing=all.filter(x=>x.t.status!=='paid').sort((x,y)=>(y.t.rent-y.t.paid)-(x.t.rent-x.t.paid)), top=owing[0], hr=all.filter(x=>x.r.level.k==='high').length;
      return {title:'Your briefing',text:`${money(c)} of ${money(d)} is collected so far, ${pc(c,d)}%. ${money(d-c)} is still outstanding across ${owing.length} tenant${owing.length===1?'':'s'}${top?`, the largest being ${top.t.name.replace(/\.$/,'')} under ${top.l.name} at ${money(top.t.rent-top.t.paid)}`:''}. ${hr?`${hr} tenant${hr>1?'s are':' is'} high risk.`:'No tenants are high risk.'}${isAgent()?` Your commission this month is ${money(sum(S,agentCut))}.`:''}`,
        actions:[act('Who is risky?',()=>send('who is risky')),act('Open Collections',()=>goTab('Collections'))]};
    }
    if(has(/\b(thank|thanks|cheers|appreciate)\b/)) return {text:pick(['Anytime.','My pleasure.','Always here.'])};
    if(has(/\b(who are you|your name|what are you)\b/)) return {text:"I'm your RentFlow assistant. I can answer questions about your rent, tenants, earnings and risk, and take you anywhere in the app."};
    if(has(/\b(help|what can you do|what do you do|how do you work)\b/)) return {text:"Ask me things like how much has been collected, who hasn't paid, how risky a tenant is, or say take me to Finance. I'll answer out loud and open the right page for you."};
    if(has(/\b(what s the time|what time|today s date|what day|what is the date)\b/)) return {text:new Date().toLocaleString([], {weekday:'long',hour:'2-digit',minute:'2-digit',day:'numeric',month:'long'})+'.'};
    const th=q.match(/\b(dark|light)\s+(mode|theme)\b/);
    if(th&&(words<=5||has(/\b(switch|turn|set|change|go|enable|use|make)\b/))){ applyTheme(th[1]); return {text:`Switching to ${th[1]} mode.`}; }
    if(session&&session.role==='agent'){
      if(has(/\b(add|new|create|register|invite)\b/)&&has(/\blandlords?\b/)&&!has(/\b(how|many|which|who|total)\b/)){ goTab('Landlords'); setTimeout(()=>window.openAddLandlord&&openAddLandlord(),400); return {text:'Opening the new landlord form.'}; }
      if(has(/\b(add|new|create|invite|register)\b/)&&has(/\bfinance (user|officer|staff|account|person|member|team)\b/)){ goTab('Landlords'); setTimeout(()=>window.openAddFinance&&openAddFinance(),400); return {text:'Opening the new finance user form.'}; }
    }
    const tab=TABS.find(([r])=>r.test(q))||fuzzyTab(q);
    if(navV&&ll&&isAgent()&&!tab){ renderLandlordDrilldown(ll.id); sm(); return {text:`Opening ${ll.name}.`}; }
    if(navV&&tn){ if(has(/\brisk\b/)) openRiskModal(tn.t.acct); else showTenantHistory(tn.t.acct); return {text:`Here is ${tn.t.name}.`}; }
    if(tab&&(navV||(words<=3&&!/\?/.test(raw)&&!has(/\b(my|how|what|which|who|total|riskiest|risky|tenants?)\b/))||has(/\b(tab|page|section|screen)\b/))){
      if(goTab(tab[1])){ sm(); return {text:pick([`Opening ${tab[1]}.`,`Taking you to ${tab[1]}.`,`Here is ${tab[1]}.`])}; }
      return {text:`Your account doesn't have ${/^[aeiou]/i.test(tab[1])?'an':'a'} ${tab[1]} section. You can open ${myTabs().join(', ')}.`};
    }
    if(has(/\b(liab\w*|libi\w*|assets?|assest\w*|equity|net worth|net position|balance sheet|payables?)\b/)||q.trim().split(' ').some(w=>w.length>=4&&['liability','liabilities','assets','equity'].some(k=>_lev(w,k)<=(k.length>6?3:2)))){
      const col=sum(S,coll), dueT=sum(S,due), rec=Math.max(0,dueT-col), ag=sum(S,agentCut), ct=sum(S,caretCut), ex=sum(S,exps);
      const pl=col-ag-ct-ex, assets=col+rec, liab=pl+ct+ex, eq=assets-liab, P=v=>Math.max(0,pc(Math.max(0,v),assets));
      return {text:`Total assets are ${money(assets)}: ${money(col)} collected plus ${money(rec)} still to collect. Total liabilities are ${money(liab)}, and your net position is ${money(eq)}.${ll?'':''}`,
        actions:[act('Open Finance',()=>goTab('Finance'))],show:'Finance',
        viz:{type:'bars',rows:[['Total assets',assets,'#6f9bff'],['Payable to landlords',pl,'#FF7A6B'],['Payable to caretakers',ct,'#F0B45A'],['Payable for expenses',ex,'#A9B8F5'],['Net position',eq,'#5ED3A8']].map(([l,v,c])=>({l,v:money(v),p:P(v),c}))}};
    }
    if(tn){
      const r=tenantRisk(tn.t,tn.l), t=tn.t, st=t.status==='paid'?'has paid in full':t.status==='partial'?`has paid ${money(t.paid)} of ${money(t.rent)}`:'has not paid yet';
      return {text:`${t.name} in unit ${t.unit}, ${tn.l.name}'s property, pays ${money(t.rent)} a month and ${st} this month. Risk is ${r.level.label.toLowerCase()} at ${r.score} out of 100. ${r.recommend}`,
        actions:[act('Payment history',()=>showTenantHistory(t.acct)),act('Risk details',()=>openRiskModal(t.acct))],viz:{type:'months',rows:(t.history||[]).slice(0,12).reverse().map(m=>({l:(m.month||'').slice(0,1),p:pc(m.paid,m.due),c:m.status==='paid'?'#5ED3A8':m.status==='partial'?'#F0B45A':'#FF7A6B'}))}};
    }
    if(has(/\b(outstanding|owe|owing|overdue|unpaid|behind|haven t paid|not paid|hasn t paid|arrears|defaulter|late|follow up)\b/)){
      const scope=all.filter(x=>!ll||x.l===ll), bad=scope.filter(x=>x.t.status!=='paid').sort((a,b)=>(b.t.rent-b.t.paid)-(a.t.rent-a.t.paid));
      if(!bad.length) return {text:'Everyone is paid up. Nothing outstanding right now.'};
      const owedSum=bad.reduce((a,x)=>a+(x.t.rent-x.t.paid),0), nOver=bad.filter(x=>x.t.status==='overdue').length;
      const top=bad.slice(0,3).map(x=>`${x.t.name} owes ${money(x.t.rent-x.t.paid)}`).join(', ');
      const items=bad.map(x=>{ const r=tenantRisk(x.t,x.l); return {n:x.t.name,u:x.t.unit,pl:plotName(x.l,x.t)||'',ll:x.l.name,lid:x.l.id,rent:x.t.rent,paid:x.t.paid,owed:Math.max(0,x.t.rent-x.t.paid),st:x.t.status,pp:pc(x.t.paid,x.t.rent),acct:x.t.acct,risk:r.score,lvl:r.level.label,due:x.t.due||0}; });
      return {title:ll?'Who owes '+ll.name.split(' ')[0]:'Who owes you money',text:`${bad.length} tenant${bad.length>1?'s owe':' owes'} ${money(owedSum)} this month${nOver?`, ${nOver} with nothing paid`:''}. The largest: ${top}.`,actions:[act('Open Collections',()=>goTab('Collections'))],show:'Collections',viz:{type:'bars',rows:bad.slice(0,5).map(x=>({l:x.t.name,v:money(x.t.rent-x.t.paid),p:pc(x.t.rent-x.t.paid,x.t.rent),c:'#FF7A6B'})),debtors:{items,due:scope.reduce((a,x)=>a+x.t.rent,0),tenants:scope.length}}};
    }
    {
      const ws=q.trim().split(' '), rw=ws.some(w=>w.length>=4&&(w.startsWith('risk')||_lev(w,'risky')<=2||_lev(w,'riskiest')<=2));
      if(rw&&!tn&&(has(/\b(who|which|whom|anyone|anybody|list|names?)\b/)||has(/\b(riskiest|most risky|high risk|at risk|problem tenants?|risky tenants?|risky ones)\b/))&&!has(/\b(how risky|overall|score)\b/)){
        const rs=S.flatMap(l=>l.tenants.map(t=>tenantRisk(t,l))).sort((a,b)=>b.score-a.score), hi=rs.filter(r=>r.level.k==='high'), top=(hi.length?hi:rs).slice(0,5);
        if(!top.length) return {text:'There are no tenants to assess yet.'};
        const CL={high:'#FF7A6B',med:'#F0B45A',low:'#5ED3A8'}, cap=x=>String(x).charAt(0).toUpperCase()+String(x).slice(1);
        const profiles=top.map((r,i)=>{
          const t=r.t,l=r.l,LR=landlordRisk(l),dd=t.due?t.due+ordinalSuffix(t.due):'Not set';
          const landlord=[['Landlord',l.name],['Properties',(l.plots||[]).map(p=>p.name).join(', ')||'-'],['Houses',l.houses],['Occupied',l.tenants.length+' of '+l.houses],['Collected',money(coll(l))+' of '+money(due(l))+' ('+pc(coll(l),due(l))+'%)'],['Landlord risk',LR.level.label+' ('+LR.score+'/100)'],['Rent at risk',money(LR.atRisk)],['This tenant pays',pc(t.rent,due(l))+'% of the landlord\'s rent'],['Expenses',money(exps(l))]];
          if(isAgent()) landlord.push(['Your commission',(l.commissionRate*100).toFixed(1).replace(/\.0$/,'')+'% · '+money(agentCut(l))+' this month']);
          return {rank:i+1,name:t.name,sub:'Unit '+t.unit+' · '+plotName(l,t)+' · '+l.name,score:r.score,level:r.level.label,color:CL[r.level.k],
            tenant:[['Unit',t.unit],['Property',plotName(l,t)||'-'],['Account',t.acct],['Monthly rent',money(t.rent)],['Paid this month',money(t.paid)],['Balance due',money(Math.max(0,t.rent-t.paid))],['Status',cap(t.status)],['Due day',dd],['Months behind',r.streak?r.streak+' in a row':'None'],['Pays late',r.avgLate>=1?'About '+Math.round(r.avgLate)+' days':'On time'],['Paid in full (12 mo)',r.onTime12+'%'],['Unpaid (12 mo)',money(r.arrears12)],['Trend',cap(r.trend)]],
            landlord,
            factors:r.factors.filter(f=>f.pts>0).sort((a,b)=>b.pts-a.pts).map(f=>({l:f.label,d:f.detail,p:f.pts/f.max*100,v:'+'+f.pts})),
            months:(t.history||[]).slice(0,12).reverse().map(m=>({l:(m.month||'').slice(0,3),p:pc(m.paid,m.due),c:m.status==='paid'?'#5ED3A8':m.status==='partial'?'#F0B45A':'#FF7A6B'})),
            recommend:r.recommend,
            actions:[act('Payment history',()=>showTenantHistory(t.acct)),act('Risk details',()=>openRiskModal(t.acct))].concat(isAgent()?[act('Open '+l.name.split(' ')[0],()=>renderLandlordDrilldown(l.id))]:[])};
        });
        const a=top[0],others=top.slice(1,3).map(r=>r.t.name.replace(/\.$/,''));
        return {title:hi.length?'Riskiest tenants':'Tenants to watch',
          text:`${a.t.name.replace(/\.$/,'')} in unit ${a.t.unit}, under ${a.l.name}, is the biggest risk. Risk is ${a.level.label.toLowerCase()} at ${a.score} out of 100${a.streak?`, ${a.streak} month${a.streak>1?'s':''} behind`:''}.${others.length?` Next ${others.length>1?'are':'is'} ${others.join(' and ')}.`:''}`,
          actions:[act('Open Risk analysis',()=>goTab('Risk analysis'))],
          viz:{type:'bars',rows:top.map(r=>({l:r.t.name,v:r.score+' / 100',p:Math.max(3,r.score),c:CL[r.level.k]})),profiles}};
      }
    }
    if(has(/\b(risk|risky|danger|worried|problem tenants|watch list|safe)\b/)){
      const P=portfolioRisk(S), hi=P.tenants.filter(r=>r.level.k==='high').sort((a,b)=>b.score-a.score).slice(0,2).map(r=>r.t.name);
      return {text:`Overall risk is ${P.level.label.toLowerCase()}, ${P.score} out of 100. ${P.count.high?`${P.count.high} high-risk tenant${P.count.high>1?'s':''}${hi.length?', led by '+hi.join(' and ').replace(/\.$/,''):''}.`:'No high-risk tenants.'} About ${money(P.atRisk)} of monthly rent is at risk.`,actions:[act('Open Risk analysis',()=>goTab('Risk analysis'))],show:'Risk analysis',viz:{type:'bars',rows:[['High',P.count.high,'#FF7A6B'],['Medium',P.count.med,'#F0B45A'],['Low',P.count.low,'#5ED3A8']].map(([l,n,c])=>({l,v:n+' tenant'+(n===1?'':'s'),p:pc(n,P.tenants.length),c}))}};
    }
    if(has(/\b(earn|earned|earning|earnings|commission|my cut|profit)\b/)&&isAgent()){
      const e=sum(S,agentCut), pot=sum(S,l=>Math.round(due(l)*l.commissionRate));
      return {text:`Your commission this month is ${money(e)}${ll?` from ${ll.name}`:''}. That's ${pc(e,pot)}% of the ${money(pot)} you'd earn if every rent were paid.`,actions:[act('Open Earnings',()=>goTab('Earnings'))],show:'Earnings',viz:{type:'bars',rows:S.map(l=>({l:l.name.split(' ')[0],v:money(agentCut(l)),p:pc(agentCut(l),e)}))}};
    }
    if(has(/\b(payout|receive|take home|net|what do i get|how much will i get)\b/)&&session.role==='landlord'){
      const l=L[0], n=coll(l)-agentCut(l)-caretCut(l)-exps(l);
      return {text:`After commission, caretaker fees and expenses, your payout this month is ${money(n)} from ${money(coll(l))} collected.`,actions:[act('Payout breakdown',()=>goTab('Payout breakdown'))],show:'Payout breakdown',viz:{type:'bars',rows:[['Agent commission',agentCut(l),'#FF7A6B'],['Caretaker',caretCut(l),'#F0B45A'],['Expenses',exps(l),'#A9B8F5'],['Your payout',n,'#5ED3A8']].map(([a,v,c])=>({l:a,v:money(v),p:pc(v,coll(l)),c}))}};
    }
    if(has(/\b(expense|expenses|spent|spend|bills|cost|costs)\b/)){
      const all2=S.flatMap(l=>l.expenses), tot=sum(all2,e=>e.amount);
      if(!tot) return {text:'No expenses logged yet.'};
      const spare=['#5ED3A8','#FFB4A2','#b57bff','#ff7ab6','#F0B45A','#FFD27A','#FF7A6B','#C9E58F'];
      /* mode 1: total, same-name expenses added together, in the Expenses page colours */
      const by={}; all2.forEach(e=>{ const k=e.label.trim().toLowerCase(); const g=by[k]||(by[k]={label:e.label.trim(),amount:0}); g.amount+=e.amount; });
      /* chart palette: one clear, bright colour per expense type, easy to tell apart on the dark background */
      const HUE=[['water','#38BDF8'],['garbage','#FB923C'],['trash','#FB923C'],['maint','#A78BFA'],['secur','#F472B6'],['electr','#FACC15'],['plumb','#2DD4BF'],['repair','#2DD4BF'],['paint','#4ADE80'],['clean','#22D3EE'],['internet','#818CF8'],['wifi','#818CF8'],['tax','#F87171'],['insur','#FDA4AF'],['salary','#C4B5FD'],['wage','#C4B5FD']];
      const EXTRA=['#60A5FA','#34D399','#E879F9','#A3E635','#FCA5A5','#5EEAD4','#FDBA74','#C4B5FD'];
      const used=new Set(), colorOf={}, cats=Object.values(by).sort((a,b)=>b.amount-a.amount);
      cats.forEach(g=>{ const k=g.label.toLowerCase(), h=HUE.find(x=>k.includes(x[0])); let c=h&&!used.has(h[1])?h[1]:(EXTRA.find(x=>!used.has(x))||(h&&h[1])||'#94A3B8'); used.add(c); colorOf[k]=c; });
      const catRows=cats.slice(0,8).map(g=>({l:g.label,v:money(g.amount),p:pc(g.amount,tot),c:colorOf[g.label.toLowerCase()]}));
      const topCat=cats[0];
      const totalText=`Expenses come to ${money(tot)}${ll?` for ${ll.name}`:''}. The biggest category is ${topCat.label} at ${money(topCat.amount)}.`;
      /* mode 2: per landlord; tap one to see their own categories (same colours as Total) */
      const perLl=S.map(l=>({n:l.name,t:sum(l.expenses,e=>e.amount),l})).filter(x=>x.t>0).sort((a,b)=>b.t-a.t);
      const subOf=x=>{
        const g={}; x.l.expenses.forEach(e=>{ const k=e.label.trim().toLowerCase(); (g[k]||(g[k]={label:e.label.trim(),amount:0,n:0})); g[k].amount+=e.amount; g[k].n++; });
        const list=Object.entries(g).sort((a,b)=>b[1].amount-a[1].amount), top=list[0][1];
        return {parts:list.map(([k,v])=>({l:v.label,amt:v.amount,v:money(v.amount),c:colorOf[k]})),rows:list.slice(0,8).map(([k,v])=>({l:v.label,v:money(v.amount),p:pc(v.amount,x.t),c:colorOf[k]})),text:`${x.n}'s expenses come to ${money(x.t)}. The biggest is ${top.label} at ${money(top.amount)}, ${pc(top.amount,x.t)}% of their total.`};
      };
      const llRows=perLl.slice(0,8).map((x,i)=>{ const sub=subOf(x); return {l:x.n,v:money(x.t),p:pc(x.t,tot),c:EXTRA[i%EXTRA.length],sub,parts:sub.parts}; });
      const modes=perLl.length>1?[{k:'Total',rows:catRows,text:totalText},{k:'Per landlord',rows:llRows,text:`${perLl[0].n} has the highest expenses at ${money(perLl[0].t)}, ${pc(perLl[0].t,tot)}% of the ${money(tot)} total across ${perLl.length} landlords.`}]:null;
      return {text:totalText,actions:[act('Open Expenses',()=>goTab('Expenses'))],show:'Expenses',viz:{type:'bars',rows:catRows,modes,fit:true}};
    }
    if(has(/\b(vacant|vacancy|vacancies|empty|occupancy|occupied)\b/)){
      const h=sum(S,l=>l.houses), o=sum(S,l=>l.tenants.length);
      return {text:`${o} of ${h} units are occupied, so ${h-o} ${h-o===1?'is':'are'} vacant.`,viz:{type:'ring',pct:pc(o,h),label:'occupied'}};
    }
    if(has(/\b(how many)\b/)){
      if(has(/landlord/)) return {text:`You manage ${L.length} landlord${L.length===1?'':'s'}.`};
      if(has(/tenant/)) return {text:`There are ${sum(S,l=>l.tenants.length)} tenants${ll?` under ${ll.name}`:''}.`,viz:S.length>1?{type:'bars',rows:S.map(l=>({l:l.name.split(' ')[0],v:l.tenants.length+' tenants',p:pc(l.tenants.length,sum(S,x=>x.tenants.length))}))}:{type:'ring',pct:pc(sum(S,l=>l.tenants.length),sum(S,l=>l.houses)),label:'units occupied'}};
      if(has(/house|unit|propert/)) return {text:`There are ${sum(S,l=>l.houses)} houses${ll?` under ${ll.name}`:''}.`,viz:S.length>1?{type:'bars',rows:S.map(l=>({l:l.name.split(' ')[0],v:l.houses+' houses',p:pc(l.houses,sum(S,x=>x.houses))}))}:{type:'ring',pct:pc(sum(S,l=>l.tenants.length),sum(S,l=>l.houses)),label:'units occupied'}};
    }
    if(has(/\b(best|worst|riskiest|most reliable|most risky|top)\b.*\b(tenant|payer|payers)\b|\b(tenant|payer)\b.*\b(best|worst)\b/)){
      const rs=all.map(x=>tenantRisk(x.t,x.l)).sort((a,b)=>a.score-b.score), bad=has(/worst|riskiest|most risky/), r=bad?rs[rs.length-1]:rs[0];
      return {text:`${bad?'The riskiest':'The most reliable'} tenant is ${r.t.name} in unit ${r.t.unit}, with a risk score of ${r.score}.`,actions:[act('Details',()=>openRiskModal(r.t.acct))],viz:{type:'bars',rows:(bad?[...rs].reverse():rs).slice(0,6).map(x=>({l:x.t.name,v:x.score+' / 100',p:Math.max(3,x.score),c:x.score>=60?'#FF7A6B':x.score>=35?'#F0B45A':'#5ED3A8'}))}};
    }
    if(ll&&isAgent()){
      const P=portfolioRisk([ll]);
      return {text:`${ll.name} has ${ll.houses} houses and ${ll.tenants.length} tenants. ${money(coll(ll))} collected of ${money(due(ll))}, ${pc(coll(ll),due(ll))}%. Your commission there is ${money(agentCut(ll))}. Risk is ${P.level.label.toLowerCase()}.`,actions:[act('Open '+ll.name.split(' ')[0],()=>renderLandlordDrilldown(ll.id))],show:()=>renderLandlordDrilldown(ll.id),viz:{type:'ring',pct:pc(coll(ll),due(ll)),label:'collected'}};
    }
    if(has(/\b(landlords?)\b/)&&!ll){
      return {text:`You manage ${L.length} landlord${L.length===1?'':'s'}: ${L.map(l=>l.name).join(', ')}.`,actions:[act('Open Landlords',()=>goTab('Landlords'))],show:'Landlords',
        viz:{type:'bars',rows:L.map(l=>({l:l.name.split(' ')[0],v:pc(coll(l),due(l))+'% collected',p:pc(coll(l),due(l))}))}};
    }
    if(has(/\b(collect|collected|collection|received|brought in|income|revenue|how much|total|rent)\b/)){
      return {text:`${money(c)} has been collected${ll?` for ${ll.name}`:''} out of ${money(d)}, that's ${pc(c,d)}%. ${money(d-c)} is still outstanding.`,actions:[act('Open Collections',()=>goTab('Collections'))],show:'Collections',viz:S.length>1?{type:'bars',rows:S.map(l=>({l:l.name.split(' ')[0],v:pc(coll(l),due(l))+'%',p:pc(coll(l),due(l))}))}:{type:'ring',pct:pc(c,d),label:'collected'}};
    }
    return null;
  }

  /* ---------- smart fallback: ask Claude with a live data snapshot ---------- */
  const hist=[];
  function snapshot(){
    return scope().map(l=>({landlord:l.name,houses:l.houses,plots:l.plots.map(pl=>({name:pl.name,county:pl.county||undefined,houses:pl.houses,tenants:l.tenants.filter(t=>t.plot===pl.id).length})),commissionPct:isAgent()?+(l.commissionRate*100).toFixed(1):undefined,collected:coll(l),due:due(l),expenses:l.expenses.map(e=>[e.label,e.amount]),
      tenants:l.tenants.map(t=>{const r=tenantRisk(t,l);return {name:t.name,plot:plotName(l,t),unit:t.unit,rent:t.rent,paid:t.paid,status:t.status,dueDay:t.due||null,risk:r.score,level:r.level.label,monthsBehind:r.streak,avgDaysLate:Math.round(r.avgLate)};})}));
  }
  async function smart(q){
    let sample=null; try{ sample=window.claude&&claude.use?await claude.use('sample'):null; }catch(e){}
//#if portal
    if(!sample&&session&&session.role==='caretaker'&&window.rfCtCan&&!rfCtCan('rent')) return {text:'I can help you record an expense. Ask your landlord if you need more.'};
    if(!sample&&window.rfSupabase){ try{ const sb=await window.rfSupabase(); if(sb){ const g=await sb.functions.invoke('ai-chat',{body:{text:q,history:hist.slice(-6),context:snapshot()}}); if(!g.error&&g.data&&g.data.reply){ return {text:String(g.data.reply)}; } } }catch(e){} }
//#endif
    if(!sample&&isAgent()&&window.rfSupabase){ try{ const sb=await window.rfSupabase(); if(sb){ const r=await sb.functions.invoke('extract-tenants',{body:{mode:'ask',text:q,history:hist.slice(-6),context:snapshot()}}); if(!r.error&&r.data&&r.data.reply) return {text:String(r.data.reply)}; } }catch(e){} }
    if(!sample) return {text:`I didn't catch that one. You can ask about collections, tenants, earnings, expenses or risk, or say "take me to" and one of: ${myTabs().join(', ')}.`};
    const prompt=`You are the voice assistant inside RentFlow, a rental property management app. Sound warm, calm and polished, like a movie AI. Reply in 1 to 3 short spoken sentences. No markdown, no lists, no emojis. Use only the data below and say so if the answer isn't there. Amounts are Kenyan shillings, written like "KSh 12,000". If the user asks to open a section, set goto to one of the tabs exactly, otherwise null.\nUser: ${first()} (${session.role}). Tabs: ${myTabs().join(', ')}.\nData: ${JSON.stringify(snapshot())}\nRecent conversation: ${JSON.stringify(hist.slice(-6))}\nQuestion: ${q}\nWhenever the answer involves numbers or a comparison, ALWAYS include a chart with 2 to 8 rows, pct is 0 to 100 relative size. Return only JSON: {"answer": string, "goto": string or null, "chart": null or {"rows":[{"label":string,"value":string,"pct":number}]}}`;
    try{
      const r=await sample.json(prompt,{cache:false,modelTier:'quick'});
      const out={text:String(r.answer||"I couldn't work that out.")};
      if(r.chart&&Array.isArray(r.chart.rows)) out.viz={type:'bars',rows:r.chart.rows.slice(0,8).map(x=>({l:String(x.label),v:String(x.value),p:Math.max(2,Math.min(100,+x.pct||0))}))};
      if(r.goto&&myTabs().some(t=>t.toLowerCase()===String(r.goto).toLowerCase())){ goTab(r.goto); sm(); }
      return out;
    }catch(e){
      if(e&&e.code==='not_granted') return {text:"For open-ended questions I need permission to think a little harder. You can allow it when prompted, or ask me about collections, risk, earnings or tenants."};
      if(e&&e.code==='rate_limited') return {text:"I'm getting a lot of questions right now. Give me a moment."};
      return {text:"Sorry, I couldn't reach my deeper thinking just now. Ask me about collections, tenants, risk or earnings and I'll answer straight away."};
    }
  }

  /* ---------- voice out ---------- */
  const synth=window.speechSynthesis;
  const PREF=[/samantha/i,/siri/i,/ava\b/i,/allison/i,/serena/i,/nicky/i,/moira/i,/karen/i,/google uk english female/i,/aria/i,/jenny/i,/sonia/i,/libby/i,/zira/i,/female/i];
  let voices=[],voice=null,voiceOn=false,live=0; /* voice replies are muted until you turn them on */
  function loadVoices(){
    if(!synth) return;
    const rank=v=>{const i=PREF.findIndex(r=>r.test(v.name));return i<0?99:i;};
    voices=(synth.getVoices()||[]).filter(v=>/^en/i.test(v.lang)).sort((a,b)=>rank(a)-rank(b)).slice(0,10);
    if(!voice||!voices.includes(voice)) voice=voices[0]||null;
    label();
  }
  function label(){ const b=$('#ai-voice'); if(b) b.textContent=!synth?'Voice not supported here':!voiceOn?'Voice off':voice?'Voice: '+voice.name.replace(/Microsoft |Google /,'')+' · tap to change':'Default voice'; }
  function speakable(t){ return t.replace(/KSh\s?([\d,\.]+k?)/gi,'$1 Kenya shillings').replace(/%/g,' percent').replace(/\s+/g,' ').trim(); }
  let tok=0, conv=false, autoShow=true, idle=0;
  function speak(text){
    const my=++tok, resume=()=>{ if(conv&&my===tok) setTimeout(()=>{ if(conv&&my===tok) listen(); },280); };
    if(!synth||(!voiceOn&&!conv)){ resume(); return; }
    synth.cancel();
    const parts=speakable(text).match(/[^.!?]+[.!?]?/g)||[]; if(!parts.length){ resume(); return; }
    parts.forEach((p,i)=>{ const u=new SpeechSynthesisUtterance(p.trim()); if(voice) u.voice=voice; u.lang=(voice&&voice.lang)||'en-US'; u.rate=.94; u.pitch=1; u.volume=1;
      u.onstart=()=>{ if(my===tok) setLive(1); }; u.onend=u.onerror=()=>{ if(my===tok&&i===parts.length-1){ setLive(0); resume(); } }; synth.speak(u); });
  }
  function setLive(on){ const p=$('#ai-panel'),f=$('#ai-fab'); if(p) p.classList.toggle('ai-live',!!on); if(f) f.classList.toggle('ai-live',!!on); }

  /* ---------- UI ---------- */
  function vizEl(v){
    const d=document.createElement('div'); d.className='ai-viz';
    if(v.type==='bars') d.innerHTML=v.rows.map(r=>`<div class="vr"><span class="l">${r.l}</span><span class="t"><i style="width:0;background:${r.c||'#5ED3A8'}" data-w="${r.p}"></i></span><span class="v">${r.v}</span></div>`).join('');
    else if(v.type==='ring') d.innerHTML=`<div class="vg"><div class="rg" style="--p:${v.pct}"><b>${v.pct}%</b></div><span>${v.label}</span></div>`;
    else if(v.type==='flow'&&window.rfFlowHTML) d.innerHTML=window.rfFlowHTML(v,false);
    else if(v.type==='months') d.innerHTML=`<div class="vm">${v.rows.map(r=>`<div><i style="height:${Math.max(6,r.p)}%;background:${r.c}"></i><span>${r.l}</span></div>`).join('')}</div>`;
    setTimeout(()=>d.querySelectorAll('[data-w]').forEach(e=>e.style.width=e.dataset.w+'%'),60); return d;
  }
  function msg(text,cls,actions,viz){
    const m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text;
    if(actions&&actions.length){ const a=document.createElement('div'); a.className='ai-acts'; actions.forEach(x=>{ const b=document.createElement('button'); b.className='ai-act'; b.textContent=x.label; b.onclick=()=>{ x.fn(); sm(); }; a.appendChild(b); }); m.appendChild(a); }
    if(viz) m.insertBefore(vizEl(viz),m.querySelector('.ai-acts'));
    const box=$('#ai-msgs'); box.appendChild(m); box.scrollTop=box.scrollHeight; return m;
  }
  let busy=false;
  async function send(text,viaVoice){
    text=(text||'').trim(); if(!text||busy) return; busy=true;
    $('#ai-in').value=''; msg(text,'me'); hist.push({role:'user',content:text}); cap('You',text);
    if(conv&&/^\s*(stop|goodbye|bye|that'?s all|exit|end (the )?conversation|stop listening|quiet|enough)\b/i.test(text)){ busy=false; stopConv("Alright. Tap the talk button whenever you need me."); return; }
    const t=msg('','bot'); t.innerHTML='<span class="ai-dots"><i></i><i></i><i></i></span>';
    let r=null; try{ r=intent(text); }catch(e){ r=null; }
    if(r) await new Promise(res=>setTimeout(res,380)); else r=await smart(text);
    t.remove(); if(r.viz&&window.rfs){ r.actions=[{label:'Full-page chart',fn:()=>rfs.show(r)}].concat(r.actions||[]); } msg(r.text,'bot',r.actions,r.viz); if(autoShow&&r.viz&&window.rfs) rfs.show(r); else if(!r.viz&&window.rfs) rfs.close(); hist.push({role:'assistant',content:r.text}); cap('Assistant',r.text);
    if(autoShow&&r.show){ try{ typeof r.show==='string'?goTab(r.show):r.show(); sm(); }catch(e){} }
    busy=false; if($('#ai-panel').classList.contains('on')||conv) speak(r.text); else if(r.show){ window.__rfTabUntil=Date.now()+20000; const w=voiceOn; voiceOn=true; speak(r.text); voiceOn=w; } else tok++; /* closed chat stays quiet, except when it is taking you to a tab */
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition; let rec=null;
  function cap(label,text){
    const c=$('#ai-cap'); if(!c) return; const p=$('#ai-panel');
    if(p&&p.classList.contains('on')){ c.classList.remove('on'); return; }
    c.innerHTML='<small>'+label+'</small>'+String(text).replace(/</g,'&lt;'); c.classList.add('on'); clearTimeout(c._t);
    if(!conv&&label!=='Listening') c._t=setTimeout(()=>c.classList.remove('on'),9000);
  }
  function convUI(){ const on=conv; ['#ai-talk','#ai-conv'].forEach(q=>{ const b=$(q); if(b) b.classList.toggle('rec',on); }); const f=$('#ai-fab'); if(f) f.classList.toggle('ai-conv',on); }
  function listen(){
    if(rec||busy) return; const b=$('#ai-mic');
    if(!SR){ conv=false; convUI(); msg("Voice input isn't supported in this browser. You can type instead, I'll still answer out loud.",'bot'); return; }
    tok++; if(synth) synth.cancel(); setLive(0);
    rec=new SR(); rec.lang='en-US'; rec.interimResults=true; $('#ai-in').value='';
    rec.onstart=()=>{ b&&b.classList.add('rec'); $('#ai-panel').classList.add('ai-listen'); $('#ai-fab').classList.add('ai-listen'); cap('Listening','Go ahead…'); };
    rec.onresult=e=>{ let tx=''; for(const r of e.results) tx+=r[0].transcript; $('#ai-in').value=tx; cap('Listening',tx); };
    rec.onerror=e=>{ if(e.error==='not-allowed'||e.error==='service-not-allowed'){ conv=false; convUI(); msg("I can't use the microphone here. Allow microphone access, or type your question.",'bot'); } };
    rec.onend=()=>{ b&&b.classList.remove('rec'); $('#ai-panel').classList.remove('ai-listen'); $('#ai-fab').classList.remove('ai-listen'); const v=$('#ai-in').value; rec=null;
      if(v.trim()){ idle=0; send(v,true); }
      else if(conv){ if(++idle>=3){ stopConv("I'll be here when you need me."); } else setTimeout(listen,250); } };
    const _r=rec; (window.rfHoldMic?window.rfHoldMic():Promise.resolve(false)).then(()=>{ if(rec!==_r) return; try{ _r.start(); }catch(e){ rec=null; } });
  }
  function mic(){ if(rec){ rec.stop(); return; } conv=false; convUI(); listen(); }
  function startConv(){
    if(!SR){ msg("Voice conversation needs speech recognition, which this browser doesn't support. You can still type and I'll answer out loud.",'bot'); return; }
    conv=true; idle=0; convUI(); speak("Go ahead, I'm listening.");
  }
  function stopConv(text){
    conv=false; convUI(); if(rec){ try{ rec.stop(); }catch(e){} } tok++; if(synth) synth.cancel(); setLive(0);
    const c=$('#ai-cap'); if(c) c.classList.remove('on');
    if(text){ msg(text,'bot'); cap('Assistant',text); const w=voiceOn; voiceOn=true; speak(text); voiceOn=w; }
  }
  function build(){
    if($('#ai-fab')) return;
    const w=document.createElement('div');
    w.innerHTML=`<div id="ai-cap"></div><button id="ai-talk" type="button" title="Talk with me" aria-label="Start voice conversation"><svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg></button><button id="ai-fab" aria-label="Open RentFlow assistant"><span class="ai-orb"></span></button>
    <section id="ai-panel" aria-label="RentFlow assistant">
      <header><span class="ai-orb sm"></span><div class="ai-t"><b>RentFlow Assistant</b><button class="ai-sub" id="ai-voice" type="button"></button></div>
        <div class="ai-wave"><i></i><i></i><i></i><i></i><i></i></div>
        <button class="ai-ib" id="ai-show" type="button" title="Show me while you explain"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button class="ai-ib" id="ai-conv" type="button" title="Talk with me"><svg viewBox="0 0 24 24"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg></button>
        <button class="ai-ib" id="ai-mute" type="button" title="Voice on or off"><svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>
        <button class="ai-ib" id="ai-x" type="button" aria-label="Close">✕</button></header>
      <div id="ai-msgs"></div><div id="ai-chips"></div>
      <div id="ai-bar"><button class="ai-ib" id="ai-mic" type="button" title="Speak"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
        <input id="ai-in" type="text" placeholder="Ask anything or type where to go" autocomplete="off"><button class="ai-ib" id="ai-send" type="button" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
    </section>`;
    while(w.firstChild) document.body.appendChild(w.firstChild);
    $('#ai-fab').onclick=()=>toggle(); $('#ai-x').onclick=()=>toggle(false);
    $('#ai-send').onclick=()=>send($('#ai-in').value); $('#ai-in').onkeydown=e=>{ if(e.key==='Enter') send($('#ai-in').value); };
    $('#ai-mic').onclick=mic;
    const tg=()=>{ conv?stopConv():startConv(); }; $('#ai-talk').onclick=tg; $('#ai-conv').onclick=tg;
    $('#ai-show').onclick=()=>{ autoShow=!autoShow; $('#ai-show').style.opacity=autoShow?1:.5; msg(autoShow?'I will open the right page and show a chart while I explain.':'Okay, I will only talk and keep the page where it is.','bot'); };
    $('#ai-mute').onclick=()=>{ voiceOn=!voiceOn; if(!voiceOn&&synth) synth.cancel(); $('#ai-mute').style.opacity=voiceOn?1:.5; label(); };
    $('#ai-voice').onclick=()=>{ if(!voices.length) return; voiceOn=true; $('#ai-mute').style.opacity=1; voice=voices[(voices.indexOf(voice)+1)%voices.length]; label(); speak("Hello, this is how I sound."); };
    $('#ai-mute').style.opacity=voiceOn?1:.5;
    if(synth){ loadVoices(); synth.onvoiceschanged=loadVoices; } else label();
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') toggle(false); });
  }
  function chips(){
    const agent=isAgent(), land=session&&session.role==='landlord';
    const list=agent?['What should I do today?','Who owes the most?','Last 6 months','Which landlord is weakest?','How much will I earn next month?','Who hasn\u2019t paid?','How risky is my portfolio?','Take me to Finance']
//#if app
      :land?['Brief me','How much will I receive?','Who hasn\u2019t paid?','Appoint a caretaker','Past tenants']
//#else
      :land?['Brief me','How much will I receive?','Who hasn\u2019t paid?','Record an expense','Appoint a caretaker','Past tenants']
//#endif
      :(session&&session.role==='caretaker')?(window.rfCtLimited&&rfCtLimited()?['Record an expense']:['Record an expense','Tenant is leaving','Sign off a tenant','Send portal link','Vacant units','Past tenants'])
      :['How much is collected?','Who hasn\u2019t paid?','Open Finance','How risky are tenants?'];
    $('#ai-chips').innerHTML=''; list.forEach(t=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=()=>send(t); $('#ai-chips').appendChild(b); });
  }
  let greeted=false;
  function toggle(force){
    const p=$('#ai-panel'),f=$('#ai-fab'), on=force===undefined?!p.classList.contains('on'):force;
    p.classList.toggle('on',on); f.classList.toggle('open',on); if(on){ const c=$('#ai-cap'); if(c) c.classList.remove('on'); }
    if(on&&!greeted){ greeted=true; chips(); const g=window.rfGreet(); msg(g,'bot'); }
    if(on) setTimeout(()=>$('#ai-in').focus(),200); else { if(conv) stopConv(); tok++; if(synth) synth.cancel(); setLive(0); }
  }
  function show(){ build(); $('#ai-fab').classList.add('on'); $('#ai-talk').classList.add('on'); }
  function hide(){ if(!$('#ai-fab')) return; stopConv(); $('#ai-fab').classList.remove('on'); $('#ai-talk').classList.remove('on'); toggle(false); greeted=false; $('#ai-msgs').innerHTML=''; hist.length=0; }
  const _e=window.enterApp; window.enterApp=function(){ const r=_e.apply(this,arguments); show(); return r; };
  const _o=window.signOut; window.signOut=function(){ hide(); return _o.apply(this,arguments); };
  setTimeout(()=>{ if(session) show(); },400);
  window.__ai={intent,send,show,smart,quiet:()=>{ if(conv) stopConv(); voiceOn=false; tok++; if(synth) synth.cancel(); setLive(0); const mb=$('#ai-mute'); if(mb) mb.style.opacity=.5; label(); }};
})();
