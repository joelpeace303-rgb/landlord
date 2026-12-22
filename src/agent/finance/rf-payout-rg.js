/* Payout breakdown (landlord): the "Net payable to you" banner is replaced by the "Where your rent goes" panel from the Expenses page. */
(function(){
//#if app
  function rgHTML(l,collected,total,nItems,sec,nsec){
    if(nItems==null) nItems=l.expenses.length; sec=+sec||0; nsec=+nsec||0;
//#else
  function rgHTML(l,collected,total,nItems){
    if(nItems==null) nItems=l.expenses.length;
//#endif
    var ac=Math.round(collected*l.commissionRate), cc=Math.round(collected*l.caretakerRate), pay=collected-ac-cc-total, base=Math.max(collected,1);
    var rate=function(r){ return (r*100).toFixed((r*1000)%10?1:0)+'%'; }, P=function(v){ return Math.max(0,v)/base*100; }, pc=function(v){ return Math.round(P(v)); };
    var ic={c:'<path d="M4 11l8-6 8 6v9H4zM10 20v-5h4v5"/>',e:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',p:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>'};
//#if app
    var rl=(typeof session!=='undefined'&&session&&session.role)||'', ag=rl==='agent'||rl==='finance', PN=ag?'Landlord payout':'Your payout';
    ic.m='<circle cx="12" cy="12" r="8.5"/><path d="M14.500 9.500c-.5-.9-1.400-1.300-2.500-1.300-1.400 0-2.500.8-2.500 1.900 0 2.500 5 1.300 5 3.700 0 1.100-1.100 1.800-2.500 1.800-1.100 0-2.100-.5-2.600-1.400"/>';
//#endif
    var items=[
//#if app
      {n:rl==='agent'?'Your commission':'Agency commission',s:rate(l.commissionRate)+' of rent collected',v:ac,c:'#F0B45A',i:ic.m},
//#endif
      {n:'Caretaker',s:rate(l.caretakerRate)+' of rent collected',v:cc,c:'#C7A2FF',i:ic.c},
//#if app
      {n:'Security',s:nsec?nsec+' item'+(nsec===1?'':'s')+' logged':'Nothing logged',v:sec,c:'#6EA8FF',i:'<path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/><path d="M9.500 12l2 2 3.500-4"/>'},
      {n:'Other expenses',s:(nItems-nsec)+' item'+((nItems-nsec)===1?'':'s')+' logged',v:total-sec,c:'#FF8F7A',i:ic.e},
      {n:PN,s:ag?'What is left for the landlord':'What is left for you',v:pay,c:'#5ED3A8',i:ic.p,pay:1}];
    var dN=PN, dV=pay; if(rl==='agent'){ dN='Your commission'; dV=ac; }
//#else
      {n:'Other expenses',s:nItems+' item'+(nItems===1?'':'s')+' logged',v:total,c:'#FF8F7A',i:ic.e},
      {n:'Your payout',s:'What is left for you',v:pay,c:'#5ED3A8',i:ic.p,pay:1}];
//#endif
    var st=0, GAP=1.4;
    var segs=items.map(function(x,i){ var share=P(x.v), len=Math.max(share-GAP,0.01), o=st; st+=share;
      return '<circle class="rg-seg" data-i="'+i+'" cx="110" cy="110" r="84" pathLength="100" style="--c:'+x.c+';--len:'+len+';stroke-dasharray:'+len+' '+(100-len)+';stroke-dashoffset:'+(-(o+GAP/2))+';animation-delay:'+(i*120)+'ms" onmouseenter="rgSel(this,'+i+')" onmouseleave="rgOff(this)" ontouchstart="rgSel(this,'+i+')"/>'; }).join('');
//#if app
    return '<div class="panel rg" data-n="'+dN+'" data-v="'+money(dV)+'" data-p="'+pc(dV)+'% of '+money(collected)+'"><div class="panel-head">Where your rent goes</div><div class="rg-body">'
//#else
    return '<div class="panel rg" data-n="Your payout" data-v="'+money(pay)+'" data-p="'+pc(pay)+'% of '+money(collected)+'"><div class="panel-head">Where your rent goes</div><div class="rg-body">'
//#endif
      +'<div class="rg-donut2"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="84" fill="none" stroke="var(--line)" stroke-width="20" opacity=".35"/>'+segs+'</svg>'
//#if app
      +'<div class="rg-in"><small>'+dN+'</small><b>'+money(dV)+'</b><span>'+pc(dV)+'% of '+money(collected)+'</span></div></div>'
//#else
      +'<div class="rg-in"><small>Your payout</small><b>'+money(pay)+'</b><span>'+pc(pay)+'% of '+money(collected)+'</span></div></div>'
//#endif
      +'<div class="rg-list">'+items.map(function(x,i){ return '<div class="rg-card'+(x.pay?' pay':'')+'" data-i="'+i+'" style="--c:'+x.c+';animation-delay:'+(i*60)+'ms" onmouseenter="rgSel(this,'+i+')" onmouseleave="rgOff(this)">'
        +'<span class="rg-ic"><svg viewBox="0 0 24 24">'+x.i+'</svg></span><div class="rg-tx"><b>'+x.n+'</b><small>'+x.s+'</small></div>'
        +'<div class="rg-am"><b>'+(x.pay?'':'− ')+money(x.v)+'</b><small>'+pc(x.v)+'% of rent</small></div>'
        +'<div class="rg-bar"><i style="width:'+Math.min(100,P(x.v))+'%"></i></div></div>'; }).join('')+'</div></div></div>';
  }
  /* Builds "Where your rent goes" for the period chosen in the Payout picker and puts it in place of the old banner / previous panel. */
  window.rfRgSync=function(l){
    var main=document.getElementById('main'); if(!main) return;
    var f=window.rfBdFigs?rfBdFigs(l):null;
    var collected=f?f.coll:l.tenants.reduce(function(a,t){ return a+t.paid; },0);
    var total=f?f.ex:l.expenses.reduce(function(a,e){ return a+e.amount; },0), n=f?f.n:l.expenses.length;
//#if app
    var t=document.createElement('div'); t.innerHTML=rgHTML(l,collected,total,n,f?f.sec:0,f?f.nsec:0).trim(); var nrg=t.firstElementChild;
    var old=main.querySelector('.panel.rg')||main.querySelector('.net-hero'), r0=(typeof session!=='undefined'&&session&&session.role)||'';
    if(!old&&(r0==='agent'||r0==='finance')){ var pr=main.querySelector('.bd-pickrow'); if(pr) pr.insertAdjacentElement('afterend',nrg); old=null; if(!nrg.parentNode) return; } else { if(!old) return; old.replaceWith(nrg); }
    if(r0==='agent'||r0==='finance'){ var oc=main.querySelector('.rt-card'); if(oc) oc.remove(); [].forEach.call(main.querySelectorAll('.ag-earn'),function(x){ x.remove(); }); if(r0!=='agent') nrg.insertAdjacentHTML('afterend',window.rfRatesCard(l,false)+(window.rfAgEarn?window.rfAgEarn(l):'')); /* agent Earnings: only "Where your rent goes" */ }
//#else
    var t=document.createElement('div'); t.innerHTML=rgHTML(l,collected,total,n).trim(); var nrg=t.firstElementChild;
    var old=main.querySelector('.panel.rg')||main.querySelector('.net-hero'); if(!old) return;
    old.replaceWith(nrg);
//#endif
    [].slice.call(main.querySelectorAll('.panel.rg')).forEach(function(p){ if(p!==nrg) p.remove(); });
  };
  var o=window.renderBreakdownBody;
  window.renderBreakdownBody=function(id){
    var oldRg=document.querySelector('#main .panel.rg');
    var r=o.apply(this,arguments);
    try{
      [].forEach.call(document.querySelectorAll('#main .panel'),function(p){ var hd=p.querySelector('.panel-head'); if(hd&&/^This month/.test(hd.textContent.trim())&&p.querySelector('.bd-row.total')) p.classList.add('bd-card'); });
//#if portal
      if(session.role==='agent') return r;
//#endif
      [].forEach.call(document.querySelectorAll('#main .panel.bd-card'),function(p){ p.remove(); });   /* "This month" list removed for landlords */
//#if app
      var l=String(id)==='all'&&window.rfAllLandlord?window.rfAllLandlord():DATA.landlords.filter(function(x){ return String(x.id)===String(id); })[0];
//#else
      var l=DATA.landlords.filter(function(x){ return String(x.id)===String(id); })[0];
//#endif
      if(l) window.rfRgSync(l);
    }catch(e){ console.warn(e); }
    return r;
  };
})();
