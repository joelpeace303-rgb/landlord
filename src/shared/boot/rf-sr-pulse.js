(function(){
  var S=window.SpeechRecognition||window.webkitSpeechRecognition; if(!S) return;
  var target=0,cur=0,talking=false,raf=0,root=document.documentElement;
  function loop(){
    var t=talking?(.35+.45*Math.abs(Math.sin(Date.now()/95))):target; cur+=(t-cur)*.3; target*=.9;
    if(!(window.__micStream&&window.__micStream.active)){ root.style.setProperty('--mic',cur.toFixed(3)); root.classList.toggle('mic-hot',cur>.12); }
    if(cur>.01||talking||target>.01) raf=requestAnimationFrame(loop); else { raf=0; root.style.setProperty('--mic','0'); root.classList.remove('mic-hot'); }
  }
  function kick(){ if(!raf) raf=requestAnimationFrame(loop); }
  function W(){
    var r=new S();
    if(r.addEventListener){
      r.addEventListener('audiostart',function(){ target=.3; kick(); });
      r.addEventListener('speechstart',function(){ talking=true; kick(); });
      r.addEventListener('speechend',function(){ talking=false; });
      r.addEventListener('result',function(){ target=.85; kick(); });
      r.addEventListener('end',function(){ talking=false; });
    }
    return r;
  }
  W.prototype=S.prototype;
  try{ window.SpeechRecognition=W; }catch(e){}
  try{ window.webkitSpeechRecognition=W; }catch(e){}
})();
