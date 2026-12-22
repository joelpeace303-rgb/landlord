/* Payout breakdown (landlord): the "Net payable to you" banner is replaced by the "Where your rent goes" panel from the Expenses page. */
(function(){
  function rgHTML(l,collected,total,nItems){
    if(nItems==null) nItems=l.expenses.length;
    var ac=Math.round(collected*l.commissionRate), cc=Math.round(collected*l.caretakerRate), pay=collected-ac-cc-total, base=Math.max(collected,1);
    var rate=function(r){ return (r*100).toFixed((r*1000)%10?1:0)+'%'; }, P=function(v){ return Math.max(0,v)/base*100; }, pc=function(v){ return Math.round(P(v)); };
    var ic={c:'<path d="M4 11l8-6 8 6v9H4zM10 20v-5h4v5"/>',e:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',p:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>'};
    var items=[
      {n:'Caretaker',s:rate(l.caretakerRate)+' of rent collected',v:cc,c:'#C7A2FF',i:ic.c},
      {n:'Other expenses',s:nItems+' item'+(nItems===1?'':'s')+' logged',v:total,c:'#FF8F7A',i:ic.e},
      {n:'Your payout',s:'What is left for you',v:pay,c:'#5ED3A8',i:ic.p,pay:1}];
    var st=0, GAP=1.4;
    var segs=items.map(function(x,i){ var share=P(x.v), len=Math.max(share-GAP,0.01), o=st; st+=share;
      return '<circle class="rg-seg" data-i="'+i+'" cx="110" cy="110" r="84" pathLength="100" style="--c:'+x.c+';--len:'+len+';stroke-dasharray:'+len+' '+(100-len)+';stroke-dashoffset:'+(-(o+GAP/2))+';animation-delay:'+(i*120)+'ms" onmouseenter="rgSel(this,'+i+')" onmouseleave="rgOff(this)" ontouchstart="rgSel(this,'+i+')"/>'; }).join('');
    return '<div class="panel rg" data-n="Your payout" data-v="'+money(pay)+'" data-p="'+pc(pay)+'% of '+money(collected)+'"><div class="panel-head">Where your rent goes</div><div class="rg-body">'
      +'<div class="rg-donut2"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="84" fill="none" stroke="var(--line)" stroke-width="20" opacity=".35"/>'+segs+'</svg>'
      +'<div class="rg-in"><small>Your payout</small><b>'+money(pay)+'</b><span>'+pc(pay)+'% of '+money(collected)+'</span></div></div>'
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
    var t=document.createElement('div'); t.innerHTML=rgHTML(l,collected,total,n).trim(); var nrg=t.firstElementChild;
    var old=main.querySelector('.panel.rg')||main.querySelector('.net-hero'); if(!old) return;
    old.replaceWith(nrg);
    [].slice.call(main.querySelectorAll('.panel.rg')).forEach(function(p){ if(p!==nrg) p.remove(); });
  };
  var o=window.renderBreakdownBody;
  window.renderBreakdownBody=function(id){
    var oldRg=document.querySelector('#main .panel.rg');
    var r=o.apply(this,arguments);
    try{
      [].forEach.call(document.querySelectorAll('#main .panel'),function(p){ var hd=p.querySelector('.panel-head'); if(hd&&/^This month/.test(hd.textContent.trim())&&p.querySelector('.bd-row.total')) p.classList.add('bd-card'); });
      if(session.role==='agent') return r;
      [].forEach.call(document.querySelectorAll('#main .panel.bd-card'),function(p){ p.remove(); });   /* "This month" list removed for landlords */
      var l=DATA.landlords.filter(function(x){ return String(x.id)===String(id); })[0];
      if(l) window.rfRgSync(l);
    }catch(e){ console.warn(e); }
    return r;
  };
})();
