/* Caretaker access: the landlord decides. "full" = units, deposits, move-outs, expenses. "expenses" = record expenses only. */
(function(){
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function myL(){ return (DATA.landlords||[]).filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }
  /* the link carries the landlord's choice; keep it on this device in case the property data has not arrived yet */
//#if app
  try{ var q=new URLSearchParams(location.search).get('acc'); if(q) localStorage.setItem('rf_ct_acc',q==='full'?'full':'exp'); }catch(e){}
//#else
  try{ var q=new URLSearchParams(location.search).get('acc'); if(q) localStorage.setItem('rf_ct_acc',q==='exp'?'exp':'full'); }catch(e){}
//#endif
  function access(){ if(role()!=='caretaker') return 'full'; var l=null; try{ l=myL(); }catch(e){} if(l&&l.ctAccess) return l.ctAccess; try{ return localStorage.getItem('rf_ct_acc')==='full'?'full':'expenses'; }catch(e){ return 'expenses'; } }
  function limited(){ return role()==='caretaker'&&access()==='expenses'; }
  window.rfCtAccess=access; window.rfCtLimited=limited;
//#if app
  window.rfCtAccessLink=function(){ try{ var l=myL(); return l&&l.ctAccess==='expenses'?'&acc=exp':''; }catch(e){ return ''; } };
//#else
  window.rfCtAccessLink=function(){ try{ var l=myL(); return l&&l.ctAccess==='full'?'&acc=full':''; }catch(e){ return ''; } };
//#endif
  var NO='Your landlord has set you up to record expenses only. Ask them if you need access to this.';
  function deny(){ if(window.sToast) sToast(NO); }
  /* 1. pages: a limited caretaker always lands on Expenses */
  ['renderUnits','renderDeposits'].forEach(function(n){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ if(limited()&&typeof renderCaretaker==='function') return renderCaretaker(); return o.apply(this,arguments); }; });
  /* 2. actions: nothing about units, deposits or move-outs works even if someone calls it directly */
  ['ctuOpen','ctuShare','ctuQR','dcOpen','dcLeaving','dcChange','dpLeave','dpLeaveGo','dpInspect','dpAddDamage','dpEvac','dpPaid','dpBegin','dpCancelLeave','dpStartLeave','dpRefundPaid','dpRecord','wzYN','wzCont','wzFinish','rfUnitReport'].forEach(function(n){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ if(limited()){ deny(); return; } return o.apply(this,arguments); }; });
  if(window.rfMoveFlow&&rfMoveFlow.open){ var oo=rfMoveFlow.open; rfMoveFlow.open=function(){ if(limited()){ deny(); return; } return oo.apply(this,arguments); }; }
  /* 3. menu: only Expenses is left */
//#if app
  function trim(){ if(!limited()) return; [].forEach.call(document.querySelectorAll('#navItems .nav-item'),function(i){ if(!/^\s*Expenses\s*$/.test(i.textContent)) i.remove(); }); }
//#else
  function trim(){ if(!limited()) return; [].forEach.call(document.querySelectorAll('#navItems .nav-item'),function(i){ if(!/^\s*(Expenses|Overview|Maintenance|Notices|Helpers|Tenants|Past tenants|Payout breakdown)\s*$/.test(i.textContent)) i.remove(); }); }
//#endif
  var nb=window.buildNav; if(typeof nb==='function') window.buildNav=function(){ var r=nb.apply(this,arguments); try{ trim(); }catch(e){} return r; };
  var nav=document.getElementById('navItems'); if(nav) new MutationObserver(function(){ trim(); }).observe(nav,{childList:true});
  /* 4. assistant: no move-out, deposit, tenant or unit answers for a limited caretaker */
  function blocked(raw){ return limited()&&/\b(unit|units|tenant|tenants|deposit|move.?out|leaving|inspect\w*|brief|rent|damage|refund|statement|sign.?off|vacant|analysis|analyse|history)\b/i.test(String(raw)); }
  var NOA={title:'Not available',text:'Your landlord has set you up to record expenses only, so I can help you record an expense. Ask them if you need access to units, deposits or move-outs.'};
  ['rfMoveBot','rfDailyBrief'].forEach(function(n){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(raw){ var r=o.apply(this,arguments); return (r&&limited())?NOA:r; }; });
  var sm=window.rfSmart; window.rfSmart=function(raw){ if(blocked(raw)) return NOA; return sm?sm.apply(this,arguments):null; };
  /* 5. Expenses page tells them why the rest is hidden */
  var rc=window.renderCaretaker; if(typeof rc==='function') window.renderCaretaker=function(){ var r=rc.apply(this,arguments); try{ if(limited()){ var tl=document.querySelector('#main .topline'); if(tl&&!document.querySelector('.xe-note')) tl.insertAdjacentHTML('afterend','<div class="xe-note">Your landlord has set you up to record expenses only.</div>'); } }catch(e){} return r; };
})();

