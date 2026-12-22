/* This is a landlord-only system. An account that was created earlier as "agent" or "finance" (on this device or in the online database) must open the landlord portal, not the agent portal. */
(function(){
  var oe=window.enterApp; if(typeof oe!=='function') return;
  window.enterApp=function(){
    try{
      if(typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance')){
        session.role='landlord';
        if(!session.landlordId){ var l=(typeof DATA!=='undefined'&&DATA.landlords||[])[0]; if(l) session.landlordId=l.id; }
      }
    }catch(e){}
    return oe.apply(this,arguments);
  };
})();

