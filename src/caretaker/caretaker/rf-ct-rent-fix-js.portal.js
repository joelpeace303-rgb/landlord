/* the Rent page lives in its own inner frame: give that frame the same styles */
(function(){
  var css=document.getElementById('rf-ct-rent-fix').textContent;
  function walk(d){
    if(d!==document&&d.head&&d.getElementById('collBody')&&!d.getElementById('rf-ct-rent-fix')){ var x=d.createElement('style'); x.id='rf-ct-rent-fix'; x.textContent=css; d.head.appendChild(x); }
    [].forEach.call(d.querySelectorAll('iframe'),function(f){ try{ if(f.contentDocument) walk(f.contentDocument); }catch(e){} });
  }
  setInterval(function(){ walk(document); },400);
})();
