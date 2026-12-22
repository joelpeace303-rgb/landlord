//#if app
window.ovpGo=function(label){ var n=[].filter.call(document.querySelectorAll('#navItems .nav-item'),function(i){ return i.textContent.trim()===label; })[0]; if(n) n.click(); };
//#else
window.ovpGo=function(label){ try{ if(typeof session!=='undefined'&&session&&session.role==='caretaker') label=({Tenants:'Deposits',Properties:'Units'})[label]||label; }catch(e){} var n=[].filter.call(document.querySelectorAll('#navItems .nav-item'),function(i){ return i.textContent.trim()===label; })[0]; if(n) n.click(); };
//#endif
window.ovpGoExpenses=function(){ ovpGo('Expenses'); };
/* Overview: the landlord's rent, properties and expenses as cards, under the status cards. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ try{ return money(n); }catch(e){ return 'KSh '+Math.round(n||0).toLocaleString(); } };
  var I={
    rent:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M2.5 10.5h19M7 15h3"/></svg>',
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    dep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 8V6a4 4 0 0 1 8 0v2M12 13v3"/></svg>',
//#if app
    com:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.500-3-1.500-1.700 0-3 .9-3 2.200 0 3 6 1.500 6 4.300 0 1.300-1.300 2-3 2-1.300 0-2.500-.600-3-1.600M12 6.500v1.500M12 16v1.500"/></svg>',
//#endif
    exp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>'
  };
  function sum(a,f){ return a.reduce(function(s,x){ return s+(+f(x)||0); },0); }
  function expCard(exps,etot,got,lastTot){
    var pc=got?Math.round(etot/got*100):0;
    return '<button type="button" class="ovp-c amb" onclick="ovpGoExpenses()" aria-label="Open expenses"><div class="ovp-k">'+I.exp+'Expenses<span style="margin-left:auto;font-size:20px;opacity:.7;line-height:1">\u203A</span></div><div class="ovp-v">'+K(etot)+'</div><div class="ovp-s">'+exps.length+' item'+(exps.length===1?'':'s')+' this month</div><div class="ovp-bar"><i style="width:'+Math.min(100,pc)+'%"></i></div><div class="ovp-row"><span>'+(etot||!lastTot?'Share of rent collected':'Last month')+'</span><b>'+(etot||!lastTot?pc+'%':K(lastTot))+'</b></div></button>';
//#if app
  }
  function comCard(scope,got){
    var earned=sum(scope,function(l){ return Math.round(sum(l.tenants||[],function(t){ return +t.paid||0; })*(+l.commissionRate||0)); });
    var pot=sum(scope,function(l){ return Math.round(sum(l.tenants||[],function(t){ return +t.rent||0; })*(+l.commissionRate||0)); });
    var avg=scope.length?sum(scope,function(l){ return (+l.commissionRate||0)*100; })/scope.length:0, pc=pot?Math.round(earned/pot*100):0;
    return '<button type="button" class="ovp-c cmn" onclick="ovpGo(\'Earnings\')" aria-label="Open earnings"><div class="ovp-k">'+I.com+'Commission<span style="margin-left:auto;font-size:20px;opacity:.7;line-height:1">\u203A</span></div><div class="ovp-v">'+K(earned)+'</div><div class="ovp-s">'+scope.length+' landlord'+(scope.length===1?'':'s')+' \u00b7 avg '+avg.toFixed(1).replace('.0','')+'% of rent</div><div class="ovp-bar"><i style="width:'+Math.min(100,pc)+'%"></i></div><div class="ovp-row"><span>'+(pot?'Of '+K(pot)+' if all rent is paid':'Set a rate on each landlord')+'</span><b>'+pc+'%</b></div></button>';
//#endif
  }
  function depCard(tenants){
    var held=tenants.filter(function(t){ return !t.pending; }), amt=function(t){ return +(t.deposit&&t.deposit.amount)||0; };
    var tot=sum(held,amt), withD=held.filter(function(t){ return amt(t)>0; }).length, n=held.length;
    var out=held.filter(function(t){ return t.moveOut&&t.moveOut.status!=='refunded'; }).length;
    var pc=n?Math.round(withD/n*100):0;
    return '<button type="button" class="ovp-c" onclick="ovpGo(\'Tenants\')" aria-label="Open tenants and deposits"><div class="ovp-k">'+I.dep+'Deposits<span style="margin-left:auto;font-size:20px;opacity:.7;line-height:1">\u203A</span></div><div class="ovp-v">'+K(tot)+'</div><div class="ovp-s">'+withD+' of '+n+' tenant'+(n===1?'':'s')+' with a deposit</div><div class="ovp-bar"><i style="width:'+pc+'%"></i></div><div class="ovp-row"><span>'+(out?'Tenants moving out':'Deposits recorded')+'</span><b>'+(out?out:pc+'%')+'</b></div></button>';
  }
  function build(scope){
    var multi=scope.length>1;
    var tenants=scope.reduce(function(a,l){ return a.concat(l.tenants||[]); },[]);
    var due=sum(tenants,function(t){return t.rent;}), got=sum(tenants,function(t){return t.paid;});
    var plots=scope.reduce(function(a,l){ return a.concat((l.plots||[]).map(function(p){ return {p:p,l:l}; })); },[]);
    var houses=sum(scope,function(l){return l.houses;}), occ=tenants.length;
    var exps=scope.reduce(function(a,l){ return a.concat((l.expenses||[]).map(function(e){ return {e:e,l:l}; })); },[]);
    var nowD=new Date(), ym=function(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+(x.getMonth()+1); };
    var curK=nowD.getFullYear()+'-'+(nowD.getMonth()+1), lastD=new Date(nowD.getFullYear(),nowD.getMonth()-1,1), lastK=lastD.getFullYear()+'-'+(lastD.getMonth()+1);
    var keyOf=function(x){ return (x.e.date&&ym(x.e.date))||curK; };
    var lastTot=sum(exps.filter(function(x){ return keyOf(x)===lastK; }),function(x){return x.e.amount;});
    exps=exps.filter(function(x){ return keyOf(x)===curK; });
    var etot=sum(exps,function(x){return x.e.amount;});
    var pct=due?Math.round(got/due*100):0, opct=houses?Math.round(occ/houses*100):0;
    var h='<section class="ovp" id="ovPortfolio">';
    h+='<div class="ovp-sum">'
      +expCard(exps,etot,got,lastTot)
//#if app
      +((typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance'))?comCard(scope,got):'')
//#endif
      +depCard(tenants)
      +'<button type="button" class="ovp-c slt" onclick="ovpGo(\'Properties\')" aria-label="Open properties"><div class="ovp-k">'+I.home+'Properties<span style="margin-left:auto;font-size:20px;opacity:.7;line-height:1">\u203A</span></div><div class="ovp-v">'+plots.length+'<small>plot'+(plots.length===1?'':'s')+'</small></div><div class="ovp-s">'+houses+' houses · '+occ+' occupied · '+Math.max(0,houses-occ)+' vacant</div><div class="ovp-bar"><i style="width:'+opct+'%"></i></div><div class="ovp-row"><span>Occupancy</span><b>'+opct+'%</b></div></button>'
      +'</div>';
    h+='</section>';


    return h;
  }
  function inject(scope){
    try{
      var main=document.getElementById('main'); if(!main) return;
      var old=document.getElementById('ovPortfolio'); if(old) old.remove();
      var anchor=main.querySelector('.ov-gcards'); if(!anchor||!scope||!scope.length) return;
      anchor.insertAdjacentHTML('afterend',build(scope));
    }catch(e){ if(window.console) console.warn('overview cards',e); }
  }
  function wrap(name,scopeOf){
    var o=window[name]; if(typeof o!=='function'||o.__ovp) return;
    var w=function(){ var r=o.apply(this,arguments); inject(scopeOf.apply(null,arguments)); return r; };
    w.__ovp=1; window[name]=w;
  }
  function boot(){
    var all=function(){ return (typeof DATA!=='undefined'&&DATA.landlords)||[]; };
    wrap('renderLandlordOverview',function(id){ var a=all().filter(function(l){ return String(l.id)===String(id); }); return a.length?a:all().slice(0,1); });
    wrap('renderAgentOverview',function(){ return all(); });
    wrap('drawOverview',function(){ return all(); });
  }
//#if app
  boot();
//#else
  window.__ovpInject=inject; boot();
//#endif
  /* Safety net: other scripts redraw the Overview on their own timing, so re-add the cards whenever they go missing. */
  var pend=0;
  function ensure(){
    pend=0;
    try{
      var main=document.getElementById('main'); if(!main||document.getElementById('ovPortfolio')) return;
      if(!main.querySelector('.ov-gcards')||typeof DATA==='undefined'||!DATA.landlords) return;
      var all=DATA.landlords, sc=all;
//#if app
      if(typeof session!=='undefined'&&session&&session.role==='landlord'){ var m=all.filter(function(l){ return String(l.id)===String(session.landlordId); }); sc=m.length?m:all.slice(0,1); }
//#else
      if(typeof session!=='undefined'&&session&&(session.role==='landlord'||session.role==='caretaker')){ var m=all.filter(function(l){ return String(l.id)===String(session.landlordId); }); sc=m.length?m:all.slice(0,1); }
//#endif
      inject(sc);
    }catch(e){}
  }
  function watch(){
    var main=document.getElementById('main'); if(!main){ setTimeout(watch,400); return; }
    new MutationObserver(function(){ if(!pend){ pend=1; requestAnimationFrame(ensure); } }).observe(main,{childList:true,subtree:true});
    ensure();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',watch); else watch();
})();
