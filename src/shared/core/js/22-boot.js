/* ---------- boot ---------- */
/* Sign-in is local: accounts are saved in this browser and Supabase is not used for sign-in. Set to false to go back to Supabase. */
window.RF_LOCAL_AUTH=true;   /* sign-in is saved on this device; Supabase is not used */
(function boot(){
  try{
    const saved = localStorage.getItem('rf_session');
//#if app
    if(saved){ session = JSON.parse(saved); if(window.rfSessionOk&&!rfSessionOk(session)){ session=null; localStorage.removeItem('rf_session'); } else if(session&&(session.cloud||window.RF_LOCAL_AUTH)) enterApp(); else { session=null; localStorage.removeItem('rf_session'); } }
//#else
    if(saved){ session = JSON.parse(saved); if(session&&session.__real==='landlord'){ session.role='landlord'; delete session.__real; } if(window.rfSessionOk&&!rfSessionOk(session)){ session=null; localStorage.removeItem('rf_session'); } else if(session&&(session.cloud||(window.RF_LOCAL_AUTH&&session.email&&Array.isArray(accounts)&&accounts.some(function(a){ return a.email===session.email; })))) enterApp(); else { session=null; localStorage.removeItem('rf_session'); } }
//#endif
  }catch(e){}
})();
