/* Past tenants: move-out archives the tenant (with full payment history) and a printable PDF analysis of the whole tenancy. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var role=function(){ return (session&&session.role)||''; };
  var Ls=function(){ var r=role(); return (r==='landlord'||r==='caretaker')?DATA.landlords.filter(function(l){ return l.id===session.landlordId; }):DATA.landlords; };
  var persist=function(){ try{ if(window.rfSaveData) rfSaveData(); else localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncSoon) rfSyncSoon(); }catch(e){} };
  var fD=function(iso){ var d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  var curLab=function(){ var d=new Date(); return d.toLocaleString('en',{month:'short'})+' '+d.getFullYear(); };
  var plotName=function(l,id){ var p=(l.plots||[]).filter(function(x){ return x.id===id; })[0]; return p?p.name:l.name; };

  /* ---- archive ---- */
  function mkSnap(l,t){
    var hist=(t.history||[]).map(function(h){ return Object.assign({},h); });
    if(!hist.some(function(h){ return h.month===curLab(); })&&(+t.rent||0)>0) hist.unshift({month:curLab(),due:+t.rent||0,paid:+t.paid||0,status:(+t.paid||0)>=(+t.rent||0)?'paid':(+t.paid>0?'partial':'unpaid'),date:''});
    return {name:t.name,unit:t.unit,acct:t.acct,phone:t.phone||'',plot:t.plot,plotName:plotName(l,t.plot),rent:+t.rent||0,dueDay:t.due||'',history:hist,deposit:t.deposit?JSON.parse(JSON.stringify(t.deposit)):null,moveOut:t.moveOut?Object.assign({},t.moveOut):null,movedOutAt:(t.moveOut&&(t.moveOut.date||t.moveOut.paidOn))||new Date().toISOString(),landlord:l.name,moveInDate:t.moveInDate||t.since||''};
  }
  var gone=function(t){ var m=t&&t.moveOut; return !!(m&&(m.status==='evacuated'||m.status==='refunded')); };
  window.rfArchiveTenant=function(acct){
    for(var i=0;i<DATA.landlords.length;i++){ var l=DATA.landlords[i], ix=(l.tenants||[]).findIndex(function(x){ return x.acct===acct; }); if(ix<0) continue;
      var t=l.tenants[ix], snap=mkSnap(l,t);
      (l.pastTenants=l.pastTenants||[]).unshift(snap); l.tenants.splice(ix,1); persist(); return snap; }
    return null;
  };
  var prev=window.rfMoveOut;
  window.rfMoveOut=function(a){
    var go=function(){ var s=window.rfArchiveTenant(a); var o=document.getElementById('rf-dlg'); if(o) o.remove(); try{ if(typeof closeTenantModal==='function') closeTenantModal(); }catch(e){} if(s){ if(window.sToast) sToast(s.name+' moved to Past tenants'); window.renderPast&&renderPast(); } };
    if(window.ask){ var f=null; DATA.landlords.some(function(l){ var t=(l.tenants||[]).filter(function(x){ return x.acct===a; })[0]; if(t){ f=t; return true; } }); if(!f) return;
      ask({title:'Complete move-out?',msg:E(f.name)+' will move to <b>Past tenants</b>, where the full payment history and PDF analysis are kept.',yes:'Complete move-out'},go); }
    else if(confirm('Complete move-out? The tenant moves to Past tenants.')) go();
  };

  /* ---- analysis ---- */
  function analyse(p){
    var h=(p.history||[]).filter(function(x){ return (+x.due||0)>0||(+x.paid||0)>0; }).slice().reverse(); // oldest first
    var due=0,paid=0,ok=0,part=0,miss=0,streak=0,best=0;
    h.forEach(function(x){ var d=+x.due||0,q=+x.paid||0; due+=d; paid+=Math.min(q,d||q); if(d&&q>=d){ ok++; streak++; best=Math.max(best,streak); } else { streak=0; if(q>0) part++; else miss++; } });
    var n=h.length, rate=due?Math.round(paid/due*100):0, ontime=n?Math.round(ok/n*100):0, arrears=Math.max(0,due-paid);
    var dep=p.deposit||{}, held=+dep.amount||0, ded=(dep.deductions||[]).reduce(function(a,x){ return a+(+x.a||0); },0), ur=(dep.arrears===false)?0:arrears;
    var refund=(p.moveOut&&p.moveOut.refund!=null)?+p.moveOut.refund:Math.max(0,held-ded-ur);
    var grade=ontime>=90&&rate>=95?['Excellent','g']:ontime>=70&&rate>=85?['Good','g']:ontime>=50&&rate>=70?['Fair','a']:['Poor','r'];
    return {rows:h,n:n,due:due,paid:paid,ok:ok,part:part,miss:miss,best:best,rate:rate,ontime:ontime,arrears:arrears,held:held,ded:ded,ur:ur,refund:refund,grade:grade[0],gc:grade[1],dep:dep};
  }
  function report(p){
    var a=analyse(p), mo=p.moveOut||{}, ag=(window.SET&&SET.agency&&SET.agency.name)||'RentFlow';
    var Kk=function(n){ n=Math.round(Number(n)||0); return n>=10000?'KSh '+(n/1000).toFixed(n>=100000?0:1).replace(/\.0$/,'')+'k':K(n); };
    var gcol=a.gc==='g'?'#2E8F6B':a.gc==='a'?'#C98A27':'#C0392B', gnm=a.grade==='Excellent'||a.grade==='Good'?a.grade+' payer':a.grade+' payer';
    var rows=a.rows.slice(-12), W=700,H=78,gap=W/Math.max(rows.length,1),bw=Math.min(56,gap*.78), mx=Math.max.apply(null,rows.map(function(x){ return Math.max(+x.due||0,+x.paid||0); }).concat([1]));
    var chart='<svg viewBox="0 0 '+W+' '+(H+22)+'" width="100%" role="img" aria-label="Rent paid by month">'+rows.map(function(x,i){ var d=+x.due||0,q=Math.min(+x.paid||0,d||+x.paid||0), cx=gap*i+gap/2, h=Math.max(q>0?4:3,q/mx*H), col=d&&q>=d?'#2E8F6B':q>0?'#C98A27':'#C0392B';
      return '<rect x="'+(cx-bw/2)+'" y="'+(H-h)+'" width="'+bw+'" height="'+h+'" rx="5" fill="'+col+'"/><text x="'+cx+'" y="'+(H+16)+'" font-size="11" text-anchor="middle" fill="#6b7676">'+E(String(x.month).split(' ')[0])+'</text>'; }).join('')+'</svg>';
    var dmg=(p.deposit&&p.deposit.deductions||[]);
    var verdict=a.grade==='Excellent'?'paid on time almost every month. A dependable tenant to let to again.':a.grade==='Good'?'mostly reliable, with a few short months that were cleared. Let to again.':a.grade==='Fair'?'paid most months but needed reminders. Let to again with a clear due-date reminder.':'frequent missed or short payments. Ask for a larger deposit or a guarantor next time.';
    var first=rows.length?rows[0].month:'', yrs={}, order=[];
    a.rows.slice().reverse().forEach(function(x){ var y=(String(x.month).match(/\d{4}/)||['Other'])[0]; if(!yrs[y]){ yrs[y]=[]; order.push(y); } yrs[y].push(x); });
    var stl=function(x){ var d=+x.due||0,q=+x.paid||0; return d&&q>=d?['Paid in full','#2E8F6B']:q>0?['Part paid','#C98A27']:['Not paid','#C0392B']; };
    var hist=order.map(function(y){ var g=yrs[y], gd=g.reduce(function(s,x){ return s+(+x.due||0); },0), gp=g.reduce(function(s,x){ return s+Math.min(+x.paid||0,+x.due||+x.paid||0); },0);
      return '<tr class="yr"><td colspan="3"><b>'+y+'</b></td><td colspan="3" class="r2 mut">'+K(gp)+' of '+K(gd)+' &middot; '+(gd?Math.round(gp/gd*100):0)+'%</td></tr>'+g.map(function(x){ var s=stl(x), bal=Math.max(0,(+x.due||0)-(+x.paid||0)); return '<tr><td>'+E(x.month)+'</td><td class="r2">'+K(x.due)+'</td><td class="r2">'+K(x.paid)+'</td><td class="r2" style="color:'+(bal?'#C0392B':'#9aa')+'">'+(bal?K(bal):'-')+'</td><td><span class="dot" style="background:'+s[1]+'"></span><b style="color:'+s[1]+'">'+s[0]+'</b></td><td class="r2 mut">'+E(x.date||'-')+'</td></tr>'; }).join(''); }).join('');
    var css='@page{size:A4;margin:0 0 15mm;@bottom-left{content:"'+E(p.name).replace(/"/g,'')+' \\00B7  Unit '+E(p.unit).replace(/"/g,'')+' \\00B7  Previous tenant record";font:10px Arial;color:#8a9494;margin-left:14mm}@bottom-right{content:"Page " counter(page) " of " counter(pages);font:10px Arial;color:#8a9494;margin-right:14mm}}'
    +'*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0}body{font:14px/1.5 Arial,Helvetica,sans-serif;color:#1c2626;background:#fff}'
    +'.hd{background:#2E6B62;color:#fff;padding:26px 44px 22px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px}.hd small{display:block;letter-spacing:.14em;font-weight:700;font-size:11px;opacity:.85}.hd h1{margin:6px 0 0;font-size:30px;letter-spacing:-.01em}.hd .r{text-align:right;font-size:13px;opacity:.9;line-height:1.7}'
    +'.wrap{padding:20px 44px 6px}.card{border:1px solid #dfe5e4;border-radius:16px;padding:15px 24px;margin-bottom:14px;break-inside:avoid}'
    +'.who{display:flex;justify-content:space-between;align-items:center;gap:12px}.who h2{margin:0;font-size:24px}.who .mut{margin-top:4px}.pill{background:'+gcol+';color:#fff;font-weight:700;padding:9px 22px;border-radius:99px;font-size:15px;white-space:nowrap}'
    +'.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:14px}.tile{background:#f1f5f4;border:1px solid #dfe5e4;border-radius:14px;padding:14px 8px;text-align:center}.tile b{display:block;font-size:26px;letter-spacing:-.01em}.tile span{font-size:12.5px;color:#667}'
    +'.two{display:grid;grid-template-columns:1fr 1fr;gap:18px}.two .card{margin:0 0 14px}.sec{font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:#2E6B62;font-weight:700;margin:0 0 10px}'
    +'.kv{width:100%;border-collapse:collapse}.kv td{padding:5px 0;border-bottom:1px solid #e6ebea;font-size:14px;color:#556}.kv td:last-child{text-align:right;color:#1c2626}.kv tr:last-child td{border-bottom:0}.kv .neg td:last-child{color:#C0392B}.kv .b td{font-weight:700;color:#1c2626}'
    +'.mut{color:#667;font-size:13.5px}.verdict{background:#e2f1ec;color:#2E6B62;font-weight:700;border-radius:12px;padding:10px 16px;margin-top:10px}p{margin:0 0 8px}'
    +'.leg{display:flex;justify-content:center;gap:18px;font-size:12px;color:#556;margin-top:2px}.leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}'
    +'.pg{break-before:page;padding:36px 44px 10px}.pg h2{margin:0;font-size:24px}.pg>.mut{margin:4px 0 16px}'
    +'.t{width:100%;border-collapse:collapse;font-size:13px}.t th{background:#2E6B62;color:#fff;font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;text-align:left;padding:11px 10px}.t th:first-child{border-radius:10px 0 0 10px}.t th:last-child{border-radius:0 10px 10px 0}.t td{padding:9px 10px;border-bottom:1px solid #eef1f0}.r2{text-align:right}.t th.r2{text-align:right}.yr td{background:#f1f5f4;border-bottom:0;padding:10px}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px}tr{break-inside:avoid}'
    +'@media(max-width:620px){.hd{padding:22px 18px;flex-direction:column;align-items:flex-start}.hd .r{text-align:left}.wrap,.pg{padding-left:16px;padding-right:16px}.tiles{grid-template-columns:1fr 1fr}.two{grid-template-columns:1fr}.who{flex-direction:column;align-items:flex-start}.t{font-size:11.5px}.t th,.t td{padding:8px 4px}}';
    var kvT='<tr><td>Moved in</td><td>'+E(p.moveInDate?fD(p.moveInDate):'-')+'</td></tr><tr><td>Left the unit</td><td>'+E(fD(mo.date||p.movedOutAt))+'</td></tr><tr><td>Lived here</td><td>'+a.n+' month'+(a.n===1?'':'s')+'</td></tr><tr><td>Longest full-payment run</td><td>'+a.best+' month'+(a.best===1?'':'s')+'</td></tr><tr><td>Part-paid / unpaid months</td><td>'+a.part+' / '+a.miss+'</td></tr><tr><td>Rent shortfall</td><td>'+K(a.arrears)+'</td></tr>'+(mo.by?'<tr><td>Signed off by</td><td>'+E(mo.by)+'</td></tr>':'');
    var kvS='<tr class="b"><td>Deposit held</td><td>'+K(a.held)+'</td></tr>'+dmg.map(function(x){ return '<tr class="neg"><td>Damage: '+E(x.r||'Deduction')+'</td><td>- '+K(x.a)+'</td></tr>'; }).join('')+(a.ur?'<tr class="neg"><td>Unpaid rent taken</td><td>- '+K(a.ur)+'</td></tr>':'')+'<tr class="b"><td>Refund to tenant</td><td>'+K(a.refund)+'</td></tr>';
    var dTot=dmg.reduce(function(s,x){ return s+(+x.a||0); },0), yrs2=Math.floor(a.n/12);
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(p.name)+' - Previous tenant record</title><style>'+css+'</style></head><body>'
    +'<div class="hd"><div><small>'+E(String(ag).toUpperCase())+'</small><h1>Previous tenant record</h1></div><div class="r">Generated '+E(fD(new Date()))+'<br>'+E(p.landlord)+(p.plotName&&p.plotName!==p.landlord?' &middot; '+E(p.plotName):'')+'</div></div>'
    +'<div class="wrap"><div class="card who"><div><h2>'+E(p.name)+'</h2><div class="mut">Unit '+E(p.unit)+' &nbsp;&middot;&nbsp; Account '+E(p.acct)+' &nbsp;&middot;&nbsp; Rent '+K(p.rent)+' / month</div></div><span class="pill">'+gnm+'</span></div>'
    +'<div class="tiles"><div class="tile"><b style="color:'+gcol+'">'+a.rate+'%</b><span>Paid of rent due</span></div><div class="tile"><b>'+a.ok+' / '+a.n+'</b><span>Months paid in full</span></div><div class="tile"><b>'+Kk(a.n?a.paid/a.n:0)+'</b><span>Average per month</span></div><div class="tile"><b>'+Kk(a.paid)+'</b><span>Total paid</span></div></div>'
    +'<div class="two"><div class="card"><div class="sec">Tenancy</div><table class="kv">'+kvT+'</table></div><div class="card"><div class="sec">Move-out settlement</div><table class="kv">'+kvS+'</table></div></div>'
    +'<div class="card"><div class="sec">Summary</div><p>'+E(p.name)+' lived in unit '+E(p.unit)+' ('+E(p.plotName||p.landlord)+') for '+(yrs2?yrs2+' yr'+(yrs2===1?'':'s'):a.n+' month'+(a.n===1?'':'s'))+' and left on '+E(fD(mo.date||p.movedOutAt))+'.</p><p>Over the '+a.n+' months on record they paid '+K(a.paid)+' of '+K(a.due)+' due ('+a.rate+'%): '+a.ok+' in full, '+a.part+' part-paid and '+a.miss+' unpaid. The longest run of full payments was '+a.best+' month'+(a.best===1?'':'s')+'.</p><p>Deposit held '+K(a.held)+(dTot?', less '+K(dTot)+' for damage':'')+(a.ur?', less '+K(a.ur)+' unpaid rent':'')+'. Refund to the tenant: '+K(a.refund)+'.</p><div class="verdict">Verdict: '+verdict+'</div></div>'
    +'<div class="card"><div class="sec">Payment trend &middot; last '+rows.length+' months</div>'+chart+'<div class="leg"><span><i style="background:#2E8F6B"></i>Paid</span><span><i style="background:#C98A27"></i>Partial</span><span><i style="background:#C0392B"></i>Unpaid</span></div></div></div>'
    +'<div class="pg"><h2>Payment history</h2><div class="mut">Latest first &nbsp;&middot;&nbsp; '+a.n+' months on record &nbsp;&middot;&nbsp; '+K(a.paid)+' paid of '+K(a.due)+' due</div><table class="t"><tr><th>Month</th><th class="r2">Due</th><th class="r2">Paid</th><th class="r2">Balance</th><th>Status</th><th class="r2">Received</th></tr>'+hist+'</table></div>'
    +'</body></html>';
  }
  window.rfPastReport=function(i,j){ var L=DATA.landlords[i]||{}, p=isNaN(+j)?(function(){ var t=(L.tenants||[]).filter(function(x){ return x.acct===j; })[0]; return t?mkSnap(L,t):null; })():(L.pastTenants||[])[j]; if(!p) return;
    var o=document.getElementById('ptView'); if(o) o.remove(); o=document.createElement('div'); o.id='ptView';
    o.innerHTML='<div class="pt-sheet" role="dialog" aria-label="Tenancy analysis"><div class="pt-sh"><b>'+E(p.name)+' &middot; tenancy analysis</b><button class="pt-btn pri" id="ptPdf" type="button">Save as PDF</button><button class="pt-btn" id="ptX" type="button">Close</button></div><iframe id="ptFr" title="Tenancy analysis"></iframe></div>';
    document.body.appendChild(o); var fr=o.querySelector('#ptFr'); fr.srcdoc=report(p);
    var close=function(){ o.remove(); document.removeEventListener('keydown',esc); }, esc=function(e){ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esc); o.querySelector('#ptX').onclick=close; o.onclick=function(e){ if(e.target===o) close(); };
    o.querySelector('#ptPdf').onclick=function(){ try{ fr.contentWindow.focus(); fr.contentWindow.print(); }catch(e){ if(window.sToast) sToast('Use your browser print and choose Save as PDF'); } };
  };

  window.rfPastList=function(l){ var i=DATA.landlords.indexOf(l), out=[];
    var add=function(p,j,live){ var a=analyse(p); out.push({i:i,j:j,name:p.name,unit:p.unit,plot:p.plotName||p.landlord||'',out:fD((p.moveOut&&p.moveOut.date)||p.movedOutAt),at:p.movedOutAt,ontime:a.ontime,paid:a.paid,grade:a.grade,refund:a.refund,live:!!live}); };
    (l.pastTenants||[]).forEach(function(p,j){ add(p,j,false); }); (l.tenants||[]).filter(gone).forEach(function(t){ add(mkSnap(l,t),t.acct,true); });
    out.sort(function(x,y){ return new Date(y.at)-new Date(x.at); }); return out; };
  window.rfPastReportHTML=function(i,j){ var L=DATA.landlords[i]||{}, p=isNaN(+j)?(function(){ var t=(L.tenants||[]).filter(function(x){ return x.acct===j; })[0]; return t?mkSnap(L,t):null; })():(L.pastTenants||[])[j]; return p?report(p):''; };
  /* ---- page ---- */
  var q='';
  window.renderPast=function(){
    var main=document.getElementById('main'); if(!main) return;
    if(typeof setActiveNav==='function') setActiveNav(document.querySelector('#navItems .nav-item.pt-nav'));
    var all=[]; Ls().forEach(function(l){ var i=DATA.landlords.indexOf(l); (l.pastTenants||[]).forEach(function(p,j){ all.push({p:p,i:i,j:j,a:analyse(p)}); }); (l.tenants||[]).filter(gone).forEach(function(t){ var p=mkSnap(l,t); all.push({p:p,i:i,j:t.acct,live:true,a:analyse(p)}); }); });
    all.sort(function(x,y){ return new Date(y.p.movedOutAt)-new Date(x.p.movedOutAt); });
    var tot=all.reduce(function(s,x){ return s+x.a.paid; },0), avg=all.length?Math.round(all.reduce(function(s,x){ return s+x.a.ontime; },0)/all.length):0, ref=all.reduce(function(s,x){ return s+x.a.refund; },0);
    main.innerHTML='<div class="page-fade"><div class="topline"><div><h1>Past tenants</h1><div class="ov-sub">Everyone who has moved out, with a PDF analysis of the whole tenancy</div></div></div>'
      +'<div class="pt-stats"><div class="pt-stat"><small>Past tenants</small><b>'+all.length+'</b></div><div class="pt-stat"><small>Rent they paid</small><b>'+K(tot)+'</b></div><div class="pt-stat"><small>Average on-time</small><b>'+avg+'%</b></div><div class="pt-stat"><small>Deposits refunded</small><b>'+K(ref)+'</b></div></div>'
      +'<div class="pt-bar"><input class="pt-search" id="ptQ" type="search" placeholder="Search name, unit or property" aria-label="Search past tenants" value="'+E(q)+'"></div><div id="ptL"></div></div>';
    var list=document.getElementById('ptL');
    function paint(){ var s=q.trim().toLowerCase(), r=all.filter(function(x){ return !s||(x.p.name+' '+x.p.unit+' '+(x.p.plotName||'')+' '+x.p.acct).toLowerCase().indexOf(s)>-1; });
      if(!r.length){ list.innerHTML='<div class="pt-empty"><b>'+(all.length?'No match':'No past tenants yet')+'</b>'+(all.length?'Try another name or unit.':'Once a tenant is evacuated or signed out, they appear here with their full payment history and a PDF analysis.')+'</div>'; return; }
      list.innerHTML='<div class="pt-list">'+r.map(function(x,n){ var p=x.p,a=x.a, init=String(p.name).split(/\s+/).slice(0,2).map(function(w){ return w.charAt(0); }).join('').toUpperCase(), mx=Math.max.apply(null,a.rows.map(function(h){ return +h.due||0; }).concat([1]));
        var sp=a.rows.slice(-12).map(function(h){ var d=+h.due||0,qq=+h.paid||0; return '<i class="'+(d&&qq>=d?'':qq>0?'p':'m')+'" style="height:'+Math.max(12,Math.round((d?Math.min(qq,d)/d:0)*100))+'%"></i>'; }).join('');
        return '<div class="pt-card" style="animation-delay:'+Math.min(n,8)*40+'ms"><div class="pt-h"><span class="pt-av">'+E(init)+'</span><div><b>'+E(p.name)+'</b><small>Unit '+E(p.unit)+' &middot; '+E(p.plotName||p.landlord)+'</small></div><span class="pt-badge '+a.gc+'">'+a.grade+'</span></div>'
          +'<div class="pt-spark" aria-hidden="true">'+sp+'</div>'
          +'<div class="pt-m"><div><small>Moved out</small><b>'+E(fD((p.moveOut&&p.moveOut.date)||p.movedOutAt))+'</b></div><div><small>On time</small><b>'+a.ontime+'%</b></div><div><small>Paid</small><b>'+K(a.paid)+'</b></div></div>'
          +'<div class="pt-acts"><button class="pt-btn pri" type="button" data-pt="'+x.i+'|'+E(x.j)+'">View PDF analysis</button>'+(x.live?'<button class="pt-btn" type="button" data-arc="'+E(p.acct)+'" title="Move to the archive and remove from the Tenants list">Archive</button>':'')+'</div></div>'; }).join('')+'</div>';
      [].forEach.call(list.querySelectorAll('[data-pt]'),function(b){ b.onclick=function(){ var v=b.getAttribute('data-pt').split('|'); rfPastReport(+v[0],v[1]); }; });
      [].forEach.call(list.querySelectorAll('[data-arc]'),function(b){ b.onclick=function(){ window.rfMoveOut(b.getAttribute('data-arc')); }; }); }
    paint(); document.getElementById('ptQ').oninput=function(e){ q=e.target.value; paint(); };
  };

  /* ---- nav ---- */
  function inject(){
    var nav=document.getElementById('navItems'); if(!nav||nav.querySelector('.pt-nav')||!session) return;
    var items=[].slice.call(nav.querySelectorAll('.nav-item')); if(!items.length) return;
    var base=items.filter(function(i){ return /^\s*Tenants/i.test(i.textContent); })[0]; if(!base||role()==='tenant') return;
    var n=base.cloneNode(true); n.className='nav-item pt-nav'; n.removeAttribute('onclick'); n.setAttribute('role','button'); n.tabIndex=0;
    var w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),t; while((t=w.nextNode())){ if(/Tenants/.test(t.nodeValue)){ t.nodeValue=t.nodeValue.replace('Tenants','Past tenants'); break; } }
    n.addEventListener('click',function(){ window.renderPast(); }); n.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); window.renderPast(); } });
    base.parentNode.insertBefore(n,base.nextSibling);
  }
  var mo=new MutationObserver(inject); function boot(){ var nav=document.getElementById('navItems'); if(nav){ mo.observe(nav,{childList:true,subtree:true}); inject(); } }
  if(document.readyState!=='loading') boot(); else document.addEventListener('DOMContentLoaded',boot);
  new MutationObserver(function(){ if(document.getElementById('navItems')&&!window.__ptObs){ window.__ptObs=1; boot(); } }).observe(document.body,{childList:true,subtree:true});
})();
