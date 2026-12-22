/* Automatic SMS. When switched on, every "SMS" button (invoices, reminders, bulk) sends from the server through
   Africa's Talking instead of opening the phone's Messages app. If the server can't send, it falls back to the phone. */
(function(){
  function on(){ try{ return localStorage.getItem('rf_sms_auto')==='1'; }catch(e){ return false; } }
  function setOn(v){ try{ localStorage.setItem('rf_sms_auto',v?'1':'0'); }catch(e){} }
  function toast(t){ if(window.sToast) sToast(t); }
  function human(e){ var m=String((e&&e.message)||e||''); if(/Failed to fetch|NetworkError|FunctionsFetch/i.test(m)) return 'Could not reach the SMS service. Check your internet.'; if(/not found|404/i.test(m)) return 'SMS service is not deployed yet.'; return m||'SMS failed'; }
  window.rfSendSms=async function(to,message,kind){
    var sb=window.rfSupabase?await window.rfSupabase():null;
    if(!sb) throw new Error('Sign in with your online account to send SMS.');
    var r=await sb.functions.invoke('send-sms',{body:{to:to,message:message,kind:kind||'message'}});
    if(r.error){ var msg=r.error.message; try{ if(r.error.context&&r.error.context.json){ var j=await r.error.context.json(); if(j&&j.error) msg=j.error; } }catch(e){} throw new Error(msg); }
    if(r.data&&r.data.error) throw new Error(r.data.error);
    return r.data;
  };
  var inflight={};
  document.addEventListener('click',function(ev){
    var a=ev.target.closest&&ev.target.closest('a[href^="sms:"]'); if(!a||!on()||a.__rfNative) return;
    var href=a.getAttribute('href'), m=href.match(/^sms:\+?([\d]+)\?body=(.*)$/); if(!m) return;
    ev.preventDefault();
    var to='+'+m[1], text=decodeURIComponent(m[2]), key=to+'|'+text.length;
    if(inflight[key]) return; inflight[key]=1;
    toast('Sending SMS…');
    window.rfSendSms([to],text,/INV-|invoice/i.test(text)?'invoice':'reminder').then(function(){
      toast('SMS sent to '+to.replace(/^\+254/,'0'));
    }).catch(function(e){
      toast(human(e)+' Opening your phone instead.');
      setTimeout(function(){ var b=document.createElement('a'); b.href=href; b.__rfNative=1; document.body.appendChild(b); b.click(); b.remove(); },900);
    }).then(function(){ setTimeout(function(){ delete inflight[key]; },1500); });
  },true);

  function card(){
    var d=document.createElement('div'); d.className='sms-card'; d.id='rfSmsCard';
    d.innerHTML='<h3>Automatic SMS</h3><p>Send invoices and reminders straight to your tenants from the system, without opening your phone\'s Messages app. Costs a few shillings per SMS, billed by your SMS provider.</p>'
      +'<div class="sms-row"><div class="sms-sw'+(on()?' on':'')+'" id="smsSw" role="switch" tabindex="0" aria-checked="'+on()+'"><i></i><span>'+(on()?'On':'Off')+'</span></div></div>'
      +'<div class="sms-row" style="margin-top:12px"><input id="smsTo" type="tel" inputmode="tel" placeholder="Your phone, e.g. 0712 345 678"><button class="sms-t" id="smsTest" type="button">Send test SMS</button></div><div class="sms-st" id="smsSt"></div>';
    var sw=d.querySelector('#smsSw'), flip=function(){ setOn(!on()); sw.classList.toggle('on',on()); sw.setAttribute('aria-checked',on()); sw.querySelector('span').textContent=on()?'On':'Off'; };
    sw.onclick=flip; sw.onkeydown=function(e){ if(e.key===' '||e.key==='Enter'){ e.preventDefault(); flip(); } };
    d.querySelector('#smsTest').onclick=function(){ var st=d.querySelector('#smsSt'), n=d.querySelector('#smsTo').value; if(!n.trim()){ st.textContent='Type your own number first.'; return; } st.textContent='Sending…';
      window.rfSendSms([n],'RentFlow test: automatic SMS is working.','test').then(function(){ st.textContent='Sent. Check your phone.'; }).catch(function(e){ st.textContent=human(e); }); };
    return d;
  }
  function place(){
    try{
      if(typeof session==='undefined'||!session||(session.role!=='landlord'&&session.role!=='agent')) return;
      var m=document.getElementById('main'); if(!m||document.getElementById('rfSmsCard')) return;
      var h=m.querySelector('h1'); if(!h||!/^settings$/i.test(h.textContent.trim())) return;
      var ep=[].slice.call(m.querySelectorAll('button,a')).filter(function(x){ return /edit profile/i.test(x.textContent); })[0], hero=ep&&ep.closest('[class*=hero],[class*=prof],.panel,.card')||ep; var top=hero; while(top&&top.parentElement&&top.parentElement.id!=='main'&&top.parentElement!==m.firstElementChild) top=top.parentElement; var sm=m.querySelector('.set-main'); if(sm&&sm.children.length>1) sm.insertBefore(card(),sm.children[1].nextSibling||null); else if(sm) sm.appendChild(card()); else m.appendChild(card());
    }catch(e){}
  }
  new MutationObserver(function(){ if(window.__rfSmsT) return; window.__rfSmsT=setTimeout(function(){ window.__rfSmsT=0; place(); },120); }).observe(document.body,{childList:true,subtree:true});
})();
