/* Assistant: "connect my caretaker" shows the one-time link and QR code right in the chat */
(function(){
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  var MARK='Connecting your caretaker';
  function attach(p){
    var tries=0; (function poll(){ tries++;
      var box=document.getElementById('ai-msgs'), bubbles=box?[].slice.call(box.querySelectorAll('.ai-m.bot')):[], b=null;
      for(var i=bubbles.length-1;i>=0;i--){ if(bubbles[i].textContent.indexOf(MARK)===0||bubbles[i].textContent.indexOf('Your caretaker link')===0){ b=bubbles[i]; break; } }
      if(!b){ if(tries<30) setTimeout(poll,150); return; }
      var card=document.createElement('div'); card.className='cc-chat'; card.innerHTML='<div class="cc-url">Making the invite…</div>'; var acts=b.querySelector('.ai-acts'); b.insertBefore(card,acts); var bx=document.getElementById('ai-msgs'); if(bx) bx.scrollTop=bx.scrollHeight;
      p.then(function(inv){
        if(!inv||inv.error){ card.innerHTML='<div class="cc-url">Could not make the link: '+E(inv&&inv.error||'not available')+'. Link and QR sharing needs the online version.</div>'; return; }
        card.innerHTML='<div class="cc-qr" id="cc-qr">Making QR code…</div><div class="cc-url">'+E(inv.url)+'</div><div class="cc-row"><button type="button" class="ai-act" data-a="cp">Copy link</button><button type="button" class="ai-act" data-a="wa">WhatsApp</button>'+(navigator.share?'<button type="button" class="ai-act" data-a="sh">Share…</button>':'')+'</div><div class="cc-url" style="opacity:.8">Works once and expires in 7 days.</div>';
        card.querySelector('[data-a=cp]').onclick=function(e){ try{ navigator.clipboard.writeText(inv.msg); e.target.textContent='Copied'; }catch(x){ prompt('Copy this',inv.msg); } };
        card.querySelector('[data-a=wa]').onclick=function(){ window.open('https://wa.me/?text='+encodeURIComponent(inv.msg),'_blank'); };
        var sh=card.querySelector('[data-a=sh]'); if(sh) sh.onclick=function(){ navigator.share({title:'Join RentFlow',text:inv.msg,url:inv.url}).catch(function(){}); };
        rfInv.qr(inv.url).then(function(svg){ var q=card.querySelector('#cc-qr'); if(q) q.innerHTML=svg; }).catch(function(){ var q=card.querySelector('#cc-qr'); if(q){ q.textContent='QR code needs internet. The link above still works.'; q.className='cc-qr off'; } });
        var bx2=document.getElementById('ai-msgs'); if(bx2) bx2.scrollTop=bx2.scrollHeight; }); })(); }
  var prev=window.rfSmart;
  window.rfSmart=function(raw,q,name){
    try{ if(role()==='landlord'){ var low=String(raw).toLowerCase();
      if(/\b(no|without)\s+(a\s+)?caretaker\b|\b(manage|run|handle|do)\b.*\b(it\s+)?(myself|alone|by myself)\b|\bsolo\b/.test(low)&&/\b(caretaker|manage|myself|alone|solo)\b/.test(low)&&!/\b(link|qr)\b/.test(low)){
        try{ rfCare.quiet(true); }catch(e){}
        return {title:'Managing it yourself',text:'Understood. You are managing it yourself, so no caretaker is needed and you keep the full payout. You can connect a caretaker any time by saying "connect my caretaker".'}; }
      if(/\bcaretaker\b/.test(low)&&/\b(connect|invite|add|link|qr|pair|onboard|send|share|hire|register|set ?up|show)\b/.test(low)&&!/\b(commission|rate|pay|expense|unit|tenant)\b/.test(low.replace(/qr code|link/g,''))){
        try{ rfCare.quiet(false); var want=/\b(expenses? only|only (record|log|add)\w* expenses?|just (record|log|add)\w* expenses?|just expenses|limited|restricted|only expenses)\b/.test(low)?'expenses':/\b(full access|full permissions?|everything|all access|can do everything)\b/.test(low)?'full':null; if(want) rfCare.access(want,true); }catch(e){}
        var p=(window.rfInv&&rfInv.data)?rfInv.data('caretaker',null,''):Promise.resolve({error:'not available'}); attach(p);
//#if app
        return {title:'Connect your caretaker',text:MARK+'. Here is a one-time link and QR code. Send the link or let them scan the code, and their portal opens already connected to you. They get '+((window.rfCtAccessLink&&rfCtAccessLink())?'expenses-only access (they can only record expenses)':'full access')+'. Say "connect my caretaker with expenses only" to limit them.',actions:[{label:'Open full QR sheet',fn:function(){ try{ rfInv.pickLandlord('caretaker'); }catch(e){} }}]}; } } }catch(e){}
//#else
        return {title:'Connect your caretaker',text:MARK+'. Here is a one-time link and QR code. Send the link or let them scan the code, and their portal opens already connected to you. They get '+((window.rfCtAccessLink&&rfCtAccessLink())?'full access':'expenses-only access (they can only record expenses)')+'. Say "connect my caretaker with expenses only" to limit them.',actions:[{label:'Open full QR sheet',fn:function(){ try{ rfInv.pickLandlord('caretaker'); }catch(e){} }}]}; } } }catch(e){}
//#endif
    return prev?prev.apply(this,arguments):null; };
})();

