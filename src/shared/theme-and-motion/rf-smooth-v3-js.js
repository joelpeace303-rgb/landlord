(function(){
  /* dialogs fade out instead of vanishing: leave a see-through copy behind for a moment */
  var orig=Element.prototype.remove;
  Element.prototype.remove=function(){
    var id=this.id;
    if((id==='rf-dlg'||id==='rfAdd')&&this.isConnected&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      try{
        var g=this.cloneNode(true), cs=getComputedStyle(this);
        g.removeAttribute('id'); g.classList.add('rf-ghost');
        g.style.cssText='position:fixed;inset:0;z-index:'+cs.zIndex+';background:'+cs.backgroundColor+';display:flex;align-items:'+cs.alignItems+';justify-content:center;padding:'+cs.padding;
        g.querySelectorAll('[id]').forEach(function(n){ n.removeAttribute('id'); });
        g.querySelectorAll('input,textarea,select,button').forEach(function(n){ n.tabIndex=-1; n.disabled=true; });
        document.body.appendChild(g); setTimeout(function(){ orig.call(g); },200);
      }catch(e){}
    }
    return orig.call(this);
  };
  /* sign-in button spinner */
  var b=document.getElementById('authBtn');
  if(b&&window.MutationObserver) new MutationObserver(function(){ b.classList.toggle('rf-busy',b.disabled&&/wait/i.test(b.textContent)); }).observe(b,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['disabled']});
})();
