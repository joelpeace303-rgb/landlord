/* Earnings always opens the new Earnings page for the agent, however the menu was built (for example after signing in with Google) */
(function(){
  var o=window.renderAgentEarnings;
  window.renderAgentEarnings=function(){
    try{ if(typeof session!=='undefined'&&session&&session.role==='agent'&&typeof window.renderAgentBreakdown==='function') return window.renderAgentBreakdown.apply(this,arguments); }catch(e){ console.warn(e); }
    return typeof o==='function'?o.apply(this,arguments):undefined;
  };
})();
