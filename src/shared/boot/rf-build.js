/* Build stamp. When it changes, stale copies kept by the browser from older versions are cleared once
   (cached data and old caches). Cloud data is reloaded from Supabase after sign-in, so nothing is lost. Bump it on big releases. */
(function(){
  window.RF_BUILD='2026-12-28-b';
  try{
    if(localStorage.getItem('rf_build')!==window.RF_BUILD){
      ['rf_data','rf_settings','rf_portal','rf_host_open','rf_host_rates','rf_child_session'].forEach(function(k){ localStorage.removeItem(k); });
      localStorage.setItem('rf_build',window.RF_BUILD);
      if(window.caches&&caches.keys) caches.keys().then(function(ks){ ks.forEach(function(k){ caches.delete(k); }); }).catch(function(){});
      if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations) Promise.resolve().then(function(){ return navigator.serviceWorker.getRegistrations(); }).then(function(rs){ rs.forEach(function(r){ r.unregister(); }); }).catch(function(){});
    }
  }catch(e){}
})();
