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
    var h=document.getElementById('rfPortalHost'); if(!h) return false;
    h.remove(); try{ localStorage.removeItem(KEY); localStorage.removeItem('rf_child_session'); }catch(e){}
    pull(); put('rf_data',DATA.landlords);
    try{ accounts=get('rf_accounts')||[]; applyTheme(localStorage.getItem('rf-theme')||'dark'); }catch(e){}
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
      var t=document.createElement('span'); t.textContent='Viewing '+(l.name||'landlord')+' \u00b7 '+s.role+' portal';
      var b=document.createElement('button'); b.type='button'; b.textContent='Back to agency';
      b.onclick=function(){ close(); try{ enterApp(); if(s.landlordId) renderLandlordDrilldown(s.landlordId); }catch(e){ console.warn(e); } };
      bar.appendChild(t); bar.appendChild(b); h.appendChild(bar);
    }
    var f=document.createElement('iframe'); f.title='Landlord, caretaker and tenant portal'; f.allow='clipboard-write; microphone';
    f.style.visibility='hidden'; h.appendChild(f); document.body.appendChild(h);
    f.addEventListener('load',function(){
      var w=f.contentWindow; if(!w||typeof w.enterApp!=='function') return;
      try{
        if(s.role) w.eval('session='+JSON.stringify(Object.assign({},s,{cloud:false}))+'; enterApp();');
        var out=w.signOut;
        w.signOut=function(){ out.apply(w,arguments); close(); if(preview){ enterApp(); } else { signOut(); } };
      }catch(e){ console.warn(e); }
      f.style.visibility='visible';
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
  window.rfViewAs=function(id,as){
    if(!session||session.role!=='agent') return;
    var l=DATA.landlords.filter(function(x){return x.id===id;})[0]; if(!l) return;
    var role=as==='caretaker'?'caretaker':'landlord';
    open({role:role,landlordId:id,name:role==='caretaker'?'Caretaker':l.name,email:'',phone:'',agencyName:'',viewAs:true});
  };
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
