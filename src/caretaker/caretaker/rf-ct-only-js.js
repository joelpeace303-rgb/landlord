(function(){
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var NOTE='<div class="xe-only"><svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/></svg><span>Expenses are recorded by the caretaker. You can review them here.</span></div>';
  /* caretaker page: Add an expense opens the New expenses pop-up */
  var oc=window.renderCaretaker;
  if(typeof oc==='function') window.renderCaretaker=function(){
    var r=oc.apply(this,arguments);
    try{ var b=document.getElementById('xeAddB'); if(b){ b.onclick=function(e){ e.preventDefault(); window.rfExpFormFor(session.landlordId); }; } }catch(e){}
    return r;
  };
  /* everyone else only reviews */
  var ol=window.renderLandlordExpenses;
  if(typeof ol==='function') window.renderLandlordExpenses=function(){
    var r=ol.apply(this,arguments);
    var add=function(){ try{ if(['caretaker','agent','finance'].indexOf(role())<0&&document.getElementById('xpAddBtn')){ var tl=document.querySelector('#main .page-fade .topline'); if(tl&&!document.querySelector('#main .xe-only')) tl.insertAdjacentHTML('afterend',NOTE); } }catch(e){} };
    add(); setTimeout(add,80); setTimeout(add,500);
    return r;
  };
  var oa=window.renderAgentExpensesAll;
  if(typeof oa==='function') window.renderAgentExpensesAll=function(){ var r=oa.apply(this,arguments); try{ var tl=document.querySelector('#main .page-fade .topline'); if(tl&&!document.querySelector('#main .xe-only')) tl.insertAdjacentHTML('afterend',NOTE); }catch(e){} return r; };
})();
