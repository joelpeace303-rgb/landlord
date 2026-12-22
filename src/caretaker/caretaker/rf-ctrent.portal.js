/* Caretaker sees no rent, balance or deposit amounts unless the landlord switches it on (Caretaker settings). */
(function(){
  var RX=/KSh\s?-?[\d,]+(\.\d+)?/g, MASK='KSh ••••';
  function myL(){ try{ return DATA.landlords.find(function(x){return x.id===session.landlordId;})||DATA.landlords[0]; }catch(e){ return null; } }
  function on(){ try{ if(!session||session.role!=='caretaker') return false; var l=myL(); return !((l&&l.ctRent)||(window.rfCtCan&&rfCtCan('rent'))); }catch(e){ return false; } }
  window.rfCtRent=function(){ return !on(); };
  function skip(n){ var p=n.parentNode; if(!p||p.nodeType!==1) return true; var t=p.nodeName; if(t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA') return true; return !!(p.closest&&p.closest('[class*="xe-"],#rfExpPop,#sToast,.toast')); }
  function mask(root){
    if(!root) return; var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), n, list=[];
    while((n=w.nextNode())){ if(RX.test(n.nodeValue)&&!skip(n)) list.push(n); RX.lastIndex=0; }
    list.forEach(function(x){ x.nodeValue=x.nodeValue.replace(RX,MASK); });
  }
  var busy=false;
  function run(){ document.documentElement.classList.toggle('rf-norent',on()); if(busy||!on()) return; busy=true; try{ mask(document.getElementById('main')); ['cu-sheet','dp-sheet'].forEach(function(i){ mask(document.getElementById(i)); }); document.querySelectorAll('.imp-card,.dp-card,[id^="dp"],[class*="cu-"]').forEach(function(e){ if(!e.closest('#main')) mask(e); }); }catch(e){} busy=false; }
  var mo=new MutationObserver(function(){ if(!on()) return; if(window.__rfCR) return; window.__rfCR=requestAnimationFrame(function(){ window.__rfCR=0; run(); }); });
  function start(){ mo.observe(document.body,{childList:true,subtree:true,characterData:true}); setInterval(run,1500); }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded',start);
  /* reminders must not carry the amount to the caretaker's WhatsApp either */
  var om=window.ctuMsg; if(typeof om==='function') window.ctuMsg=function(u,name,amt,plot){ return om.call(this,u,name,on()?'*':amt,plot); };
})();
