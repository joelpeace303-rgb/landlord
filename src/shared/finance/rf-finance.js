(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var MRI=0.075, LO=288000, HI=15000000, st={mode:'this',plot:'',addE:false,menu:false};
  function P2(n){ return (n<10?'0':'')+n; }
  function mk(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+P2(x.getMonth()+1); }
  function cur(){ return mk(new Date()); }
  function lastK(){ var d=new Date(); return mk(new Date(d.getFullYear(),d.getMonth()-1,1)); }
  function kl(k){ var p=k.split('-'); return MF[+p[1]-1]+' '+p[0]; }
  function hk(label){ var m=/^([A-Za-z]{3})[a-z]*\s+(20\d\d)/.exec(String(label||'')); if(!m) return null; var i=MS.indexOf(m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()); return i<0?null:m[2]+'-'+P2(i+1); }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function M(n){ return 'KSh '+Math.round(n||0).toLocaleString('en-KE'); }
  function myL(){ return (DATA.landlords||[]).filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }
  function paidFor(t,k){ var c=cur(); if(k===c) return +t.paid||0; var s=0; (t.history||[]).forEach(function(r){ if(hk(r.month)===k) s+=+r.paid||0; }); return s; }
  function rangeKeys(a,b){ if(a>b){ var t=a; a=b; b=t; } var o=[], y=+a.slice(0,4), m=+a.slice(5); while((y+'-'+P2(m))<=b&&o.length<120){ o.push(y+'-'+P2(m)); if(++m>12){ m=1; y++; } } return o; }
  function rangeLabel(){ var d=st.days; if(!d) return 'Pick dates'; var MSx=MS, A=new Date(+d[0].slice(0,4),+d[0].slice(5,7)-1,+d[0].slice(8,10)), B=new Date(+d[1].slice(0,4),+d[1].slice(5,7)-1,+d[1].slice(8,10)); if(d[0]===d[1]) return A.getDate()+' '+MSx[A.getMonth()]+' '+A.getFullYear(); if(A.getMonth()===B.getMonth()&&A.getFullYear()===B.getFullYear()) return A.getDate()+' to '+B.getDate()+' '+MSx[B.getMonth()]+' '+B.getFullYear(); return A.getDate()+' '+MSx[A.getMonth()]+(A.getFullYear()!==B.getFullYear()?' '+A.getFullYear():'')+' to '+B.getDate()+' '+MSx[B.getMonth()]+' '+B.getFullYear(); }
  function keysFor(mode){ if(mode==='custom'&&st.range) return rangeKeys(st.range[0],st.range[1]); if(mode==='year'){ var y=new Date().getFullYear(),o=[]; for(var m=1;m<=new Date().getMonth()+1;m++) o.push(y+'-'+P2(m)); return o; } return [mode==='last'?lastK():cur()]; }
  function expKey(e){ return (e.date&&mk(e.date))||cur(); }
  function calc(l,keys){ var gross=0, ex=0, n=0, byPlot={};
    (l.plots||[]).forEach(function(p){ byPlot[p.id]={name:p.name,coll:0,ex:0}; });
    (l.tenants||[]).forEach(function(t){ if(st.plot&&t.plot!==st.plot) return; var s=0; keys.forEach(function(k){ s+=paidFor(t,k); }); gross+=s; if(byPlot[t.plot]) byPlot[t.plot].coll+=s; });
    (l.expenses||[]).forEach(function(e){ if(keys.indexOf(expKey(e))>-1&&(!st.plot||e.plotId===st.plot)){ ex+=+e.amount||0; n++; var pl=(l.plots||[]).filter(function(p){ return p.id===e.plotId||p.name===e.plot; })[0]; if(pl) byPlot[pl.id].ex+=+e.amount||0; } });
    var ac=Math.round(gross*(+l.commissionRate||0)), cc=Math.round(gross*(+l.caretakerRate||0)), tax=Math.round(gross*MRI);
    var lia=liabFor(l,keys).total;
    return {gross:gross,ex:ex,n:n,ac:ac,cc:cc,tax:tax,lia:lia,pre:gross-ac-cc-ex,take:gross-ac-cc-ex-tax-lia,byPlot:byPlot}; }
  function liabFor(l,keys){ var arr=((l.finance||{}).liabs||[]), rows=[], total=0;
    arr.forEach(function(x){ var n=keys.filter(function(k){ return x.rec?k>=x.key:k===x.key; }).length; if(n){ var a=(+x.amount||0)*n; total+=a; rows.push({id:x.id,label:x.label,amount:a,n:n,rec:!!x.rec}); } });
    return {rows:rows,total:total}; }
  function depHeld(l){ return (l.tenants||[]).reduce(function(a,t){ var d=t.deposit; var v=(d&&typeof d==='object')?(+d.amount||0):(+d||0); if(d&&typeof d==='object'&&d.refunded) v=0; return a+v; },0); }
  function owed(l){ return (l.tenants||[]).reduce(function(a,t){ return a+Math.max(0,(+t.rent||0)-(+t.paid||0)); },0); }
  function save(){ try{ if(typeof rfSaveData==='function') rfSaveData(); }catch(e){} try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){} }
  function dueDate(key){ var p=key.split('-'); return new Date(+p[0],+p[1],20); }
  function ico(kind){ var P={house:'<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>',wrench:'<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',bolt:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',drop:'<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',bank:'<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>'}; return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[kind]||P.bill)+'</svg>'; }
  function kindOf(lb){ lb=String(lb).toLowerCase(); return /water/.test(lb)?'drop':/elec|power|token/.test(lb)?'bolt':/garb|trash|waste/.test(lb)?'trash':/secur|guard/.test(lb)?'shield':/repair|plumb|maint|paint|fix/.test(lb)?'wrench':/clean/.test(lb)?'drop':'bill'; }
  var F3={ser:'net'};
  function nice(v){ if(v<=0) return 1000; var p=Math.pow(10,Math.floor(Math.log10(v))), n=v/p; return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p; }
  function kf(n){ n=Math.round(n); var a=Math.abs(n); return (n<0?'-':'')+(a>=1e6?(a/1e6).toFixed(1).replace(/\.0$/,'')+'M':a>=1000?Math.round(a/1000)+'k':a); }
  function drawTrend(){
    var box=document.getElementById('f3tw'); if(!box||!F3.ks) return; var ser=F3.ser, vals=F3[ser], ks=F3.ks, n=vals.length;
    var mxv=Math.max.apply(null,vals.concat([0])), mnv=Math.min.apply(null,vals.concat([0])), top=nice(mxv), bot=mnv<0?-nice(-mnv):0, H=120, W=300, padT=10, padB=6;
    var Y=function(v){ return padT+(top-v)/(top-bot||1)*(H-padT-padB); }, X=function(i){ return (i+.5)*W/n; };
    var d='M'+X(0)+','+Y(vals[0]);
    for(var j=1;j<n;j++){ var cx=(X(j-1)+X(j))/2; d+=' C'+cx+','+Y(vals[j-1])+' '+cx+','+Y(vals[j])+' '+X(j)+','+Y(vals[j]); }
    var base=Y(Math.max(bot,0)), area=d+' L'+X(n-1)+','+base+' L'+X(0)+','+base+' Z', avg=vals.reduce(function(a,v){ return a+v; },0)/n;
    var lv=[top,top/2,0];
    var gl=lv.map(function(v){ return '<line x1="0" x2="'+W+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="currentColor" stroke-opacity="'+(v===0?'.22':'.1')+'"'+(v===0?'':' stroke-dasharray="2 4"')+' vector-effect="non-scaling-stroke"/>'; }).join('');
    var yl=lv.map(function(v){ return '<span class="f3-yl" style="top:'+(Y(v)/H*100)+'%">'+kf(v)+'</span>'; }).join('');
    var col=ser==='net'?'#3CB179':'#5B8DEF', UP='▲ ', DN='▼ ';
    var hits=vals.map(function(v,i){
      var prev=i?vals[i-1]:null, ch=(prev!==null&&prev!==0)?Math.round((v-prev)/Math.abs(prev)*100):null, mo=MS[+ks[i].split('-')[1]-1];
      return '<button type="button" class="f3-hit'+(i===n-1?' cur':'')+(i>=n-2?' lft':'')+'" style="left:'+(i*100/n)+'%;width:'+(100/n)+'%" aria-label="'+mo+': '+M(v)+'"><i class="f3-dot" style="top:'+(Y(v)/H*100)+'%;--c:'+col+'"></i><span class="f3-tip"><em>'+mo+' '+ks[i].slice(0,4)+'</em><b>'+M(v)+'</b>'+(ch!==null?'<small class="'+(ch>=0?'up':'dn')+'">'+(ch>=0?UP:DN)+Math.abs(ch)+'% vs '+MS[+ks[i-1].split('-')[1]-1]+'</small>':'')+'</span></button>'; }).join('');
    box.innerHTML='<div class="f3-ch"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="f3g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".42"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+gl+'<g class="f3-g"><path d="'+area+'" fill="url(#f3g2)"/><line x1="0" x2="'+W+'" y1="'+Y(avg)+'" y2="'+Y(avg)+'" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g></svg>'+yl+hits+'</div><div class="f3-xl">'+ks.map(function(k){ return '<span>'+MS[+k.split('-')[1]-1]+'</span>'; }).join('')+'</div>';
    var last=vals[n-1], pv=vals[n-2], pc2=pv?Math.round((last-pv)/Math.abs(pv)*100):null;
    var me=document.getElementById('f3meta'); if(me) me.innerHTML='<b>'+M(last)+'</b> this month'+(pc2!==null?' <span class="'+(pc2>=0?'up':'dn')+'">'+(pc2>=0?UP:DN)+Math.abs(pc2)+'% vs last month</span>':'')+' <span class="f3-avg">6-mo avg '+M(avg)+'</span>';
  }
  function consolidated(l,keys,c,label,mri){
    var isAgent=session.role==='agent', g=c.gross||0, fees=c.ac+c.cc, opex=fees+c.ex, tax=c.tax, net=c.take;
    var retained=g>0?(net/g*100):0, ded=g-net;
    var pc=function(v){ return g>0?Math.max(0,v/g*100):0; };
    var rate=function(r){ return ((+r||0)*100).toFixed(1).replace(/\.0$/,''); };
    var LB=liabFor(l,keys), segs=[['Net Payout',Math.max(0,net),'#3CB179'],['Operating Expenses',opex,'#F2B134'],['Liabilities',LB.total,'#7C86D6'],['KRA Tax',tax,'#F2765F']];
    var bar=g>0?segs.map(function(x){ return x[1]>0?'<i style="width:'+pc(x[1])+'%;background:'+x[2]+'" title="'+x[0]+'">'+(pc(x[1])>=9?Math.round(pc(x[1]))+'%':'')+'</i>':''; }).join(''):'';
    var cn={'Net Payout':'Emerald','Operating Expenses':'Amber','Liabilities':'Purple','KRA Tax':'Coral'};
    var legend=segs.map(function(x){ var nm=x[0]==='KRA Tax'?'KRA Tax (MRI)':x[0]; return '<div><span class="f3-d" style="background:'+x[2]+'"></span><span>'+nm+'<b>'+M(x[1])+'</b><small style="color:'+x[2]+'">'+pc(x[1]).toFixed(1).replace(/\.0$/,'')+'% &bull; '+cn[x[0]]+'</small></span></div>'; }).join('');
    // gross by plot
    var nk=keys.length, plots=(l.plots||[]).filter(function(pl){ return !st.plot||pl.id===st.plot; }).map(function(pl){ var due=0,coll=0,u=0,up=0; (l.tenants||[]).forEach(function(t){ if(t.plot===pl.id){ var cc=0; u++; due+=(+t.rent||0)*nk; keys.forEach(function(k){ cc+=paidFor(t,k); }); coll+=cc; if(cc>=(+t.rent||0)*nk) up++; } }); return {name:pl.name,due:due,coll:coll,u:u,up:up}; }).filter(function(p){ return p.due>0||p.coll>0; });
    var plotRows=plots.length?plots.map(function(p,i){ var pp=p.due>0?Math.min(100,Math.round(p.coll/p.due*100)):0; return '<div class="f3-pl"><div class="f3-plh"><span>'+E(p.name)+'</span><em>'+pp+'% paid</em><b>'+M(p.coll)+'</b></div><div class="f3-pb"><div style="width:'+pp+'%"></div></div><small class="f3-un">'+p.up+'/'+p.u+' units</small></div>'; }).join(''):'<div class="fn-empty">No rent collected yet</div>';
    var tDue=plots.reduce(function(a,p){return a+p.due;},0), tColl=plots.reduce(function(a,p){return a+p.coll;},0);
    var uT=plots.reduce(function(a,p){return a+p.u;},0), uP=plots.reduce(function(a,p){return a+p.up;},0);
    var kpi='<div class="f3-kpi"><div><small>Expected</small><b>'+M(tDue)+'</b><em>'+uT+' Unit'+(uT===1?'':'s')+'</em></div><div class="ok"><small>Collected</small><b>'+M(tColl)+'</b><em>'+(tDue>0?(tColl/tDue*100).toFixed(1).replace(/\.0$/,''):0)+'%</em></div><div class="'+(tDue>tColl?'bad':'')+'"><small>Outstanding</small><b class="'+(tDue>tColl?'f3-neg':'')+'">'+M(Math.max(0,tDue-tColl))+'</b><em>'+(uT-uP)+' Overdue</em></div></div>';
    // 6-month trend (drawn by drawTrend so the Net / Collected switch is instant)
    var now=new Date(), ks=[]; for(var i=5;i>=0;i--) ks.push(mk(new Date(now.getFullYear(),now.getMonth()-i,1)));
    F3.ks=ks; F3.net=ks.map(function(k){ return calc(l,[k]).take; }); F3.gross=ks.map(function(k){ return calc(l,[k]).gross; });
    var trend='<div id="f3tw" class="f3-tw"></div>';
    var rateP=tDue>0?Math.min(100,tColl/tDue*100):0;
    var rateRow='<div class="f3-rate"><span>Collection rate</span><b>'+rateP.toFixed(1).replace(/\.0$/,'')+'%</b></div><div class="f3-pb f3-pbl"><div style="width:'+rateP+'%"></div></div>';
    // operating expenses
    var cats={}; (l.expenses||[]).forEach(function(e){ if(keys.indexOf(expKey(e))>-1){ var k=String(e.label||'Other').trim(), kk=k.toLowerCase(); (cats[kk]=cats[kk]||{label:k,amt:0}).amt+=+e.amount||0; } });
    var items=[]; if(c.ac) items.push({k:'user',n:(isAgent?'Your commission':'Agency fee')+' ('+rate(l.commissionRate)+'%)',a:c.ac}); if(c.cc) items.push({k:'user',n:'Caretaker ('+rate(l.caretakerRate)+'%)',a:c.cc});
    Object.keys(cats).map(function(k){ return cats[k]; }).sort(function(a,b){ return b.amt-a.amt; }).forEach(function(x){ items.push({k:kindOf(x.label),n:x.label,a:x.amt}); });
    var opRows=items.length?items.map(function(x){ return '<div class="f3-ex"><i>'+ico(x.k)+'</i><span>'+E(x.n)+'<u class="f3-xb"><s style="width:'+(opex>0?Math.max(3,Math.round(x.a/opex*100)):0)+'%"></s></u></span><b>-'+M(x.a).replace('KSh ','')+'</b></div>'; }).join(''):'<div class="fn-empty">No expenses recorded</div>';
    // KRA
    var td=new Date(); td.setHours(0,0,0,0);
    var months=keys.map(function(k){ var gg=0; (l.tenants||[]).forEach(function(t){ gg+=paidFor(t,k); }); return {k:k,tax:Math.round(gg*MRI),paid:!!(mri[k]&&mri[k].paid)}; }).filter(function(m){ return m.tax>0; }).slice(-3).reverse();
    var kraRows=months.map(function(m){ var dd=dueDate(m.k), dl=Math.round((dd-td)/864e5), lbl=MS[+m.k.split('-')[1]-1];
      var pill=m.paid?'<em class="f3-pill ok">Paid</em>':'<em class="f3-pill'+(dl<0?' bad':'')+'">'+(dl<0?'Late &middot; ':'Due by ')+dd.getDate()+' '+MS[dd.getMonth()]+' '+dd.getFullYear()+'</em>';
      return '<label class="f3-sw"><input type="checkbox" '+(m.paid?'checked ':'')+'data-remit="'+m.k+'" aria-label="Remit '+lbl+' tax to KRA"><i></i><span>Remit '+lbl+' tax to KRA'+(m.paid?'':'<small>File return &amp; pay '+M(m.tax)+'</small>')+'</span>'+pill+'</label>'; }).join('')||'<div class="fn-empty" style="padding:8px 0">No tax due for this period.</div>';
    return '<div class="fn-card f3-top"><div class="f3-l"><small>'+(isAgent?'Net landlord payout':'Net payout')+' &middot; '+E(label)+'</small><div class="f3-big"><b>'+M(net)+'</b><span class="f3-ret">'+retained.toFixed(1)+'% retained</span></div><p class="f3-fm">'+M(g)+' Gross Collected &ndash; '+M(opex)+' Operating Expenses &ndash; '+M(tax)+' KRA Tax'+(LB.total?' &ndash; '+M(LB.total)+' Liabilities':'')+' = '+M(net)+' Net Payout</p></div><div class="f3-r"><small>Allocation</small><div class="f3-stack" role="img" aria-label="Allocation of rent collected">'+(bar||'<span class="f3-none">No rent yet</span>')+'</div><div class="f3-legend">'+legend+'</div></div></div>'
    +'<div class="f3-cols"><section class="fn-card"><h3><span>Gross Rent Collected</span><span class="f3-gr">'+M(g)+'</span></h3>'+kpi+rateRow+plotRows+'<h4 class="f3-h4 f3-h4r f3-th"><span>6-month trend</span><span class="f3-ser" role="group" aria-label="Trend series"><button type="button" data-ser="net" class="'+(F3.ser==='gross'?'':'on')+'">Net</button><button type="button" data-ser="gross" class="'+(F3.ser==='gross'?'on':'')+'">Collected</button></span></h4><div id="f3meta" class="f3-meta" aria-live="polite"></div>'+trend+'</section>'
    +'<section class="fn-card"><h3><span>Operating Expenses</span><span class="f3-neg">-'+M(opex)+'</span></h3>'+opRows+'<button type="button" class="f3-addx" data-eadd aria-expanded="'+(st.addE?'true':'false')+'">+ Add Expense Receipt</button>'+(st.addE?'<form class="f3-lf" data-eform><input name="l" placeholder="e.g. Plumbing repair" aria-label="Expense name" required maxlength="40"><input name="a" type="number" min="1" step="any" inputmode="decimal" placeholder="Amount" aria-label="Amount" required><div><button type="submit" class="f3-sv">Save</button><button type="button" class="f3-cx" data-ecancel>Cancel</button></div></form>':'')+'</section>'
    +'<section class="fn-card"><h3><span>Liabilities &amp; KRA Tax</span><span class="f3-neg">-'+M(tax)+'</span></h3><h4 class="f3-h4 first f3-h4r"><span>Non-Operating Liabilities (-'+M(LB.total)+')</span><button type="button" class="f3-add" data-ladd aria-expanded="'+(st.addL?'true':'false')+'">+ Add</button></h4>'+(st.addL?'<form class="f3-lf" data-lform><input name="l" placeholder="e.g. Mortgage interest" aria-label="Liability name" required maxlength="40"><input name="a" type="number" min="1" step="any" inputmode="decimal" placeholder="Amount" aria-label="Amount" required><label class="f3-rec"><input type="checkbox" name="r" checked> Repeats every month from '+kl(keys[keys.length-1])+'</label><div><button type="submit" class="f3-sv">Save</button><button type="button" class="f3-cx" data-lcancel>Cancel</button></div></form>':'')+(LB.rows.length?LB.rows.map(function(x,i){ return '<div class="f3-ex2 f3-lr"><span>'+(i+1)+') '+E(x.label)+(x.n>1?' <em>x'+x.n+' months</em>':'')+(x.rec&&x.n===1?' <em>monthly</em>':'')+'</span><b>-'+M(x.amount).replace('KSh ','')+'</b><button type="button" class="f3-del" data-ldel="'+x.id+'" aria-label="Remove '+E(x.label)+'">&times;</button></div>'; }).join(''):(st.addL?'':'<div class="f3-none2">None recorded. Add a loan repayment, legal fee or mortgage interest.</div>'))+'<div class="f3-hr"></div><h4 class="f3-h4">KRA Tax Compliance (Monthly Rental Income)</h4><div class="f3-box">7.5% Residential MRI Tax on Gross Collected</div><div class="f3-ex2">MRI Tax Due<b>-'+M(tax).replace('KSh ','')+'</b></div>'+kraRows+'<div class="f3-foot"><span>Take-home after tax &amp; expenses<small>Funds ready for withdrawal or transfer.</small></span><b>'+M(net)+'</b></div></section></div>'
    +'<p class="fn-note">Estimates from the rent recorded in RentFlow, using KRA&rsquo;s residential MRI rules (7.5% of gross rent, KSh 288,000 to 15 million a year, paid by the 20th of the next month). Switch &ldquo;Remit&rdquo; on once the tax is paid. Deposits held for tenants (<b>'+M(depHeld(l))+'</b>) are not counted as income. Confirm with KRA or your accountant.</p>';
  }
  function render(soft){
    var l=myL(), main=document.getElementById('main'); if(!main||!l) return;
    var isAgent=session.role==='agent', keys=keysFor(st.mode), c=calc(l,keys);
    var label=st.mode==='custom'?rangeLabel():st.mode==='year'?'This year ('+new Date().getFullYear()+')':st.mode==='last'?kl(lastK()):'This month';
    var roll=(l.tenants||[]).reduce(function(a,t){ return a+(+t.rent||0); },0)*12;
    var pct=Math.min(100,roll/HI*100), pctLo=LO/HI*100;
    var status, cls='';
    if(roll<LO){ status='Below the MRI threshold'; cls='warn'; } else if(roll>HI){ status='Above KSh 15M: declare in your annual return'; cls='bad'; } else status='Within the MRI band';
    var pk=lastK(), pc=calc(l,[pk]), due=dueDate(pk), today=new Date(); today.setHours(0,0,0,0);
    var days=Math.round((due-today)/864e5), fin=(l.finance=l.finance||{}), mri=(fin.mri=fin.mri||{}), rec=mri[pk]||{};
    var dueTxt=rec.paid?'Paid':days<0?Math.abs(days)+' day'+(Math.abs(days)===1?'':'s')+' late':days===0?'Due today':days+' day'+(days===1?'':'s')+' left';
    var dcls=rec.paid?'':days<0?'bad':days<=5?'warn':'';
    var late=(!rec.paid&&days<0)?(Math.max(2000,Math.round(pc.tax*.05))+Math.round(pc.tax*.05)):0;
    var rows=Object.keys(c.byPlot).map(function(k){ var p=c.byPlot[k]; return '<tr><td>'+E(p.name)+'</td><td>'+M(p.coll)+'</td><td>'+M(p.ex)+'</td><td><b>'+M(p.coll-p.ex)+'</b></td></tr>'; }).join('');
    var body0=soft===true&&main.querySelector('.fn-wrap > .fn-body');
    if(body0){
      var hh=body0.offsetHeight; body0.style.minHeight=hh+'px';
      [].forEach.call(main.querySelectorAll('.fn-seg button'),function(b){ b.classList.toggle('on',b.getAttribute('data-m')===st.mode); }); var cs=main.querySelector('.fn-cal span'); if(cs) cs.textContent=st.mode==='custom'?rangeLabel():'Calendar';
      body0.classList.add('fn-out');
      clearTimeout(body0._t); body0._t=setTimeout(function(){
        body0.innerHTML=consolidated(l,keys,c,label,mri);
        body0.classList.remove('fn-out','fn-in'); void body0.offsetWidth; body0.classList.add('fn-in');
        bind(main,mri); grow(body0);
        setTimeout(function(){ body0.style.minHeight=''; },700);
      },170);
      return;
    }
    main.innerHTML='<div class="page-fade"><div class="topline fn-top"><div><div class="fn-crumb">Finance <i>/</i> <b>Portfolio Dashboard</b></div><h1>Finance <span class="fn-live"><i></i>Live Account</span></h1></div></div><div class="fn-wrap">'
    +'<div class="fn-tools"><div class="fn-seg" role="tablist">'+[['this','This month'],['last','Last month'],['year','This year']].map(function(x){ return '<button type="button" data-m="'+x[0]+'" class="'+(st.mode===x[0]?'on':'')+'">'+x[1]+'</button>'; }).join('')+'<button type="button" data-m="custom" class="fn-cal'+(st.mode==='custom'?' on':'')+'" aria-haspopup="dialog" aria-label="Pick a month or range from the calendar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg><span>'+(st.mode==='custom'?rangeLabel():'Calendar')+'</span></button></div><div class="fn-prop"><button type="button" class="fn-pb" data-pdd aria-haspopup="listbox" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/></svg><span>'+(st.plot?E(((l.plots||[]).filter(function(pl){ return pl.id===st.plot; })[0]||{}).name||'Property'):'All Properties ('+((l.plots||[]).length)+')')+'</span><svg class="fn-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="fn-pm" role="listbox" hidden><div class="fn-ph">Show finances for</div>'+[{id:'',name:'All Properties',n:(l.tenants||[]).length}].concat((l.plots||[]).map(function(pl){ return {id:pl.id,name:pl.name,n:(l.tenants||[]).filter(function(t){ return t.plot===pl.id; }).length}; })).map(function(o){ var on=(st.plot||'')===o.id; return '<button type="button" role="option" aria-selected="'+on+'" data-pv="'+E(o.id)+'" class="'+(on?'on':'')+'"><span><b>'+E(o.name)+'</b><small>'+o.n+' unit'+(o.n===1?'':'s')+'</small></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>'; }).join('')+'</div></div><span class="fn-sp"></span><button type="button" class="fn-dl" data-dl><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M4 20h16"/></svg>Download report</button><div class="fn-new"><button type="button" class="fn-nb" data-new aria-haspopup="menu" aria-expanded="false">+ New Entry <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="fn-nm" role="menu" hidden><button type="button" role="menuitem" data-nx="e">Expense receipt</button><button type="button" role="menuitem" data-nx="l">Liability</button></div></div></div>'
    +'<div class="fn-body">'+consolidated(l,keys,c,label,mri)+'</div>'
    +'</div></div>';
    bind(main,mri); grow(main.querySelector('.fn-body'));
  }
  function finReport(){
    var l=myL(), keys=keysFor(st.mode), c=calc(l,keys), LB=liabFor(l,keys), label=st.mode==='custom'?rangeLabel():st.mode==='year'?'This year ('+new Date().getFullYear()+')':st.mode==='last'?kl(lastK()):'This month ('+kl(cur())+')', mri=((l.finance||{}).mri)||{};
    var g=c.gross||0, fees=c.ac+c.cc, opex=fees+c.ex, net=c.take, pc=function(v){ return g>0?Math.round(v/g*100):0; };
    var row=function(a,b,cl){ return '<tr'+(cl?' class="'+cl+'"':'')+'><td>'+a+'</td><td class="r">'+b+'</td></tr>'; };
    var cats={}; (l.expenses||[]).forEach(function(e){ if(keys.indexOf(expKey(e))>-1){ var k=String(e.label||'Other').trim(); cats[k]=(cats[k]||0)+(+e.amount||0); } });
    var ex=Object.keys(cats).sort(function(a,b){ return cats[b]-cats[a]; }).map(function(k){ return row(E(k),'- '+M(cats[k])); }).join('');
    var paidTax=keys.filter(function(k){ return mri[k]&&mri[k].paid; }).length;
    var css='*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0 0 14mm}body{margin:0;font:14px/1.5 Arial,sans-serif;color:#1c2626}.hd{background:#2E6B62;color:#fff;padding:26px 44px 22px;display:flex;justify-content:space-between;align-items:flex-end;gap:12px}.hd small{letter-spacing:.14em;font-weight:700;font-size:11px;opacity:.85}.hd h1{margin:6px 0 0;font-size:28px}.hd div:last-child{text-align:right;font-size:13px;line-height:1.7}.w{padding:22px 44px}.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}.t{background:#f1f5f4;border:1px solid #dfe5e4;border-radius:14px;padding:14px 8px;text-align:center}.t b{display:block;font-size:20px}.t span{font-size:12px;color:#667}.cd{border:1px solid #dfe5e4;border-radius:16px;padding:16px 22px;margin-bottom:14px;break-inside:avoid}.sec{font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:#2E6B62;font-weight:700;margin:0 0 8px}table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #e6ebea;color:#445}.r{text-align:right;color:#1c2626}.tot td{font-weight:700;color:#1c2626;border-bottom:0;border-top:2px solid #2E6B62}.neg .r{color:#C0392B}.bar{display:flex;height:16px;border-radius:99px;overflow:hidden;gap:2px;margin:6px 0 10px}.bar i{display:block}.mut{color:#667;font-size:12px}@media(max-width:620px){.hd{flex-direction:column;align-items:flex-start}.hd div:last-child{text-align:left}.w{padding:16px}.tiles{grid-template-columns:1fr 1fr}}';
    var seg=[['Net payout',Math.max(0,net),'#3CB179'],['Operating expenses',opex,'#F2B134'],['Liabilities',LB.total,'#7C86D6'],['KRA tax',c.tax,'#F2765F']];
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Finance report - '+E(label)+'</title><style>'+css+'</style></head><body><div class="hd"><div><small>RENTFLOW</small><h1>Finance report</h1></div><div>'+E(label)+'<br>'+E(l.name)+'<br>Generated '+E(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))+'</div></div><div class="w">'
    +'<div class="tiles"><div class="t"><b>'+M(g)+'</b><span>Gross rent collected</span></div><div class="t"><b>'+M(opex)+'</b><span>Operating expenses</span></div><div class="t"><b>'+M(c.tax+LB.total)+'</b><span>Tax and liabilities</span></div><div class="t"><b style="color:#2E8F6B">'+M(net)+'</b><span>Net payout ('+pc(net)+'%)</span></div></div>'
    +'<div class="cd"><div class="sec">Where the rent went</div><div class="bar">'+seg.map(function(x){ return x[1]>0&&g>0?'<i style="width:'+(x[1]/g*100)+'%;background:'+x[2]+'"></i>':''; }).join('')+'</div><table>'+seg.map(function(x){ return row(x[0],M(x[1])+' <span class="mut">('+pc(x[1])+'%)</span>'); }).join('')+'</table></div>'
    +'<div class="cd"><div class="sec">Operating expenses</div><table class="neg">'+(c.ac?row(session.role==='agent'?'Your commission':'Agency fee','- '+M(c.ac)):'')+(c.cc?row('Caretaker','- '+M(c.cc)):'')+ex+row('Total','- '+M(opex),'tot')+'</table></div>'
    +'<div class="cd"><div class="sec">Liabilities</div><table class="neg">'+(LB.rows.length?LB.rows.map(function(x){ return row(E(x.label)+(x.n>1?' <span class="mut">x'+x.n+' months</span>':''),'- '+M(x.amount)); }).join(''):'<tr><td class="mut">None recorded</td><td></td></tr>')+row('Total','- '+M(LB.total),'tot')+'</table></div>'
    +'<div class="cd"><div class="sec">KRA monthly rental income tax</div><table>'+row('Gross rent','&nbsp;'+M(g))+row('MRI tax at 7.5%','- '+M(c.tax))+row('Months marked as remitted',paidTax+' of '+keys.length)+'</table><p class="mut" style="margin:8px 0 0">Estimate from rent recorded in RentFlow. MRI is due by the 20th of the following month. Confirm with KRA or your accountant.</p></div>'
    +'</div></body></html>';
  }
  function openReport(){
    var o=document.getElementById('ptView'); if(o) o.remove(); o=document.createElement('div'); o.id='ptView';
    o.innerHTML='<div class="pt-sheet" role="dialog" aria-label="Finance report"><div class="pt-sh"><b>Finance report</b><button class="pt-btn pri" id="ptPdf" type="button">Save as PDF</button><button class="pt-btn" id="ptX" type="button">Close</button></div><iframe id="ptFr" title="Finance report"></iframe></div>';
    document.body.appendChild(o); var fr=o.querySelector('#ptFr'); fr.srcdoc=finReport();
    var close=function(){ o.remove(); document.removeEventListener('keydown',esc); }, esc=function(e){ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esc); o.querySelector('#ptX').onclick=close; o.onclick=function(e){ if(e.target===o) close(); };
    o.querySelector('#ptPdf').onclick=function(){ try{ fr.contentWindow.focus(); fr.contentWindow.print(); }catch(e){} };
  }
  function openCal(btn){
    var old=document.getElementById('fnCal'); if(old){ old.remove(); return; }
    var WD=['Mo','Tu','We','Th','Fr','Sa','Su'], MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
    var iso=function(d){ return d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate()); }, pd=function(x){ return new Date(+x.slice(0,4),+x.slice(5,7)-1,+x.slice(8,10)); };
    var now=new Date(), today=iso(now), a=st.days?st.days[0]:null, b=st.days?st.days[1]:null, first=null, hov=null;
    var base=st.days?pd(st.days[1]):now, view=new Date(base.getFullYear(),base.getMonth(),1);
    var pop=document.createElement('div'); pop.id='fnCal'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','Choose dates'); document.body.appendChild(pop);
    function place(){ var r=btn.getBoundingClientRect(), w=Math.min(340,window.innerWidth-24); pop.style.width=w+'px'; pop.style.left=Math.max(12,Math.min(r.left,window.innerWidth-w-12))+'px'; pop.style.top=(r.bottom+8)+'px'; }
    function addD(d,n){ var x=new Date(d); x.setDate(x.getDate()+n); return x; }
    var presets=[['Last 7 days',function(){ return [iso(addD(now,-6)),today]; }],['Last 30 days',function(){ return [iso(addD(now,-29)),today]; }],['This month',function(){ return [iso(new Date(now.getFullYear(),now.getMonth(),1)),today]; }],['Last month',function(){ return [iso(new Date(now.getFullYear(),now.getMonth()-1,1)),iso(new Date(now.getFullYear(),now.getMonth(),0))]; }],['Year to date',function(){ return [now.getFullYear()+'-01-01',today]; }]];
    var cache={}, gv=function(k){ if(!(k in cache)){ try{ cache[k]=calc(myL(),[k]).gross||0; }catch(e){ cache[k]=0; } } return cache[k]; };
    function bounds(){ var lo=null,hi=null; if(first){ var h=hov||first; lo=first<h?first:h; hi=first<h?h:first; } else if(a&&b){ lo=a<b?a:b; hi=a<b?b:a; } return [lo,hi]; }
    function fmt(lo,hi){ var A=pd(lo),B=pd(hi), M3=function(d){ return MS[d.getMonth()]; }; if(lo===hi) return A.getDate()+' '+M3(A)+' '+A.getFullYear(); if(A.getFullYear()===B.getFullYear()&&A.getMonth()===B.getMonth()) return A.getDate()+' to '+B.getDate()+' '+M3(B)+' '+B.getFullYear(); return A.getDate()+' '+M3(A)+(A.getFullYear()!==B.getFullYear()?' '+A.getFullYear():'')+' to '+B.getDate()+' '+M3(B)+' '+B.getFullYear(); }
    function summary(){ var r=bounds(), lo=r[0], hi=r[1]; if(!lo) return '<span>Tap a start date, then an end date</span>'; var ks=rangeKeys(lo.slice(0,7),hi.slice(0,7)), tot=ks.reduce(function(s,k){ return s+gv(k); },0), n=Math.round((pd(hi)-pd(lo))/864e5)+1;
      return '<b>'+fmt(lo,hi)+'</b><span>'+n+' day'+(n>1?'s':'')+' &middot; rent counted for '+ks.map(function(k){ return kl(k); }).join(', ')+(ks.length<=3?' &middot; KSh '+Math.round(tot).toLocaleString('en-KE'):'')+'</span>'; }
    pop.innerHTML='<div class="cal-top"><div><b>Select dates</b><small>Rent is recorded by month</small></div><button type="button" class="cal-close" aria-label="Close calendar">&times;</button></div><div class="cal-chips" role="group" aria-label="Quick periods"></div><div class="cal-h"><button type="button" class="cal-nav" data-n="-1" aria-label="Previous month">&lsaquo;</button><b class="cal-title" aria-live="polite"></b><button type="button" class="cal-nav" data-n="1" aria-label="Next month">&rsaquo;</button></div><div class="cal-wd" aria-hidden="true">'+WD.map(function(x){ return '<i>'+x+'</i>'; }).join('')+'</div><div class="cal-gw"></div><div class="cal-sum" aria-live="polite"></div>';
    var chips=pop.querySelector('.cal-chips'), gw=pop.querySelector('.cal-gw'), sm=pop.querySelector('.cal-sum'), ti=pop.querySelector('.cal-title');
    chips.innerHTML=presets.map(function(x,i){ return '<button type="button" class="cal-chip" data-p="'+i+'">'+x[0]+'</button>'; }).join('');
    function mark(){ var r=bounds(), lo=r[0], hi=r[1];
      [].forEach.call(gw.querySelectorAll('.cal-d'),function(x){ var d=x.getAttribute('data-d'), inR=!!lo&&d>=lo&&d<=hi; x.classList.toggle('in',inR); x.classList.toggle('s',inR&&d===lo); x.classList.toggle('e',inR&&d===hi); x.setAttribute('aria-pressed',inR?'true':'false'); });
      sm.innerHTML=summary();
      [].forEach.call(chips.querySelectorAll('.cal-chip'),function(c,i){ var p=presets[i][1](); c.classList.toggle('on',!first&&!!lo&&p[0]===lo&&p[1]===hi); }); }
    function grid(dir){
      ti.textContent=MN[view.getMonth()]+' '+view.getFullYear();
      var y=view.getFullYear(), m=view.getMonth(), lead=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), h='';
      for(var i=0;i<lead;i++) h+='<span class="cal-x"></span>';
      for(var d=1;d<=n;d++){ var s=y+'-'+P2(m+1)+'-'+P2(d), wk=(lead+d-1)%7, fut=s>today; h+='<button type="button" class="cal-d wk'+wk+(s===today?' today':'')+'" data-d="'+s+'"'+(fut?' disabled':'')+' aria-label="'+d+' '+MN[m]+' '+y+'"><span>'+d+'</span></button>'; }
      var nx=pop.querySelector('[data-n="1"]'); nx.disabled=(y>now.getFullYear()||(y===now.getFullYear()&&m>=now.getMonth()));
      gw.className='cal-gw'+(dir?(dir>0?' go-n':' go-p'):''); gw.innerHTML=h; void gw.offsetWidth;
      var ds=[].slice.call(gw.querySelectorAll('.cal-d'));
      ds.forEach(function(x,i){ var d=x.getAttribute('data-d');
        x.onmouseenter=function(){ if(first){ hov=d; mark(); } };
        x.onfocus=function(){ if(first){ hov=d; mark(); } };
        x.onkeydown=function(e){ var k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]; if(k){ e.preventDefault(); var t=ds[i+k]; if(t&&!t.disabled) t.focus(); } };
        x.onclick=function(){ if(!first){ first=d; a=b=null; hov=d; mark(); } else { apply(first<d?[first,d]:[d,first]); } }; });
      mark(); }
    function apply(r){ st.days=r; st.range=[r[0].slice(0,7),r[1].slice(0,7)]; st.mode='custom'; close(); render(true); }
    function close(){ pop.classList.add('out'); setTimeout(function(){ pop.remove(); },160); document.removeEventListener('mousedown',out,true); document.removeEventListener('keydown',esc); window.removeEventListener('resize',place); }
    function out(e){ if(!pop.contains(e.target)&&!btn.contains(e.target)) close(); } function esc(e){ if(e.key==='Escape'){ close(); btn.focus(); } }
    pop.querySelector('.cal-close').onclick=function(){ close(); btn.focus(); };
    [].forEach.call(pop.querySelectorAll('[data-n]'),function(x){ x.onclick=function(){ var dir=+x.getAttribute('data-n'); view=new Date(view.getFullYear(),view.getMonth()+dir,1); grid(dir); }; });
    [].forEach.call(chips.querySelectorAll('.cal-chip'),function(c,i){ c.onclick=function(){ apply(presets[i][1]()); }; });
    document.addEventListener('mousedown',out,true); document.addEventListener('keydown',esc); window.addEventListener('resize',place);
    place(); grid(0); var f=gw.querySelector('.cal-d.s')||gw.querySelector('.cal-d.today'); if(f) f.focus({preventScroll:true});
  }
  function grow(root){
    if(!root||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
//#if app
    var D=1000, ease=function(t){ return 1-Math.pow(1-t,3); };
//#else
    var D=800, ease=function(t){ return 1-Math.pow(1-t,3); }, items=[];
//#endif
    [].forEach.call(root.querySelectorAll('.f3-big b,.f3-gr,.f3-neg,.f3-kpi b,.f3-plh b,.f3-legend b,.f3-ex b,.f3-ex2 b,.f3-foot b,.f3-h4r b'),function(el){
      if(el.children.length) return;
      var txt=el.textContent, m=txt.match(/\d[\d,]*(\.\d+)?/); if(!m) return;
      var v=parseFloat(m[0].replace(/,/g,'')); if(!v) return;
//#if app
      var dec=(m[1]||'').length, pre=txt.slice(0,m.index), post=txt.slice(m.index+m[0].length), t0=null;
      el.textContent=pre+(0).toFixed(dec)+post;
      (function step(ts){ if(t0===null) t0=ts; var k=Math.min(1,(ts-t0)/D), x=v*ease(k);
        el.textContent=pre+x.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})+post;
        if(k<1) requestAnimationFrame(step); else el.textContent=txt; })(performance.now());
//#else
      var dec=(m[1]||'').length;
      items.push({el:el,txt:txt,v:v,dec:dec,pre:txt.slice(0,m.index),post:txt.slice(m.index+m[0].length)});
//#endif
    });
//#if app
    [].forEach.call(root.querySelectorAll('.f3-pb div,.f3-xb s,.f3-stack i'),function(b){ var w=b.style.width; b.style.transition='none'; b.style.width='0%'; void b.offsetWidth; b.style.transition='width '+D+'ms cubic-bezier(.22,1,.36,1)'; b.style.width=w; });
//#else
    /* one shared frame loop for every number (was one loop per number); a number only rewrites its text when the shown value changes */
    items.forEach(function(it){ it.el.textContent=it.pre+(0).toFixed(it.dec)+it.post; it.last=''; });
    if(items.length){ var t0=null, lastT=-99; (function step(ts){ if(t0===null) t0=ts; var k=Math.min(1,(ts-t0)/D), e=ease(k); if(k<1&&ts-lastT<32){ requestAnimationFrame(step); return; } lastT=ts;
      for(var n=0;n<items.length;n++){ var it=items[n]; if(k>=1){ it.el.textContent=it.txt; continue; }
        var str=(it.v*e).toLocaleString('en-US',{minimumFractionDigits:it.dec,maximumFractionDigits:it.dec}); if(str!==it.last){ it.last=str; it.el.textContent=it.pre+str+it.post; } }
      if(k<1) requestAnimationFrame(step); })(performance.now()); }
    /* bars grow with a CSS animation: no forced layout, no per-bar timers */
    [].forEach.call(root.querySelectorAll('.f3-pb div,.f3-xb s,.f3-stack i'),function(b){ b.classList.add('rf-grow'); setTimeout(function(){ b.classList.remove('rf-grow'); },D+80); });
//#endif
  }
  function bind(main,mri){
    [].forEach.call(main.querySelectorAll('.fn-seg button'),function(b){ b.onclick=function(){ var m=b.getAttribute('data-m'); if(m==='custom'){ openCal(b); return; } if(st.mode===m) return; st.mode=m; render(true); }; });
    drawTrend();
    [].forEach.call(main.querySelectorAll('[data-ser]'),function(b){ b.onclick=function(){ F3.ser=b.getAttribute('data-ser'); [].forEach.call(main.querySelectorAll('[data-ser]'),function(x){ x.classList.toggle('on',x===b); }); drawTrend(); }; });
    [].forEach.call(main.querySelectorAll('[data-dl]'),function(b){ b.onclick=openReport; });
    [].forEach.call(main.querySelectorAll('[data-pdd]'),function(b){ var m=b.parentNode.querySelector('.fn-pm'); var close=function(){ m.hidden=true; b.setAttribute('aria-expanded','false'); b.parentNode.classList.remove('open'); document.removeEventListener('click',out); document.removeEventListener('keydown',esc); }, out=function(e){ if(!b.parentNode.contains(e.target)) close(); }, esc=function(e){ if(e.key==='Escape'){ close(); b.focus(); } };
      b.onclick=function(e){ e.stopPropagation(); if(m.hidden){ m.hidden=false; b.setAttribute('aria-expanded','true'); b.parentNode.classList.add('open'); setTimeout(function(){ document.addEventListener('click',out); document.addEventListener('keydown',esc); },0); } else close(); };
      [].forEach.call(m.querySelectorAll('[data-pv]'),function(i){ i.onclick=function(){ var v=i.getAttribute('data-pv'); close(); if(st.plot===v) return; st.plot=v; var sp=b.querySelector('span'); var pl=(myL().plots||[]).filter(function(x){ return x.id===v; })[0]; if(sp) sp.textContent=v&&pl?pl.name:'All Properties ('+((myL().plots||[]).length)+')'; [].forEach.call(m.querySelectorAll('[data-pv]'),function(z){ var on=z===i; z.classList.toggle('on',on); z.setAttribute('aria-selected',on); }); render(true); }; }); });
    [].forEach.call(main.querySelectorAll('[data-new]'),function(b){ var m=b.parentNode.querySelector('.fn-nm'); var close=function(){ m.hidden=true; b.setAttribute('aria-expanded','false'); document.removeEventListener('click',out); }; var out=function(e){ if(!b.parentNode.contains(e.target)) close(); };
      b.onclick=function(e){ e.stopPropagation(); if(m.hidden){ m.hidden=false; b.setAttribute('aria-expanded','true'); setTimeout(function(){ document.addEventListener('click',out); },0); } else close(); };
      [].forEach.call(m.querySelectorAll('[data-nx]'),function(i){ i.onclick=function(){ var w=i.getAttribute('data-nx'); close(); if(w==='e') st.addE=true; else st.addL=true; render(true); setTimeout(function(){ var f=main.querySelector(w==='e'?'[data-eform]':'[data-lform]'); if(f&&f.scrollIntoView) f.scrollIntoView({block:'center',behavior:'smooth'}); },260); }; }); });
    [].forEach.call(main.querySelectorAll('[data-eadd]'),function(b){ b.onclick=function(){ st.addE=!st.addE; render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-ecancel]'),function(b){ b.onclick=function(){ st.addE=false; render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-eform]'),function(f){ var ip=f.querySelector('input'); if(ip) ip.focus({preventScroll:true}); f.onsubmit=function(e){ e.preventDefault(); var l=myL(), lab=f.l.value.trim(), amt=parseFloat(f.a.value); if(!l||!lab||!(amt>0)) return; (l.expenses=l.expenses||[]).push({id:'e'+Date.now(),label:lab,amount:amt,date:new Date().toISOString(),plotId:st.plot||undefined}); save(); st.addE=false; render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-ladd]'),function(b){ b.onclick=function(){ st.addL=!st.addL; render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-lcancel]'),function(b){ b.onclick=function(){ st.addL=false; render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-lform]'),function(f){ var ip=f.querySelector('input'); if(ip) ip.focus({preventScroll:true}); f.onsubmit=function(e){ e.preventDefault(); var l=myL(), lab=f.l.value.trim(), amt=parseFloat(f.a.value); if(!l||!lab||!(amt>0)) return; var keys=keysFor(st.mode); l.finance=l.finance||{}; (l.finance.liabs=l.finance.liabs||[]).push({id:'L'+Date.now(),label:lab,amount:Math.round(amt),key:keys[keys.length-1],rec:!!f.r.checked}); st.addL=false; save(); render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-ldel]'),function(b){ b.onclick=function(){ var l=myL(), id=b.getAttribute('data-ldel'); if(!l||!l.finance) return; l.finance.liabs=(l.finance.liabs||[]).filter(function(x){ return x.id!==id; }); save(); render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-remit]'),function(b){ b.onchange=function(){ var k=b.getAttribute('data-remit'); if(b.checked) mri[k]={paid:true,ref:'',date:new Date().toISOString()}; else delete mri[k]; save(); render(true); }; });
    [].forEach.call(main.querySelectorAll('[data-pay]'),function(b){ b.onclick=function(){ var k=b.getAttribute('data-pay'); mri[k]={paid:true,ref:'',date:new Date().toISOString()}; save(); try{ if(window.sToast) sToast('Marked as paid'); }catch(e){} render(); }; });
    [].forEach.call(main.querySelectorAll('[data-undo]'),function(b){ b.onclick=function(){ delete mri[b.getAttribute('data-undo')]; save(); render(); }; });
    [].forEach.call(main.querySelectorAll('.fn-ch'),function(b){ b.onclick=function(){ var col=b.closest('.fn-col'); col.classList.toggle('closed'); b.setAttribute('aria-expanded',!col.classList.contains('closed')); }; });
  }
  window.renderFinance=function(){ if(typeof setActiveNav==='function') setActiveNav(document.querySelector('#navItems .nav-item.fn-nav')); render(); };
  function inject(){
    var nav=document.getElementById('navItems'); if(!nav||nav.querySelector('.fn-nav')) return;
//#if app
    var items=[].slice.call(nav.querySelectorAll('.nav-item')); if(!items.some(function(i){ return /^\s*Payout breakdown/i.test(i.textContent); })) return;
//#else
    var items=[].slice.call(nav.querySelectorAll('.nav-item')); if(!items.some(function(i){ return !(typeof session!=='undefined'&&session&&session.role==='caretaker')&&/^\s*Payout breakdown/i.test(i.textContent); })) return;
//#endif
    var ex=items.filter(function(i){ return /^\s*Expenses/i.test(i.textContent); })[0]; if(!ex) return;
    var n=ex.cloneNode(true); n.className='nav-item fn-nav'; n.removeAttribute('onclick'); n.setAttribute('role','button'); n.tabIndex=0;
    var tx=n; while(tx.lastChild&&tx.lastChild.nodeType===1&&tx.lastChild.children&&tx.lastChild.children.length) tx=tx.lastChild;
    var w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),t; while((t=w.nextNode())){ if(/Expenses/.test(t.nodeValue)){ t.nodeValue=t.nodeValue.replace('Expenses','Finance'); break; } }
    n.addEventListener('click',function(){ window.renderFinance(); }); n.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); window.renderFinance(); } });
    ex.parentNode.insertBefore(n,ex.nextSibling);
  }
  var mo=new MutationObserver(inject); function boot(){ var nav=document.getElementById('navItems'); if(nav){ mo.observe(nav,{childList:true,subtree:true}); inject(); } }
  if(document.readyState!=='loading') boot(); else document.addEventListener('DOMContentLoaded',boot);
  new MutationObserver(function(){ if(document.getElementById('navItems')&&!window.__fnObs){ window.__fnObs=1; boot(); } }).observe(document.body,{childList:true,subtree:true});
})();
