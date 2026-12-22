/* Deposits and move-out: caretaker records deposits and damages, agent and landlord are told when a tenant leaves */
(function(){
  const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const K=n=>'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE');
  const role=()=>session&&session.role;
  const lls=()=>role()==='landlord'||role()==='caretaker'?DATA.landlords.filter(l=>l.id===session.landlordId):DATA.landlords;
  const all=()=>lls().flatMap(l=>(l.tenants||[]).map(t=>({l,t})));
  const find=a=>{ for(const l of DATA.landlords){ const t=(l.tenants||[]).find(x=>x.acct===a); if(t) return {l,t}; } return null; };
  const fmtD=iso=>{ const d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const isoToday=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const save=()=>{ try{ rfSaveData(); }catch(e){} try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){} };
  const note=(kind,text,l,t)=>{ try{ if(window.rfNotify) rfNotify({kind,text,data:{acct:t.acct,landlordId:l.id,unit:t.unit}}); }catch(e){} };
  const curLab=()=>{ const d=new Date(); return d.toLocaleString('en',{month:'short'})+' '+d.getFullYear(); };
  /* unpaid rent: this month's balance plus shortfalls in the last 12 months (same as the tenant page) */
  function unpaid(t){ const cl=curLab(); let p=0; (t.history||[]).filter(h=>h.month!==cl).slice(0,12).forEach(h=>{ p+=Math.max(0,(+h.due||0)-(+h.paid||0)); }); return p+Math.max(0,(+t.rent||0)-(+t.paid||0)); }
  function calc(t){ const d=t.deposit||{}, amt=Number(d.amount)||0, ded=(d.deductions||[]).reduce((a,x)=>a+(Number(x.a)||0),0), ur=d.arrears===false?0:unpaid(t); return {amt,ded,ur,refund:Math.max(0,amt-ded-ur),short:Math.max(0,ded+ur-amt)}; }
  function line(c){ return 'Deposit held '+K(c.amt)+(c.ded?', damages '+K(c.ded):'')+(c.ur?', unpaid rent '+K(c.ur):'')+'. Refund due '+K(c.refund)+'.'; }

  /* ---------- actions ---------- */
  function setDeposit(a,amount,paidOn){ const f=find(a); if(!f) return; const {l,t}=f; const d=t.deposit||(t.deposit={amount:0,deductions:[],arrears:true}); d.amount=amount; d.paidOn=paidOn||fmtD(isoToday()); d.by=session.name||role(); d.byRole=role(); if(!d.deductions) d.deductions=[];
    save(); note('deposit',(session.name||'The caretaker')+' recorded a deposit of '+K(amount)+' for '+t.name+' (unit '+t.unit+', '+l.name+').',l,t); }
  function startMoveOut(a,date){ const f=find(a); if(!f) return; const {l,t}=f; const d=t.deposit||(t.deposit={amount:0,deductions:[],arrears:true}); if(d.arrears==null) d.arrears=true;
    t.moveOut={date,status:'leaving',by:session.name||role(),byRole:role(),at:new Date().toISOString(),tenantOk:null,caretakerOk:null,officeOk:null,inspected:!!(d.deductions&&d.deductions.length)}; save();
    note('move_out',t.name+' (unit '+t.unit+', '+l.name+') is leaving on '+fmtD(date)+' (reported by the '+(role()==='tenant'?'tenant':role())+'). '+line(calc(t))+' Evacuation must be confirmed by the tenant and caretaker before the refund.',l,t); }
  function addDamage(a,reason,amt){ const f=find(a); if(!f) return; const {l,t}=f; const d=t.deposit||(t.deposit={amount:0,deductions:[],arrears:true}); (d.deductions||(d.deductions=[])).push({r:reason,a:amt}); if(t.moveOut) t.moveOut.inspected=true; save();
    if(t.moveOut) note('move_out',(session.name||'Caretaker')+' recorded damage "'+reason+'" ('+K(amt)+') for '+t.name+' (unit '+t.unit+'). '+line(calc(t)),l,t); }

  /* ---------- small dialog ---------- */
  function dlg(html){ let o=document.getElementById('dp-dlg'); if(!o){ o=document.createElement('div'); o.id='dp-dlg'; o.onclick=e=>{ if(e.target===o) o.remove(); }; document.body.appendChild(o); } o.innerHTML='<div class="dp-card">'+html+'</div>'; }
  const closeD=()=>{ const o=document.getElementById('dp-dlg'); if(o) o.remove(); };
  /* styled confirm card instead of the browser pop-up */
  function ask(o,ok){ dlg('<div class="dp-warn"><div class="dp-wi'+(o.tone==='good'||o.tone==='info'?' good':'')+'">'+(o.tone==='good'?'✓':o.tone==='info'?'?':'!')+'</div><h3>'+E(o.title)+'</h3><p>'+o.msg+'</p><div class="dp-acts"><button class="dp-b" onclick="dpClose()">'+E(o.no||'Cancel')+'</button><button class="dp-b '+(o.tone==='good'?'pri':'dp-red')+'" id="dpYes">'+E(o.yes||'Yes')+'</button></div></div>'); document.getElementById('dpYes').onclick=()=>{ closeD(); ok(); }; }
  window.dpAsk=ask;
//#if app
  const refresh=()=>{ if(role()==='caretaker') (window.__ctPage==='units'&&window.renderUnits?renderUnits():renderDeposits()); else if(role()==='tenant'){ try{ rfTp.go('home'); }catch(e){} } else renderMoveouts(); };
//#else
  const refresh=()=>{ if(role()==='caretaker') (window.__ctPage==='ov'&&window.renderCaretakerOverview?renderCaretakerOverview(true):window.__ctPage==='units'&&window.renderUnits?renderUnits():renderDeposits()); else if(role()==='tenant'){ try{ rfTp.go('home'); }catch(e){} } else renderMoveouts(); };
//#endif

  window.dpAddDamage=(a,r,m)=>addDamage(a,r,m);
  window.dpCalc=a=>{ const f=find(a); return f?calc(f.t):null; };
  window.dpBegin=(a,iso)=>{ startMoveOut(a,iso); try{ refresh(); }catch(e){} };
  window.dpRefresh=()=>{ try{ refresh(); }catch(e){} };
  window.dpLeave=a=>{ const f=find(a); if(!f) return;
    if(role()==='tenant'){ dlg('<div class="dp-warn"><div class="dp-wi">!</div><h3>Are you sure you want to leave?</h3><p>This tells your agency, landlord and caretaker that you are moving out of unit '+E(f.t.unit)+'.</p><ul><li>Your leaving only counts once the <b>caretaker confirms</b> that you have left.</li><li>If nobody confirms, it is treated as a <b>false alarm</b> and nothing changes.</li><li>Your deposit is refunded after damage and unpaid rent are taken off.</li></ul><label>Move-out date<input id="dpDate" type="date" value="'+isoToday()+'"></label><div class="dp-acts"><button class="dp-b" onclick="dpClose()">No, I am staying</button><button class="dp-b dp-red" onclick="dpLeaveGo(\''+E(a)+'\')">Yes, I am leaving</button></div></div>'); return; }
    dlg('<h3>'+E(f.t.name)+' is leaving</h3><p>Unit '+E(f.t.unit)+'. The agent and landlord will be told, with the deposit and what is due back.</p><label>Move-out date<input id="dpDate" type="date" value="'+isoToday()+'"></label><div class="dp-acts"><button class="dp-b" onclick="dpClose()">Cancel</button><button class="dp-b pri" onclick="dpLeaveGo(\''+E(a)+'\')">Notify now</button></div>'); };
  window.dpLeaveGo=a=>{ const v=document.getElementById('dpDate').value; if(!v) return; startMoveOut(a,v); closeD(); sToast('Agent and landlord notified'); refresh(); if((role()==='caretaker'||role()==='agent')&&window.rfMoveFlow) setTimeout(()=>rfMoveFlow.open(a,false),350); };
  window.dpClose=closeD; window.__stp=steps;
  window.dpDamage=a=>{ const f=find(a); if(!f) return; dlg('<h3>Record damage · '+E(f.t.name)+'</h3><p>The cost is taken from the deposit.</p><label>What was damaged?<input id="dpR" placeholder="e.g. Broken window"></label><label>Cost (KSh)<input id="dpA" type="number" min="1" inputmode="numeric"></label><div id="dpE" class="dp-err"></div><div class="dp-acts"><button class="dp-b" onclick="dpClose()">Cancel</button><button class="dp-b pri" onclick="dpDamageGo(\''+E(a)+'\')">Save damage</button></div>'); };
  window.dpDamageGo=a=>{ const r=document.getElementById('dpR').value.trim(), n=Math.round(Number(document.getElementById('dpA').value)||0); if(!r||n<=0){ document.getElementById('dpE').textContent='Add what it was and the cost.'; return; } addDamage(a,r,n); closeD(); sToast('Damage recorded'); refresh(); };
  window.dpRmDamage=(a,i)=>{ const f=find(a); if(!f||!f.t.deposit) return; const x=f.t.deposit.deductions[i]; ask({title:'Remove this damage?',msg:'"'+E(x&&x.r)+'" ('+K(x&&x.a)+') will be taken off the list and the refund goes up.',yes:'Remove'},()=>{ f.t.deposit.deductions.splice(i,1); save(); refresh(); }); };
  window.dpCancelLeave=a=>{ const f=find(a); if(!f) return; const ten=role()==='tenant'; ask({title:ten?'Cancel your move-out?':'Mark this as a false alarm?',msg:ten?'You will stay as a tenant and the agency, landlord and caretaker will be told.':'The move-out for '+E(f.t.name)+' will be cancelled and everyone will be told it was a false alarm.',no:ten?'Keep my move-out':'Back',yes:ten?'Yes, I am staying':'Yes, cancel it'},()=>{ delete f.t.moveOut; save(); note('move_out','False alarm: '+f.t.name+' (unit '+f.t.unit+') is not moving out. Cancelled by the '+role()+'.',f.l,f.t); sToast('Move-out cancelled'); refresh(); }); };
  window.dpRecord=()=>{ const a=document.getElementById('dpTen').value, amt=Math.round(Number(document.getElementById('dpAmt').value)||0), er=document.getElementById('dpErr'); if(!a){ er.textContent='Choose the tenant.'; return; } if(amt<=0){ er.textContent='Enter the deposit amount.'; return; }
    const f=find(a), old=f&&f.t.deposit&&Number(f.t.deposit.amount)||0, when=fmtD(document.getElementById('dpWhen').value||isoToday());
    const go=()=>{ setDeposit(a,amt,when); sToast('Deposit recorded. The tenant can see it on My rent.'); refresh(); };
    if(old>0) ask({title:'Replace the deposit?',msg:E(f.t.name)+' already has a deposit of '+K(old)+'. Replace it with '+K(amt)+'?',yes:'Replace'},go); else go(); };
  window.dpPaid=a=>{ const f=find(a); if(!f) return; if(f.t.moveOut.status!=='evacuated'){ sToast('The tenant must be evacuated first'); return; } const c=calc(f.t);
    ask({tone:'good',title:c.refund>0?'Mark refund as paid?':'Close out with no refund?',msg:c.refund>0?'Confirm that <b>'+K(c.refund)+'</b> has been paid to '+E(f.t.name)+'. The agent and landlord will see it as paid.':'The deposit of '+E(f.t.name)+' is fully used, so nothing is refunded.',yes:c.refund>0?'Yes, it is paid':'Yes, close out'},()=>{
      f.t.moveOut.status='refunded'; f.t.moveOut.paidOn=new Date().toISOString(); f.t.moveOut.refund=c.refund; save();
      note('move_out','Deposit refund of '+K(c.refund)+' paid to '+f.t.name+' (unit '+f.t.unit+', '+f.l.name+').',f.l,f.t); sToast('Refund marked as paid'); renderMoveouts(); }); };
  window.dpStartLeave=(a,iso)=>{ startMoveOut(a,iso); sToast('Agent and landlord notified'); refresh(); };
  window.dpRefundPaid=a=>{ const f=find(a); if(!f||!f.t.moveOut) return false; const c=calc(f.t); f.t.moveOut.status='refunded'; f.t.moveOut.paidOn=new Date().toISOString(); f.t.moveOut.refund=c.refund; save(); note('move_out','Deposit refund of '+K(c.refund)+' paid to '+f.t.name+' (unit '+f.t.unit+', '+f.l.name+').',f.l,f.t); refresh(); return true; };
  window.dpStart=()=>{ const a=document.getElementById('dpTen2').value; if(!a){ sToast('Choose a tenant'); return; } window.dpLeave(a); };


  window.dpTenantLeave=a=>window.dpLeave(a);
  window.dpInspect=a=>{ const f=find(a); if(!f||!f.t.moveOut) return; f.t.moveOut.inspected=true; save(); note('move_out',(session.name||'The caretaker')+' inspected unit '+f.t.unit+' ('+f.t.name+'): '+((f.t.deposit&&(f.t.deposit.deductions||[]).length)?'damage recorded.':'no damage found.')+' '+line(calc(f.t)),f.l,f.t); sToast('Inspection saved'); refresh(); };
  window.dpEvac=(a,who)=>{ const f=find(a); if(!f||!f.t.moveOut) return; const {l,t}=f, m=t.moveOut; if(m.status!=='leaving') return;
    if(who==='caretaker'&&!m.inspected){ sToast('Inspect the unit first: record damage or tap "No damage found"'); return; }
    if(who==='caretaker'&&calc(t).ur>0){ sToast('Rent balance of '+K(calc(t).ur)+' is still owed. Clear it before sign-off.'); return; }
    const who2=who==='office'?'The '+(role()==='landlord'?'landlord':'agency'):who==='tenant'?t.name:'The caretaker';
    const msg=who==='office'?E(t.name)+' has left unit '+E(t.unit)+'.':who==='tenant'?'You have left unit '+E(t.unit)+' and handed it back.':'The tenant has left unit '+E(t.unit)+' and the unit is handed back.';
    ask({tone:'info',title:'Confirm evacuation?',msg:msg+' Only confirm if this is true.',yes:'Yes, confirm'},()=>{
      m[who+'Ok']=new Date().toISOString();
      if(who==='office'||who==='caretaker'||(m.tenantOk&&m.caretakerOk)){ m.status='evacuated'; m.evacAt=new Date().toISOString(); const c=calc(t); try{ if(window.rfArchive) rfArchive(l,t,c,who); }catch(e){} save();
        note('move_out',t.name+' has evacuated unit '+t.unit+' ('+l.name+'). '+line(c)+(c.refund>0?' Please pay the refund of '+K(c.refund)+'.':' No refund is due.'),l,t); sToast('Evacuation confirmed. The agent and landlord were told.'); }
      else { save(); note('move_out',who2+' confirmed '+(who==='tenant'?'they have left':'the unit is handed back')+' for unit '+t.unit+'. Waiting for the '+(who==='tenant'?'caretaker':'tenant')+'.',l,t); sToast('Confirmed. Waiting for the '+(who==='tenant'?'caretaker':'tenant')+'.'); }
      refresh(); }); };
  function steps(m,mode,from){ m=m||{}; const fin=m.status==='evacuated'||m.status==='refunded';
    const L=mode==='ct'?[['Leaving confirmed',!!(m.cOk||m.caretakerOk||m.officeOk||fin)],['Damage check',!!(m.inspected||fin)],['Settlement',fin]]
      :[['Inspected',!!m.inspected],['Tenant left',!!(m.tenantOk||m.officeOk)],['Caretaker confirmed',!!(m.caretakerOk||m.officeOk)],['Refund paid',m.status==='refunded']];
    const N=L.length; let n=0; L.forEach(x=>{ if(x[1]) n++; }); const nx=n<N?n:-1, pct=n===0?3:n>=N?100:Math.round((n-0.5)*100/N); steps.last=pct;
    return '<div class="dp-tube'+(n>=N?' full':'')+(N===3?' n3':'')+'" style="--p:'+pct+'%;--f:'+(from==null?0:from)+'%"><div class="tb-glass"><div class="tb-liq"><i class="tb-flow"></i><i class="tb-b b1"></i><i class="tb-b b2"></i><i class="tb-b b3"></i></div></div><div class="tb-nodes">'
      +L.map((x,i)=>'<span class="tb-n'+(x[1]?' on':'')+(i===nx?' next':'')+'"><i>'+(x[1]?'✓':i+1)+'</i><em>'+x[0]+'</em></span>').join('')+'</div></div>'; }
  /* tenant portal card */
  window.rfDepCard=function(p){
    const f=find(p.acct), t=f?f.t:null, d=(t&&t.deposit)||p.deposit||{amount:0,deductions:[]}, m=(t&&t.moveOut)||p.moveOut;
    window.__mfProf=window.__mfProf||{}; window.__mfProf[p.acct]=p;
    const c=calc(t||{deposit:d,rent:p.rent,paid:p.paid,history:p.history||[]}), ds=d.deductions||[], a=E(p.acct);
    let top, body='';
//#if app
    if(!m){ top='<span class="dp-chip">Held safely</span>'; body=(Number(d.amount)>0?'':'<p class="dp-p">No deposit is recorded for your unit yet. The caretaker will add it.</p>')+'<p class="dp-p">Your deposit is returned when you move out and the unit is checked, after any damage or unpaid rent is taken off.</p><div class="dp-acts"><button class="dp-b dp-evac" onclick="dpTenantLeave(\''+a+'\')">I am leaving</button></div>'; }
//#else
    if(!m){ top='<span class="dp-chip">'+(Number(d.amount)>0?'Held safely':'Not recorded yet')+'</span>'; body=(Number(d.amount)>0?'':'<p class="dp-p">No deposit is recorded for your unit yet. The caretaker will add it.</p>')+'<p class="dp-p">Your deposit is returned when you move out and the unit is checked, after any damage or unpaid rent is taken off.</p><div class="dp-acts"><button class="dp-b dp-evac" onclick="dpTenantLeave(\''+a+'\')">I am leaving</button></div>'; }
//#endif
    else {
      top=m.status==='refunded'?'<span class="dp-chip ok">Refund paid</span>':m.status==='evacuated'?'<span class="dp-chip ok">Evacuated</span>':'<span class="dp-chip warn">Leaving '+E(fmtD(m.date))+'</span>';
      body=steps(m)+'<div class="dp-bd"><div><span>Deposit held</span><b>'+K(c.amt)+'</b></div>'+ds.map(x=>'<div class="neg"><span>Damage: '+E(x.r)+'</span><b>− '+K(x.a)+'</b></div>').join('')+(c.ur?'<div class="neg"><span>Unpaid rent</span><b>− '+K(c.ur)+'</b></div>':'')+'<div class="tot"><span>You will be paid back</span><b>'+K(c.refund)+'</b></div></div>';
      if(c.short) body+='<p class="dp-p warn">The deposit does not cover everything. You still owe '+K(c.short)+'.</p>';
      if(m.status==='leaving') body+='<p class="dp-p">'+(m.tenantOk||m.officeOk?'You confirmed you have left. Waiting for the caretaker to confirm.':'When you have moved out and handed over the keys, tap the button below. The caretaker confirms from their side, then the agency pays your refund.')+'</p><p class="dp-p warn">If the caretaker, agent or landlord does not confirm, this is treated as a false alarm and you stay as a tenant.</p><div class="dp-acts">'+(m.tenantOk||m.officeOk?'':'<button class="dp-b pri dp-evac" onclick="dpEvac(\''+a+'\',\'tenant\')">I have evacuated</button>')+'<button class="dp-b" style="margin-top:8px" onclick="dpCancelLeave(\''+a+'\')">I changed my mind</button></div>';
      else if(m.status==='evacuated') body+='<p class="dp-p">Evacuation confirmed. The agency will now pay '+K(c.refund)+' to your M-Pesa'+(p.phone?' number':'')+'.</p>';
      else body+='<p class="dp-p ok">Refund of '+K(m.refund!=null?m.refund:c.refund)+' paid on '+E(fmtD(m.paidOn))+'.</p>';
    }
    return '<div class="panel tp-card dp-tc"><div class="tp-ct"><b>My deposit</b>'+top+'</div><div class="dp-big">'+K(c.amt)+'</div>'+(d.paidOn?'<div class="dp-sm">Paid on '+E(d.paidOn)+(d.by?' · recorded by '+E(d.byRole==='caretaker'?'the caretaker':d.byRole==='landlord'?'your landlord':d.byRole==='agent'?'the agency':d.by):'')+'</div>':'')+body+'</div>'; };

  /* ---------- pieces ---------- */
  const opts=(sel)=>'<option value="">Choose tenant</option>'+all().map(({l,t})=>'<option value="'+E(t.acct)+'">'+E(t.name)+' · Unit '+E(t.unit)+(lls().length>1?' · '+E(l.name):'')+'</option>').join('');
  function breakdown(t,editable){ const c=calc(t), d=t.deposit||{}, ds=d.deductions||[];
    return '<div class="dp-bd"><div><span>Deposit held</span><b>'+K(c.amt)+'</b></div>'+ds.map((x,i)=>'<div class="neg"><span>Damage: '+E(x.r)+(editable?' <a onclick="dpRmDamage(\''+E(t.acct)+'\','+i+')">remove</a>':'')+'</span><b>− '+K(x.a)+'</b></div>').join('')+(c.ur?'<div class="neg"><span>Unpaid rent</span><b>− '+K(c.ur)+'</b></div>':'')+'<div class="tot"><span>Refund due to tenant</span><b>'+K(c.refund)+'</b></div>'+(c.short?'<div class="warn">Deposit does not cover everything. Tenant still owes '+K(c.short)+'.</div>':'')+'</div>'; }
  function chip(t){ const m=t.moveOut; return m?(m.status==='refunded'?'<span class="dp-chip ok">Refunded</span>':m.status==='evacuated'?'<span class="dp-chip ok">Evacuated · pay refund</span>':'<span class="dp-chip warn">Moving out '+E(fmtD(m.date))+'</span>'):'<span class="dp-chip">Deposit held</span>'; }

  /* ---------- caretaker page ---------- */
  window.renderDeposits=function(){
    try{ if(typeof event!=='undefined'&&event&&event.currentTarget) setActiveNav(event.currentTarget); }catch(e){}
    window.__ctPage='deposits';
    const AG=role()==='agent', L0=lls(), l=L0[0]; if(!l){ document.getElementById('main').innerHTML='<div class="page-fade"><div class="panel empty-note">No property linked yet.</div></div>'; return; }
    const rows=all().filter(({t})=>!t.pending).filter(x=>!(AG&&window.dcLl)||x.l.id===window.dcLl), has=t=>Number(t.deposit&&t.deposit.amount)>0;
    const held=rows.filter(({t})=>has(t)), none=rows.filter(({t})=>!has(t)&&!t.moveOut), leaving=rows.filter(({t})=>t.moveOut&&t.moveOut.status!=='refunded');
    const total=held.reduce((a,{t})=>a+(Number(t.deposit.amount)||0),0);
    const kind=t=>{ const m=t.moveOut; return m?(m.status==='refunded'?'done':m.status==='evacuated'?'evac':'leave'):(has(t)?'held':'none'); };
    const label={held:'Held',none:'No deposit',leave:'Moving out',evac:'Pay refund',done:'Refunded'};
    const ico=p=>'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
    const ICO={held:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 9.5"/>',none:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',leave:'<path d="M14 4h5v16h-5"/><path d="M4 12h10M10 8l4 4-4 4"/>',evac:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/>',done:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
    const ini=n=>String(n||'?').replace(/[^A-Za-z ]/g,'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
    const tile=({t,l:LL})=>{ const k=kind(t), d=t.deposit||{}, c=calc(t), amt=c.amt, rent=Number(t.rent)||0;
      const pct=amt>0?Math.max(0,Math.min(100,Math.round(c.refund/amt*100))):0, eaten=Math.max(0,amt-c.refund);
      const body=k==='none'
        ?'<span class="dc-add"><i>'+ico('<path d="M12 5v14M5 12h14"/>')+'</i><b>Record deposit</b><small>Tap to add what '+E(String(t.name).split(' ')[0])+' paid</small></span>'
        :'<span class="dc-lab">'+(k==='leave'||k==='evac'||k==='done'?'Refund due':'Deposit held')+'</span><span class="dc-a">'+K(k==='held'?amt:c.refund)+'</span>'
          +'<span class="dc-meter"><i style="width:'+pct+'%"></i></span>'
          +'<span class="dc-kv"><span>'+(k==='held'?'Covers':'Deposit')+'</span><b>'+(k==='held'?(rent?(Math.round(amt/rent*10)/10)+' × rent':'-'):K(amt))+'</b></span>'
          +'<span class="dc-kv'+(eaten?' neg':'')+'"><span>'+(k==='held'?'Refund today':'Taken off')+'</span><b>'+(k==='held'?K(c.refund):(eaten?'− '+K(eaten):K(0)))+'</b></span>';
      return '<button type="button" class="dc-tile '+k+'" data-k="'+k+'" data-s="'+E((t.unit+' '+t.name+' '+(t.acct||'')+' '+(LL&&AG?LL.name:'')).toLowerCase())+'" onclick="dcOpen(\''+E(t.acct)+'\')">'
        +'<span class="dc-top"><span class="dc-u">'+E(t.unit)+'</span><span class="dc-st">'+ico(ICO[k])+'<span>'+label[k]+'</span></span></span>'
        +'<span class="dc-id"><span class="dc-av">'+E(ini(t.name))+'</span><span class="dc-n">'+E(String(t.name).replace(/\.$/,''))+'</span></span>'
        +body
        +'<span class="dc-foot"><span>'+(k==='none'?'Not recorded':d.paidOn?'Paid '+E(d.paidOn):'Recorded')+'</span><span class="dc-go">'+(k==='none'?'Add':'Open')+ico('<path d="M9 6l6 6-6 6"/>')+'</span></span></button>'; };
    const plots=(l.plots||[]).map(p=>({name:p.name,list:rows.filter(({t})=>t.plot===p.id)})).filter(g=>g.list.length);
    const left=rows.filter(({t})=>!(l.plots||[]).some(p=>p.id===t.plot));
    if(left.length) plots.push({name:plots.length?'Other units':(l.name||'Units'),list:left});
    plots.forEach(g=>g.list.sort((x,y)=>String(x.t.unit).localeCompare(String(y.t.unit),undefined,{numeric:true})));
    const RK={evac:0,leave:1,held:2,none:3,done:4}, urgS=g=>g.list.reduce((a,x)=>a+(kind(x.t)==='evac'?100:kind(x.t)==='leave'?10:0),0), urg=g=>g.list.reduce((a,x)=>a+(kind(x.t)==='evac'?100:kind(x.t)==='leave'?10:0),0);
    if(AG){ plots.length=0; L0.forEach(L=>{ if(window.dcLl&&L.id!==window.dcLl) return; const list=rows.filter(x=>x.l===L); if(list.length) plots.push({name:L.name,list,ll:true,L}); });
      const srt=(a,b)=>RK[kind(a.t)]-RK[kind(b.t)]||String(a.t.unit).localeCompare(String(b.t.unit),undefined,{numeric:true});
      plots.forEach(g=>{ g.list.sort(srt); const pl=g.L.plots||[], subs=pl.map(p=>({name:p.name,list:g.list.filter(x=>x.t.plot===p.id)})).filter(z=>z.list.length), rest=g.list.filter(x=>!pl.some(p=>p.id===x.t.plot));
        if(rest.length) subs.push({name:subs.length?'Other units':'Units',list:rest}); subs.sort((a,b)=>urgS(b)-urgS(a)||String(a.name).localeCompare(String(b.name))); g.subs=subs; });
      plots.sort((a,b)=>urg(b)-urg(a)||String(a.name).localeCompare(String(b.name))); }
    const gmeta=g=>{ if(!g.ll) return g.list.filter(x=>has(x.t)).length+' of '+g.list.length+' with a deposit'; const ev=g.list.filter(x=>kind(x.t)==='evac').length, lv=g.list.filter(x=>kind(x.t)==='leave').length, hd=g.list.reduce((a,x)=>a+(Number(x.t.deposit&&x.t.deposit.amount)||0),0);
      return (ev?'<em class="blue">'+ev+' to refund</em>':'')+(lv?'<em class="amb">'+lv+' moving out</em>':'')+'<span>'+K(hd)+' held · '+g.list.length+' unit'+(g.list.length===1?'':'s')+'</span>'; };
    const groups=plots.map(g=>'<div class="panel dc-plot"><div class="dc-ph"><b>'+E(g.name)+'</b><span class="dc-pm">'+gmeta(g)+'</span></div>'+(g.subs?g.subs.map(z=>'<div class="dc-sub"><div class="dc-subh"><i></i><b>'+E(z.name)+'</b><span>'+z.list.length+' unit'+(z.list.length===1?'':'s')+(urgS(z)?' · '+(z.list.filter(x=>kind(x.t)==='evac').length?z.list.filter(x=>kind(x.t)==='evac').length+' to refund':'')+(z.list.filter(x=>kind(x.t)==='leave').length?(z.list.filter(x=>kind(x.t)==='evac').length?', ':'')+z.list.filter(x=>kind(x.t)==='leave').length+' moving out':''):'')+'</span></div><div class="dc-grid">'+z.list.map(tile).join('')+'</div></div>').join(''):'<div class="dc-grid">'+g.list.map(tile).join('')+'</div>')+'</div>').join('');
    const groupsOld=plots.map(g=>'<div class="panel dc-plot"><div class="dc-ph"><b>'+E(g.name)+'</b><span>'+g.list.filter(x=>has(x.t)).length+' of '+g.list.length+' with a deposit</span></div><div class="dc-grid">'+g.list.map(tile).join('')+'</div></div>').join('');
    document.getElementById('main').innerHTML='<div class="page-fade"><div class="topline"><div><h1>'+(AG?'Move-outs':'Deposits')+'</h1><div class="ov-sub">'+(AG?'Every unit, grouped by landlord. Urgent ones come first.':E(l.name))+'</div></div></div>'
      +(AG&&window.dcPickHTML?window.dcPickHTML():'')+'<div class="panel dc-hero"><div class="dc-h1"><span>Held in total</span><b>'+K(total)+'</b><small>for '+held.length+' of '+rows.length+' tenant'+(rows.length===1?'':'s')+'</small></div>'
      +'<div class="dc-h2"><div><b>'+held.length+'</b><span>With deposit</span></div><div class="'+(none.length?'warn':'')+'"><b>'+none.length+'</b><span>Not recorded</span></div><div class="'+(leaving.length?'warn2':'')+'"><b>'+leaving.length+'</b><span>Moving out</span></div>'+(AG?'<div><b>'+K(leaving.reduce((a,{t})=>a+calc(t).refund,0))+'</b><span>To refund</span></div>':'')+'</div></div>'
      +'<div class="dc-bar"><div class="dc-search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="dcQ" type="search" placeholder="Search unit or tenant" oninput="dcFilter()" autocomplete="off"></div>'
      +'<div class="dc-chips" id="dcChips"><button type="button" class="on" data-f="all" onclick="dcChip(this)">All <b>'+rows.length+'</b></button><button type="button" data-f="held" onclick="dcChip(this)">Held <b>'+held.length+'</b></button><button type="button" data-f="none" onclick="dcChip(this)">Not recorded <b>'+none.length+'</b></button><button type="button" data-f="leave" onclick="dcChip(this)">Moving out <b>'+leaving.length+'</b></button>'+(AG?'<button type="button" data-f="done" onclick="dcChip(this)">Refunded <b>'+rows.filter(({t})=>kind(t)==='done').length+'</b></button>':'')+'</div></div>'
      +dcStepHTML()+(groups||'<div class="panel empty-note">No tenants yet. Units appear here once tenants are added.</div>')+'<div class="empty-note dc-none" id="dcNone" hidden>Nothing matches.</div></div>';
  };
  window.dcFilter=()=>{ const q=(document.getElementById('dcQ')||{value:''}).value.trim().toLowerCase(), c=document.querySelector('#dcChips .on'), f=c?c.dataset.f:'all'; let n=0;
    document.querySelectorAll('.dc-tile').forEach(x=>{ const k=x.dataset.k, ok=(f==='all'||(f==='leave'?(k==='leave'||k==='evac'):f===k))&&(!q||x.dataset.s.indexOf(q)>=0); x.style.display=ok?'':'none'; if(ok) n++; });
    document.querySelectorAll('.dc-sub').forEach(p=>{ p.style.display=[].some.call(p.querySelectorAll('.dc-tile'),x=>x.style.display!=='none')?'':'none'; });
    document.querySelectorAll('.dc-plot').forEach(p=>{ p.style.display=[].some.call(p.querySelectorAll('.dc-tile'),x=>x.style.display!=='none')?'':'none'; });
    const e=document.getElementById('dcNone'); if(e) e.hidden=n>0; };
  window.dcChip=b=>{ document.querySelectorAll('#dcChips button').forEach(x=>x.classList.toggle('on',x===b)); dcFilter(); };
  let dcSel=null, dcPrev=0;
  function dcStepHTML(){ return ''; }
  function dcStepHTML_old(){ const f=dcSel&&find(dcSel); if(!f) return ''; const t=f.t;
    const h='<div class="panel dc-steps" id="dcStep"><div class="dc-sth"><b>Unit '+E(t.unit)+' · '+E(t.name)+'</b><span>Move-out progress</span></div>'+steps(t.moveOut||{},'ct',dcPrev)+'</div>'; dcPrev=steps.last; return h; }
  function dcShow(a){ if(a!==dcSel) dcPrev=0; dcSel=a; const old=document.getElementById('dcStep'); if(old) old.remove(); const h=dcStepHTML(); if(!h) return;
    const bar=document.querySelector('.dc-bar'); if(bar) bar.insertAdjacentHTML('afterend',h); }
  window.dcLeaving=a=>{ closeD(); setTimeout(()=>window.dpLeave(a),120); };
  /* ---------- caretaker move-out wizard: confirm leaving -> damage check -> settlement ---------- */
  const fn1=t=>String(t.name||'').split(' ')[0];
  const wzHead=(t,n,sub)=>'<div class="wz-h"><span class="dc-sh-u">'+E(t.unit)+'</span><div><b>'+E(t.name)+'</b><small>'+sub+'</small></div><button type="button" class="wz-x" onclick="dpClose()" aria-label="Close">×</button></div><div class="wz-dots">'+[1,2,3].map(i=>'<i class="'+(i<n?'done':i===n?'cur':'')+'"></i>').join('')+'<span>Step '+n+' of 3</span></div>';
  function wzCard(h){ dlg('<div class="wz">'+h+'</div>'); }
  function wzResult(ok,title,sub,next){ const c=document.querySelector('#dp-dlg .dp-card'); if(!c){ if(next) next(); return; }
    c.innerHTML='<div class="wz-res '+(ok?'ok':'no')+'"><svg viewBox="0 0 52 52" aria-hidden="true"><circle class="wz-c" cx="26" cy="26" r="23"/>'+(ok?'<path class="wz-p" d="M15 27l8 8 14-17"/>':'<path class="wz-p" d="M17 17l18 18M35 17L17 35"/>')+'</svg><h3>'+E(title)+'</h3><p>'+E(sub||'')+'</p></div>';
    setTimeout(()=>{ closeD(); if(next) next(); },1150); }
  const wzNext=(fnc,a)=>{ refresh(); setTimeout(()=>{ if(find(a)&&find(a).t.moveOut) fnc(a); },1500); };
  window.wzStage=a=>{ const f=find(a); if(!f||!f.t.moveOut) return; const m=f.t.moveOut; if(m.status!=='leaving') return; dcShow(a); (!(m.cOk)?window.wzLeave:!m.inspected?window.wzDamage:window.wzSettle)(a); };
  window.wzLeave=a=>{ const f=find(a); if(!f) return; const t=f.t;
    wzCard(wzHead(t,1,'Unit '+E(t.unit)+' · '+E(f.l.name))+'<div class="wz-ico"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h5v16h-5"/><path d="M4 12h10M10 8l4 4-4 4"/></svg></div><h3 class="wz-t">Is '+E(fn1(t))+' leaving?</h3><p class="wz-p">Confirm that <b>'+E(t.name)+'</b> is moving out of unit '+E(t.unit)+'. The agent and landlord will be told.</p>'
      +'<div class="wz-yn"><button type="button" class="wz-no" onclick="wzYN(\''+E(a)+'\',false)"><i>✕</i>No</button><button type="button" class="wz-yes" onclick="wzYN(\''+E(a)+'\',true)"><i>✓</i>Yes, leaving</button></div>'); };
  window.wzYN=(a,yes)=>{ const f=find(a); if(!f) return; const {l,t}=f;
    if(yes){ if(!t.moveOut) startMoveOut(a,isoToday()); t.moveOut.cOk=new Date().toISOString(); save(); note('move_out',(session.name||'The caretaker')+' confirmed that '+t.name+' (unit '+t.unit+') is leaving.',l,t);
      wzResult(true,'Leaving confirmed','Next: check the unit for damage',()=>wzNext(window.wzDamage,a)); }
    else { if(t.moveOut&&t.moveOut.status==='leaving'){ delete t.moveOut; save(); note('move_out','False alarm: '+t.name+' (unit '+t.unit+') is not moving out. Caretaker said no.',l,t); }
      dcSel=null; dcPrev=0; wzResult(false,'Not leaving','Nothing was changed',()=>refresh()); } };

  function wzDmgBody(t){ const c=calc(t), d=t.deposit||{}, ds=d.deductions||[], amt=c.amt||0, pc=v=>amt>0?Math.min(100,v/amt*100):0;
    const dg=pc(c.ded), ug=Math.min(100-dg,pc(c.ur)), gg=Math.max(0,100-dg-ug);
    return {g:gg,d:dg,u:ug,
      leg:'<span><i class="g"></i>Back to tenant <b>'+K(c.refund)+'</b></span>'+(c.ded?'<span><i class="d"></i>Damage <b>'+K(c.ded)+'</b></span>':'')+(c.ur?'<span><i class="u"></i>Unpaid rent <b>'+K(c.ur)+'</b></span>':''),
      list:ds.map((x,i)=>'<div class="wz-row"><em class="d">!</em><span>'+E(x.r)+'</span><b>− '+K(x.a)+'</b><button type="button" class="wz-rm" onclick="wzRm(\''+E(t.acct)+'\','+i+')" aria-label="Remove">×</button></div>').join('')+(c.ur?'<div class="wz-row"><em class="u">KSh</em><span>Unpaid rent<small>Taken off automatically</small></span><b>− '+K(c.ur)+'</b><i></i></div>':''),
      warn:c.short?'<div class="wz-warn"><b>Not enough deposit.</b> '+E(fn1(t))+' will be asked to pay <b>'+K(c.short)+'</b>.</div>':'',
      refund:K(c.refund), none:!ds.length}; }
  function wzDmgPaint(t){ const b=wzDmgBody(t), q=id=>document.getElementById(id); if(!q('wzL')) return;
    q('wzL').textContent=b.refund; q('wzL').className=b.refund==='KSh 0'?'z':''; q('wzMg').style.width=b.g+'%'; q('wzMd').style.width=b.d+'%'; q('wzMu').style.width=b.u+'%'; q('wzLeg').innerHTML=b.leg; q('wzList').innerHTML=b.list; q('wzWarn').innerHTML=b.warn;
    q('wzBtns').innerHTML=b.none?'<button type="button" class="wz-none" onclick="wzNone(\''+E(t.acct)+'\')"><i>✓</i>No damage found</button>':'<button type="button" class="wz-go" onclick="wzCont(\''+E(t.acct)+'\')">Continue<i>›</i></button>'; }
  const WZQ=[['Window','▦'],['Door','▮'],['Paint','▤'],['Cleaning','✦'],['Keys','⚷'],['Plumbing','◍'],['Electrical','ϟ']];
  window.wzQ=(r)=>{ const i=document.getElementById('wzR'); if(!i) return; i.value=r; document.querySelectorAll('.wz-q button').forEach(x=>x.classList.toggle('on',x.dataset.r===r)); const c=document.getElementById('wzA'); if(c) c.focus(); };
  window.wzDamage=a=>{ const f=find(a); if(!f) return; const t=f.t, c=calc(t);
    wzCard(wzHead(t,2,'Unit '+E(t.unit)+' · damage check')+'<h3 class="wz-t">Any damage or expenses?</h3><p class="wz-p">Add each one. It comes off '+E(fn1(t))+"'s deposit straight away.</p>"
      +'<div class="wz-dep"><div class="wz-dtop"><div><small>Deposit held</small><b>'+K(c.amt)+'</b></div><div class="r"><small>Left for tenant</small><b id="wzL">'+K(c.refund)+'</b></div></div>'
      +'<div class="wz-meter"><i class="g" id="wzMg"></i><i class="d" id="wzMd"></i><i class="u" id="wzMu"></i></div><div class="wz-leg" id="wzLeg"></div><div id="wzList" class="wz-list"></div><div id="wzWarn"></div></div>'
      +'<div class="wz-add-h">Add damage or expense</div><div class="wz-q">'+WZQ.map(x=>'<button type="button" data-r="'+x[0]+'" onclick="wzQ(\''+x[0]+'\')"><i>'+x[1]+'</i>'+x[0]+'</button>').join('')+'</div>'
      +'<div class="wz-form"><label class="wz-f"><span>What was it?</span><input id="wzR" placeholder="e.g. Broken window" autocomplete="off"></label><div class="wz-f2"><label class="wz-f"><span>Cost</span><div class="wz-kes"><em>KSh</em><input id="wzA" type="number" inputmode="numeric" min="1" placeholder="0"></div></label><button type="button" class="wz-add" onclick="wzAdd(\''+E(a)+'\')"><i>+</i>Add</button></div><div id="wzE" class="dp-err"></div></div>'
      +'<div id="wzBtns" class="wz-btns"></div>');
    wzDmgPaint(t); const m=t.moveOut; if(m) m.inspected=false; };
  window.wzAdd=a=>{ const f=find(a); if(!f) return; const r=document.getElementById('wzR').value.trim(), n=Math.round(Number(document.getElementById('wzA').value)||0), e=document.getElementById('wzE');
    if(!r||n<=0){ e.textContent='Add what it was and the cost.'; return; } e.textContent=''; addDamage(a,r,n); if(f.t.moveOut) f.t.moveOut.inspected=false;
    document.getElementById('wzR').value=''; document.getElementById('wzA').value=''; wzDmgPaint(f.t); document.getElementById('wzR').focus(); };
  window.wzRm=(a,i)=>{ const f=find(a); if(!f||!f.t.deposit) return; f.t.deposit.deductions.splice(i,1); save(); wzDmgPaint(f.t); };
  window.wzNone=a=>{ const f=find(a); if(!f) return; const {l,t}=f; t.moveOut.inspected=true; save(); note('move_out',(session.name||'The caretaker')+' inspected unit '+t.unit+' ('+t.name+'): no damage found. '+line(calc(t)),l,t);
    wzResult(true,'All clear','No damage or expenses',()=>wzNext(window.wzSettle,a)); };
  window.wzCont=a=>{ const f=find(a); if(!f) return; const {l,t}=f, c=calc(t); t.moveOut.inspected=true; save(); note('move_out',(session.name||'The caretaker')+' finished inspecting unit '+t.unit+' ('+t.name+'): damage '+K(c.ded)+'. '+line(c),l,t);
    wzResult(true,'Damage saved',K(c.ded)+' taken off the deposit',()=>wzNext(window.wzSettle,a)); };

  window.wzSettle=a=>{ const f=find(a); if(!f) return; const t=f.t, c=calc(t), ds=(t.deposit&&t.deposit.deductions)||[], short=c.short>0;
    const rows='<div class="wz-row"><span>Deposit held</span><b>'+K(c.amt)+'</b><i></i></div>'+ds.map(x=>'<div class="wz-row"><span>'+E(x.r)+'</span><b>− '+K(x.a)+'</b><i></i></div>').join('')+(c.ur?'<div class="wz-row"><span>Unpaid rent</span><b>− '+K(c.ur)+'</b><i></i></div>':'');
    wzCard(wzHead(t,3,'Unit '+E(t.unit)+' · settlement')+'<div class="wz-big '+(short?'bad':'good')+'"><small>'+(short?E(fn1(t))+' must pay':'Pay back to '+E(fn1(t)))+'</small><b>'+K(short?c.short:c.refund)+'</b><span>'+(short?'The deposit is fully used up. '+E(fn1(t))+' will be notified to pay this.':(c.ded||c.ur?'Deposit after damage and unpaid rent.':'Full deposit, nothing taken off.'))+'</span></div>'
      +'<div class="wz-list sum">'+rows+'</div><div class="wz-btns two"><button type="button" class="wz-back" onclick="wzDamage(\''+E(a)+'\')">‹ Back</button><button type="button" class="wz-go" onclick="wzFinish(\''+E(a)+'\')">'+(short?'Confirm and notify tenant':'Confirm')+'</button></div>'); };
  window.wzFinish=a=>{ const f=find(a); if(!f) return; const {l,t}=f, m=t.moveOut, c=calc(t); if(!m) return;
    m.caretakerOk=new Date().toISOString(); m.cOk=m.cOk||m.caretakerOk; m.inspected=true; m.status='evacuated'; m.evacAt=new Date().toISOString(); m.owes=c.short; try{ if(window.rfArchive) rfArchive(l,t,c,'caretaker'); }catch(e){} save();
    note('move_out',t.name+' has evacuated unit '+t.unit+' ('+l.name+'). '+line(c)+(c.refund>0?' Please pay the refund of '+K(c.refund)+'.':c.short>0?' No refund is due.':' No refund is due.'),l,t);
    if(c.short>0) note('move_out','Dear '+t.name+', after damage and unpaid rent your deposit for unit '+t.unit+' falls short by '+K(c.short)+'. Please pay '+K(c.short)+' to the agency.',l,t);
    wzResult(true,c.short>0?'Tenant notified':'Settled',c.short>0?E(fn1(t))+' was asked to pay '+K(c.short):K(c.refund)+' goes back to '+fn1(t),()=>{ refresh(); }); };
  function dcForm(a,again){ const f=find(a); if(!f) return; const t=f.t, d=t.deposit||{};
    dlg('<div class="dc-sh"><span class="dc-sh-u">'+E(t.unit)+'</span><div><h3>'+(again?'Change deposit':'Record deposit')+'</h3><p>'+E(t.name)+' · Unit '+E(t.unit)+'</p></div></div>'
      +'<input type="hidden" id="dpTen" value="'+E(a)+'"><label>Amount paid (KSh)<input id="dpAmt" type="number" inputmode="numeric" min="0" placeholder="e.g. 20000" value="'+(Number(d.amount)>0?E(d.amount):'')+'"></label>'
      +'<label>Date received<input id="dpWhen" type="date" value="'+isoToday()+'"></label><div id="dpErr" class="dp-err"></div>'
      +'<div class="dp-acts"><button class="dp-b" onclick="dpClose()">Cancel</button><button class="dp-b pri" onclick="dcSave()">Save deposit</button></div>'); setTimeout(()=>{ const i=document.getElementById('dpAmt'); if(i) i.focus(); },60); }
  window.dcSave=()=>{ dpRecord(); const o=document.getElementById('dp-dlg'), er=document.getElementById('dpErr'); if(o&&er&&!er.textContent) closeD(); };
  window.dcOpen=a=>{ const f=find(a); if(!f) return; const t=f.t, m=t.moveOut, d=t.deposit||{};
    if(!(Number(d.amount)>0)&&!m){ dcForm(a,false); return; }
    const nm=String(t.name).replace(/\.$/,''), fn=nm.split(' ')[0], AA=E(a);
    const mic=p=>'<div class="mq-ic"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg></div>';
    if(m&&m.status!=='refunded'&&window.rfMoveFlow){ const stp=m.status==='evacuated'||m.caretakerOk?'Waiting to pay the refund':!m.inspected?'Next: inspect the unit':'Next: confirm the tenant has left';
      dlg('<div class="mq">'+mic('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M3 12h11M10 8l4 4-4 4"/>')+'<h3>'+E(fn)+' is moving out</h3><p>Unit '+E(t.unit)+(m.date?' · leaving '+E(String(m.date).slice(0,10)):'')+'<br>'+stp+'</p>'
        +'<div class="mq-acts"><button class="mq-b yes" onclick="dpClose();setTimeout(()=>rfMoveFlow.open(\''+AA+'\',false),150)">Continue move-out</button><button class="mq-b no" onclick="dpClose()">Close</button></div></div>'); return; }
    if(!m){ dlg('<div class="mq">'+mic('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M3 12h11M10 8l4 4-4 4"/>')+'<h3>Is '+E(fn)+' moving out?</h3><p>Unit '+E(t.unit)+'. If yes, the agent and landlord are told and the move-out steps start.</p>'
        +'<label class="mq-d">Move-out date<input id="dpDate" type="date" value="'+isoToday()+'"></label>'
        +'<div class="mq-acts"><button class="mq-b yes" onclick="dpLeaveGo(\''+AA+'\')"><span>✓</span> Yes, moving out</button><button class="mq-b no" onclick="dpClose()"><span>✕</span> No</button></div>'
        +'<button class="mq-l" onclick="dcChange(\''+AA+'\')">Change deposit amount</button></div>'); return; }
    const acts=!m?'<button class="dp-b pri" onclick="dcLeaving(\''+E(a)+'\')">Tenant is leaving</button><button class="dp-b" onclick="dcChange(\''+E(a)+'\')">Change amount</button>'
      :m.status==='refunded'?(role()==='agent'?'<button class="dp-b pri" onclick="dpClose();rfDeposit(\''+E(a)+'\')">Review and print</button>':''):m.status!=='leaving'?'':'<button class="dp-b" onclick="dpClose();dpDamage(\''+E(a)+'\')">Record damage</button>'+(m.inspected?'':'<button class="dp-b" onclick="dpInspect(\''+E(a)+'\');dpClose()">No damage found</button>')+(m.caretakerOk?'<span class="dp-note">You confirmed. Waiting for the tenant.</span>':'<button class="dp-b pri dp-evac" onclick="dpClose();dpEvac(\''+E(a)+'\',\'caretaker\')">Confirm evacuation</button>')+'<button class="dp-b" onclick="dpClose();dpCancelLeave(\''+E(a)+'\')">False alarm</button>';
    dlg('<div class="dc-sh"><span class="dc-sh-u">'+E(t.unit)+'</span><div><h3>'+E(t.name)+'</h3><p>Unit '+E(t.unit)+(d.paidOn?' · paid '+E(d.paidOn):'')+'</p></div>'+chip(t)+'</div>'
      +breakdown(t,!!m&&m.status!=='refunded')+'<div class="dp-acts">'+acts+'<button class="dp-b" onclick="dpClose()">Close</button></div>'); };
  window.dcChange=a=>dcForm(a,true);

  /* ---------- agent + landlord page ---------- */
  window.renderMoveouts=function(){
    if((role()==='caretaker'||role()==='agent')&&window.renderDeposits) return window.renderDeposits.apply(this,arguments);
    try{ if(typeof event!=='undefined'&&event&&event.currentTarget) setActiveNav(event.currentTarget); }catch(e){}
    const rows=all().filter(({t})=>t.moveOut), live=rows.filter(({t})=>t.moveOut.status!=='refunded'), done=rows.filter(({t})=>t.moveOut.status==='refunded');
    const heldAll=all().reduce((a,{t})=>a+(Number(t.deposit&&t.deposit.amount)||0),0), due=live.reduce((a,{t})=>a+calc(t).refund,0), agent=role()==='agent'||role()==='landlord';
    const card=({l,t})=>{ const m=t.moveOut, fin=m.status==='refunded';
      return '<div class="panel dp-mo"><div class="dp-h"><span class="dp-av">'+E(String(t.name).split(/\s+/).slice(0,2).map(w=>w.charAt(0)).join('').toUpperCase())+'</span><div><b>'+E(t.name)+'</b><small>Unit '+E(t.unit)+' · '+E(((l.plots||[]).find(pl=>pl.id===t.plot)||{}).name||l.name)+(m.date?' · leaving '+E(fmtD(m.date)):'')+'</small></div>'+chip(t)+'</div>'+breakdown(t,agent&&!fin)
        +(fin?'<div class="dp-done">Refund of '+K(m.refund)+' paid on '+E(fmtD(m.paidOn))+'.</div>':'')
        +steps(m)+'<div class="dp-acts"><button class="dp-b" onclick="rfMoveFlow.open(\''+E(t.acct)+'\')">Live view</button>'+(m.status==='leaving'?'<button class="dp-b pri dp-evac" onclick="dpEvac(\''+E(t.acct)+'\',\'office\')">Confirm evacuation</button><button class="dp-b" onclick="dpCancelLeave(\''+E(t.acct)+'\')">False alarm</button>':'')+(agent?(fin?'<button class="dp-b" onclick="rfMoveOut(\''+E(t.acct)+'\')">Complete move-out</button>':(m.status==='evacuated'?'<button class="dp-b pri" onclick="dpPaid(\''+E(t.acct)+'\')">'+(calc(t).refund>0?'Mark refund paid':'Close out, no refund')+'</button>':'<span class="dp-note">Refund can be paid after evacuation is confirmed.</span>')+'<button class="dp-b" onclick="dpDamage(\''+E(t.acct)+'\')">Add damage</button><button class="dp-b" onclick="rfDeposit(\''+E(t.acct)+'\')">Review and print</button>'):(fin?'':m.status==='evacuated'?'<span class="dp-note">The agency will pay the refund.</span>':''))+'</div></div>'; };
    const stat=(l,v,sub,tone)=>'<div class="panel mo-stat"><span>'+l+'</span><b'+(tone?' class="'+tone+'"':'')+'>'+v+'</b><small>'+sub+'</small></div>';
    document.getElementById('main').innerHTML='<div class="page-fade"><div class="topline"><div><h1>Move-outs</h1><div class="ov-sub">Deposits, refunds and tenants who are leaving</div></div></div>'
      +'<div class="mo-stats">'+stat('Leaving',live.length,live.length===1?'tenant moving out':'tenants moving out','')+stat('To refund',K(due),'after unpaid rent and damage',due>0?'ok':'')+stat('Held in deposits',K(heldAll),'across all tenants','')+'</div>'
      +'<div class="mo-grid"><div class="mo-main">'
      +(live.length?live.map(card).join(''):'<div class="panel empty-note">Nobody is moving out right now. When a tenant is marked as leaving, they appear here with the deposit and refund.</div>')
      +(done.length?'<div class="dp-sec">Refunded</div>'+done.map(card).join(''):'')+'</div>'
      +'<aside class="mo-side"><div class="panel ct-form"><div class="panel-head">Record a deposit</div><div class="ct-body"><div class="ct-lab">Tenant</div><select id="dpTen" class="ct-in">'+opts()+'</select><div class="ct-lab">Amount paid (KSh)</div><input id="dpAmt" class="ct-in" type="number" inputmode="numeric" min="0" placeholder="e.g. 20000"><div class="ct-lab">Date received</div><input id="dpWhen" class="ct-in" type="date" value="'+isoToday()+'"><div id="dpErr" class="ct-err"></div><button type="button" class="primary-btn" onclick="dpRecord()">Save deposit</button></div></div>'
      +(agent?'<div class="panel ct-form"><div class="panel-head">A tenant is leaving</div><div class="ct-body"><select id="dpTen2" class="ct-in">'+opts()+'</select><button type="button" class="primary-btn" onclick="dpStart()">Start move-out</button></div></div>':'')
      +'</aside></div></div>';
  };

  /* ---------- nav + overview alert ---------- */
  const _nav=window.buildNav; window.buildNav=function(){ const r=_nav.apply(this,arguments); const n=document.getElementById('navItems'); if(!n||!session) return r;
    if(role()==='caretaker') n.insertAdjacentHTML('beforeend','<div class="nav-item" onclick="renderDeposits()"><span class="dot"></span>Deposits</div>');
//#if app
    /* no Move-outs item in the agent menu */
//#else
    else if(role()==='agent'){ const c=all().filter(({t})=>t.moveOut&&t.moveOut.status!=='refunded').length; n.insertAdjacentHTML('beforeend','<div class="nav-item" onclick="renderMoveouts()"><span class="dot"></span>Move-outs'+(c?' <span class="dp-badge">'+c+'</span>':'')+'</div>'); }
//#endif
    return r; };
  function alertPanel(){ return ''; /* overview banner removed */ const live=all().filter(({t})=>t.moveOut&&t.moveOut.status!=='refunded'); if(!live.length) return '';
    return '<div class="panel dp-al" onclick="renderMoveouts()"><div class="dp-alh"><b>'+live.length+' tenant'+(live.length===1?' is':'s are')+' moving out</b><span>Open</span></div>'+live.slice(0,3).map(({l,t})=>'<div class="dp-alr"><span>'+E(t.name)+' · Unit '+E(t.unit)+'</span><b>Refund '+K(calc(t).refund)+'</b></div>').join('')+'</div>'; }
  ['renderAgentOverview','renderLandlordOverview'].forEach(n=>{ const o=window[n]; if(typeof o!=='function') return; window[n]=function(){ const r=o.apply(this,arguments); try{ const h=alertPanel(), pf=document.querySelector('#main .page-fade'); if(h&&pf){ const tl=pf.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend',h); else pf.insertAdjacentHTML('afterbegin',h); } }catch(e){ console.warn(e); } return r; }; });
  window.rfMoveOut=a=>{ const f=find(a); if(!f) return; ask({title:'Complete move-out?',msg:'This removes '+E(f.t.name)+' and their payment history from RentFlow. Print the statement first if you need it.',yes:'Complete move-out'},()=>{ f.l.tenants.splice(f.l.tenants.indexOf(f.t),1); save(); const o=document.getElementById('rf-dlg'); if(o) o.remove(); if(typeof closeTenantModal==='function') closeTenantModal(); const n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); sToast('Move-out completed'); }); };
  window.rfMoveCalc=calc;
  window.rfDepInfo=a=>{ const f=find(a); return f?{l:f.l,t:f.t,c:calc(f.t),d:f.t.deposit||null,m:f.t.moveOut||null}:null; };
})();
