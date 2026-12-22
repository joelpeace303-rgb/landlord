/* TYPING ONLY: no microphone and no speech recognition. Change false to true to bring voice input and Live back. */
window.RF_VOICE_INPUT=false;
if(!window.RF_VOICE_INPUT){
  try{ localStorage.setItem('rf_live','0'); }catch(e){}
  ['SpeechRecognition','webkitSpeechRecognition'].forEach(function(k){ try{ Object.defineProperty(window,k,{value:undefined,configurable:true,writable:true}); }catch(e){ try{ window[k]=undefined; }catch(e2){} } });
  document.documentElement.classList.add('rf-text-only');
}
