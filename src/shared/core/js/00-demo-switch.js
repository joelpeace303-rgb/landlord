/* ===== DEMO / LIVE SWITCH =====
   Demo mode shows sample records, the Skip button, the Demo PIN and other test shortcuts.
   Live mode starts empty and has none of them.
   The developer flips it without any code change:  Settings > Payments > Developer access > App mode.
   The choice is kept on the server (Cloudflare KV key app_mode) and remembered on each device.
   RF_DEMO_DEFAULT is only used until a device has heard from the server for the first time. */
(function(){
  var RF_DEMO_DEFAULT=false;
  var m=null; try{ m=localStorage.getItem('rf_mode'); }catch(e){}
  window.RF_DEMO = m==='demo' ? true : m==='live' ? false : RF_DEMO_DEFAULT;
  if(window.top!==window||!/^https?:/.test(location.protocol)) return;   /* only the top page asks the server */
  try{
    fetch('/api/app-mode',{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(d){
      if(!d||(d.mode!=='demo'&&d.mode!=='live')) return;
      try{ localStorage.setItem('rf_mode',d.mode); }catch(e){}
      var want=d.mode==='demo';
      if(want!==window.RF_DEMO){
        var last=0; try{ last=+sessionStorage.getItem('rf_mode_rl')||0; }catch(e){}
        if(Date.now()-last>20000){ try{ sessionStorage.setItem('rf_mode_rl',String(Date.now())); }catch(e){} location.reload(); }
      }
    }).catch(function(){});
  }catch(e){}
})();
