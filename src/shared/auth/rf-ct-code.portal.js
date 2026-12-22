(function(){
  function sync(){ var f=document.getElementById('ctCodeField'); if(!f) return; var on=(typeof authMode!=='undefined'&&authMode==='signup')&&window.__rfAcctType==='caretaker'; f.style.display=''; f.classList.toggle('open',on); var ip=document.getElementById('ctCodeInput'); if(ip) ip.tabIndex=on?0:-1; }
  var op=window.pickRole; window.pickRole=function(r){ var x=op.apply(this,arguments); setTimeout(sync,0); return x; };
  var om=window.setAuthMode; window.setAuthMode=function(){ var x=om.apply(this,arguments); setTimeout(sync,0); return x; };
  document.addEventListener('input',function(e){ if(e.target&&e.target.id==='ctCodeInput'){ var v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8); e.target.value=v; } });
  sync();
})();
