/* First open with a saved login: the first screen is built before the rest of the app has loaded, so Units/Deposits are missing and the page is blank. Build it again once everything is ready. */
(function(){
  var done=false;
  function fix(){
    try{
      if(done||typeof session==='undefined'||!session) return;
      var app=document.getElementById('app'); if(!app||!app.classList.contains('active')) return;
      done=true; if(typeof enterApp==='function') enterApp();
      /* if the page is still empty, try once more shortly */
      setTimeout(function(){ try{ var m=document.getElementById('main'); if(m&&!m.querySelector('.page-fade,.panel,h1')&&typeof enterApp==='function') enterApp(); }catch(e){} },700);
    }catch(e){ try{ console.warn('first-open repair',e); }catch(x){} }
  }
  fix();
  window.addEventListener('load',fix);
})();

