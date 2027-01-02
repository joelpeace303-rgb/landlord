(function(){
  var ROLES={landlord:1,caretaker:1,tenant:1}, KEY='rf_host_open', RATES='rf_host_rates', src=null;
  function get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function put(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function source(){
    if(!src){ var bin=atob(document.getElementById('rfPortalSrc').textContent.trim()), u=Uint8Array.from(bin,function(c){return c.charCodeAt(0);});
      src=new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    return src;
  }
  /* the portal does not use commission, so the agency keeps its own copy of the rates */
  function keepRates(){ var r=get(RATES)||{}; DATA.landlords.forEach(function(l){ if(+l.commissionRate) r[l.id]=l.commissionRate; else delete r[l.id]; }); put(RATES,r); }
  function pull(){
    var d=get('rf_data'); if(!Array.isArray(d)||!d.length) return;
    var r=get(RATES)||{}; d.forEach(function(l){ l.commissionRate=r[l.id]||0; }); DATA.landlords=d;
  }
  addEventListener('storage',function(e){ if(e.key==='rf_data'){ pull(); try{ if(window.rfSyncSoon) rfSyncSoon(); }catch(x){} } });

  function close(){
    var h=document.getElementById('rfPortalHost'); if(!h) return false; var _pt=null; try{ _pt=h.querySelector('iframe').contentDocument.documentElement.getAttribute('data-theme'); }catch(x){}
    h.id='rfPortalHostOut'; h.classList.remove('rf-show'); setTimeout(function(){ try{ h.remove(); }catch(x){} },420); try{ localStorage.removeItem(KEY); localStorage.removeItem('rf_child_session'); }catch(e){}
    pull(); put('rf_data',DATA.landlords);
    try{ accounts=get('rf_accounts')||[]; applyTheme(_pt||localStorage.getItem('rf-theme')||'dark'); }catch(e){}
    return true;
  }
  function open(s){
    if(document.getElementById('rfPortalHost')) return;
    var preview=!!s.viewAs;
    if(!get(KEY)){ keepRates(); put('rf_data',DATA.landlords); }
    put(KEY,s);
    var h=document.createElement('div'); h.id='rfPortalHost';
    if(preview){
      var l=DATA.landlords.filter(function(x){return x.id===s.landlordId;})[0]||{};
      var bar=document.createElement('div'); bar.className='bar';
      var t=document.createElement('span'); t.textContent=s.label||('Viewing '+(s.tenantName||l.name||'landlord')+' \u00b7 '+s.role+' portal');
      var b=document.createElement('button'); b.type='button'; b.textContent='Back to agency';
      b.onclick=function(){ close(); try{ enterApp(); if(s.landlordId) renderLandlordDrilldown(s.landlordId); }catch(e){ console.warn(e); } };
      bar.appendChild(t); bar.appendChild(b); h.appendChild(bar);
    }
    var f=document.createElement('iframe'); f.title='Landlord, caretaker and tenant portal'; f.allow='clipboard-write; microphone';
    var ld=document.createElement('div'); ld.className='rf-ld'; ld.innerHTML='<i></i><span>Opening '+(s.role==='caretaker'?'caretaker':s.role==='tenant'?'tenant':'landlord')+' portal\u2026</span>'; h.appendChild(ld);
    h.appendChild(f); document.body.appendChild(h);
    var shown=false; function reveal(){ if(shown) return; shown=true; requestAnimationFrame(function(){ requestAnimationFrame(function(){ h.classList.add('rf-ready'); }); }); setTimeout(function(){ try{ ld.remove(); }catch(x){} },900); }
    void h.offsetWidth; requestAnimationFrame(function(){ h.classList.add('rf-show'); });
    setTimeout(reveal,6000);
    f.addEventListener('load',function(){
      if(s.tenantFlow){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
      var w=f.contentWindow; if(!w||typeof w.enterApp!=='function'){ reveal(); return; }
      try{
        if(s.role) w.eval('session='+JSON.stringify(Object.assign({},s,{cloud:false}))+'; enterApp();');
        var out=w.signOut;
        w.signOut=function(){ out.apply(w,arguments); close(); if(preview){ enterApp(); } else { signOut(); } };
      }catch(e){ console.warn(e); }
      try{ var _mt=document.documentElement.getAttribute('data-theme'); if(_mt&&w&&w.applyTheme&&w.document.documentElement.getAttribute('data-theme')!==_mt) w.applyTheme(_mt,false); }catch(x){}
      /* tenant portal: wait until its inner screen and side column are built, so nothing pops in after the reveal */
      function rfTenReady(){ try{ for(var i=0;i<w.frames.length;i++){ var d=w.frames[i].document; if(d&&d.getElementById('ha-aside')&&d.fonts&&d.fonts.status!=='loading') return true; } }catch(x){} return false; }
      if(s.role==='tenant'){ var t0=Date.now(), iv=setInterval(function(){ if(rfTenReady()||Date.now()-t0>3500){ clearInterval(iv); setTimeout(reveal,80); } },60); }
      else setTimeout(reveal,120);
    });
    source().then(function(html){ f.srcdoc=html; }).catch(function(e){ console.warn(e); close(); alert('This browser cannot open the portal. Please update it.'); });
  }

  /* landlord, caretaker and tenant sign-ins go to the portal */
  var enter=window.enterApp;
  window.enterApp=function(){
    if(session&&ROLES[session.role]&&!session.viewAs){ document.getElementById('auth').style.display='none'; open(Object.assign({},session)); return; }
    return enter.apply(this,arguments);
  };
  /* the agency's "Landlord portal" and "Caretaker portal" buttons */
  window.rfViewAs=function(id,as,acct){
    if(!session||(session.role!=='agent'&&session.role!=='finance')) return;
    var l=DATA.landlords.filter(function(x){return x.id===id;})[0]; if(!l) return;
    if(as==='tenant'&&acct){ var tn=(l.tenants||[]).filter(function(x){return x.acct===acct;})[0]; if(!tn) return;
      open({role:'tenant',landlordId:id,name:tn.name,tenantName:tn.name,demo:true,demoAcct:acct,email:'',phone:'',agencyName:'',viewAs:true}); return; }
    var role=as==='caretaker'?'caretaker':'landlord';
    open({role:role,landlordId:id,name:role==='caretaker'?'Caretaker':l.name,email:'',phone:'',agencyName:'',viewAs:true});
  };
  /* the agency's "Switch to Tenant View": the same plot / unit / PIN screen a tenant sees from the shared link */
  window.rfTenantView=function(id){
    if(!session||(session.role!=='agent'&&session.role!=='finance')) return;
    var l=DATA.landlords.filter(function(x){return x.id===id;})[0]; if(!l) return;
    try{ history.replaceState(null,'',location.pathname+location.search+'#join-'+l.id); }catch(e){}
    open({role:'',landlordId:l.id,viewAs:true,tenantFlow:true,label:'Tenant view \u00b7 '+l.name+' (what your tenants see)',name:l.name,email:'',phone:'',agencyName:''});
  };
  /* the agency's "Tenant portal" button opens the same tenant portal a tenant sees */
  var oTpOpen=window.rfTpOpen;
  window.rfTpOpen=function(lid,acct){ if(session&&(session.role==='agent'||session.role==='finance')) window.rfViewAs(lid,'tenant',acct); else if(oTpOpen) oTpOpen(lid,acct); };
  /* get the portal source ready while the app is idle, so opening it is instant */
  addEventListener('load',function(){ var warm=function(){ try{ source().catch(function(){}); }catch(e){} }; if(window.requestIdleCallback) requestIdleCallback(warm,{timeout:2500}); else setTimeout(warm,1200); });
  /* keep the portal open after a refresh, and open caretaker invite links */
  addEventListener('load',function(){
    var s=get(KEY), me=get('rf_session');
    if(s&&s.role&&!me){ try{localStorage.removeItem(KEY);}catch(e){} s=null; }
    if(s&&s.role){
      if(s.viewAs){ session=me; enter(); } else { session=me; document.getElementById('auth').style.display='none'; }
      pull(); open(s);
    } else if(/^#join/.test(location.hash)) open({});
  });
})();
