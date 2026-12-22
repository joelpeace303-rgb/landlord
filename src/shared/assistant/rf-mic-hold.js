/* One shared microphone grant for every voice feature (chat mic, voice conversation, Live). The browser asks once, the stream is kept
   while voice is in use, and it is let go after 2 quiet minutes, so "Allow this time" is not asked for again on each restart. */
(function(){
  var timer=null;
  function busy(){ return document.body.classList.contains('lv-on')||!!document.querySelector('#ai-talk.rec,#ai-conv.rec,#ai-mic.rec'); }
  function schedule(){ clearTimeout(timer); timer=setTimeout(function(){ if(busy()){ schedule(); return; } window.rfReleaseMic(); },120000); }
  window.rfReleaseMic=function(){ clearTimeout(timer); try{ if(window.__micStream) window.__micStream.getTracks().forEach(function(t){t.stop();}); }catch(e){} window.__micStream=null; };
  /* The avatar reacts to your real voice level, so you can see it hearing you */
  var ctx=null,an=null,src=null,srcStream=null,raf=0,buf=null,smooth=0;
  function meter(){
    try{
      var st=window.__micStream; if(!st||!st.active||raf) return;
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      if(!ctx) ctx=new AC(); if(ctx.state==='suspended') ctx.resume();
      if(srcStream!==st){ try{ if(src) src.disconnect(); }catch(e){} src=ctx.createMediaStreamSource(st); srcStream=st; an=ctx.createAnalyser(); an.fftSize=512; an.smoothingTimeConstant=.6; src.connect(an); buf=new Uint8Array(an.fftSize); }
      var root=document.documentElement;
      (function tick(){
        var cur=window.__micStream;
        if(!cur||!cur.active||cur!==srcStream){ raf=0; smooth=0; root.style.setProperty('--mic','0'); root.classList.remove('mic-hot'); return; }
        an.getByteTimeDomainData(buf); var sum=0; for(var i=0;i<buf.length;i++){ var v=(buf[i]-128)/128; sum+=v*v; }
        var lvl=Math.min(1,Math.sqrt(sum/buf.length)*5.5); smooth+=(lvl-smooth)*(lvl>smooth?.55:.15);
        root.style.setProperty('--mic',smooth.toFixed(3)); root.classList.toggle('mic-hot',smooth>.12);
        raf=requestAnimationFrame(tick);
      })();
    }catch(e){ raf=0; }
  }
  addEventListener('pointerdown',function(){ if(ctx&&ctx.state==='suspended') ctx.resume(); },{passive:true});
  window.rfHoldMic=function(){
    if(location.protocol!=='file:') return Promise.resolve(true); /* on https/localhost the browser remembers the choice, so no stream is held open */
    if(window.__micStream&&window.__micStream.active){ schedule(); meter(); return Promise.resolve(true); }
    if(window.__micPending) return window.__micPending;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    window.__micPending=navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){ window.__micStream=st; schedule(); meter(); return true; })
      .catch(function(){ return false; }).then(function(ok){ window.__micPending=null; return ok; });
    return window.__micPending;
  };
})();
