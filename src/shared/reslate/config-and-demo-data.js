(function(){
  var C=window.__RS_CFG||{};
  window.RS_DEMO=!!window.RF_DEMO;   /* demo mode: the unit check shows the Demo PIN, Demo Autofill and Skip. Set to false before going live. */
  function post(m){ try{ parent.postMessage(m,'*'); }catch(e){} }
  window.rsPost=function(){ try{ post({rs:'state',s:{plotsData:plotsData,maintenanceTickets:maintenanceTickets,expensesData:expensesData,noticesData:noticesData,helperContacts:helperContacts,staged:stagedExpensesByPlot}}); }catch(e){} };
  window.rsCall=function(kind){ if(!C.ctp){ showToast('No caretaker number saved yet.'); return; } location.href=(kind==='sms'?'sms:':'tel:')+String(C.ctp).replace(/\s+/g,''); };
  var rse=window.renderStagedExpenses; window.renderStagedExpenses=function(){ var r=rse.apply(this,arguments); window.rsPost(); return r; };
  var egs=window.goToStep; window.goToStep=function(s){ var r=egs.apply(this,arguments); if(C.mode==='tenant') post({rs:'step',step:s}); return r; };
  var eup=window.enterUnitPortal; window.enterUnitPortal=function(u){ var r=eup.apply(this,arguments); if(C.mode==='tenant'&&u&&currentPlot) post({rs:'entered',plot:currentPlot.id,unit:u.id}); return r; };
  var ovm=window.openUnitVerificationModal; window.openUnitVerificationModal=function(){
    ovm.apply(this,arguments);
    var card=document.getElementById('modal-card'); if(!card) return;
    if(!window.RS_DEMO) card.querySelectorAll('button[onclick^="enterUnitPortal"]').forEach(function(b){ b.remove(); });
    if(!window.RS_DEMO) card.querySelectorAll('div').forEach(function(d){ if(/Demo PIN/.test(d.textContent)&&String(d.className).indexOf('bg-surface')>-1) d.remove(); });
    var i=card.querySelector('#verify-credential-input'); if(i&&!window.RS_DEMO) i.placeholder='4-digit PIN or your phone number';
    var er=card.querySelector('#verify-error-msg'); if(er) er.textContent='That PIN or phone number does not match this unit.';
  };
  var fails=0, lock=0, sv=window.submitUnitVerification;
  window.submitUnitVerification=function(e,id){
    if(Date.now()<lock){ e.preventDefault(); showToast('Too many tries. Wait a few seconds.'); return; }
    sv.apply(this,arguments);
    var ov=document.getElementById('modal-overlay');
    if(ov&&!ov.classList.contains('hidden')){ fails++; if(fails>=5){ lock=Date.now()+30000; fails=0; } } else fails=0;
  };
  var bot=document.getElementById('reslate-bot-container'); if(bot) bot.style.display='none';
  var btn=document.querySelector('#view-plots button[onclick="openCaretakerPortal()"]');
  if(C.mode==='caretaker'){
    openCaretakerPortal();
    var side=document.querySelector('#view-caretaker aside .border-t');
    if(side&&!C.preview){ var b=document.createElement('button'); b.type='button'; b.className='w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface hover:bg-[#EAE7E0] text-ink-muted hover:text-espresso text-xs font-semibold transition-all'; b.textContent=C.preview?'Back to landlord':'Sign out'; b.onclick=function(){ post({rs:C.preview?'back':'out'}); }; side.appendChild(b); }
    var mh=document.querySelector('#view-caretaker header'); if(mh){ var b2=document.createElement('button'); b2.type='button'; b2.className='px-3.5 py-1.5 rounded-full bg-surface text-xs font-semibold text-ink-muted active:scale-95 transition-all ml-2'; b2.textContent=C.preview?'Back to landlord':'Sign out'; b2.onclick=function(){ post({rs:C.preview?'back':'out'}); }; var tv=mh.querySelector('button'); if(tv&&tv.parentNode===mh){ var w=document.createElement('div'); w.className='flex items-center'; mh.insertBefore(w,tv); w.appendChild(tv); w.appendChild(b2); } else mh.appendChild(b2); }
    [].forEach.call(document.querySelectorAll('#view-caretaker [data-ctab="maintenance"],#view-caretaker [data-ctab="notices"]'),function(x){ x.remove(); });
    (function(){
      var st=document.createElement('style');
      st.textContent='#rs-va{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:10px;padding:7px 8px 7px 14px;border-radius:99px;background:#1F2A37;color:#fff;font-size:13px;font-weight:650;box-shadow:0 12px 28px -12px rgba(0,0,0,.6);max-width:calc(100vw - 24px);white-space:nowrap}#rs-va button{border:0;border-radius:99px;padding:7px 14px;background:#F2B24C;color:#2B1B00;font:inherit;font-weight:750;cursor:pointer}.rs-orange{background:#F2B24C!important;color:#2B1B00!important}@media(max-width:1023px){#rs-va{top:auto;bottom:calc(16px + env(safe-area-inset-bottom,0px))}}';
      document.head.appendChild(st);
      if(C.preview){
        [].forEach.call(document.querySelectorAll('#view-caretaker button'),function(x){ if(x.textContent.trim()==='Back to landlord') x.classList.add('rs-orange'); });
        var bar=document.createElement('div'); bar.id='rs-va';
        bar.innerHTML='<span>Viewing as caretaker</span><button type="button">Back to landlord</button>';
        bar.querySelector('button').onclick=function(){ post({rs:'back'}); };
        document.body.appendChild(bar);
      }

    })();
  } else {
    var pt=document.getElementById('setting-pin-toggle'); if(pt){ pt.checked=true; pt.disabled=true; }
    window.togglePinVerificationSetting=function(){ var t=document.getElementById('setting-pin-toggle'); if(t) t.checked=true; showToast('PIN check stays on for your safety.'); };
    if(btn){ if(C.fromLink) btn.remove(); else { btn.removeAttribute('onclick'); btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Back to sign in'; btn.onclick=function(){ post({rs:'leave'}); }; } }
    if(C.enter){ var pl=plotsData.filter(function(p){ return p.id===C.enter.plot; })[0]; if(pl){ currentPlot=pl; var un=pl.units.filter(function(u){ return u.id===C.enter.unit; })[0]; if(un) enterUnitPortal(un); } }
    else if(C.step==='units'&&C.plot){ selectPlot(C.plot); }
  }
})();
