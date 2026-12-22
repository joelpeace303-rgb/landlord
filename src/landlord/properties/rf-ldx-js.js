(function(){
  var E=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  var COLORS=['#2E6B62','#B5834A','#5B7FD6','#A05BC4','#D9822B','#C0516F','#3F8F6B','#4F7CAC'];
  var SV=function(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'; };
  var I={
    plot:SV('<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>'),
    house:SV('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>'),
    pin:SV('<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    users:SV('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-5.5 6.5-5.5s6.500 1.900 6.500 5.500"/><path d="M16 4.500a3.500 3.500 0 0 1 0 7M18.500 14.800c1.900.7 3 2.300 3 5.200"/>'),
    cash:SV('<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="2.500"/>'),
    coin:SV('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v9M9.500 10c0-1.100 1.100-1.800 2.500-1.800s2.500.7 2.500 1.800-1.100 1.600-2.500 1.900-2.500.8-2.500 1.900 1.100 1.800 2.500 1.800 2.500-.7 2.500-1.800"/>'),
    portal:SV('<rect x="3" y="4" width="18" height="14" rx="3"/><path d="M8 21h8M12 18v3"/>'),
    wrench:SV('<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5l-2.500 2.500-2.500-.500-.500-2.500z"/>'),
    key:SV('<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M15 12v2"/>'),
    doc:SV('<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.500 12h5M9.500 15.500h5"/>')
  };
  var money=function(n){ return (window.money?window.money(n):'KSh '+Math.round(+n||0).toLocaleString('en-US')); };
  var ini=function(n){ try{ return initials(n); }catch(e){ return String(n||'?').slice(0,2).toUpperCase(); } };

  /* ---------- the agent steps into a landlord's portal, and back ---------- */
  function restoreLS(){ try{ if(window.__rfAgentLS!=null) localStorage.setItem('rf_session',window.__rfAgentLS); }catch(e){} }
  function bar(l,as){
    var b=document.getElementById('rfViewAsBar'); if(b) b.remove();
    b=document.createElement('div'); b.id='rfViewAsBar';
    b.innerHTML='<span>Viewing <b>'+E(l.name)+'</b>\u2019s '+(as==='caretaker'?'caretaker':'landlord')+' portal</span><button type="button" onclick="rfViewBack()">Back to agent portal</button>';
    document.body.appendChild(b);
  }
  window.rfViewAs=function(id,as){ as=as==='caretaker'?'caretaker':'landlord';
    var l=(DATA.landlords||[]).filter(function(x){ return x.id===id; })[0]; if(!l) return;
    if(!window.__rfAgentSess){ if(!session||session.role!=='agent') return; window.__rfAgentSess=session; try{ window.__rfAgentLS=localStorage.getItem('rf_session'); }catch(e){} }
    session=Object.assign({},window.__rfAgentSess,{role:as,landlordId:id,name:as==='caretaker'?'Caretaker':l.name,viewAs:true});
    try{ enterApp(); }catch(e){ console.warn(e); }
    [0,300,900,1800].forEach(function(t){ setTimeout(restoreLS,t); });
    try{ var wr=document.getElementById('whoRole'); if(wr) wr.textContent=(as==='caretaker'?'Caretaker':'Landlord')+' \u00b7 preview'; }catch(e){}
    bar(l,as); try{ window.scrollTo(0,0); }catch(e){}
  };
  window.rfViewBack=function(){
    var base=window.__rfAgentSess; if(!base) return;
    var id=session&&session.landlordId;
    session=base; window.__rfAgentSess=null; restoreLS();
    var b=document.getElementById('rfViewAsBar'); if(b) b.remove();
    try{ enterApp(); }catch(e){ console.warn(e); }
    [0,300,900,1800].forEach(function(t){ setTimeout(restoreLS,t); });
    setTimeout(function(){ try{ if(id&&window.renderLandlordDrilldown) renderLandlordDrilldown(id); }catch(e){} },80);
  };
  window.rfTpOpenAcct=function(acct){
    var L=null; (DATA.landlords||[]).forEach(function(x){ (x.tenants||[]).forEach(function(t){ if(t.acct===acct) L=x; }); });
    if(L&&window.rfTpOpen) window.rfTpOpen(L.id,acct); else if(window.sToast) sToast('Tenant portal is not available yet.');
  };

  /* ---------- landlord page: header + stat cards ---------- */
  function stats(l){
    var t=l.tenants||[], c=t.reduce(function(a,x){ return a+(+x.paid||0); },0), d=t.reduce(function(a,x){ return a+(+x.rent||0); },0), oc={paid:0,partial:0,overdue:0};
    try{ oc=ovCounts(t); }catch(e){}
    return {col:c,due:d,pct:d?Math.round(c/d*100):0,oc:oc,n:t.length};
  }
  function polish(id){
    var l=(DATA.landlords||[]).filter(function(x){ return x.id===id; })[0], main=document.getElementById('main'); if(!l||!main) return;
    var tl=main.querySelector('.topline.ld-head'); if(!tl||tl.classList.contains('ldx')) return;
    var idx=Math.max(0,DATA.landlords.indexOf(l)), col=COLORS[idx%COLORS.length];
    var back=tl.querySelector('.ld-back'), btns=[].slice.call(tl.querySelectorAll('button')).filter(function(b){ return b!==back; });
    var counties=[]; (l.plots||[]).forEach(function(p){ if(p.county&&counties.indexOf(p.county)<0) counties.push(p.county); });
    var np=(l.plots||[]).length, loc=counties.length?counties.join(' \u00b7 '):'';
    tl.classList.add('ldx'); tl.innerHTML='';
    if(back) tl.appendChild(back);
    var row=document.createElement('div'); row.className='ldx-row';
    row.innerHTML='<div class="ldx-av" style="--c:'+col+'">'+E(ini(l.name))+'</div><div class="ldx-id"><h1>'+E(l.name)+'</h1><div class="ldx-chips">'
      +'<span class="ldx-chip">'+I.plot+np+' plot'+(np===1?'':'s')+'</span><span class="ldx-chip">'+I.house+(l.houses||0)+' houses</span>'+(loc?'<span class="ldx-chip">'+I.pin+E(loc)+'</span>':'')+'</div></div><div class="ldx-actions"></div>';
    tl.appendChild(row);
    var act=row.querySelector('.ldx-actions');
    var pr=document.createElement('button'); pr.type='button'; pr.className='ldx-btn pri'; pr.innerHTML=I.portal+'Landlord portal'; pr.onclick=function(){ rfViewAs(id); }; act.appendChild(pr);
    var cp=document.createElement('button'); cp.type='button'; cp.className='ldx-btn'; cp.innerHTML=I.wrench+'Caretaker portal'; cp.onclick=function(){ rfViewAs(id,'caretaker'); }; act.appendChild(cp);
    function adopt(b){ if(!b||b.classList.contains('ldx-btn')) return; b.classList.add('ldx-btn'); var t=(b.textContent||'').trim();
      if(/login/i.test(t)&&!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin',I.key); else if(/report/i.test(t)&&!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin',I.doc); act.appendChild(b); }
    btns.forEach(adopt);
    try{ new MutationObserver(function(ms){ ms.forEach(function(m){ [].forEach.call(m.addedNodes,function(n){ if(n.nodeType===1&&n.tagName==='BUTTON'&&n!==back) adopt(n); }); }); }).observe(tl,{childList:true}); }catch(e){}
    /* stat cards */
    var old=main.querySelector('.stat-row'); if(!old) return;
    var s=stats(l), vac=Math.max(0,(+l.houses||0)-s.n), rate=+l.commissionRate||0, earn=Math.round(s.col*rate), rp=(rate*100).toFixed((rate*1000)%10?1:0);
    var card=function(k,ic,lab,val,sub,extra,cls){ return '<div class="ldx-st'+(cls?' '+cls:'')+'" style="--k:'+k+'"><div class="ldx-st-h"><span class="ldx-ic">'+ic+'</span>'+lab+'</div>'+val+'<div class="ldx-s">'+sub+'</div>'+(extra||'')+'</div>'; };
    var issues=s.oc.overdue?(s.oc.overdue+' overdue'):(s.n?'All up to date':'No tenants yet');
    var html='<div class="ldx-stats">'
      +card('#2E6B62',I.plot,'Plots','<div class="ldx-v count-up" data-fmt="int" data-target="'+np+'">0</div>',E(loc||'No county set'))
      +card('#B5834A',I.house,'Houses','<div class="ldx-v count-up" data-fmt="int" data-target="'+(l.houses||0)+'">0</div>',s.n+' let \u00b7 '+vac+' vacant')
      +card('#5B7FD6',I.users,'Tenants','<div class="ldx-v count-up" data-fmt="int" data-target="'+s.n+'">0</div>',issues)
      +card('#2E9E7E',I.cash,'Collected','<div class="ldx-v teal count-up" data-target="'+s.col+'">'+money(0)+'</div>',s.pct+'% of '+money(s.due),'<div class="ldx-bar"><i style="width:'+s.pct+'%"></i></div>')
      +card('#E0A04A',I.coin,'Your earnings','<div class="ldx-v teal count-up" data-target="'+earn+'">'+money(0)+'</div>',rp+'% commission',null,'acc')
      +'</div>';
    old.outerHTML=html;
    try{ runCountUps(main.querySelector('.ldx-stats')); }catch(e){}
  }
  var oLD=window.renderLandlordDrilldown;
  if(typeof oLD==='function') window.renderLandlordDrilldown=function(id){
    var r=oLD.apply(this,arguments);
    try{ if(session&&session.role==='agent') polish(id); }catch(e){ console.warn(e); }
    return r;
  };

  /* ---------- tenant pop-up: open the tenant's portal ---------- */
  var oST=window.showTenantHistory;
  if(typeof oST==='function') window.showTenantHistory=function(acct){
    var r=oST.apply(this,arguments);
    try{
      if(session&&(session.role==='agent'||session.role==='finance')){
        var card=document.getElementById('tenantModalCard'), hero=card&&card.querySelector('.tm-hero');
        if(hero&&!card.querySelector('.tm-open-portal')) hero.insertAdjacentHTML('afterend','<button type="button" class="ldx-btn pri tm-open-portal" style="background:linear-gradient(135deg,var(--teal),color-mix(in srgb,var(--teal) 72%,#000));color:#fff;border-color:transparent" onclick="rfTpOpenAcct(\''+E(acct)+'\')">'+I.portal+'Open tenant portal</button>');
      }
    }catch(e){ console.warn(e); }
    return r;
  };
})();
