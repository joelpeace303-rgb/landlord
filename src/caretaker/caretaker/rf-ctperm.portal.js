/* Caretaker jobs: the landlord switches each one on or off.
   rent     = see units and tenants, record cash payments, send M-Pesa requests
   expenses = record expenses
   moveout  = help with move-outs: leaving notices, inspections, deposits
   Old settings (ctAccess) still work: "full" = all three, "expenses" = expenses only. */
(function(){
  var KEYS=['rent','expenses','moveout','requests'];
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function myL(){ try{ return (DATA.landlords||[]).filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }catch(e){ return null; } }
  function derive(l){
    if(l&&l.ctPerm) return {rent:!!l.ctPerm.rent,expenses:l.ctPerm.expenses!==false&&!!l.ctPerm.expenses,moveout:!!l.ctPerm.moveout,requests:l.ctPerm.requests===undefined?(!!l.ctPerm.rent&&!!l.ctPerm.moveout):!!l.ctPerm.requests};
    if(l&&l.ctAccess==='full') return {rent:true,expenses:true,moveout:true,requests:true};
    if(l&&l.ctAccess==='expenses') return {rent:false,expenses:true,moveout:false,requests:false};
    try{ var q=localStorage.getItem('rf_ct_perm'); if(q) return {rent:/r/.test(q),expenses:/e/.test(q),moveout:/m/.test(q),requests:/q/.test(q)}; }catch(e){}
    return {rent:false,expenses:true,moveout:false,requests:false};
  }
  try{ var u=new URLSearchParams(location.search).get('perm'); if(u) localStorage.setItem('rf_ct_perm',u.replace(/[^remq]/g,'')); }catch(e){}
  window.rfCtPerms=function(){ return derive(myL()); }; window.rfCtPermsFor=derive;
  window.rfCtCan=function(k){ if(role()!=='caretaker') return true; return !!derive(myL())[k]; };
  function sync(l){ var p=derive(l); l.ctPerm=p; l.ctAccess=(p.rent||p.moveout)?'full':'expenses'; }
  window.rfSetPerm=function(k){ var l=myL(); if(!l||KEYS.indexOf(k)<0) return; sync(l); l.ctPerm[k]=!l.ctPerm[k]; sync(l);
    try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
    if(window.sToast) sToast({rent:'Collect rent',expenses:'Record expenses',moveout:'Move-outs',requests:'Tenant requests'}[k]+(l.ctPerm[k]?' is on':' is off')); };
  window.rfSetPermFor=function(id,k){ var l=(DATA.landlords||[]).filter(function(x){ return x.id===id; })[0]; if(!l||KEYS.indexOf(k)<0) return; sync(l); l.ctPerm[k]=!l.ctPerm[k]; l.ctPerm.requests=!!(l.ctPerm.rent||l.ctPerm.moveout); sync(l);
    try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
    if(window.sToast) sToast(l.name+': '+{rent:'units and rent',expenses:'expenses',moveout:'move-outs and deposits'}[k]+(l.ctPerm[k]?' unlocked':' locked')); try{ renderSettings('caretaker'); }catch(e){} };
  window.rfSetPermAll=function(mode){ (DATA.landlords||[]).forEach(function(l){ var all=mode==='full'; l.ctPerm={rent:all,expenses:true,moveout:all,requests:all}; sync(l); });
    try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
    if(window.sToast) sToast(mode==='full'?'Full access for every caretaker':'Every caretaker is on expenses only'); try{ renderSettings('caretaker'); }catch(e){} };
  window.ctpFilter=function(id){ window.__ctpF=id; try{ renderSettings('caretaker'); }catch(e){} };
  window.rfPermRows=function(l){ var p=derive(l);
    var R=[['rent','Collect rent','See units and tenants, record cash payments and send M-Pesa requests. Rent amounts are visible.'],['expenses','Record expenses','Add expenses with photos. You approve them before they count in your finances.'],['moveout','Help with move-outs','Leaving notices, inspections, damages and deposits.'],['requests','Handle tenant requests','See maintenance requests, post notices to tenants and keep helper contacts.']];
    return R.map(function(r){ return '<button type="button" class="pm-row'+(p[r[0]]?' on':'')+'" role="switch" aria-checked="'+!!p[r[0]]+'" onclick="rfCare.perm(\''+r[0]+'\')"><div><b>'+r[1]+'</b><span class="pm-d">'+r[2]+'</span></div><i class="pm-sw"></i></button>'; }).join('')
      +'<button type="button" class="pm-row'+(l.ctRent||p.rent?' on':'')+'" style="'+(p.rent?'opacity:.6;pointer-events:none':'')+'" role="switch" onclick="rfCare.rent()"><div><b>Show tenants\' rent amounts</b><span class="pm-d">'+(p.rent?'Always on while the caretaker collects rent.':'Lets the caretaker see rent, balances and deposits even without collecting.')+'</span></div><i class="pm-sw"></i></button>'; };
  window.rfCtAccessLink=function(){ try{ var l=myL(), p=derive(l); return '&acc='+((p.rent||p.moveout)?'full':'exp')+'&perm='+(p.rent?'r':'')+(p.expenses?'e':'')+(p.moveout?'m':'')+(p.requests?'q':''); }catch(e){ return ''; } };

  function firstPage(){ var p=derive(myL()); return p.rent?'renderUnits':(p.moveout?'renderDeposits':'renderCaretaker'); }
  function wrapPage(n,k){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ if(role()==='caretaker'&&!window.rfCtCan(k)){ var f=firstPage(); if(f!==n&&typeof window[f]==='function') return window[f].apply(this,arguments); if(n==='renderCaretaker') return o.apply(this,arguments); } return o.apply(this,arguments); }; }
  wrapPage('renderUnits','rent'); wrapPage('renderDeposits','moveout');
  /* Expenses page when switched off: say so instead of showing a form */
  var rc=window.renderCaretaker; if(typeof rc==='function') window.renderCaretaker=function(){ var r=rc.apply(this,arguments);
    try{ if(role()==='caretaker'&&!window.rfCtCan('expenses')){ var m=document.getElementById('main'); if(m) m.innerHTML='<div class="page-fade"><h1>Nothing to do yet</h1><div class="xe-none">Your landlord has not switched on any jobs for you.<br>Ask them to turn on what you should handle.</div></div>'; } }catch(e){} return r; };
  /* actions */
  var UNIT=['ctuOpen','ctuShare','ctuQR','rfUnitReport','ctuCash','rfMpesaRequest'], MOVE=['dcOpen','dcLeaving','dcChange','dpLeave','dpLeaveGo','dpInspect','dpAddDamage','dpEvac','dpPaid','dpBegin','dpCancelLeave','dpStartLeave','dpRefundPaid','dpRecord','wzYN','wzCont','wzFinish'];
  function gate(list,k,msg){ list.forEach(function(n){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ if(role()==='caretaker'&&!window.rfCtCan(k)){ if(window.sToast) sToast(msg); return; } return o.apply(this,arguments); }; }); }
  gate(UNIT,'rent','Your landlord has not switched on rent collection for you.');
  gate(MOVE,'moveout','Your landlord has not switched on move-outs for you.');
  /* the unit sheet has a Leaving button, so it also needs the move-out job */
  var tr=function(){ if(role()!=='caretaker') return;
    [].forEach.call(document.querySelectorAll('#navItems .nav-item'),function(i){ var t=i.textContent.trim(); if((t==='Units'&&!window.rfCtCan('rent'))||(t==='Expenses'&&!window.rfCtCan('expenses'))||(t==='Deposits'&&!window.rfCtCan('moveout'))||(/^(Maintenance|Notices|Helpers)$/.test(t)&&!window.rfCtCan('requests'))) i.remove(); });
    if(!window.rfCtCan('moveout')) [].forEach.call(document.querySelectorAll('.cu-qa'),function(b){ if(/Leaving/.test(b.textContent)) b.remove(); }); };
  var nb=window.buildNav; if(typeof nb==='function') window.buildNav=function(){ var r=nb.apply(this,arguments); try{ tr(); }catch(e){} return r; };
  var nav=document.getElementById('navItems'); if(nav) new MutationObserver(tr).observe(nav,{childList:true});
  new MutationObserver(function(){ if(window.__pmT) return; window.__pmT=setTimeout(function(){ window.__pmT=0; try{ tr(); }catch(e){} },80); }).observe(document.body,{childList:true,subtree:true});
  /* record a cash payment */
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString(); };
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  window.ctuCash=function(a){
    var f=window.rfAcctFind?rfAcctFind(a):null; if(!f||!f.hit) return; var t=f.hit.t, l=f.hit.l, owe=Math.max(0,(Number(t.rent)||0)-(Number(t.paid)||0));
    var old=document.getElementById('cash-ov'); if(old) old.remove();
    var o=document.createElement('div'); o.id='cash-ov'; o.className='cash-ov';
    o.innerHTML='<div class="cash-card" role="dialog" aria-label="Record cash payment"><h3>Record cash from '+E(t.name)+'</h3><p>Unit '+E(t.unit)+' · '+(owe?'owes '+K(owe):'paid up this month')+'</p><input id="cashAmt" type="number" inputmode="numeric" min="1" placeholder="Amount received" value="'+(owe||'')+'"><input class="n" id="cashNote" placeholder="Note (optional)"><div class="cash-err" id="cashErr"></div><div class="cash-acts"><button type="button" id="cashNo">Cancel</button><button type="button" class="pri" id="cashGo">Save payment</button></div></div>';
    document.body.appendChild(o); o.onclick=function(e){ if(e.target===o) o.remove(); };
    o.querySelector('#cashNo').onclick=function(){ o.remove(); };
    o.querySelector('#cashGo').onclick=function(){
      var amt=Math.round(Number(o.querySelector('#cashAmt').value)||0), err=o.querySelector('#cashErr');
      if(amt<=0){ err.textContent='Enter the amount you received.'; return; }
      if(amt>1000000){ err.textContent='That amount looks too large. Check it.'; return; }
      var rent=Number(t.rent)||0, before=Number(t.paid)||0, now=Math.min(rent,before+amt);
      t.paid=now; if(before+amt>rent) t.credit=(Number(t.credit)||0)+(before+amt-rent);
      try{ t.status=stat(t.paid,rent); }catch(e){ t.status=t.paid>=rent?'paid':(t.paid>0?'partial':'overdue'); }
      var dl=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}), h=t.history&&t.history[0]; if(h){ h.paid=t.paid; h.status=t.status; h.date=dl; }
      t.payLog=t.payLog||[]; t.payLog.unshift({receipt:'CASH-'+Date.now().toString(36).toUpperCase(),amount:amt,at:new Date().toISOString(),via:'Cash',by:session.name,note:o.querySelector('#cashNote').value.trim()});
      try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
      try{ rfNotify({kind:'payment',text:session.name+' recorded '+K(amt)+' cash from '+t.name+' (unit '+t.unit+').',data:{acct:t.acct,amount:amt,via:'cash'}}); }catch(e){}
      o.remove(); if(window.sToast) sToast(K(amt)+' recorded for '+t.name); try{ window.renderUnits(true); }catch(e){}
    };
    setTimeout(function(){ var i=o.querySelector('#cashAmt'); i&&i.focus(); },60);
  };
  /* ---- Settings > Caretaker page: who looks after it, and which jobs are on ---- */
  function redraw(){ try{ renderSettings('caretaker'); }catch(e){} }
  window.rfCtS={
    who:function(solo){ if(window.rfCare){ rfCare.set(solo); try{ rfCare.close(); }catch(e){} } redraw(); },
    perm:function(k){ rfSetPerm(k); redraw(); },
    rent:function(){ var l=myL(); if(!l) return; l.ctRent=!l.ctRent; try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){} redraw(); },
    link:function(){ if(window.rfCare&&rfCare.invite) rfCare.invite(); }
  };
  window.rfCtSettingsHTML=function(){
    var l=myL(); if(!l) return ''; var solo=l.solo===true, conn=l.solo===false, p=derive(l);
    var sw='<i class="pm-sw"></i>';
    var radio=function(on,t,sub,fn){ return '<button class="sg-row pm-rad'+(on?' on':'')+'" type="button" onclick="'+fn+'"><span class="sg-tx"><b>'+t+'</b><small>'+sub+'</small></span><i class="pm-dot"></i></button>'; };
    var job=function(k,t,sub){ return '<button class="sg-row pm-job'+(p[k]?' on':'')+'" type="button" role="switch" aria-checked="'+!!p[k]+'" onclick="rfCtS.perm(\''+k+'\')"><span class="sg-tx"><b>'+t+'</b><small>'+sub+'</small></span>'+sw+'</button>'; };
    var h='<div class="sg-t">Who looks after your property</div><div class="sg">'
      +radio(solo,'I manage it myself','No caretaker. You do everything and keep the full payout.','rfCtS.who(true)')
      +radio(conn,'I have a caretaker','They get their own login. Their commission is counted in your payout.','rfCtS.who(false)')+'</div>';
    if(conn){
      h+='<div class="sg-t">What your caretaker can do</div><div class="sg">'
        +job('rent','Collect rent','See units and tenants, record cash payments, send M-Pesa requests.')
        +job('expenses','Record expenses','Add expenses with photos. You approve them before they count.')
        +job('moveout','Help with move-outs','Leaving notices, inspections, damages and deposits.')
        +job('requests','Handle tenant requests','Maintenance tickets, notices to tenants and helper contacts.')
        +'<button class="sg-row pm-job'+((l.ctRent||p.rent)?' on':'')+'" type="button" role="switch" style="'+(p.rent?'opacity:.55;pointer-events:none':'')+'" onclick="rfCtS.rent()"><span class="sg-tx"><b>Show rent amounts</b><small>'+(p.rent?'Always on while they collect rent.':'Let them see rent, balances and deposits.')+'</small></span>'+sw+'</button></div>'
        +'<p class="pf-note">Turn a job off and it disappears from your caretaker\'s app straight away. Change it any time.</p>'
        +'<div class="sg"><button class="sg-row" type="button" onclick="rfCtS.link()"><span class="sg-tx"><b>Invite your caretaker</b><small>Get a link or QR code to share</small></span></button></div>';
    }
    return h;
  };
})();
