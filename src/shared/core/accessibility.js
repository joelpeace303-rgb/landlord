/* Accessibility layer: keyboard access + labels for the clickable divs */
(function(){
  const SEL='.theme-switch,.hamburger,.nav-item,.list-row,.filter-chip,.exp-quick-chip,.exp-remove,.modal-close,tbody tr,.row-name-link,.auth-switch a';
  let queued=false;
  function enhance(){
    queued=false;
    document.querySelectorAll(SEL).forEach(el=>{
      if(el.dataset.kb) return;
      el.dataset.kb='1';
      if(el.tagName==='BUTTON') return;
      el.tabIndex=0;
      if(el.tagName!=='TR' && !el.getAttribute('role')) el.setAttribute('role','button');
      if(el.classList.contains('theme-switch')){
        el.setAttribute('role','switch'); el.setAttribute('aria-label','Dark mode');
        el.setAttribute('aria-checked', document.documentElement.getAttribute('data-theme')==='dark' ? 'true':'false');
      }
      if(el.classList.contains('hamburger')) el.setAttribute('aria-label','Open menu');
      if(el.classList.contains('modal-close')) el.setAttribute('aria-label','Close');
      if(el.classList.contains('exp-remove')) el.setAttribute('aria-label','Remove');
    });
  }
  function schedule(){ if(!queued){ queued=true; requestAnimationFrame(enhance); } }
  new MutationObserver(ms=>{ for(const m of ms){ for(const n of m.addedNodes){ if(n.nodeType===1){ schedule(); return; } } } }).observe(document.body,{childList:true,subtree:true});
  enhance();
  document.addEventListener('keydown',e=>{
    const t=e.target;
    if((e.key==='Enter'||e.key===' ') && t && t.dataset && t.dataset.kb && t.tagName!=='BUTTON'){
      e.preventDefault(); t.click();
    } else if(e.key==='Escape'){
      const m=document.getElementById('tenantModal');
      if(m && m.classList.contains('show') && typeof closeTenantModal==='function') closeTenantModal();
      else if(typeof closeSidebar==='function') closeSidebar();
    }
  });
})();
