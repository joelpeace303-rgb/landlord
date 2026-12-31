/* ===== DEMO / LIVE SWITCH =====
   Demo mode shows sample records, the Skip button, the Demo PIN and other test shortcuts.
   Live mode starts empty and has none of them.
   Anyone can flip it on their own device:  Settings > Testing > Demo mode (off by default).
   The developer sets the default for every device:  Settings > Payments > Developer access > App mode.
   The choice is kept on the server (Cloudflare KV key app_mode) and remembered on each device.
   RF_DEMO_DEFAULT is only used until a device has heard from the server for the first time. */
(function(){
  var RF_DEMO_DEFAULT=false;
  var m=null,dev=null; try{ dev=localStorage.getItem('rf_mode_dev'); m=dev||localStorage.getItem('rf_mode'); }catch(e){}   /* a choice made with the Settings switch (this device) beats the server value */
  window.RF_DEMO = m==='demo' ? true : m==='live' ? false : RF_DEMO_DEFAULT;
  if(window.top!==window||!/^https?:/.test(location.protocol)) return;   /* only the top page asks the server */
  try{
    fetch('/api/app-mode',{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(d){
      if(!d||(d.mode!=='demo'&&d.mode!=='live')) return;
      try{ if(!localStorage.getItem('rf_mode_dev')) localStorage.setItem('rf_mode',d.mode); }catch(e){}
      if(dev) return;
      var want=d.mode==='demo';
      if(want!==window.RF_DEMO){
        var last=0; try{ last=+sessionStorage.getItem('rf_mode_rl')||0; }catch(e){}
        if(Date.now()-last>20000){ try{ localStorage.removeItem('rf_data'); localStorage.removeItem('rf_settings'); }catch(e){} try{ sessionStorage.setItem('rf_mode_rl',String(Date.now())); }catch(e){} location.reload(); }
      }
    }).catch(function(){});
  }catch(e){}
})();
