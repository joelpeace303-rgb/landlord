/* mark the popup with the month's status so the M-Pesa button can be solid (money owed) or quiet (settled) */
(function(){
  var o=window.showTenantHistory; if(typeof o!=='function') return;
  window.showTenantHistory=function(){
    var r=o.apply(this,arguments);
    try{ var c=document.getElementById('tenantModalCard'), h=c&&c.querySelector('.tm-hero');
      if(c&&h) c.dataset.st=['paid','partial','overdue'].filter(function(k){ return h.classList.contains(k); })[0]||''; }catch(e){}
    return r;
  };
})();
