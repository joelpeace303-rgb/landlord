/* Caretaker home: every unit, occupied or vacant, with the tenant, rent and deposit. The caretaker's main job (tenant leaving) is one tap away. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var filt='all', openA=null;
  function myL(){ return DATA.landlords.find(function(x){ return x.id===session.landlordId; })||DATA.landlords[0]; }
  function fd(iso){ var d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  function build(){
    var l=myL(); if(!l) return null; var rows=[], plots=(l.plots&&l.plots.length)?l.plots:[{id:'_',name:l.name,houses:(l.tenants||[]).length}];
    var seen={}; plots.forEach(function(pl){
      var ts=(l.tenants||[]).filter(function(t){ return !t.pending&&(t.plot===pl.id||(pl.id==='_')); });
      ts.forEach(function(t){ seen[t.acct||t.unit]=1; });
      var vac=Math.max(0,(Number(pl.houses)||0)-ts.length);
      var used={}, pf={}, best='', bn=0; ts.forEach(function(t){ var u=String(t.unit||'').trim(); used[u.toUpperCase()]=1; var m=u.match(/^(.*?)(\d+)$/); if(m){ pf[m[1]]=(pf[m[1]]||0)+1; if(pf[m[1]]>bn){ bn=pf[m[1]]; best=m[1]; } } });
      var vl=[], k=1; while(vl.length<vac&&k<2000){ var lb=best+k; if(!used[lb.toUpperCase()]) vl.push(lb); k++; }
      rows.push({plot:pl,tenants:ts.sort(function(a,b){ return String(a.unit).localeCompare(String(b.unit),undefined,{numeric:true}); }),vac:vac,vacL:vl});
    });
    var orphan=(l.tenants||[]).filter(function(t){ return !t.pending&&!seen[t.acct||t.unit]; });
    if(orphan.length) rows.push({plot:{id:'?',name:'Other units',houses:orphan.length},tenants:orphan,vac:0});
    return {l:l,rows:rows};
  }
  function state(t){ var m=t.moveOut; if(m&&m.status!=='refunded') return 'leaving'; return 'occ'; }
  function depLine(t){ var d=t.deposit; if(d&&Number(d.amount)>0) return '<span class="cu-dep ok">Deposit '+K(d.amount)+'</span>'; return '<span class="cu-dep no">No deposit recorded</span>'; }

  function showCode(c){ return c?String(c).slice(0,4)+'-'+String(c).slice(4):''; }
  function portal(t){
    var c=t.code; if(!c) return '<div class="cu-kv"><span>Tenant portal</span><b>Code not ready yet</b></div>';
//#if app
    return '<div class="cu-kv"><span>Tenant portal code</span><b>'+E(showCode(c))+'</b></div><div class="cu-acts" style="margin-top:6px"><button type="button" class="dp-b" onclick="event.stopPropagation();ctuShare(\''+E(t.acct)+'\',0,this)">Copy link</button><button type="button" class="dp-b" onclick="event.stopPropagation();ctuShare(\''+E(t.acct)+'\',1,this)">Send on WhatsApp</button><button type="button" class="dp-b" onclick="event.stopPropagation();rfInv&&rfInv.unit(\''+E(t.acct)+'\')">Show QR</button><button type="button" class="dp-b pri" onclick="event.stopPropagation();rfTpOpenAcct(\''+E(t.acct)+'\')">Open portal</button></div>';
//#else
    return '<div class="cu-kv"><span>Tenant portal code</span><b>'+E(showCode(c))+'</b></div><div class="cu-acts" style="margin-top:6px"><button type="button" class="dp-b" onclick="event.stopPropagation();ctuShare(\''+E(t.acct)+'\',0,this)">Copy link</button><button type="button" class="dp-b" onclick="event.stopPropagation();ctuShare(\''+E(t.acct)+'\',1,this)">Send on WhatsApp</button><button type="button" class="dp-b pri" onclick="event.stopPropagation();rfInv&&rfInv.unit(\''+E(t.acct)+'\')">Show QR</button></div>';
//#endif
  }
  function clearance(t){
    var c=(window.dpCalc&&dpCalc(t.acct))||{ur:0,ded:0,amt:0,refund:0}, m=t.moveOut||{}, ok1=!(c.ur>0), ok2=!!m.inspected, a=E(t.acct);
    var row=function(ok,l,v){ return '<div class="cu-chk'+(ok?' ok':'')+'"><span>'+(ok?'✓':'○')+' '+l+'</span><b>'+v+'</b></div>'; };
    var h='<div class="cu-clr"><div class="cu-clrt">Before you sign off</div>'
      +row(ok1,'Rent balance',ok1?'Cleared':'Owes '+K(c.ur))
      +row(ok2,'Unit inspected',ok2?(c.ded>0?'Damage '+K(c.ded):'No damage'):'Not yet')
      +'<div class="cu-chk"><span>Refund due to tenant</span><b>'+K(c.refund)+'</b></div>';
    if(!ok2) h+='<div class="cu-acts"><button type="button" class="dp-b" onclick="event.stopPropagation();dpInspect(\''+a+'\')">No damage found</button><button type="button" class="dp-b" onclick="event.stopPropagation();dpDamage(\''+a+'\')">Record damage</button></div>';
    h+='<div class="cu-acts">'+(m.caretakerOk||m.status==='evacuated'?'<span class="cu-note">✓ You signed this off. The agency and landlord were told.</span>':'<button type="button" class="dp-b pri'+((ok1&&ok2)?'':' off')+'" onclick="event.stopPropagation();dpEvac(\''+a+'\',\'caretaker\')">Sign off &amp; evacuate</button>')+'</div>'+(ok1?'':'<div class="cu-note">The tenant still owes rent. Sign-off opens when the balance is zero.</div>')+'</div>';
    return h;
  }
  window.ctuShare=function(a,wa,btn){ var t=null; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(x){ if(x.acct===a) t=x; }); }); if(!t||!t.code) return;
    var txt=window.rfUnitMsg?rfUnitMsg(t):'Hello '+String(t.name||'').split(' ')[0]+', your rent portal code is '+showCode(t.code)+'.\nOpen '+location.origin+location.pathname+', choose Tenant and type the code. It works only for your unit ('+(t.unit||'')+'). Do not share it.';
    if(wa){ window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'); return; }
    try{ navigator.clipboard.writeText(txt); btn.textContent='Copied'; setTimeout(function(){ btn.textContent='Copy link'; },1500); }catch(e){ prompt('Copy this',txt); } };
  function ini(n){ var w=String(n||'?').replace(/[^A-Za-z ]/g,' ').trim().split(/\s+/); return ((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase(); }
  function tenantRow(t){
    var m=t.moveOut, lv=state(t)==='leaving', owes=Math.max(0,(+t.rent||0)-(+t.paid||0)), a=t.acct||t.unit, d=t.deposit||{}, hasDep=Number(d.amount)>0;
    var cls=lv?'lv':(owes?'ow':'oc');
    var ic=function(p){ return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; };
    var st=lv?'<span class="uc-st warn">'+ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')+'Leaving '+(m&&m.date?E(fd(m.date)):'')+'</span>'
      :(owes?'<span class="uc-st bad">'+ic('<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>')+'Owes '+K(owes)+'</span>'
      :'<span class="uc-st ok">'+ic('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 9.5"/>')+'Paid up</span>');
    var le=t.leaseEnd||t.lease||(m&&m.date)||'';
    var lease=le?'Lease: '+E(fd(le)):(t.since?'Since '+E(t.since):'No lease date');
    var oldFoot=lv?'<span class="cu-tf warn">Leaving '+(m&&m.date?E(fd(m.date)):'')+'</span>':(owes?'<span class="cu-tf bad">Owes '+K(owes)+'</span>':'<span class="cu-tf ok">Paid up</span>');
    return '<button type="button" class="cu-tile cu-uc '+cls+'" data-s="'+E((t.unit+' '+t.name+' '+(t.acct||'')).toLowerCase())+'" onclick="ctuOpen(\''+E(a)+'\')">'
      +'<span class="cu-tl">'+E(t.unit)+'</span><span class="cu-tn">'+E(String(t.name).replace(/\.$/,''))+'</span><span class="cu-tr">'+K(t.rent)+'</span>'
      +'<span class="cu-tdep'+(hasDep?'':' no')+'">'+(hasDep?'Deposit '+K(d.amount):'No deposit')+'</span>'+oldFoot
      +'<span class="uc-top"><span class="uc-unit">'+E(t.unit)+'</span>'+st+'</span>'
      +'<span class="uc-id"><span class="uc-av">'+E(String(t.name).split(/\s+/).slice(0,2).map(function(w){return w.charAt(0);}).join('').toUpperCase())+'</span><span class="uc-name">'+E(String(t.name).replace(/\.$/,''))+'</span></span>'
      +'<span class="uc-rent"><span class="uc-rl">Monthly rent</span><b>'+K(t.rent)+'</b></span>'
      +'<span class="uc-bar"><i style="width:'+Math.max(0,Math.min(100,Math.round((+t.paid||0)/Math.max(1,+t.rent||1)*100)))+'%"></i></span>'
      +'<span class="uc-pc"><span>Paid '+K(+t.paid||0)+'</span><span>'+Math.max(0,Math.min(100,Math.round((+t.paid||0)/Math.max(1,+t.rent||1)*100)))+'%</span></span>'
      +'<span class="uc-kv"><span>Deposit</span><b>'+(hasDep?K(d.amount):'None')+'</b></span>'
      +'<span class="uc-foot"><span>'+lease+'</span><span class="uc-view">View <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></span></button>';
  }
  function ord2(n){ n=+n||5; var x=n%100; return n+((x>=11&&x<=13)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th')); }
  function ord(n){ n=+n||5; var x=n%100; return n+((x>=11&&x<=13)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th')); }
  var shTab='pay', yrM=0;
  window.ctuYear=function(y){ yrM=y; window.renderUnits(true); };
  window.ctuTab=function(x){ var prev=shTab; if(x===prev) return; shTab=x;
    var box=document.querySelector('#cu-sheet .cu-sh-b'), seg=box&&box.querySelector('.cu-seg'), t=findOpen();
    if(!box||!seg||!t){ window.renderUnits(true); return; }
    var order=['pay','info','por'], dir=order.indexOf(x)>order.indexOf(prev)?1:-1;
    seg.style.setProperty('--i',order.indexOf(x)); [].forEach.call(seg.querySelectorAll('button'),function(b){ b.classList.toggle('on',b.getAttribute('data-t')===x); });
    var tmp=document.createElement('div'); tmp.innerHTML=detail(t); var nseg=tmp.querySelector('.cu-seg'); if(!nseg){ window.renderUnits(true); return; }
    var old=[]; for(var n=seg.nextSibling;n;n=n.nextSibling) old.push(n);
    var h0=box.scrollHeight; old.forEach(function(n){ box.removeChild(n); });
    var w=document.createElement('div'); w.className='cu-swap'; w.style.setProperty('--dx',(dir*18)+'px'); while(nseg.nextSibling) w.appendChild(nseg.nextSibling); box.appendChild(w);
    liveSig=sigOf(t); if(x==='pay'){ try{ drawTenantChart(); }catch(e){} } };
  function wa(ph){ var n=String(ph||'').replace(/[^0-9]/g,''); if(/^0/.test(n)) n='254'+n.slice(1); return n; }
//#if app
  var IC={call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
//#else
  var IC={cash:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',mp:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
//#endif
    chat:'<path d="M4 5h16v11H9l-5 4z"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
//#if app
    doc:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5"/>',portal:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>',qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v6M14 20h3"/>',out:'<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>'};
//#else
    doc:'<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 15.5h5"/>',qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v6M14 20h3"/>',out:'<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>'};
//#endif
  function ico(k){ return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'; }
  function qa(k,lab,attr,tag){ return '<'+(tag||'button type="button"')+' class="cu-qa" '+attr+'><span>'+ico(k)+'</span>'+lab+'</'+(tag?tag.split(' ')[0]:'button')+'>'; }
  function detail(t){
    var lv=state(t)==='leaving', rent=+t.rent||0, paid=Math.min(rent,+t.paid||0), owes=Math.max(0,rent-paid), pct=rent?Math.round(paid/rent*100):0, d=t.deposit||{}, A=E(t.acct||'');
    var cls=owes===0?'ok':(paid>0?'part':'bad'), lab=owes===0?'Paid in full':(paid>0?'Part paid':'Not paid yet');
    var mon=new Date().toLocaleString('en-GB',{month:'long',year:'numeric'}), last=null; (t.history||[]).forEach(function(h){ if(!last&&(+h.paid||0)>0&&h.date) last=h; });
    var R=46, C=2*Math.PI*R, off=C*(1-pct/100);
    var ring='<svg class="cu-ring" viewBox="0 0 110 110"><circle cx="55" cy="55" r="'+R+'" class="bg"/><circle cx="55" cy="55" r="'+R+'" class="fg" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 55 55)"/><text x="55" y="53" text-anchor="middle" class="p">'+pct+'%</text><text x="55" y="69" text-anchor="middle" class="s">paid</text></svg>';
    var top='<div class="cu-hero2 '+cls+'"><div class="cu-hero2-l">'+ring+'</div><div class="cu-hero2-r"><div class="cu-live"><i class="cu-dot"></i>Live</div><div class="cu-mon">'+mon+'</div><b class="cu-amt">'+K(paid)+'</b><span class="cu-of">of '+K(rent)+' rent</span><span class="cu-pill '+cls+'">'+lab+'</span></div></div>'
      +'<div class="cu-mini"><div><span>Balance</span><b>'+(owes?K(owes):'None')+'</b></div><div><span>Due day</span><b>'+ord(t.due)+'</b></div><div><span>Last paid</span><b>'+(last?E(last.date):'—')+'</b></div></div>';
    var acts='<div class="cu-qas">'+(t.phone?qa('call','Call','href="tel:'+E(t.phone)+'" onclick="event.stopPropagation()"','a'):'')
      +(t.phone?qa('chat','WhatsApp','href="https://wa.me/'+wa(t.phone)+'" target="_blank" rel="noopener" onclick="event.stopPropagation()"','a'):'')
//#if app
      +qa('link','Copy link','onclick="event.stopPropagation();ctuShare(\''+A+'\',0,this)"')+qa('qr','QR code','onclick="event.stopPropagation();rfInv&&rfInv.unit(\''+A+'\')"')+qa('portal','Tenant portal','onclick="event.stopPropagation();rfTpOpenAcct(\''+A+'\')"')+qa('doc','Report','onclick="event.stopPropagation();ctuReport(\''+A+'\')"')
      +(lv?'':qa('out','Leaving','onclick="event.stopPropagation();dpLeave(\''+A+'\')"'))+'</div>';
//#else
      +qa('link','Copy link','onclick="event.stopPropagation();ctuShare(\''+A+'\',0,this)"')+qa('qr','QR code','onclick="event.stopPropagation();rfInv&&rfInv.unit(\''+A+'\')"')+qa('doc','Report','onclick="event.stopPropagation();ctuReport(\''+A+'\')"')
      +(lv?'':qa('out','Leaving','onclick="event.stopPropagation();dpLeave(\''+A+'\')"'))
      +((window.rfCtCan&&rfCtCan('rent'))?qa('cash','Record cash','onclick="event.stopPropagation();ctuCash(\''+A+'\')"')+qa('mp','M-Pesa request','onclick="event.stopPropagation();rfMpesaRequest(\''+A+'\')"'):'')+'</div>';
//#endif
    var tabs='<div class="cu-seg" style="--i:'+['pay','info','por'].indexOf(shTab)+'">'+[['pay','Payments'],['info','Details'],['por','Portal']].map(function(x){ return '<button type="button" data-t="'+x[0]+'" class="'+(shTab===x[0]?'on':'')+'" onclick="event.stopPropagation();ctuTab(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('')+'</div>';
    var body='';
    if(shTab==='pay'){
      var HH=(t.history||[]).map(function(h){ var hp=+h.paid||0, hd=+h.due||rent; return Object.assign({},h,{paid:hp,due:hd,status:h.status||(hd>0&&hp>=hd?'paid':(hp>0?'partial':'overdue'))}); });
      var yrs=[], yk={}; HH.forEach(function(h){ var y=parseInt(String(h.month||'').slice(-4),10); if(y&&!yk[y]){ yk[y]=1; yrs.push(y); } }); yrs.sort(function(x,y){ return y-x; });
      if(!yrM||!yk[yrM]) yrM=yrs[0]||new Date().getFullYear();
      var pills=yrs.length>1?'<div class="year-tabs">'+yrs.map(function(y){ return '<button type="button" class="year-tab'+(y===yrM?' active':'')+'" onclick="event.stopPropagation();ctuYear('+y+')">'+y+'</button>'; }).join('')+'</div>':'';
      var YH=HH.filter(function(h){ return String(h.month||'').endsWith(String(yrM)); });
      var perf=HH.length?renderPerfSection(HH,0,yrM):'<div class="cu-none">No payments recorded yet.</div>';
      var tl=YH.map(function(h){ var ok=h.status==='paid', c=ok?'ok':(h.paid>0?'part':'bad'); return '<div class="cu-tlr"><i class="'+c+'"></i><div><b>'+E(h.month||'')+'</b><small>'+(h.paid?'Received '+E(h.date||''):'No payment')+'</small></div><div class="cu-tlr-r"><b>'+K(h.paid)+'</b><small>'+(ok?'Paid':(h.paid>0?'of '+K(h.due):'Unpaid'))+'</small></div></div>'; }).join('');
//#if app
      body='<div class="cu-trend"><button type="button" class="cu-trend-btn" aria-expanded="'+(window.__rfTrendU?'true':'false')+'" onclick="event.stopPropagation();rfTrendToggle(this,1)"><span class="ht-l"><b>Payment trend</b><small>Press here to see payment trend</small></span><span class="ht-chev" aria-hidden="true">›</span></button><div class="trend-wrap'+(window.__rfTrendU?' open':'')+'"><div class="trend-in">'+pills+'<div id="perfSection">'+perf+'</div></div></div></div>'+(tl?'<div class="cu-h">Payment history'+(yrs.length>1?' · '+yrM:'')+'</div><div class="cu-card">'+tl+'</div>':'');
//#else
      body='<div class="cu-trend"><div class="cu-trend-h"><b>Payment trend</b></div>'+pills+'<div id="perfSection">'+perf+'</div></div>'+(tl?'<div class="cu-h">Payment history'+(yrs.length>1?' · '+yrM:'')+'</div><div class="cu-card">'+tl+'</div>':'');
//#endif
    } else if(shTab==='info'){
      var tile=function(k,v,x){ return '<div class="cu-tl2"'+(x||'')+'><span>'+k+'</span><b>'+v+'</b></div>'; };
      body='<div class="cu-tiles">'+tile('Account number',A,' onclick="event.stopPropagation();try{navigator.clipboard.writeText(\''+A+'\');sToast&&sToast(\'Account number copied\')}catch(e){}"')+tile('Phone',t.phone?E(t.phone):'Not recorded')
        +tile('Monthly rent',K(rent))+tile('Moved in',E(t.since||d.paidOn||'—'))+tile('Deposit held',Number(d.amount)>0?K(d.amount):'None recorded')+tile('Deposit received',E(d.paidOn||'—'))+'</div>'
        +((d.deductions||[]).length?'<div class="cu-card">'+(d.deductions||[]).map(function(x){ return '<div class="cu-kv neg"><span>Damage: '+E(x.r)+'</span><b>− '+K(x.a)+'</b></div>'; }).join('')+'</div>':'')
        +(Number(d.amount)>0?'':'<button type="button" class="dp-b" style="width:100%;margin-top:6px" onclick="event.stopPropagation();renderDeposits()">Add deposit</button>');
    } else body='<div class="cu-card">'+portal(t)+'</div><p class="cu-hint">The tenant scans the QR code or opens the link. It opens only their own portal, where they see their balance and pay by M-Pesa.</p>';
    return top+acts+(lv?clearance(t):'')+tabs+body;
  }
  var liveT=null, liveSig='';
  function sigOf(t){ return JSON.stringify([t.paid,t.rent,t.status,(t.history||[])[0],t.moveOut,t.deposit,t.name,t.phone]); }
  function findOpen(){ var l=myL(), r=null; if(l) (l.tenants||[]).forEach(function(x){ if((x.acct||x.unit)===openA) r=x; }); return r; }
  var quiet=false;
  function startLive(t){ liveSig=sigOf(t); if(liveT) return; liveT=setInterval(function(){
      if(!openA||!document.getElementById('cu-sheet')){ clearInterval(liveT); liveT=null; return; } if(document.hidden) return;
      try{ if(window.rfPullNow) window.rfPullNow(); }catch(e){}
      var c=findOpen(); if(c&&sigOf(c)!==liveSig){ liveSig=sigOf(c); quiet=true; window.renderUnits(true); } },4000); }
  function paintSheet(B){
    var old=document.getElementById('cu-sheet'), keepY=0, still=!!old; if(old){ var oc=old.querySelector('.cu-sh'); keepY=oc?oc.scrollTop:0; old.remove(); } if(!openA||!B){ document.body.classList.remove('cu-lock'); return; }
    var t=null; B.rows.forEach(function(r){ r.tenants.forEach(function(x){ if((x.acct||x.unit)===openA) t=x; }); }); if(!t){ openA=null; return; }
    var lv=state(t)==='leaving', d=document.createElement('div'); d.id='cu-sheet';
    d.innerHTML='<div class="cu-sh"><div class="cu-sh-h"><div class="cu-cube '+(lv?'lv':'oc')+'">'+E(t.unit)+'</div><div><b>'+E(t.name)+'</b><small>'+(lv?'Leaving '+(t.moveOut&&t.moveOut.date?E(fd(t.moveOut.date)):''):'Occupied')+' · Unit '+E(t.unit)+'</small></div><button type="button" class="cu-x" aria-label="Close" onclick="ctuClose()">×</button></div><div class="cu-sh-b">'+detail(t)+'</div></div>';
    d.addEventListener('click',function(e){ if(e.target===d) ctuClose(); }); document.body.appendChild(d); document.body.classList.add('cu-lock'); startLive(t);
    if(still){ d.classList.add('still'); var sc=d.querySelector('.cu-sh'); if(sc) sc.scrollTop=keepY; }
    if(shTab==='pay'){ try{ if(still&&quiet){ d.querySelectorAll('.perf-bar-fill').forEach(function(el){ el.style.transition='none'; el.style.height=el.dataset.h+'%'; }); d.querySelectorAll('.tm-num').forEach(function(el){ el.textContent=tmFmt(+el.dataset.target,el.dataset.fmt); }); } else drawTenantChart(); }catch(e){} }
    quiet=false;
  }
  window.ctuSearch=function(v){ v=String(v||'').trim().toLowerCase(); document.querySelectorAll('.cu-plot').forEach(function(pl){ var n=0; pl.querySelectorAll('.cu-tile').forEach(function(x){ var ok=!v||(x.getAttribute('data-s')||'').indexOf(v)>=0; x.style.display=ok?'':'none'; if(ok) n++; }); pl.style.display=n?'':'none'; }); };
//#if app
  window.ctuClose=function(){ openA=null; window.__rfTrendU=false; var o=document.getElementById('cu-sheet'); if(o) o.remove(); document.body.classList.remove('cu-lock'); window.renderUnits(true); };
//#else
  window.ctuClose=function(){ openA=null; var o=document.getElementById('cu-sheet'); if(o) o.remove(); document.body.classList.remove('cu-lock'); window.renderUnits(true); };
//#endif
  var AL2='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function newCode(){ var used={}; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.code) used[t.code]=1; }); }); var cd; do{ cd=''; for(var i=0;i<8;i++) cd+=AL2[Math.floor(Math.random()*AL2.length)]; }while(used[cd]); return cd; }
  function persist(){ try{ rfSaveData(); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  function presetRent(l,u,pid){ var x=(l.units||[]).filter(function(r){ return String(r.unit).toUpperCase()===String(u).toUpperCase(); })[0]; if(x&&Number(x.rent)>0) return Number(x.rent);
    var c={},best=0,bv=0; (l.tenants||[]).forEach(function(t){ if(t.pending||!(t.rent>0)) return; if(pid&&pid!=='_'&&t.plot&&t.plot!==pid) return; c[t.rent]=(c[t.rent]||0)+1; if(c[t.rent]>best){ best=c[t.rent]; bv=t.rent; } }); return bv; }
  function slot(u,pid){
    var l=myL(); if(!l) return null; var key=String(u).toUpperCase(), t=(l.tenants||[]).filter(function(x){ return x.pending&&String(x.unit).toUpperCase()===key; })[0];
    if(!t){ var sur=String(l.name||'').replace(/[^A-Za-z ]/g,'').trim().split(/\s+/).pop().slice(0,3).toUpperCase()||'RF', acct=((window.rfUnitAcct&&rfUnitAcct(l,u))||(u+'-'+sur)).toUpperCase().replace(/\s+/g,''), base=acct, n=2;
      try{ while(window.rfAcctUsed&&rfAcctUsed(acct,l,u)) acct=base+'-'+(n++); }catch(e){}
      t={name:'New tenant ('+u+')',unit:String(u),acct:acct,rent:0,pendRent:presetRent(l,u,pid)||0,paid:0,status:'paid',due:5,phone:'',history:[],code:newCode(),pending:true,deposit:{amount:0,deductions:[],arrears:true}};
      if(pid&&pid!=='_'&&pid!=='?') t.plot=pid; (l.tenants=l.tenants||[]).push(t); persist(); }
    return {l:l,t:t}; }
  function loadPdf2(){ return new Promise(function(res,rej){ if(window.jspdf&&window.jspdf.jsPDF) return res(window.jspdf.jsPDF); var sc=document.createElement('script'); sc.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; sc.onload=function(){ res(window.jspdf.jsPDF); }; sc.onerror=function(){ rej(new Error('pdf')); }; document.head.appendChild(sc); }); }
  window.rfUnitReport=function(acct,mode){
    var f=null; (DATA.landlords||[]).forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.acct===acct||(!f&&t.unit===acct)) f={t:t,l:L}; }); }); if(!f){ if(window.sToast) sToast('Unit not found'); return null; }
    var t=f.t,l=f.l,rent=+t.rent||0,H=(t.history||[]).map(function(h){ var hd=+h.due||rent,hp=+h.paid||0; return {m:h.month||'',d:hd,p:hp,dt:h.date||'',ok:hd>0&&hp>=hd}; });
    var due=0,got=0,full=0,part=0,none=0; H.forEach(function(h){ due+=h.d; got+=h.p; if(h.ok) full++; else if(h.p>0) part++; else none++; });
    var rate=due?Math.round(got/due*100):0, avg=H.length?Math.round(got/H.length):0, owe=Math.max(0,rent-Math.min(rent,+t.paid||0));
    var d=t.deposit||{}, dep=Number(d.amount)||0, ded=(d.deductions||[]).reduce(function(a,x){ return a+(+x.a||0); },0);
    var ex=(l.expenses||[]).filter(function(e){ return (e.unit&&String(e.unit).toUpperCase()===String(t.unit).toUpperCase())||e.acct===t.acct; }), exT=ex.reduce(function(a,e){ return a+(+e.amount||0); },0);
    var past=(l.archive||[]).filter(function(a){ return String(a.unit).toUpperCase()===String(t.unit).toUpperCase(); });
    var rating=rate>=90?'Reliable':(rate>=60?'Fair':'At risk'), colr=rate>=90?'#1f7a52':(rate>=60?'#b36b10':'#b3261e');
    var notes=[]; notes.push(t.name+' has paid '+K(got)+' of '+K(due)+' due over the last '+H.length+' month'+(H.length===1?'':'s')+' ('+rate+'%). '+full+' month'+(full===1?'':'s')+' paid in full, '+part+' part-paid, '+none+' unpaid.');
    notes.push(owe?'This month '+K(owe)+' is still outstanding.':'This month is paid in full.');
    if(dep) notes.push('Deposit held is '+K(dep)+(rent?' ('+(dep/rent).toFixed(1)+' months of rent)':'')+(ded?', with '+K(ded)+' already taken for damage.':'.')); else notes.push('No deposit is recorded for this unit. Record one so a move-out can be settled safely.');
    if(t.moveOut&&t.moveOut.status!=='refunded') notes.push('The tenant is leaving'+(t.moveOut.date?' on '+fd(t.moveOut.date):'')+'. Clear the balance and inspect before sign-off.');
    if(exT) notes.push('Expenses recorded for this unit total '+K(exT)+' ('+ex.length+' item'+(ex.length===1?'':'s')+').');
    if(past.length) notes.push(past.length+' previous tenant'+(past.length===1?'':'s')+' on record for this unit.');
    notes.push(rate>=90?'Recommendation: no action needed. Keep the current arrangement.':(rate>=60?'Recommendation: send a polite reminder before the due day ('+ord2(t.due)+') each month and watch for part payments.':'Recommendation: speak to the tenant now, agree a payment plan in writing, and consider the deposit cover if arrears continue.'));
    if(mode==='notes') return {rating:rating,rate:rate,notes:notes,t:t};
    var E2=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }, th='style="background:#eef3ef;text-align:left;padding:6px 8px;border:1px solid #cfd8d2"', td='style="padding:6px 8px;border:1px solid #cfd8d2"';
    var rows=H.length?H.map(function(h){ return '<tr><td '+td+'>'+E2(h.m)+'</td><td '+td+'>'+K(h.d)+'</td><td '+td+'>'+K(h.p)+'</td><td '+td+'>'+(h.ok?'Paid':(h.p>0?'Part paid':'Unpaid'))+'</td><td '+td+'>'+E2(h.dt)+'</td></tr>'; }).join(''):'<tr><td '+td+' colspan="5">No payments recorded.</td></tr>';
    var kv=function(k,v){ return '<tr><td '+td+'><b>'+k+'</b></td><td '+td+'>'+v+'</td></tr>'; };
    var html='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Unit '+E2(t.unit)+' analysis</title></head><body style="font-family:Arial,Helvetica,sans-serif;color:#1c2420;font-size:11pt">'
      +'<h1 style="margin:0;font-size:22pt">Unit '+E2(t.unit)+' analysis</h1><p style="color:#5b6760;margin:2px 0 14px">'+E2(l.name)+' · prepared '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'</p>'
      +'<p style="font-size:14pt"><b style="color:'+colr+'">'+rating+'</b> · '+rate+'% of rent collected</p>'
      +'<h2 style="font-size:14pt">Summary</h2>'+notes.map(function(n){ return '<p style="margin:4px 0">'+E2(n)+'</p>'; }).join('')
      +'<h2 style="font-size:14pt">Unit and tenant</h2><table style="border-collapse:collapse;width:100%">'+kv('Tenant',E2(t.name))+kv('Unit',E2(t.unit))+kv('Account number',E2(t.acct))+kv('Phone',E2(t.phone||'Not recorded'))+kv('Monthly rent',K(rent))+kv('Due day',ord2(t.due))+kv('Moved in',E2(t.since||'—'))+kv('Deposit paid',dep?K(dep):'None')+kv('Damage deductions',K(ded))+kv('Average paid per month',K(avg))+'</table>'
      +'<h2 style="font-size:14pt">Payment history</h2><table style="border-collapse:collapse;width:100%"><tr><td '+th+'>Month</td><td '+th+'>Rent due</td><td '+th+'>Paid</td><td '+th+'>Status</td><td '+th+'>Date received</td></tr>'+rows+'</table>'
      +(ex.length?'<h2 style="font-size:14pt">Expenses for this unit</h2><table style="border-collapse:collapse;width:100%"><tr><td '+th+'>Item</td><td '+th+'>Amount</td><td '+th+'>Date</td></tr>'+ex.map(function(e){ return '<tr><td '+td+'>'+E2(e.label)+'</td><td '+td+'>'+K(e.amount)+'</td><td '+td+'>'+E2(e.date||'')+'</td></tr>'; }).join('')+'</table>':'')
      +(past.length?'<h2 style="font-size:14pt">Previous tenants</h2><table style="border-collapse:collapse;width:100%"><tr><td '+th+'>Name</td><td '+th+'>Left</td><td '+th+'>Rent</td><td '+th+'>Refund</td></tr>'+past.map(function(a){ return '<tr><td '+td+'>'+E2(a.name)+'</td><td '+td+'>'+E2(fd(a.left))+'</td><td '+td+'>'+K(a.rent)+'</td><td '+td+'>'+K(a.refund||0)+'</td></tr>'; }).join('')+'</table>':'')
      +'<p style="color:#8a948e;font-size:9pt;margin-top:18px">Generated by RentFlow.</p></body></html>';
    if(mode==='html') return html;
    if(mode==='pdf'){ loadPdf2().then(function(JS){ var doc=new JS({unit:'mm',format:'a4'}), W=210, M=15, y=18, CW=W-2*M, rgb=function(h){ return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; };
        var np=function(n){ if(y+n>282){ doc.addPage(); y=18; } };
        var H1=function(x){ np(14); y+=4; doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(28,36,32); doc.text(x,M,y); y+=6; };
        var table=function(cols,wd,data){ var rh=7; np(rh*2); doc.setFillColor(238,243,239); doc.setDrawColor(207,216,210); doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(28,36,32); var x=M; cols.forEach(function(c,i){ doc.setFillColor(238,243,239); doc.rect(x,y,wd[i],rh,'FD'); doc.setTextColor(28,36,32); doc.text(String(c),x+2,y+4.8); x+=wd[i]; }); y+=rh; doc.setFont('helvetica','normal');
          data.forEach(function(r){ np(rh); var x2=M; r.forEach(function(c,i){ doc.setDrawColor(207,216,210); doc.rect(x2,y,wd[i],rh); doc.text(String(c).slice(0,Math.floor(wd[i]/1.9)),x2+2,y+4.8); x2+=wd[i]; }); y+=rh; }); };
        var kvT=function(rows){ var rh=7; doc.setFontSize(9.5); rows.forEach(function(r){ np(rh); doc.setDrawColor(207,216,210); doc.rect(M,y,CW*.4,rh); doc.rect(M+CW*.4,y,CW*.6,rh); doc.setFont('helvetica','bold'); doc.setTextColor(28,36,32); doc.text(r[0],M+2,y+4.8); doc.setFont('helvetica','normal'); doc.text(String(r[1]).slice(0,70),M+CW*.4+2,y+4.8); y+=rh; }); };
        doc.setFont('helvetica','bold'); doc.setFontSize(22); doc.setTextColor(28,36,32); doc.text('Unit '+t.unit+' analysis',M,y); y+=8;
        doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(91,103,96); doc.text(l.name+'  ·  prepared '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),M,y); y+=10;
        var c=rgb(colr); doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor(c[0],c[1],c[2]); doc.text(rating,M,y); var rw=doc.getTextWidth(rating); doc.setFont('helvetica','normal'); doc.setTextColor(28,36,32); doc.text('  ·  '+rate+'% of rent collected',M+rw,y); y+=4;
        H1('Summary'); doc.setFont('helvetica','normal'); doc.setFontSize(10.5); doc.setTextColor(28,36,32);
        notes.forEach(function(n){ var ls=doc.splitTextToSize(n,CW); np(ls.length*5+2); doc.text(ls,M,y); y+=ls.length*5+2; });
        H1('Unit and tenant'); kvT([['Tenant',t.name],['Unit',t.unit],['Account number',t.acct||''],['Phone',t.phone||'Not recorded'],['Monthly rent',K(rent)],['Due day',ord2(t.due)],['Moved in',t.since||'-'],['Deposit paid',dep?K(dep):'None'],['Damage deductions',K(ded)],['Average paid per month',K(avg)]]);
        H1('Payment history'); table(['Month','Rent due','Paid','Status','Date received'],[34,36,36,34,40],H.length?H.map(function(h){ return [h.m,K(h.d),K(h.p),h.ok?'Paid':(h.p>0?'Part paid':'Unpaid'),h.dt]; }):[['No payments recorded','','','','']]);
        if(ex.length){ H1('Expenses for this unit'); table(['Item','Amount','Date'],[90,45,45],ex.map(function(e){ return [e.label||'',K(e.amount),e.date||'']; })); }
        if(past.length){ H1('Previous tenants'); table(['Name','Left','Rent','Refund'],[60,45,38,37],past.map(function(a){ return [a.name,fd(a.left),K(a.rent),K(a.refund||0)]; })); }
        var n=doc.getNumberOfPages(); for(var i=1;i<=n;i++){ doc.setPage(i); doc.setFontSize(8.5); doc.setTextColor(138,148,142); doc.text('Generated by RentFlow  ·  page '+i+' of '+n,M,290); }
        doc.save('Unit-'+String(t.unit).replace(/[^A-Za-z0-9]/g,'')+'-analysis.pdf'); if(window.sToast) sToast('PDF saved'); }).catch(function(){ if(window.sToast) sToast('Could not load the PDF tool. Check your internet and try again.'); }); return null; }
    try{ var blob=new Blob(['\ufeff',html],{type:'application/msword'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='Unit-'+String(t.unit).replace(/[^A-Za-z0-9]/g,'')+'-analysis.doc'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); }catch(e){}
    if(window.sToast) sToast('Report saved. Upload it to Google Drive and open with Google Docs.'); return html; };
  window.ctuReport=function(a){ if(!window.rfInv||!rfInv.sheet) return rfUnitReport(a,'pdf'); var d=rfInv.sheet('<h3>Unit analysis</h3><p>Choose how you want the report.</p><div class="sh-row"><button type="button" class="sh-b pri" id="rp-pdf">Download PDF</button><button type="button" class="sh-b" id="rp-doc">Word / Google Docs</button></div>'); d.querySelector('#rp-pdf').onclick=function(){ d.remove(); rfUnitReport(a,'pdf'); }; d.querySelector('#rp-doc').onclick=function(){ d.remove(); rfUnitReport(a); }; };
  /* ---------- landlord analysis (HTML/Word + PDF) ---------- */
  function renderDoc(o,mode){
    var E2=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }, th='style="background:#eef3ef;text-align:left;padding:6px 8px;border:1px solid #cfd8d2"', td='style="padding:6px 8px;border:1px solid #cfd8d2"';
    var file=o.file;
    if(mode!=='pdf'){
      var h='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>'+E2(o.title)+'</title></head><body style="font-family:Arial,Helvetica,sans-serif;color:#1c2420;font-size:11pt"><h1 style="margin:0;font-size:22pt">'+E2(o.title)+'</h1><p style="color:#5b6760;margin:2px 0 14px">'+E2(o.sub)+'</p><p style="font-size:14pt"><b style="color:'+o.col+'">'+E2(o.rating)+'</b> · '+E2(o.badge)+'</p>';
      o.secs.forEach(function(sc){ h+='<h2 style="font-size:14pt">'+E2(sc.h)+'</h2>';
        if(sc.p) h+=sc.p.map(function(n){ return '<p style="margin:4px 0">'+E2(n)+'</p>'; }).join('');
        if(sc.kv) h+='<table style="border-collapse:collapse;width:100%">'+sc.kv.map(function(r){ return '<tr><td '+td+'><b>'+E2(r[0])+'</b></td><td '+td+'>'+E2(r[1])+'</td></tr>'; }).join('')+'</table>';
        if(sc.cols) h+='<table style="border-collapse:collapse;width:100%"><tr>'+sc.cols.map(function(c){ return '<td '+th+'>'+E2(c)+'</td>'; }).join('')+'</tr>'+sc.rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td '+td+'>'+E2(c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</table>'; });
      h+='<p style="color:#8a948e;font-size:9pt;margin-top:18px">Generated by RentFlow.</p></body></html>';
      var blob=new Blob(['﻿',h],{type:'application/msword'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=file+'.doc'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500);
      if(window.sToast) sToast('Report saved. Upload it to Google Drive and open with Google Docs.'); return; }
    loadPdf2().then(function(JS){ var doc=new JS({unit:'mm',format:'a4'}), W=210, M=15, y=18, CW=W-2*M, rgb=function(x){ return [parseInt(x.slice(1,3),16),parseInt(x.slice(3,5),16),parseInt(x.slice(5,7),16)]; };
      var np=function(n){ if(y+n>282){ doc.addPage(); y=18; } };
      doc.setFont('helvetica','bold'); doc.setFontSize(21); doc.setTextColor(28,36,32); doc.text(o.title,M,y); y+=8; doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(91,103,96); doc.text(o.sub,M,y); y+=10;
      var c=rgb(o.col); doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor(c[0],c[1],c[2]); doc.text(o.rating,M,y); var rw=doc.getTextWidth(o.rating); doc.setFont('helvetica','normal'); doc.setTextColor(28,36,32); doc.text('  ·  '+o.badge,M+rw,y); y+=4;
      o.secs.forEach(function(sc){ np(34); y+=6; doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(28,36,32); doc.text(sc.h,M,y); y+=6; doc.setFont('helvetica','normal'); doc.setFontSize(10.5);
        if(sc.p) sc.p.forEach(function(n){ var ls=doc.splitTextToSize(n,CW); np(ls.length*5+2); doc.setTextColor(28,36,32); doc.text(ls,M,y); y+=ls.length*5+2; });
        if(sc.kv) sc.kv.forEach(function(r){ np(7); doc.setDrawColor(207,216,210); doc.rect(M,y,CW*.45,7); doc.rect(M+CW*.45,y,CW*.55,7); doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(28,36,32); doc.text(String(r[0]).slice(0,40),M+2,y+4.8); doc.setFont('helvetica','normal'); doc.text(String(r[1]).slice(0,60),M+CW*.45+2,y+4.8); y+=7; });
        if(sc.cols){ var n=sc.cols.length, wd=sc.w||sc.cols.map(function(){ return CW/n; }), drawH=function(){ var x=M; doc.setFont('helvetica','bold'); doc.setFontSize(9); sc.cols.forEach(function(cc,i){ doc.setFillColor(238,243,239); doc.setDrawColor(207,216,210); doc.rect(x,y,wd[i],7,'FD'); doc.setTextColor(28,36,32); doc.text(String(cc),x+2,y+4.8); x+=wd[i]; }); y+=7; doc.setFont('helvetica','normal'); };
          np(16); drawH(); sc.rows.forEach(function(r){ if(y+7>282){ doc.addPage(); y=18; drawH(); } var x=M; r.forEach(function(cc,i){ doc.setDrawColor(207,216,210); doc.rect(x,y,wd[i],7); doc.setTextColor(28,36,32); doc.text(String(cc).slice(0,Math.max(4,Math.floor(wd[i]/1.75))),x+2,y+4.8); x+=wd[i]; }); y+=7; }); } });
      var pg=doc.getNumberOfPages(); for(var i=1;i<=pg;i++){ doc.setPage(i); doc.setFontSize(8.5); doc.setTextColor(138,148,142); doc.text('Generated by RentFlow  ·  page '+i+' of '+pg,M,290); }
      doc.save(file+'.pdf'); if(window.sToast) sToast('PDF saved'); }).catch(function(){ if(window.sToast) sToast('Could not load the PDF tool. Check your internet and try again.'); }); }
  window.rfLandlordReport=function(lid,mode,mo){
    var l=(DATA.landlords||[]).filter(function(x){ return x.id===lid; })[0]; if(!l){ if(window.sToast) sToast('Landlord not found'); return null; }
    var MN=['January','February','March','April','May','June','July','August','September','October','November','December'], nw=new Date(), isCur=!mo||(mo.m===nw.getMonth()&&mo.y===nw.getFullYear()), mlab=mo?MN[mo.m]+' '+mo.y:'', nrec=0;
    var hm=function(h){ var m=String(h.month||'').match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/); return !!m&&m[1].toLowerCase()===MN[mo.m].slice(0,3).toLowerCase()&&+m[2]===mo.y; };
    var T=(l.tenants||[]).filter(function(t){ return !t.pending; }), rent=0,paid=0, rows=[], dep=0, lv=0, owingN=0, nU=0, nPart=0, nNone=0;
    T.forEach(function(t){ var rn=+t.rent||0, pd=Math.min(rn,+t.paid||0), rdt=''; if(!isCur){ var hh=(t.history||[]).filter(hm)[0]; if(!hh){ nrec++; return; } rn=+hh.due||rn; pd=Math.min(rn,+hh.paid||0); rdt=hh.date||''; } rent+=rn; paid+=pd; var ow=rn-pd; if(ow>0) owingN++; dep+=Number((t.deposit||{}).amount)||0; var leaving=t.moveOut&&t.moveOut.status!=='refunded'; if(leaving) lv++; if(ow>0){ if(pd>0) nPart++; else nNone++; } else nU++; rows.push({dt:rdt,u:t.unit,n:String(t.name).replace(/\.$/,''),rn:rn,pd:pd,ow:ow,st:leaving?'Leaving':(ow>0?(pd>0?'Part paid':'Unpaid'):'Paid'),dp:Number((t.deposit||{}).amount)||0}); });
    rows.sort(function(a,b){ return b.ow-a.ow||String(a.u).localeCompare(String(b.u),undefined,{numeric:true}); });
    var houses=(l.plots||[]).reduce(function(a,p){ return a+(Number(p.houses)||0); },0)||T.length, occ=T.length, vac=Math.max(0,houses-occ), rate=rent?Math.round(paid/rent*100):0, occp=houses?Math.round(occ/houses*100):0;
    var ex=(l.expenses||[]).filter(function(e){ if(isCur&&!mo) return true; var d=new Date(e.date); return !isNaN(d)&&d.getMonth()===(mo?mo.m:nw.getMonth())&&d.getFullYear()===(mo?mo.y:nw.getFullYear()); }), exT=ex.reduce(function(a,e){ return a+(+e.amount||0); },0), byL={}; ex.forEach(function(e){ var k=String(e.label||'Other'); byL[k]=(byL[k]||0)+(+e.amount||0); });
    var exRows=Object.keys(byL).sort(function(a,b){ return byL[b]-byL[a]; }).slice(0,10).map(function(k){ return [k,K(byL[k])]; });
    var mo={},order=[]; T.forEach(function(t){ (t.history||[]).forEach(function(h){ var k=h.month||''; if(!mo[k]){ mo[k]={d:0,p:0}; order.push(k); } mo[k].d+=+h.due||+t.rent||0; mo[k].p+=+h.paid||0; }); });
    var trend=order.slice(0,6).map(function(k){ return [k,K(mo[k].d),K(mo[k].p),(mo[k].d?Math.round(mo[k].p/mo[k].d*100):0)+'%']; });
    var all6d=0,all6p=0; order.slice(0,6).forEach(function(k){ all6d+=mo[k].d; all6p+=mo[k].p; }); var r6=all6d?Math.round(all6p/all6d*100):rate;
    if(mo) r6=rate;
    var rating=r6>=90?'Healthy':(r6>=70?'Fair':'Needs attention'), col=r6>=90?'#1f7a52':(r6>=70?'#b36b10':'#b3261e');
    var top=rows.filter(function(r){ return r.ow>0; }).slice(0,3);
    var notes;
    if(mo){ var top2=rows.filter(function(r){ return r.ow>0; }).slice(0,3), pays=rows.filter(function(r){ return r.pd>0; }).length;
      notes=[l.name+' in '+mlab+': '+K(paid)+' collected out of '+K(rent)+' ('+rate+'%) from '+rows.length+' tenant'+(rows.length===1?'':'s')+' on record.',
        nU+' paid in full, '+nPart+' part-paid, '+nNone+' paid nothing. Outstanding for the month: '+K(Math.max(0,rent-paid))+'.'];
      if(top2.length) notes.push('Biggest shortfalls: '+top2.map(function(r){ return r.u+' '+r.n+' ('+K(r.ow)+')'; }).join(', ')+'.');
      if(nrec) notes.push(nrec+' tenant'+(nrec===1?' has':'s have')+' no record for '+mlab+' (they may have moved in later).');
      notes.push('Expenses recorded in '+mlab+': '+K(exT)+(exT?'. Collected rent less expenses: '+K(paid-exT)+'.':'.'));
      notes.push(rate>=90?'Recommendation: a strong month, no action needed.':(rate>=70?'Recommendation: send earlier reminders next month to the tenants listed above.':'Recommendation: this was a weak month. Follow up each shortfall above and agree payment dates in writing.')); }
    else notes=[l.name+' has '+houses+' unit'+(houses===1?'':'s')+': '+occ+' occupied and '+vac+' vacant ('+occp+'% occupancy).',
      'This month '+K(paid)+' has been collected out of '+K(rent)+' ('+rate+'%). Outstanding: '+K(Math.max(0,rent-paid))+(owingN?' from '+owingN+' tenant'+(owingN===1?'':'s')+'.':'.'),
      'Over the last '+Math.min(6,order.length)+' months collection averaged '+r6+'%.'];
    if(top.length&&!mo) notes.push('Biggest balances: '+top.map(function(r){ return r.u+' '+r.n+' ('+K(r.ow)+')'; }).join(', ')+'.');
    if(!mo){ notes.push('Deposits held: '+K(dep)+(lv?'. '+lv+' tenant'+(lv===1?' is':'s are')+' leaving.':'.'));
    if(exT) notes.push('Expenses recorded: '+K(exT)+'. Collected rent less expenses: '+K(paid-exT)+'.');
    notes.push(vac?'Recommendation: fill the '+vac+' vacant unit'+(vac===1?'':'s')+' (that is about '+K(vac*(occ?Math.round(rent/occ):0))+' a month in missed rent) and follow up the balances above.':(owingN?'Recommendation: follow up the outstanding balances above before the month ends.':'Recommendation: no action needed. Keep the current arrangement.')); }
    if(mode==='notes') return {rating:rating,rate:r6,notes:notes,l:l};
    var plots=(l.plots||[]).map(function(pl){ var tt=T.filter(function(t){ return t.plot===pl.id||pl.id==='_'; }); return [pl.name||'Plot',Number(pl.houses)||tt.length,tt.length,K(tt.reduce(function(a,t){ return a+(+t.rent||0); },0))]; });
    var secs=[{h:'Summary',p:notes},
      {h:'Key figures',kv:[['Units',houses],['Occupied',occ+' ('+occp+'%)'],['Vacant',vac],['Rent roll (monthly)',K(rent)],['Collected this month',K(paid)+' ('+rate+'%)'],['Outstanding',K(Math.max(0,rent-paid))],['Deposits held',K(dep)],['Expenses recorded',K(exT)]]}];
    if(plots.length&&!mo) secs.push({h:'Plots',cols:['Plot','Units','Occupied','Rent roll'],rows:plots,w:[75,30,30,45]});
    if(mo){ secs=[{h:'Summary',p:notes},{h:'Key figures',kv:[['Month',mlab],['Tenants on record',rows.length],['Rent due',K(rent)],['Collected',K(paid)+' ('+rate+'%)'],['Outstanding',K(Math.max(0,rent-paid))],['Paid in full',nU],['Part paid',nPart],['Paid nothing',nNone],['Expenses',K(exT)]]}]; }
    else if(trend.length) secs.push({h:'Collection by month',cols:['Month','Rent due','Collected','Rate'],rows:trend,w:[50,45,50,35]});
    secs.push(mo?{h:'Tenants in '+mlab,cols:['Unit','Tenant','Rent','Paid','Balance','Received'],rows:rows.map(function(r){ return [r.u,r.n,K(r.rn),K(r.pd),K(r.ow),r.pd>0?(r.dt||'Yes'):'-']; }),w:[18,50,30,30,30,22]}:{h:'Tenants',cols:['Unit','Tenant','Rent','Paid','Balance','Status'],rows:rows.map(function(r){ return [r.u,r.n,K(r.rn),K(r.pd),K(r.ow),r.st]; }),w:[18,50,30,30,30,22]});
    if(mo&&ex.length) secs.push({h:'Expenses in '+mlab,cols:['Item','Amount','Date'],rows:ex.map(function(e){ var d=new Date(e.date); return [e.label||'',K(e.amount),isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})]; }),w:[90,45,45]});
    else if(exRows.length&&!mo) secs.push({h:'Expenses by item',cols:['Item','Amount'],rows:exRows,w:[110,70]});
    renderDoc({title:'Landlord analysis · '+l.name+(mo?' · '+mlab:''),sub:'Prepared '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),rating:rating,col:col,badge:r6+'% of rent collected'+(mo?' in '+mlab:' (6 months)'),secs:secs,file:'Landlord-'+String(l.name).replace(/[^A-Za-z0-9]+/g,'-')+(mo?'-'+mlab.replace(' ','-'):'')+'-analysis'},mode);
    return null; };
  window.ctuFree=function(u,pid,oldAcct){ var l=myL(); if(!l) return null; if(oldAcct) l.tenants=(l.tenants||[]).filter(function(x){ return (x.acct||x.unit)!==oldAcct; }); var x=slot(u,pid); persist(); if(document.getElementById('cu-q')) window.renderUnits(true); return x; };
  window.ctuNewTenant=function(u,pid,v,oldAcct){ var x=window.ctuFree(u,pid,oldAcct); if(!x) return null; var t=x.t, dep=Number(v.dep)||0, now=new Date();
    t.name=v.name; t.phone=v.phone||''; t.rent=Number(v.rent)||0; t.status='overdue'; delete t.pending; delete t.pendRent; t.since=now.toLocaleDateString('en-GB',{month:'short',year:'numeric'});
    t.deposit={amount:dep,paidOn:dep?now.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):undefined,deductions:[],arrears:true}; persist(); if(document.getElementById('cu-q')) window.renderUnits(true); return t; };
  window.ctuFindVacant=function(tokens,anyFree){ var B=build(); if(!B) return null; var hit=null;
    B.rows.forEach(function(r){ (r.vacL||[]).forEach(function(v,i){ if(i<r.vac&&!hit&&tokens.indexOf(String(v).toLowerCase())>=0) hit={u:v,pid:r.plot.id}; }); });
    if(!hit&&anyFree) B.rows.forEach(function(r){ if(!hit&&r.vac&&r.vacL&&r.vacL[0]) hit={u:r.vacL[0],pid:r.plot.id}; }); return hit; };
  function registerForm(u,pid){
    var x=slot(u,pid); if(!x) return; var t=x.t, l=x.l;
    var d=rfInv.sheet('<h3>Register on behalf of the tenant</h3><p>Unit '+E(u)+'. Fill what you know. The link you already shared keeps working and opens this tenant\'s portal.</p><div class="vc-f"><input id="vc-n" placeholder="Tenant name" autocomplete="off"><input id="vc-p" placeholder="Phone (optional)" inputmode="tel"><input id="vc-r" placeholder="Monthly rent (KSh)" inputmode="numeric" value="'+(t.pendRent||'')+'"><input id="vc-d" placeholder="Deposit paid (KSh, optional)" inputmode="numeric"></div><div class="sh-row"><button type="button" class="sh-b pri" id="vc-go">Register tenant</button></div><div class="sh-n" id="vc-e" style="color:#E0473E"></div>');
    var q=function(i){ return d.querySelector('#vc-'+i); };
    q('go').onclick=function(){
      var name=q('n').value.trim(), rent=Number(String(q('r').value).replace(/[^0-9.]/g,'')), dep=Number(String(q('d').value).replace(/[^0-9.]/g,''))||0, err=q('e');
      if(!name){ err.textContent='Type the tenant\'s name.'; return; } if(!(rent>0)){ err.textContent='Type the monthly rent.'; return; }
      t.name=name; t.phone=q('p').value.trim(); t.rent=rent; t.status='overdue'; delete t.pending; delete t.pendRent;
      t.since=new Date().toLocaleDateString('en-GB',{month:'short',year:'numeric'});
      t.deposit={amount:dep,paidOn:dep?new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):undefined,deductions:[],arrears:true};
      persist(); d.remove(); if(window.sToast) sToast(name+' registered in unit '+u); window.renderUnits(true);
      setTimeout(function(){ rfInv.unit(t.acct); },150);
    };
    setTimeout(function(){ try{ q('n').focus(); }catch(e){} },100); }
  window.ctuVacant=function(u,pid){
    if(!window.rfInv||!rfInv.share) return; u=String(u||''); var x=slot(u,pid); if(!x) return; var t=x.t, url=rfInv.unitUrl(t.code);
    var msg='Hello, this is your own rent portal for unit '+u+' at '+(x.l.name||'the property')+'. Open it here: '+url+'\nYou do not need a password. Do not share this link.';
    rfInv.share({title:'Unit '+u+' is vacant',sub:'Show this QR code to the new tenant, or send them the link. They open it and their own rent portal for this unit appears.',url:url,msg:msg,
      foot:{html:'<p>'+(t.pendRent?'<span class="sh-rent">Rent KSh '+Number(t.pendRent).toLocaleString('en-KE')+' / month</span><br>':'')+'Would rather do it for them? Register the tenant yourself and the same link still works. You can also ask the assistant: “send link for '+E(u)+'”.</p><button type="button" class="sh-b" id="vc-reg">Register on behalf of the tenant</button>',
        mount:function(d){ d.querySelector('#vc-reg').onclick=function(){ d.remove(); registerForm(u,pid); }; }}});
  };
  window.ctuOpen=function(a){ if(openA!==a){ shTab='pay'; yrM=0; } openA=a; window.renderUnits(true); };
  window.ctuFilt=function(f){ filt=f; openA=null; window.renderUnits(true); };
  function ctHeroHTML(label,T,col,exp,occ,vac,total,held){
//#if app
    var n=T.length, c=ovCounts(T), pct=exp?Math.round(col/exp*100):0, owe=c.partial+c.overdue;
    var tile=function(l,v,sub){ return '<div class="rk-tile"><div class="l">'+l+'</div><div class="v">'+v+'</div><div class="s">'+sub+'</div></div>'; };
//#else
    /* caretaker earnings banner: what the caretaker will receive, from the caretaker's own commission rate */
    var l=(DATA.landlords||[]).filter(function(x){ return x.id===session.landlordId; })[0]||(DATA.landlords||[])[0]||{};
    var r=+l.caretakerRate||0, n=T.length, c=ovCounts(T), owe=c.partial+c.overdue, left=Math.max(0,exp-col), pct=exp?Math.round(col/exp*100):0;
    var earn=Math.round(col*r), pot=Math.round(exp*r), more=Math.max(0,pot-earn);
//#endif
    var lvl=pct>=90?{k:'low',label:'Strong'}:pct>=70?{k:'med',label:'Steady'}:{k:'high',label:'Behind'};
//#if app
    var dist=[['Paid in full','paid','#8FE6C8'],['Partial','partial','#FFD27A'],['Overdue','overdue','#FF9A8F']].map(function(x){ return {t:x[0],col:x[2],c:c[x[1]]}; });
    var gauge=riskGaugeHTML(pct,{color:'#fff'},'collected').replace('<b>'+pct+'</b>','<b>'+ovCu(pct,'pct')+'</b>');
    return '<div class="panel rk-hero ov-hero"><div class="rk-hero-left">'+gauge+'<div class="rk-hero-title">Collection rate '+rkBadge(lvl)+'</div><div class="rk-hero-sub">'+E(label)+' · '+n+' tenant'+(n===1?'':'s')+'</div></div>'
      +'<div class="rk-tiles">'+tile('Collected this month',ovCu(col),'of '+K(exp)+' due')+tile('Outstanding',ovCu(Math.max(0,exp-col)),owe+' tenant'+(owe===1?'':'s')+' still owe')+tile('Deposits held',ovCu(held),'across '+occ+' tenant'+(occ===1?'':'s'))+tile('Occupied units',ovCu(occ,'int')+' <small>of '+total+'</small>',vac?vac+' vacant':'Fully let')+'</div>'
      +'<div class="rk-dist"><div class="rk-dist-h">Payment status</div><div class="rk-bar">'+dist.filter(function(d){return d.c>0;}).map(function(d){ return '<i style="width:0;background:'+d.col+'" data-w="'+(d.c/(n||1)*100)+'" title="'+d.t+': '+d.c+'"></i>'; }).join('')+'</div>'
      +'<div class="rk-legend">'+dist.map(function(d){ return '<span><span class="dot" style="background:'+d.col+'"></span>'+d.t+'<b>'+d.c+'</b><em>'+(n?Math.round(d.c/n*100):0)+'%</em></span>'; }).join('')+'</div></div></div>';
//#else
    var rt=(Math.round(r*1000)/10)+'%', L=157.08, dash=(Math.max(0,Math.min(100,pct))/100*L).toFixed(2);
    var gauge='<div class="rk-gauge"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="rk-g-track" d="M10 62 A50 50 0 0 1 110 62"/><path class="rk-g-val" d="M10 62 A50 50 0 0 1 110 62" style="stroke:#fff" stroke-dasharray="'+dash+' '+L+'" data-dash="'+dash+'"/></svg><div class="rk-g-num"><b>'+K(earn)+'</b><span>you will receive</span></div></div>';
    var tile=function(lb,v,sub){ return '<div class="rk-tile"><div class="l">'+lb+'</div><div class="v">'+v+'</div><div class="s">'+sub+'</div></div>'; };
    return '<div class="panel rk-hero ov-hero ct-earn"><div class="rk-hero-left">'+gauge
      +'<div class="rk-hero-title">Your earnings '+rkBadge(lvl)+'</div>'
      +'<div class="rk-hero-sub">'+(r?rt+' of rent collected':'No commission rate set yet')+' \u00b7 '+n+' tenant'+(n===1?'':'s')+'</div></div>'
      +'<div class="rk-tiles">'
      +tile('Collected this month',K(col),'of '+K(exp)+' due')
      +tile('Still to collect',K(left),owe+' tenant'+(owe===1?'':'s')+' still owe')
      +tile('If everyone pays',K(pot),K(more)+' more to come')
      +tile('Occupied units',occ+' <small>of '+total+'</small>',vac?vac+' vacant':'Fully let')
      +'</div></div>';
//#endif
  }
//#if portal
  function ctPhone(p){ p=String(p||'').replace(/[^0-9+]/g,''); if(!p) return ''; if(p[0]==='+') return p.slice(1); if(p.indexOf('254')===0) return p; if(p[0]==='0') return '254'+p.slice(1); return p; }
  window.ctuMsg=function(u,name,amt,plot){ var ph=ctPhone(window.__ctPh&&window.__ctPh[u]); var m='Hello '+(name||'')+', a friendly reminder that rent for unit '+u+(plot?' at '+plot:'')+' has an outstanding balance'+(amt==='*'?'':' of '+amt)+'. Please pay when you can. Thank you.';
    if(!ph){ if(window.sToast) sToast('No phone number saved for unit '+u); return; } window.open('https://wa.me/'+ph+'?text='+encodeURIComponent(m),'_blank'); };
  window.ctuCall=function(u){ var ph=window.__ctPh&&window.__ctPh[u]; if(!ph){ if(window.sToast) sToast('No phone number saved for unit '+u); return; } location.href='tel:'+String(ph).replace(/[^0-9+]/g,''); };
//#endif
  window.renderUnits=function(keep){
    window.__ctPage='units'; if(openA&&keep===undefined) keep=true;
    try{ if(keep!==true&&typeof event!=='undefined'&&event&&event.currentTarget) setActiveNav(event.currentTarget); }catch(e){}
    var B=build(), main=document.getElementById('main'); if(!B){ main.innerHTML='<div class="page-fade"><div class="panel empty-note">No property linked yet.</div></div>'; return; }
    var occ=0,vac=0,lv=0,held=0; B.rows.forEach(function(r){ vac+=r.vac; r.tenants.forEach(function(t){ occ++; if(state(t)==='leaving') lv++; held+=Number(t.deposit&&t.deposit.amount)||0; }); });
    var total=occ+vac, pct=total?Math.round(occ/total*100):0, col=0, exp=0, owing=[], attn=[];
    B.rows.forEach(function(r){ r.tenants.forEach(function(t){ var rn=+t.rent||0, pd=Math.min(rn,+t.paid||0); exp+=rn; col+=pd; var a2=t.acct||t.unit;
//#if app
      if(state(t)==='leaving') attn.push({u:t.unit,a:a2,c:'lv',t:'Leaving'}); else if(rn-pd>0){ owing.push(t); attn.push({u:t.unit,a:a2,c:'ow',t:'Owes '+K(rn-pd)}); } else if(rn-pd>0) owing.push(t); });
//#else
      window.__ctPh=window.__ctPh||{}; window.__ctPh[String(t.unit)]=t.phone||''; if(state(t)==='leaving') attn.push({u:t.unit,a:a2,c:'lv',t:'Leaving',n:t.name,amt:rn-pd,pl:r.plot.name}); else if(rn-pd>0){ owing.push(t); attn.push({u:t.unit,a:a2,c:'ow',t:'Owes '+K(rn-pd),n:t.name,amt:rn-pd,pl:r.plot.name}); } else if(rn-pd>0) owing.push(t); });
//#endif
      r.tenants.forEach(function(t){ if(state(t)==='leaving'&&(+t.rent||0)-Math.min(+t.rent||0,+t.paid||0)>0) owing.push(t); }); });
//#if app
    attn=attn.slice(0,8);
//#else
    attn.sort(function(x,y){ return (y.amt||0)-(x.amt||0); }); attn=attn.slice(0,8);
//#endif
    var allT=[]; B.rows.forEach(function(r){ allT.push.apply(allT,r.tenants); });
    var tabs=[['all','All',total],['occ','Occupied',occ],['vac','Vacant',vac],['leaving','Leaving',lv]].map(function(x){ return '<button type="button" class="cu-tab'+(filt===x[0]?' on':'')+'" onclick="ctuFilt(\''+x[0]+'\')">'+x[1]+' <b>'+x[2]+'</b></button>'; }).join('');
    var body=B.rows.map(function(r){
      var ts=r.tenants.filter(function(t){ return filt==='all'||filt==='occ'||(filt==='leaving'&&state(t)==='leaving'); });
      var vs=(filt==='all'||filt==='vac')?r.vac:0, parts='';
      if(!ts.length&&!vs) return '';
      var items=ts.map(function(t){ return {u:String(t.unit),h:tenantRow(t)}; });
      for(var i=0;i<vs;i++){ var vl=(r.vacL&&r.vacL[i])||String(i+1); items.push({u:vl,h:'<button type="button" class="cu-tile vac" data-s="'+E(String(vl).toLowerCase()+' vacant')+'" onclick="ctuVacant(\''+E(vl)+'\',\''+E(r.plot.id)+'\')"><span class="cu-tl">'+E(vl)+'</span><span class="cu-ico">+</span><span class="cu-tn">Vacant</span><span class="cu-tdep no">Tap to connect a tenant</span></button>'}); }
      items.sort(function(a,b){ return a.u.localeCompare(b.u,undefined,{numeric:true}); }); parts+=items.map(function(x){ return x.h; }).join('');
      return '<div class="panel cu-plot"><div class="panel-head"><span>'+E(r.plot.name)+'</span><span class="cu-pc">'+r.tenants.length+' of '+(r.tenants.length+r.vac)+' occupied</span></div><div class="cu-grid">'+parts+'</div></div>';
    }).join('')||'<div class="panel empty-note">Nothing here.</div>';
//#if app
    main.innerHTML='<div class="page-fade"><div class="topline"><div><h1>Units</h1><div class="ov-sub">'+E(B.l.name)+'</div></div></div>'
//#else
    var hr=new Date().getHours(), gr=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening', fn=String((session&&session.name)||'').split(' ')[0];
    main.innerHTML='<div class="page-fade"><div class="topline ctn-head"><div><h1>'+gr+(fn?', '+E(fn):'')+'</h1><div class="ov-sub">'+E(B.l.name)+' \u00b7 '+new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+'</div></div></div>'
//#endif
      +ctHeroHTML(B.l.name,allT,col,exp,occ,vac,total,held)
//#if app
      +(attn.length?'<div class="panel" style="padding:16px 18px"><div class="cu-attn" style="margin:0;padding:0;border:0"><div class="cu-attn-h">Needs attention</div><div class="cu-attn-c">'+attn.map(function(x){ return '<button type="button" class="'+x.c+'" onclick="ctuOpen(\''+E(x.a)+'\')"><b>'+E(x.u)+'</b>'+x.t+'</button>'; }).join('')+'</div></div></div>':'')
//#else
      +(attn.length?'<div class="ctn-fu"><div class="ctn-fu-h"><b>Follow up today</b><span>'+attn.length+'</span></div>'+attn.map(function(x){ var q=function(v){ return String(v==null?'':v).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); };
        return '<div class="ctn-r '+x.c+'"><button type="button" class="ctn-rm" onclick="ctuOpen(\''+q(x.a)+'\')"><span class="ctn-u">'+E(x.u)+'</span><span class="ctn-t"><b>'+E(x.n||('Unit '+x.u))+'</b><small>'+E(x.t)+'</small></span></button>'
          +(x.amt>0?'<button type="button" class="ctn-i wa" aria-label="Send WhatsApp reminder" onclick="ctuMsg(\''+q(x.u)+'\',\''+q(String(x.n||'').split(' ')[0])+'\',\''+q(K(x.amt))+'\',\''+q(x.pl)+'\')"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.7-5.2A8.5 8.5 0 1 1 21 12z"/></svg></button>':'')
          +'<button type="button" class="ctn-i" aria-label="Call tenant" onclick="ctuCall(\''+q(x.u)+'\')"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg></button></div>'; }).join('')+'</div>':'<div class="ctn-ok"><b>All caught up</b><span>Nobody owes rent and nobody is leaving.</span></div>')
//#endif
      +'<div class="cu-search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" id="cu-q" placeholder="Search unit or tenant" autocomplete="off" oninput="ctuSearch(this.value)"></div>'
      +'<div class="cu-tabs">'+tabs+'</div>'+body
      +(window.RF_CT_DEMO?'<div class="panel cu-link"><div><b>Testing: sample data</b><small>'+(window.ctuDemoHas&&ctuDemoHas()?'Sample units are loaded. Remove them when you finish testing.':'Fill this portal with sample units, tenants, deposits and expenses.')+'</small></div><button type="button" class="dp-b'+(total?'':' pri')+'" onclick="'+(window.ctuDemoHas&&ctuDemoHas()?'ctuDemoClear()':'ctuDemoLoad()')+'">'+(window.ctuDemoHas&&ctuDemoHas()?'Remove':'Add sample data')+'</button></div>':'')
      +'<div class="panel cu-link"><div><b>'+(total?'Working for a different landlord?':'Link to your landlord')+'</b><small>Enter your landlord’s code. They approve and your units appear here.</small></div><button type="button" class="dp-b'+(total?'':' pri')+'" onclick="rfJoin&&rfJoin.pick()">Link</button></div></div>';
    try{ runCountUps(main); riskAnimate(main); }catch(e){}
    if(keep===true){ var pf=main.firstElementChild; if(pf) pf.classList.add('cu-still'); }
    (function(){ var h=main.querySelector('.cu-hero3'); if(!h) return; var fg=h.querySelector('.fg');
      if(keep===true){ h.querySelectorAll('.tm-num').forEach(function(el){ el.textContent=tmFmt(parseFloat(el.dataset.target||'0'),el.dataset.fmt); }); if(fg) fg.setAttribute('stroke-dashoffset',fg.dataset.off); }
      else { try{ tmRunCounts(h); }catch(e){} requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(fg) fg.setAttribute('stroke-dashoffset',fg.dataset.off); }); }); } })();
    paintSheet(B);
  };
  var _nav=window.buildNav; window.buildNav=function(){ var r=_nav.apply(this,arguments); var n=document.getElementById('navItems'); if(!n||!session||session.role!=='caretaker') return r;
    n.querySelectorAll('.nav-item').forEach(function(x){ x.classList.remove('active'); });
    n.insertAdjacentHTML('afterbegin','<div class="nav-item active" onclick="renderUnits()"><span class="dot"></span>Units</div>'); return r; };
  ['renderCaretaker','renderDeposits'].forEach(function(nm){ var o=window[nm]; if(typeof o!=='function') return; window[nm]=function(){ window.__ctPage=''; return o.apply(this,arguments); }; });
})();
