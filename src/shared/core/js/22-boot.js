/* ---------- boot ---------- */
(function boot(){
  try{
    const saved = localStorage.getItem('rf_session');
    if(saved){ session = JSON.parse(saved); if(window.rfSessionOk&&!rfSessionOk(session)){ session=null; localStorage.removeItem('rf_session'); } else if(session&&session.cloud) enterApp(); else { session=null; localStorage.removeItem('rf_session'); } }
  }catch(e){}
})();
