/* Tooltips: never stay behind after you move, scroll, tap elsewhere or change tab */
(function(){
  const hide=()=>{ clearTimeout(window.__tipT); if(typeof ovTipHide==='function') ovTipHide(); };
  document.addEventListener('pointerdown',e=>{ window.__ptype=e.pointerType; if(!(e.target.closest&&e.target.closest('[data-tip]'))) hide(); },true);
  document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('.nav-item,.hamburger,.filter-chip,.mode-tab,.modal-close,.ov-tp-back,.ov-tp-tab')) hide(); },true);
  window.addEventListener('scroll',hide,true); window.addEventListener('resize',hide); window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',hide);
  const _t=window.ovTip;
  if(typeof _t==='function') window.ovTip=function(e,el){ _t(e,el); clearTimeout(window.__tipT); if(window.__ptype==='touch'||window.__ptype==='pen') window.__tipT=setTimeout(hide,2200); };
  function watch(){ const m=document.getElementById('main'); if(!m) return setTimeout(watch,300); new MutationObserver(hide).observe(m,{childList:true}); }
  watch();
})();
