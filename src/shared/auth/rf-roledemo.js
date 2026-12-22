/* TESTING SHORTCUT: on the sign-in screen, pressing Agent, Finance, Landlord or Caretaker opens that role straight away on the data on this device
   (like Tenant). To turn it off later, set RF_ROLE_DEMO=false. Real sign-in with email and password still works without choosing a role. */
(function(){
  window.RF_ROLE_DEMO=false;
  var oPick=window.pickRole;
  window.pickRole=function(r){
    var x=oPick.apply(this,arguments);
    window.__rfAcctType=(r==='landlord'||r==='caretaker')?r:'agent'; /* register as the chosen kind */
    if(window.RF_ROLE_DEMO&&(r==='agent'||r==='finance'||r==='landlord'||r==='caretaker')){
      setTimeout(function(){
        try{
          var L=(typeof DATA!=='undefined'&&DATA.landlords||[]).slice().sort(function(a,b){ return (b.tenants||[]).length-(a.tenants||[]).length; })[0];
          if(!L){ /* nothing on this device (for example after signing out of the cloud): use the built-in sample data so the demo still opens */
            try{ var seed=JSON.parse(window.__RF_DEMO||'[]'); if(seed.length){ DATA.landlords=seed; L=seed.slice().sort(function(a,b){ return (b.tenants||[]).length-(a.tenants||[]).length; })[0]; } }catch(e){}
          }
          if(!L){ showAuthError('Nothing to show yet. Sign in as the agent once and add a landlord with tenants.'); return; }
          session={role:r,name:r==='caretaker'?'Caretaker':r==='agent'?'Agent':r==='finance'?'Finance officer':L.name,email:'',phone:'',agencyName:'',landlordId:(r==='landlord'||r==='caretaker')?L.id:null,cloud:false,demo:true};
          try{ localStorage.setItem('rf_session',JSON.stringify(session)); }catch(e){}
          showAuthError(''); enterApp();
        }catch(e){ console.warn(e); showAuthError('Could not open the demo.'); }
      },180);
    }
    return x;
  };
})();
