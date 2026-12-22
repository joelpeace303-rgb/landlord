(function(){
  ['renderMoveouts','rfMpesaPage'].forEach(function(n){
    var o=window[n]; if(typeof o!=='function') return;
    window[n]=function(){ var r=o.apply(this,arguments);
      try{ if(session&&session.role==='landlord'){
        var pf=document.querySelector('#main .page-fade'); if(pf&&!pf.querySelector('.ld-back')) pf.insertAdjacentHTML('afterbegin','<button type="button" class="ld-back" onclick="renderSettings()">‹ Settings</button>');
        var st=[].slice.call(document.querySelectorAll('#navItems .nav-item')).filter(function(x){ return /^\s*Settings/.test(x.textContent); })[0]; if(st&&window.setActiveNav) setActiveNav(st);
      } }catch(e){}
      return r; };
  });
})();
