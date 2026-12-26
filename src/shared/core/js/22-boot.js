/* ---------- boot ---------- */
/* Sign-in is local: accounts are saved in this browser and Supabase is not used for sign-in. Set to false to go back to Supabase. */
window.RF_LOCAL_AUTH=false;   /* online sign-in through Supabase (email and Google). Set to true to go back to saving sign-in on this device only. */
(function boot(){
  try{ var _m=window.RF_DEMO_DEP||{}, _ch=false; DATA.landlords.forEach(function(l){ (l.tenants||[]).forEach(function(t){ var k=t.acct+'|'+t.name; if(!t.deposit&&_m[k]){ t.deposit=JSON.parse(JSON.stringify(_m[k])); _ch=true; } }); }); if(_ch&&localStorage.getItem('rf_data')) localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){}
  try{
    const saved = localStorage.getItem('rf_session');
//#if app
    if(saved){ session = JSON.parse(saved); if(window.rfSessionOk&&!rfSessionOk(session)){ session=null; localStorage.removeItem('rf_session'); } else if(session&&(session.cloud||window.RF_LOCAL_AUTH)) enterApp(); else { session=null; localStorage.removeItem('rf_session'); } }
//#else
    if(saved){ session = JSON.parse(saved); if(session&&session.__real==='landlord'){ session.role='landlord'; delete session.__real; } if(window.rfSessionOk&&!rfSessionOk(session)){ session=null; localStorage.removeItem('rf_session'); } else if(session&&(session.cloud||(window.RF_LOCAL_AUTH&&session.email&&Array.isArray(accounts)&&accounts.some(function(a){ return a.email===session.email; })))) enterApp(); else { session=null; localStorage.removeItem('rf_session'); } }
//#endif
  }catch(e){}
})();
