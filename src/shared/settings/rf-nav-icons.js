/* Sidebar: give every menu item an icon */
(function(){
  const P={
    'overview':'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    'landlords':'<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>',
    'collections':'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
    'earnings':'<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    'expenses':'<path d="M6.5 3h11a1 1 0 0 1 1 1v16.5l-2.5-1.6-2 1.6-2-1.6-2 1.6-2-1.6-2.5 1.6V4a1 1 0 0 1 1-1z" fill="currentColor" fill-opacity=".18"/><path d="M9 8h6M9 11.5h6M9 15h3"/>',
    'finance':'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 21h18"/>',
    'risk analysis':'<path d="M12 3l8 3v6c0 4.500-3.200 8-8 9-4.800-1-8-4.500-8-9V6z"/><path d="M12 8v4.500M12 15.500v.01"/>',
    'settings':'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.200"/><circle cx="8" cy="17" r="2.200"/>',
    'money':'<rect x="3" y="7" width="18" height="11" rx="2.5"/><circle cx="12" cy="12.500" r="2.600"/><path d="M6.500 10h.01M17.500 15h.01"/>',
    'tenants':'<circle cx="9" cy="8.500" r="3.200" fill="currentColor" fill-opacity=".18"/><circle cx="9" cy="8.500" r="3.200"/><path d="M3.500 19c.6-3 2.800-4.700 5.500-4.700s4.900 1.700 5.500 4.700"/><path d="M16 6.200a3 3 0 0 1 0 5.600M17.500 14.600c1.600.6 2.700 2 3 4.400"/>',
    'properties':'<path d="M4 21V8l8-5 8 5v13" fill="currentColor" fill-opacity=".18"/><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-5h6v5"/><path d="M9.500 11h.01M14.500 11h.01"/>',
    'my rent':'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
    'payments':'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/>',
    'messages':'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.500h8M8 12.500h5"/>',
    'units':'<path d="M5 21V5.5A1.5 1.5 0 0 1 6.5 4h7A1.5 1.5 0 0 1 15 5.5V21" fill="currentColor" fill-opacity=".18"/><path d="M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21"/><path d="M3 21h18"/><path d="M8.5 8h3M8.5 11.5h3M8.5 15h3"/><path d="M17.5 14v.01M17.5 17.5v.01"/>',
    'deposits':'<rect x="3.5" y="4.5" width="17" height="14" rx="3" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="11.5" r="3.2"/><path d="M12 9.6v1.9l1.2.8"/><path d="M7 18.5v2M17 18.5v2"/><path d="M18 8.2v.01"/>',
    'move-outs':'<path d="M14 4h5v16h-5"/><path d="M4 12h10"/><path d="M10 8l4 4-4 4"/>',
    'workers':'<path d="M5 14.500a7 7 0 0 1 14 0"/><path d="M3.500 14.500h17"/><path d="M12 6.500V4M9.500 8.200V6M14.500 8.200V6"/><circle cx="12" cy="18.500" r="0"/><path d="M6.500 21c.5-2.500 2.600-4 5.500-4s5 1.500 5.500 4"/>',
    'tenant sign-ups':'<circle cx="9.500" cy="8" r="3.500"/><path d="M3 20c.5-3.500 3-5.500 6.500-5.500 1.300 0 2.400.3 3.400.8"/><path d="M18 14v6M15 17h6"/>',
    'salaries':'<rect x="3" y="6" width="18" height="12" rx="2.500" fill="currentColor" fill-opacity=".16"/><rect x="3" y="6" width="18" height="12" rx="2.500"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 9.500v.01M17.500 14.500v.01"/>',
    'payout breakdown':'<path d="M12 3v9h9"/><path d="M20.500 15A9 9 0 1 1 9 3.500"/>'
  };
  function decorate(root){
    root.querySelectorAll('.nav-item').forEach(el=>{
      if(el.querySelector('.nav-ic')) return;
      const label=el.textContent.trim(), key=label.toLowerCase(), d=el.querySelector('.dot');
      const ic=document.createElement('span'); ic.className='nav-ic';
      ic.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(P[key]||'<circle cx="12" cy="12" r="3"/>')+'</svg>';
      if(d) d.replaceWith(ic); else el.prepend(ic);
    });
  }
  function boot(){ const n=document.getElementById('navItems'); if(!n) return setTimeout(boot,300); decorate(n); new MutationObserver(()=>decorate(n)).observe(n,{childList:true,subtree:true}); }
  boot();
})();
