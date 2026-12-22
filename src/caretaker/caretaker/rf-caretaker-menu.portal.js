/* Caretaker sidebar: same menu as the landlord's (Units, Tenants, Past tenants, Payout breakdown, Expenses, Deposits).
   Tenants, Past tenants and Payout breakdown are always shown to the caretaker. Payout breakdown is read-only for them. */
(function(){
  var ITEM='<div class="nav-item" data-tenants="1" data-ctmenu="1" onclick="renderLandlordTenants()"><span class="dot"></span>Tenants</div>';
  var PAY='<div class="nav-item" data-ctpay="1" onclick="rfCtBreakdown(this)"><span class="dot"></span>Payout breakdown</div>';
  function build(){
    try{
      if(typeof session==='undefined'||!session||session.role!=='caretaker') return;
      if((window.__ctAdds||0)>12) return; /* safety: never fight another script over the menu */
      var n=document.getElementById('navItems'); if(!n) return;
      var items=[].slice.call(n.querySelectorAll('.nav-item'));
      if(!n.querySelector('[data-tenants]')){
        var units=items.filter(function(i){ return /^\s*Units/i.test(i.textContent); })[0];
        window.__ctAdds=(window.__ctAdds||0)+1; if(units) units.insertAdjacentHTML('afterend',ITEM); else n.insertAdjacentHTML('afterbegin',ITEM);
      }
      if(!n.querySelector('[data-ctpay]')){
        window.__ctAdds=(window.__ctAdds||0)+1;
        var ex=[].slice.call(n.querySelectorAll('.nav-item')).filter(function(i){ return /^\s*Expenses/i.test(i.textContent); })[0];
        if(ex) ex.insertAdjacentHTML('beforebegin',PAY); else n.insertAdjacentHTML('beforeend',PAY);
      }
    }catch(e){}
  }
  /* ---- Payout breakdown page for the caretaker (read-only: shows what the caretaker earns and where the rent goes) ---- */
  function E(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function myL(){ return (DATA.landlords||[]).filter(function(l){ return String(l.id)===String(session.landlordId); })[0]||(DATA.landlords||[])[0]; }
  function inMonth(e){ if(!e||!e.date) return true; var d=new Date(e.date), n=new Date(); return isNaN(d)||(d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth()); }
  window.rfCtBreakdown=function(el){
    try{ setActiveNav(el||document.querySelector('#navItems [data-ctpay]')); }catch(e){}
    var l=myL(), main=document.getElementById('main'); if(!l||!main) return;
    window.__rfPropsOn=false;
    var collected=(l.tenants||[]).reduce(function(a,t){ return a+(+t.paid||0); },0);
    var ac=Math.round(collected*(+l.commissionRate||0)), cc=Math.round(collected*(+l.caretakerRate||0));
    var exps=(l.expenses||[]).filter(inMonth), total=exps.reduce(function(a,e){ return a+(+e.amount||0); },0);
    var net=collected-ac-cc-total, base=Math.max(collected,1);
    var rate=function(r){ r=+r||0; return (r*100).toFixed((r*1000)%10?1:0)+'%'; };
    var P=function(v){ return Math.max(0,v)/base*100; }, pc=function(v){ return Math.round(P(v)); };
    var ic={c:'<path d="M4 11l8-6 8 6v9H4zM10 20v-5h4v5"/>',e:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',p:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>'};
    var items=[{n:'Landlord\u2019s payout',s:'What is left for the landlord',v:net,c:'#5ED3A8',i:ic.p}];
    if(ac>0) items.push({n:'Agent',s:rate(l.commissionRate)+' of rent collected',v:ac,c:'#7FB2FF',i:ic.c});
    items.push({n:'Other expenses',s:exps.length+' item'+(exps.length===1?'':'s')+' logged',v:total,c:'#FF8F7A',i:ic.e});
    items.push({n:'Your commission',s:rate(l.caretakerRate)+' of rent collected',v:cc,c:'#C7A2FF',i:ic.c,pay:1});
    var st=0, GAP=1.4;
    var segs=items.map(function(x,i){ var share=P(x.v), len=Math.max(share-GAP,0.01), o=st; st+=share;
      return '<circle class="rg-seg" data-i="'+i+'" cx="110" cy="110" r="84" pathLength="100" style="--c:'+x.c+';--len:'+len+';stroke-dasharray:'+len+' '+(100-len)+';stroke-dashoffset:'+(-(o+GAP/2))+';animation-delay:'+(i*120)+'ms" onmouseenter="rgSel(this,'+i+')" onmouseleave="rgOff(this)" ontouchstart="rgSel(this,'+i+')"/>'; }).join('');
    var rg='<div class="panel rg" data-n="Your commission" data-v="'+money(cc)+'" data-p="'+pc(cc)+'% of '+money(collected)+'"><div class="panel-head">Where the rent goes</div><div class="rg-body">'
      +'<div class="rg-donut2"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="84" fill="none" stroke="var(--line)" stroke-width="20" opacity=".35"/>'+segs+'</svg>'
      +'<div class="rg-in"><small>Your commission</small><b>'+money(cc)+'</b><span>'+pc(cc)+'% of '+money(collected)+'</span></div></div>'
      +'<div class="rg-list">'+items.map(function(x,i){ return '<div class="rg-card'+(x.pay?' pay':'')+'" data-i="'+i+'" style="--c:'+x.c+';animation-delay:'+(i*60)+'ms" onmouseenter="rgSel(this,'+i+')" onmouseleave="rgOff(this)">'
        +'<span class="rg-ic"><svg viewBox="0 0 24 24">'+x.i+'</svg></span><div class="rg-tx"><b>'+x.n+'</b><small>'+x.s+'</small></div>'
        +'<div class="rg-am"><b>'+(x.pay||x.n.indexOf('Landlord')===0?'':'\u2212 ')+money(x.v)+'</b><small>'+pc(x.v)+'% of rent</small></div>'
        +'<div class="rg-bar"><i style="width:'+Math.min(100,P(x.v))+'%"></i></div></div>'; }).join('')+'</div></div></div>';
    var byCat={}, order=[]; exps.forEach(function(e){ var k=e.label||'Other'; if(!(k in byCat)){ byCat[k]=0; order.push(k); } byCat[k]+=(+e.amount||0); });
    var cat=function(k){ try{ return categoryColor(k); }catch(e){ return '#FF8F7A'; } };
    var row=function(dot,label,val,cls,col){ return '<div class="ctb-row'+(cls?' '+cls:'')+'"><span><i class="ctb-dot" style="background:'+dot+'"></i>'+label+'</span><b'+(col?' style="color:'+col+'"':'')+'>'+val+'</b></div>'; };
    var rows=row('var(--teal)','Total collected',money(collected),'','var(--teal-ink)')
      +row('#C7A2FF','Your commission ('+rate(l.caretakerRate)+')',money(cc))
      +(ac>0?row('#7FB2FF','Agent commission ('+rate(l.commissionRate)+')','\u2212 '+money(ac)):'')
      +order.map(function(k){ return row(cat(k),E(k),'\u2212 '+money(byCat[k]),'',cat(k)); }).join('')
      +row('var(--ink)','Left for the landlord',money(net),'total');
    var mo=new Date().toLocaleString('en',{month:'long',year:'numeric'});
    main.innerHTML='<div class="page-fade"><div class="topline"><div><h1>Payout breakdown</h1><div class="ov-sub">'+E(mo)+' \u00b7 what you earn and where the rent goes</div></div></div>'
      +rg+'<div class="panel"><div class="panel-head">This month, '+E(l.name||'')+'</div><div class="ctb-list">'+rows+'</div></div>'
      +'<p class="ctb-note">Rates are set by the landlord. This page is for viewing only.</p></div>';
  };
  var o=window.buildNav;
  if(typeof o==='function') window.buildNav=function(){ var r=o.apply(this,arguments); build(); return r; };
  (function arm(){ var n=document.getElementById('navItems'); if(!n) return setTimeout(arm,300); new MutationObserver(build).observe(n,{childList:true}); build(); })();
  try{ if(typeof session!=='undefined'&&session&&session.role==='caretaker') window.buildNav(); }catch(e){}
})();
