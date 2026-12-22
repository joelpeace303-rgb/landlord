(function(){
  var O={
    'expenses':'<path d="M3 7l6.5 6.5 4-4L21 17"/><path d="M15.5 17H21v-5.5"/>',
    'finance':'<rect x="3.5" y="12" width="4.5" height="8" rx="1.2" fill="currentColor" fill-opacity=".2"/><rect x="9.75" y="4" width="4.5" height="16" rx="1.2" fill="currentColor" fill-opacity=".2"/><rect x="16" y="8.5" width="4.5" height="11.5" rx="1.2" fill="currentColor" fill-opacity=".2"/><rect x="3.5" y="12" width="4.5" height="8" rx="1.2"/><rect x="9.75" y="4" width="4.5" height="16" rx="1.2"/><rect x="16" y="8.5" width="4.5" height="11.5" rx="1.2"/>',
    'past tenants':'<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c.6-3.4 3-5.4 6.2-5.4 1.2 0 2.200.3 3.100.8"/><path d="M15 17.500h6M18.500 14.500l3 3-3 3"/>',
    'tenants':'<circle cx="9" cy="8.500" r="3.400" fill="currentColor" fill-opacity=".18"/><circle cx="9" cy="8.500" r="3.400"/><path d="M2.800 20c.6-3.400 3-5.400 6.200-5.400s5.600 2 6.200 5.400"/><path d="M16.200 5.800a3.200 3.200 0 0 1 0 5.800M18.200 14.800c1.600.7 2.600 2.200 3 5.200"/>'
  };
  function apply(){
    var nav=document.getElementById('navItems'); if(!nav) return;
    [].forEach.call(nav.querySelectorAll('.nav-item'),function(el){
      var k=(el.textContent||'').trim().toLowerCase().replace(/\s+\d+$/,''), d=O[k], sv=el.querySelector('.nav-ic svg');
      if(d&&sv&&sv.getAttribute('data-ic')!==k){ sv.innerHTML=d; sv.setAttribute('data-ic',k); }
    });
  }
  function boot(){ var n=document.getElementById('navItems'); if(!n) return setTimeout(boot,300); apply(); new MutationObserver(apply).observe(n,{childList:true,subtree:true}); }
  boot();
})();
