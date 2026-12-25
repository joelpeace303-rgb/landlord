(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var K=function(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-US'); };
  var E=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  var SV=function(d,c){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'+(c?' class="'+c+'"':'')+'>'+d+'</svg>'; };
  var IC={
    user:SV('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.8 3.1-6 7-6s7 2.200 7 6"/>'),
    plot:SV('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7.500h2M14 7.500h2M8 12h2M14 12h2M10 21v-4h4v4"/>'),
    home:SV('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    users:SV('<circle cx="9" cy="8" r="3.300"/><path d="M2.500 20c0-3.400 2.900-5.300 6.500-5.300s6.500 1.900 6.500 5.300"/><path d="M16 4.800a3.300 3.300 0 0 1 0 6.400M18.500 14.900c1.900.7 3 2.300 3 5.100"/>'),
    dot:SV('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'),
    coin:SV('<circle cx="12" cy="12" r="9"/><path d="M12 7.500v9M9.500 10c0-1.100 1.100-1.800 2.500-1.800s2.500.7 2.500 1.800-1.100 1.600-2.500 1.900-2.500.8-2.500 1.900 1.100 1.800 2.500 1.800 2.500-.7 2.500-1.800"/>'),
    unit:SV('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7.500h2M14 7.500h2M8 12h2M14 12h2M10 21v-4h4v4"/>'),
    warn:SV('<path d="M12 3.500l9.500 16.500H2.500z"/><path d="M12 10v4.500M12 17.500v.01"/>'),
    t_over:SV('<rect x="3" y="3" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="3" width="7.500" height="7.500" rx="2"/><rect x="3" y="13.500" width="7.500" height="7.500" rx="2"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="2"/>'),
    t_land:SV('<circle cx="9" cy="8" r="3.300"/><path d="M2.500 20c0-3.400 2.900-5.300 6.500-5.300s6.500 1.900 6.500 5.300"/><path d="M16 4.800a3.300 3.300 0 0 1 0 6.400M18.500 14.900c1.900.7 3 2.300 3 5.100"/>'),
    t_coll:SV('<path d="M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 12h6"/>'),
    t_fin:SV('<path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/>'),
    t_set:SV('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')
  };
  var isAg=function(){ return typeof session!=='undefined'&&session&&session.role==='agent'; };
  var norm=function(t){ return String(t||'').replace(/\s+/g,' ').trim(); };

  function figs(){
    var L=(typeof DATA!=='undefined'&&DATA.landlords)||[], due=0,coll=0,owing=0,tn=0,houses=0,com=0,exp=0,over=0,overAmt=0, prevM=MS[(new Date().getMonth()+11)%12]+' '+(new Date().getMonth()===0?new Date().getFullYear()-1:new Date().getFullYear()), prev=0;
    L.forEach(function(l){ var c=0,d=0; houses+=(+l.houses||0); (l.tenants||[]).forEach(function(t){ var r=+t.rent||0,p=+t.paid||0; d+=r; c+=p; tn++; if(p<r) owing++; if(p<=0){ over++; overAmt+=r; } (t.history||[]).forEach(function(h){ if(h.month===prevM) prev+=(+h.paid||0); }); }); due+=d; coll+=c; com+=Math.round(c*(+l.commissionRate||0)); exp+=Math.round(d*(+l.commissionRate||0)); });
    return {due:due,coll:coll,out:Math.max(0,due-coll),owing:owing,tn:tn,houses:houses,vac:Math.max(0,houses-tn),com:com,exp:exp,pct:due?Math.round(coll/due*100):0,nl:L.length,np:L.reduce(function(a,l){ return a+(l.plots||[]).length; },0),prev:prev,over:over,overDue:Math.max(0,due-coll)};
  }
  function ring(pct){ var C=2*Math.PI*43; return '<svg viewBox="0 0 104 104"><circle class="t" cx="52" cy="52" r="43"/><circle class="v" cx="52" cy="52" r="43" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-Math.min(100,pct)/100)).toFixed(1)+'"/></svg>'; }

  function header(){
    var bar=document.querySelector('.mobile-topbar'); if(!bar) return;
    var bm=bar.querySelector('.brand-mini'), sp=bm&&bm.querySelector('span');
    var nm=String(session.name||'Agent'); if(sp){ var sm=sp.querySelector('small'); if(!sm||sm.textContent!=='Agent \u00b7 '+nm) sp.innerHTML='RentFlow<small></small>', sp.querySelector('small').textContent='Agent \u00b7 '+nm; }
    if(bm&&!bm.__rfm){ bm.__rfm=1; bm.addEventListener('click',function(){ try{ toggleSidebar(); }catch(e){} }); }
    var txt='Agent: '+(session.name||'Agent')+(window.innerWidth>=430?' \u00b7 Build '+String(window.RF_BUILD||'').replace(/^build\s*/i,''):'');
    var pill=bar.querySelector('.rf-m-pill');
    if(!pill){ pill=document.createElement('span'); pill.className='rf-m-pill'; bm.insertAdjacentElement('afterend',pill); }
    if(pill.textContent!==txt) pill.textContent=txt;
  }

  function overview(){
    var area=document.getElementById('ovArea'), page=area&&area.parentElement; if(!area||!page) return;
    var f=figs();
    if(!page.querySelector('.ovm-chips')){
      var top=page.querySelector('.topline'); if(top) top.insertAdjacentHTML('afterend','<div class="ovm-chips"><span class="ovm-chip">'+IC.user+f.nl+' Landlords</span><span class="ovm-chip">'+IC.plot+f.np+' Plots</span><span class="ovm-chip">'+IC.home+f.houses+' Houses</span><span class="ovm-chip">'+IC.users+f.tn+' Tenants</span></div>');
    }
    if(!area.querySelector('.ovm-hero')){
      var oldChip=area.querySelector('.ov-hero .rk-chip, .ov-hero .chip, .ov-hero [class*="chip"]'), st=oldChip?norm(oldChip.textContent):(f.pct>=90?'On track':'Behind');
      var tag=/behind/i.test(st)?'Behind Target':(/track|on/i.test(st)?'On Target':st);
      var mom=f.prev>0?Math.round((f.coll-f.prev)/f.prev*1000)/10:null;
      var h='<div class="panel rk-hero ov-hero ovm-hero"><div class="ovm-top"><div class="ovm-ring">'+ring(f.pct)+'<b>'+f.pct+'%<small>Collected</small></b></div><div class="ovm-main"><div class="ovm-amt">'+K(f.coll)+'</div><div class="ovm-sub">Collected this month<br>(of '+K(f.due)+' due)</div><div class="ovm-tags">'+(mom!==null?'<span class="ovm-tag '+(mom>=0?'up':'down')+'">'+(mom>=0?'+':'')+mom+'% vs last month</span>':'')+'<span class="ovm-tag '+(/behind/i.test(tag)?'warn':'up')+'">'+E(tag)+'</span></div></div></div>'
        +'<div class="ovm-rows"><div class="ovm-row">'+IC.dot+'<div><b>Outstanding: '+K(f.out)+'</b> <span>\u00b7 '+f.owing+' tenants outstanding</span></div></div>'
        +'<div class="ovm-row">'+IC.coin+'<div><b>Your commission: '+K(f.com)+'</b> <span>\u00b7 of '+K(f.exp)+' expected</span></div></div>'
        +'<div class="ovm-row">'+IC.unit+'<div><b>Occupied units: '+f.tn+' of '+f.houses+'</b> <span>\u00b7 '+f.vac+' vacant units available</span></div></div></div></div>';
      area.insertAdjacentHTML('afterbegin',h);
    }
    if(!area.querySelector('.ovm-alert')&&f.over>0){
      area.insertAdjacentHTML('beforeend','<button type="button" class="ovm-alert" onclick="rfMOverdue()">'+IC.warn+'<span>'+f.over+' tenants overdue ('+K(f.overDue)+') \u00b7 Review overdue \u2192</span></button>');
    }
  }
  window.rfMOverdue=function(){ try{ renderAgentCollections(); setTimeout(function(){ var c=document.querySelector('.toolbar .filter-chip[data-f="overdue"]'); if(c) c.click(); },250); }catch(e){} };

  var TABS=[['Overview','t_over'],['Landlords','t_land'],['Collections','t_coll'],['Finance','t_fin'],['Settings','t_set']];
  function navItem(label){ return [].slice.call(document.querySelectorAll('#navItems .nav-item')).filter(function(n){ return norm(n.textContent).indexOf(label)===0; })[0]; }
  function tabs(){
    var bar=document.getElementById('rfMTabs');
    if(!bar){ bar=document.createElement('nav'); bar.id='rfMTabs'; bar.setAttribute('aria-label','Main');
      bar.innerHTML=TABS.map(function(t){ return '<button type="button" data-t="'+t[0]+'">'+IC[t[1]]+'<span>'+t[0]+'</span></button>'; }).join('');
      bar.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; var n=navItem(b.dataset.t); if(n){ n.click(); try{ var sb=document.getElementById('sidebar'); if(sb&&sb.classList.contains('open')) toggleSidebar(); }catch(x){} } });
      document.body.appendChild(bar); }
    var act=document.querySelector('#navItems .nav-item.active'), at=act?norm(act.textContent):'';
    [].forEach.call(bar.querySelectorAll('button'),function(b){ b.classList.toggle('on',at.indexOf(b.dataset.t)===0);
      var n=navItem(b.dataset.t), m=n&&norm(n.textContent).match(/(\d+)\s*$/), bd=b.querySelector('i');
      if(m){ if(!bd){ bd=document.createElement('i'); b.appendChild(bd); } bd.textContent=m[1]; } else if(bd) bd.remove(); });
  }
  var busy=false;
  function ensure(){
    if(busy) return; busy=true;
    try{
      document.body.classList.toggle('rf-agent',!!isAg());
      var bar=document.getElementById('rfMTabs');
      if(!isAg()){ if(bar) bar.remove(); return; }
      header(); tabs(); overview();
    }catch(e){ console.warn(e); } finally{ busy=false; }
  }
  var t=null, sched=function(){ if(t) return; t=setTimeout(function(){ t=null; ensure(); },80); };
  var mo=new MutationObserver(sched), watched=[];
  function watch(){ ['main','navItems'].forEach(function(id){ var el=document.getElementById(id); if(el&&watched.indexOf(el)<0){ watched.push(el); mo.observe(el,id==='main'?{childList:true,subtree:true}:{childList:true,subtree:true,attributes:true,attributeFilter:['class']}); } }); }
  setInterval(function(){ watch(); },1200); watch();
  var oe=window.enterApp; if(typeof oe==='function') window.enterApp=function(){ var r=oe.apply(this,arguments); sched(); return r; };
  window.addEventListener('resize',sched);
  window.__rfM={ensure:ensure,overview:overview,figs:figs,header:header,tabs:tabs};
  setTimeout(ensure,300);
})();
