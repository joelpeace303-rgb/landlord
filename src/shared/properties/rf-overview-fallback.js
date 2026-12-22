/* Overview must never fail silently: if the signed-in account has no landlord of its own (or the id is stale), show the first landlord instead of leaving the previous page on screen. */
(function(){
  var o=window.renderLandlordOverview; if(typeof o!=='function') return;
  window.renderLandlordOverview=function(id){
    try{
      var ls=(typeof DATA!=='undefined'&&DATA.landlords)||[];
      if(!ls.some(function(x){ return String(x.id)===String(id); })){
        if(typeof session!=='undefined'&&session&&session.role==='agent'&&typeof renderAgentOverview==='function') return renderAgentOverview();
        if(ls.length) id=ls[0].id;
      }
    }catch(e){}
    return o.call(this,id);
  };
})();
