/* ---------- system logo (agent can change it) ---------- */
function applyLogo(){
  const logo=(SET.agency&&SET.agency.logo)||'';
  document.querySelectorAll('.auth-mark,.brand-mini .mark').forEach(el=>{
    if(el.dataset.rf==null) el.dataset.rf=el.textContent;
    if(logo){ el.textContent=''; el.classList.add('rf-custom'); el.style.background='center/contain no-repeat url("'+logo+'")'; el.style.boxShadow='none'; }
    else { el.textContent=el.dataset.rf; el.classList.remove('rf-custom'); el.style.background=''; el.style.boxShadow=''; }
  });
  if(logo){ let ic=document.querySelector('link[rel~="icon"]'); if(!ic){ ic=document.createElement('link'); ic.rel='icon'; document.head.appendChild(ic); } ic.href=logo; }
}
function sLogo(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  if(!/^image\//.test(f.type)){ alert('Please choose an image file (PNG, JPG, SVG or WebP).'); inp.value=''; return; }
  const rd=new FileReader();
  rd.onload=()=>{ const img=new Image(); img.onload=()=>{
    const S=256, c=document.createElement('canvas'); c.width=c.height=S;
    const r=Math.min(S/img.width,S/img.height), w=img.width*r, h=img.height*r;
    c.getContext('2d').drawImage(img,(S-w)/2,(S-h)/2,w,h);
    SET.agency.logo=c.toDataURL('image/png'); setSave(); applyLogo(); renderSettings('agency'); sToast('Logo updated');
  }; img.onerror=()=>alert('I could not read that image.'); img.src=rd.result; };
  rd.readAsDataURL(f); inp.value='';
}
function sLogoReset(){ SET.agency.logo=''; setSave(); applyLogo(); renderSettings('agency'); sToast('Logo reset'); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',applyLogo); else applyLogo();

function rfDemoToggle(on){
  try{ localStorage.setItem('rf_mode_dev',on?'demo':'live'); localStorage.setItem('rf_mode',on?'demo':'live'); localStorage.removeItem('rf_data'); localStorage.removeItem('rf_settings'); }catch(e){}
  sToast(on?'Demo mode on. Reloading...':'Demo mode off. Reloading...');
  setTimeout(function(){ location.reload(); },700);
}
function renderSettings(sub){
  setActiveNav([...document.querySelectorAll('.nav-item')].find(n=>/Settings/.test(n.textContent))||null);
  const full=true, money1=v=>+(v*100).toFixed(2);
  const I=d=>'<svg viewBox="0 0 24 24">'+d+'</svg>';
  const IC={ag:I('<path d="M4 21V7l8-4 8 4v14M9 21v-6h6v6"/>'),cm:I('<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>'),lt:I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),db:I('<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>'),py:I('<path d="M3 6h18v12H3zM3 10h18"/>'),lu:I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),ct:I('<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>'),rm:I('<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'),tm:I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M17 5a3.5 3.5 0 0 1 0 7M21.5 20c0-2.6-1.5-4.4-4-5.2"/>')};
  IC.ai=I('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.1 2.1.8-2.1.8L18 21l-.8-2.3-2.1-.8 2.1-.8z"/>');
  IC.qr=I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4"/>');
  IC.mo=I('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M10 17l5-5-5-5M15 12H3"/>');
  IC.mp=I('<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9.5 5.5h5"/><path d="M9.5 15l1.8 1.8 3.2-3.6"/>');
  const CH='<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', BK='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const R=(ic,t,sb,fn,soon)=>`<button class="sg-row${soon?' dis':''}" type="button" ${soon?'':'onclick="'+fn+'"'}><span class="sg-ic">${IC[ic]}</span><span class="sg-tx"><b>${t}</b><small>${sb}</small></span>${soon?'<span class="sg-soon">Soon</span>':'<span class="sg-chev">'+CH+'</span>'}</button>`;
  const M=(ic,t,sb,fn,tone,val,kind)=>`<button class="sg-row" type="button" onclick="${fn}"><span class="sg-ic tn-${tone}">${IC[ic]}</span><span class="sg-tx"><b>${t}</b><small>${sb}</small></span>${val?'<span class="sg-val '+(kind||'')+'">'+val+'</span>':''}<span class="sg-chev">${CH}</span></button>`;
  const F=(l,path,v,type,suf)=>`<label class="sg-field"><span>${l}</span><span class="sg-in"><input type="${type||'text'}" value="${SE(v)}" ${type==='number'?'min="0" step="any" inputmode="decimal"':''} onchange="sSet('${path}',this)">${suf||''}</span></label>`;
  const SW=(on,fn)=>`<label class="sw"><input type="checkbox" ${on?'checked':''} onchange="${fn}"><i></i></label>`;
  const head=(t)=>`<div class="pf-top"><button class="pf-back" type="button" onclick="renderSettings()" aria-label="Back">${BK}</button><h1>${t}</h1><span></span></div>`;
  let h='';
  if(!sub){
    const th=getStoredTheme()||'auto', av=session.photo?` style="background-image:url(${session.photo})"`:'';
    const scope=full?DATA.landlords:DATA.landlords.filter(l=>l.id===session.landlordId);
    const ten=scope.reduce((a,l)=>a+l.tenants.length,0);
    const due=scope.reduce((a,l)=>a+l.tenants.reduce((b,t)=>b+(t.rent||0),0),0);
    const got=scope.reduce((a,l)=>a+l.tenants.reduce((b,t)=>b+(t.paid||0),0),0);
    const pct=due?Math.round(got/due*100):0;
    const payN=DATA.landlords.filter(l=>l.paybill).length, evLab={off:'No photo',optional:'Optional',required:'Required'}[SET.agency.evidence||'optional']||'Optional';
    const remS=SET.remind||{}, remQ=(window.rfRemQueue?rfRemQueue().ready.length:0), remVal=remS.on===false?'Off':(remQ?remQ+' to send':'On'), remKind=remS.on===false?'':(remQ?'warn':'on');
    const nPeople=accounts.filter(a=>a.role!=='agent').length;
    const hs=(v,l)=>`<div class="settings-stat"><div class="settings-stat-value">${v}</div><div class="settings-stat-label">${l}</div></div>`;
    h=`<h1 class="s-title">Settings</h1>
    <div class="sg settings-hero-panel"><div class="settings-hero-glow"></div>
      <div class="settings-hero"><span class="settings-hero-avatar"${av}>${session.photo?'':SE(initials(session.name))}</span>
        <span class="settings-hero-info"><div class="settings-hero-name">${SE(session.name)}</div>
        <div class="settings-hero-meta"><span class="role-pill">${SE(roleLabel(session.role))}</span><span class="settings-hero-agency">${SE((full&&(SET.agency.name||session.agencyName))||session.email||'')}</span></div></span>
        <button class="sg-chev" type="button" style="margin-left:auto;border:0;background:none;cursor:pointer" onclick="renderAgentProfile()" aria-label="Edit profile">${CH}</button></div>
      <div class="settings-stat-row">${hs(scope.length,scope.length===1?'Landlord':'Landlords')}${hs(ten,ten===1?'Tenant':'Tenants')}${hs(pct+'%','Collected')}</div>
    </div>
    <button class="pf-sec" type="button" style="margin-top:-8px" onclick="renderAgentProfile()">Edit profile, photo and password</button>`
    +(full?`<div class="sg-t">Business</div><div class="sg">${M('ag','Agency','Name, contact and receipt footer',"renderSettings('agency')",'teal',SE(SET.agency.name)||'Not set',SET.agency.name?'':'warn')}${M('py','Payments','Paybill per landlord, account per unit',"renderSettings('payments')",'blue',payN+' of '+DATA.landlords.length+' set',payN===DATA.landlords.length?'on':'')}${M('ct','Caretaker','Expense photos and caretaker logins',"renderSettings('caretaker')",'violet',evLab)}${M('rm','SMS','Automatic invoices and reminders to tenants',"renderSettings('sms')",'teal',(window.rfSmsOn&&rfSmsOn())?'On':'Off',(window.rfSmsOn&&rfSmsOn())?'on':'')}${session.role==='agent'&&window.rfLuCount?M('lu','Link up','Connect landlords, caretakers and staff',"renderSettings('linkup')",'teal',rfLuCount()?rfLuCount()+' waiting':'',rfLuCount()?'warn':''):''}</div>
    ${(session.role==='agent'||session.role==='finance')?`<div class="sg-t">Bulk actions</div><div class="sg">${M('rm','Remind unpaid','Message every tenant who has not paid',"rfBulk()",'teal','')}${M('db','Print all receipts','One printout for every paid tenant',"rfPrintAllReceipts()",'blue','')}${M('py','Send invoices','Invoice every tenant who owes',"rfInvoiceBulk()",'amber','')}</div>`:''}
    <div class="sg-t">Money</div><div class="sg">${M('cm','Commission & fees','Agent and caretaker rates',"renderSettings('commission')",'amber',SET.commission.agent+'% · '+SET.commission.caretaker+'%')}${M('lt','Late fees','Grace period and penalty',"renderSettings('late')",'rose',SET.late.on?'On':'Off',SET.late.on?'on':'')}${M('rm','Reminders','Rent due and overdue messages',"renderSettings('reminders')",'teal',remVal,remKind)}</div>
    <div class="sg-t">Testing</div><div class="sg"><div class="sg-field" style="align-items:center;gap:14px"><span class="sg-tx"><b>Demo mode</b><small>Sample data, Skip and the Demo PIN. Off for real use. This device only.</small></span>${SW(!!window.RF_DEMO,'rfDemoToggle(this.checked)')}</div></div>
//#if app
    <div class="sg-t">Workspace</div><div class="sg">${session.role==='landlord'?M('ai','Import units with AI','Paste a list, AI sets it up',"rfImport.open()",'teal','')+M('qr','Caretaker',(function(){var l=(DATA.landlords||[]).filter(function(x){return x.id===session.landlordId;})[0]||DATA.landlords[0];return l&&l.solo===true?'You manage it yourself':l&&l.solo===false?(l.ctAccess==='expenses'?'Expenses only · link or QR code':'Full access · link or QR code'):'Manage alone or connect one';})(),"rfCare.open()",'violet',(function(){var l=(DATA.landlords||[]).filter(function(x){return x.id===session.landlordId;})[0]||DATA.landlords[0];return l&&l.solo===true?'Solo':'';})())+M('mo','Move-outs','Deposits, refunds and tenants leaving',"renderMoveouts()",'amber',(function(){var c=0;try{(DATA.landlords||[]).forEach(function(l){if(l.id===session.landlordId)(l.tenants||[]).forEach(function(t){if(t.moveOut&&t.moveOut.status!=='refunded')c++;});});}catch(e){}return c?c+' leaving':'';})(),'warn')+M('mp','M-Pesa payments','Your Paybill and rent collection',"rfMpesaPage()",'green','')+M('db','Sample data','Fill the account with test plots, tenants and payments',"(window.ldDemoHas&&ldDemoHas()?ldDemoClear():ldDemoLoad());renderSettings()",'slate',(window.ldDemoHas&&ldDemoHas())?'Remove':'Add'):''}${(session.role==='agent'||session.role==='landlord')?M('tm','Team & access','Caretaker and tenant logins',"renderSettings('team')",'blue',nPeople+(nPeople===1?' person':' people')):''}${M('db','Data & backup','Export, restore and reset',"renderSettings('data')",'slate','')}</div>`:'')
//#else
    <div class="sg-t">Workspace</div><div class="sg">${session.role==='landlord'?M('ai','Import units with AI','Paste a list, AI sets it up',"rfImport.open()",'teal','')+M('qr','Caretaker',(function(){var l=(DATA.landlords||[]).filter(function(x){return x.id===session.landlordId;})[0]||DATA.landlords[0];return l&&l.solo===true?'You manage it yourself':l&&l.solo===false?(function(){var p=window.rfCtPerms?rfCtPermsFor(l):null;if(!p)return 'Link or QR code';var n=[p.rent&&'Rent',p.expenses&&'Expenses',p.moveout&&'Move-outs'].filter(Boolean);return (n.join(' · ')||'No jobs on')})():'Manage alone or connect one';})(),"rfCare.open()",'violet',(function(){var l=(DATA.landlords||[]).filter(function(x){return x.id===session.landlordId;})[0]||DATA.landlords[0];return l&&l.solo===true?'Solo':'';})())+M('cp','Caretaker portal','Open the portal your caretaker uses',"rfViewAs('caretaker')",'violet','')+M('mo','Move-outs','Deposits, refunds and tenants leaving',"renderMoveouts()",'amber',(function(){var c=0;try{(DATA.landlords||[]).forEach(function(l){if(l.id===session.landlordId)(l.tenants||[]).forEach(function(t){if(t.moveOut&&t.moveOut.status!=='refunded')c++;});});}catch(e){}return c?c+' leaving':'';})(),'warn')+M('mp','M-Pesa payments','Your Paybill and rent collection',"rfMpesaPage()",'green','')+M('db','Sample data','Fill the account with test plots, tenants and payments',"(window.ldDemoHas&&ldDemoHas()?ldDemoClear():ldDemoLoad());renderSettings()",'slate',(window.ldDemoHas&&ldDemoHas())?'Remove':'Add'):''}${(session.role==='agent'||session.role==='landlord')?M('tm','Team & access','Caretaker and tenant logins',"renderSettings('team')",'blue',nPeople+(nPeople===1?' person':' people')):''}${M('db','Data & backup','Export, restore and reset',"renderSettings('data')",'slate','')}</div>`:'')
//#endif
    ;
  } else if(sub==='agency'){
    h=head('Agency')+(session.role==='agent'?`<div class="sg-t">System logo</div><div class="sg"><div class="sg-field" style="gap:14px;align-items:center"><span style="width:56px;height:56px;border-radius:14px;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:650;font-size:20px;background:${SET.agency.logo?'var(--panel-2) center/contain no-repeat url(\''+SET.agency.logo+'\')':'linear-gradient(160deg,var(--teal),#1E4A44)'};border:1px solid var(--line)">${SET.agency.logo?'':'RF'}</span><span style="flex:1;font-size:14px;color:var(--ink-soft)">Shown on the sign-in screen, the sidebar and the browser tab.</span></div>
      <input id="lgFile" type="file" accept="image/*" hidden onchange="sLogo(this)">
      <button class="sg-row" type="button" onclick="document.getElementById('lgFile').click()"><span class="sg-tx"><b>${SET.agency.logo?'Change logo':'Upload logo'}</b><small>PNG, JPG, SVG or WebP. A square image works best.</small></span><span class="sg-chev">${CH}</span></button>${SET.agency.logo?`<button class="sg-row sg-danger" type="button" onclick="sLogoReset()"><span class="sg-tx"><b>Use the default logo</b></span></button>`:''}</div>`:'')+`<div class="sg-t">Shown on receipts and statements</div><div class="sg">${F('Business name','agency.name',SET.agency.name)}${F('Phone','agency.phone',SET.agency.phone,'tel')}${F('Email','agency.email',SET.agency.email,'email')}${F('Receipt footer','agency.footer',SET.agency.footer)}</div>`;
  } else if(sub==='sms'){
    h=head('SMS')+`<div id="rfSmsHost"></div><p class="pf-note">When this is on, every SMS button (invoices, reminders, Remind unpaid) sends from the system straight to the tenant. Overdue and due-soon reminders also go out by themselves each morning. Change the wording or timing under Reminders.</p><div class="sg"><button class="sg-row" type="button" onclick="renderSettings('reminders')"><span class="sg-tx"><b>Reminder wording and timing</b><small>When and what tenants are told</small></span><span class="sg-chev">${CH}</span></button></div>`;
    setTimeout(()=>{ const hh=document.getElementById('rfSmsHost'); if(hh&&window.rfSmsCard) hh.appendChild(rfSmsCard()); },0);
  } else if(sub==='caretaker'){
    const pol=SET.agency.evidence||'optional', cts=accounts.filter(a=>a.role==='caretaker');
//#if app
    const CT=[['expenses','Expenses'],['rent','Units & rent'],['moveout','Move-outs & deposits']];
    const LL=DATA.landlords||[], PM=l=>(window.rfCtPermsFor&&rfCtPermsFor(l))||{}, cnt=l=>CT.filter(c=>PM(l)[c[0]]).length;
    const fl=window.__ctpF||'all', shown=fl==='all'?LL:LL.filter(l=>String(l.id)===String(fl));
    const tot=k=>LL.filter(l=>PM(l)[k]).length, locked=LL.filter(l=>cnt(l)===0).length;
    const unl=LL.reduce((a,l)=>a+cnt(l),0), maxU=LL.length*3||1, pct=Math.round(unl/maxU*100);
    const seg=(k,c)=>`<i style="flex:${Math.max(tot(k),.0001)};background:${c}"></i>`;
    const HERO=`<div class="thr"><div class="thr-id"><span class="thr-ic"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><div class="thr-t">Caretaker access</div><div class="thr-s">${LL.length} landlord${LL.length===1?'':'s'} · choose what each caretaker can open</div></div><div class="thr-mid"><div class="thr-top"><span class="thr-amt">${unl} of ${maxU}</span><span class="thr-pct">${pct}% unlocked</span></div><div class="thr-of">features unlocked across all caretakers</div><div class="thr-bar">${seg('expenses','#fff')}${seg('rent','#F4D26E')}${seg('moveout','#F19B94')}</div><div class="thr-lg"><span><i style="background:#fff"></i>${tot('expenses')} expenses</span><span><i style="background:#F4D26E"></i>${tot('rent')} units & rent</span><span><i style="background:#F19B94"></i>${tot('moveout')} move-outs</span></div></div><div class="thr-side"><div><small>Locked out</small><b>${locked}</b></div><div><small>Full access</small><b>${LL.filter(l=>cnt(l)===3).length}</b></div></div></div>`;
    const initials=n=>String(n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
    const SW=(l,c)=>{ const on=!!PM(l)[c[0]]; return `<td data-label="${c[1]}"><button type="button" class="ctp-sw${on?' on':''}" role="switch" aria-checked="${on}" aria-label="${c[1]} for ${SE(l.name)}" onclick="rfSetPermFor('${SE(l.id)}','${c[0]}')"><i></i></button></td>`; };
    const ctn=l=>{ const a=cts.filter(x=>x.landlordId===l.id).map(x=>x.name).filter(Boolean); return a.length?a.join(', '):(l.caretakerName||''); };
    const ROWS=shown.map(l=>{ const n=cnt(l); return `<tr class="ten-row"><td data-label="Landlord"><span class="t-av" style="--c:#2f8f7a">${SE(initials(l.name))}</span><span class="t-nm">${SE(l.name)}</span></td><td data-label="Caretaker">${ctn(l)?SE(ctn(l)):'<span style="color:var(--ink-soft)">No caretaker yet</span>'}</td>${CT.map(c=>SW(l,c)).join('')}<td data-label="Portal"><button type="button" class="ctp-open" onclick="rfViewAs('${SE(l.id)}','caretaker')"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Open portal</button></td><td data-label="Access"><span class="ctp-st${n===0?' off':n===3?' full':''}">${n===0?'Locked out':n===3?'Full access':n+' of 3 on'}</span></td></tr>`; }).join('')||`<tr><td colspan="7"><div class="empty-note">No landlords yet.</div></td></tr>`;
    const CHIPS=LL.length>1?`<div class="plot-filter"><div class="filter-chip${fl==='all'?' active':''}" onclick="ctpFilter('all')">All landlords<em>${LL.length}</em></div>${LL.map(l=>`<div class="filter-chip${String(fl)===String(l.id)?' active':''}" onclick="ctpFilter('${SE(l.id)}')">${SE(l.name)}<em>${cnt(l)}/3</em></div>`).join('')}</div>`:'';
    h=head('Caretaker')+HERO+`<div class="panel" id="tenantsPanel"><div class="panel-head ov-panel-head"><span>Who can do what</span><span class="ov-count">${shown.length}</span></div>${CHIPS}<div class="ctp-quick"><span>Tap a switch to lock or unlock a feature. It applies straight away.</span><span class="ctp-all"><button type="button" onclick="rfSetPermAll('expenses')">Expenses only for all</button><button type="button" onclick="rfSetPermAll('full')">Full access for all</button></span></div><div class="table-wrap ten-m"><table><thead><tr><th>Landlord</th><th>Caretaker</th>${CT.map(c=>`<th>${c[1]}</th>`).join('')}<th>Caretaker portal</th><th>Access</th></tr></thead><tbody>${ROWS}</tbody></table></div></div>`+`<div class="sg-t">Photo evidence</div><div class="sg"><label class="sg-field"><span>When a caretaker records an expense</span><span class="sg-in"><select onchange="ctPolicy(this.value)"><option value="off"${pol==='off'?' selected':''}>No photo needed</option><option value="optional"${pol==='optional'?' selected':''}>Photo is optional</option><option value="required"${pol==='required'?' selected':''}>Photo is required</option></select></span></label></div>
//#else
    h=head('Caretaker')+(window.rfCtSettingsHTML&&session.role==='landlord'?rfCtSettingsHTML():'')+`<div class="sg-t">Photo evidence</div><div class="sg"><label class="sg-field"><span>When a caretaker records an expense</span><span class="sg-in"><select onchange="ctPolicy(this.value)"><option value="off"${pol==='off'?' selected':''}>No photo needed</option><option value="optional"${pol==='optional'?' selected':''}>Photo is optional</option><option value="required"${pol==='required'?' selected':''}>Photo is required</option></select></span></label></div>
//#endif
//#if portal
    <div class="sg-t">Caretaker logins</div><div class="sg">${cts.length?cts.map(a=>`<label class="sg-field"><span>${SE(a.name)}<br><small>${SE(a.email)}</small></span><span class="sg-in"><select onchange="ctAssign('${SE(a.email)}',this.value)">${DATA.landlords.map(l=>`<option value="${l.id}"${a.landlordId===l.id?' selected':''}>${SE(l.name)}</option>`).join('')}</select></span></label>`).join(''):`<div class="empty-note">No caretaker accounts yet. A caretaker registers on the sign-in page and picks the Caretaker role. Then choose their landlord here.</div>`}</div>
    <p class="pf-note">Caretakers only see and add expenses for the landlord you choose. They can remove their own entries for 24 hours.</p>`;
//#else
    `;
//#endif
  } else if(sub==='payments'&&session.role==='agent'&&window.rfPayAgencyHTML){
    h=head('Payments'); setTimeout(()=>rfPayAgencyPage(),0);
  } else if(sub==='payments'){
    h=head('Payments')+`<p class="pf-note" style="margin-top:0">Each landlord has their own Paybill number. Every unit gets its own account number, which tenants type when they pay. Account numbers must be different for every unit.</p>${window.rfMpesaAgencyBox&&session.role==='agent'?rfMpesaAgencyBox():''}`
    +DATA.landlords.map(l=>`<div class="sg-t">${SE(l.name)}</div>${window.rfMpesaLandlordBox?rfMpesaLandlordBox(l):''}<div class="sg"><label class="sg-field"><span>Paybill number</span><span class="sg-in"><input type="text" inputmode="numeric" maxlength="7" placeholder="e.g. 247247" value="${SE(l.paybill||'')}" onchange="sPaybill('${l.id}',this)"></span></label><div class="sg-hint" style="font-size:12px;opacity:.65;margin:-4px 0 8px">${l.payMode==='own'?'Own Paybill for this landlord only.':'Same Paybill for every landlord on the agency Paybill. Only the account number changes, and the system keeps each one unique.'}</div>`
      +l.tenants.map(t=>`<label class="sg-field"><span>Unit ${SE(t.unit)} · ${SE(t.name)}</span><span class="sg-in"><input type="text" value="${SE(t.acct)}" onchange="sAcct('${l.id}','${SE(t.acct)}',this)"></span></label>`).join('')+(window.rfUnitRows?rfUnitRows(l).filter(u=>!u.tenant).map(u=>`<div class="sg-field"><span>Unit ${SE(u.unit)} · vacant</span><span class="sg-in" style="font-weight:600">${SE(u.acct)}</span></div>`).join(''):'')+`</div>`).join('')+(window.rfLateBlock?rfLateBlock():'');
  } else if(sub==='commission'){
    h=head('Commission & fees')+`<div class="sg-t">Defaults</div><div class="sg">${F('Agent commission','commission.agent',SET.commission.agent,'number','%')}${F('Caretaker commission','commission.caretaker',SET.commission.caretaker,'number','%')}</div>
    <button class="pf-sec" type="button" onclick="sApplyAll()">Apply defaults to all landlords</button>
    <div class="sg-t">Per landlord</div>`+DATA.landlords.map(l=>`<div class="sg"><div class="sg-field sg-name"><b>${SE(l.name)}</b></div>
//#if app
      <label class="sg-field"><span>Agent</span><span class="sg-in"><input type="number" min="0" max="100" step="any" inputmode="decimal" value="${money1(l.commissionRate)}" onchange="sRate('${l.id}','commissionRate',this)">%</span></label>
//#else
      <label class="sg-field" style="display:none"><span>Agent</span><span class="sg-in"><input type="number" min="0" max="100" step="any" inputmode="decimal" value="${money1(l.commissionRate)}" onchange="sRate('${l.id}','commissionRate',this)">%</span></label>
//#endif
      <label class="sg-field"><span>Caretaker</span><span class="sg-in"><input type="number" min="0" max="100" step="any" inputmode="decimal" value="${money1(l.caretakerRate)}" onchange="sRate('${l.id}','caretakerRate',this)">%</span></label></div>`).join('');
  } else if(sub==='late'){
    const pc=SET.late.type==='percent';
    h=head('Late fees')+`<div class="sg"><div class="sg-field"><span>Charge late fees</span>${SW(SET.late.on,"sSet('late.on',this)")}</div></div>
    <div class="sg-t">Rule</div><div class="sg">${F('Grace period','late.grace',SET.late.grace,'number','days')}
      <div class="sg-field"><span>Fee type</span><div class="seg"><button type="button" class="${pc?'on':''}" onclick="sLateType('percent')">Percent</button><button type="button" class="${pc?'':'on'}" onclick="sLateType('flat')">Flat</button></div></div>
      ${F(pc?'Percent of rent':'Amount (KSh)','late.amount',SET.late.amount,'number',pc?'%':'')}</div>
    <div class="sg-t">Apply to landlords</div><div class="sg">${DATA.landlords.map(l=>`<div class="sg-field"><span>${SE(l.name)}</span>${SW(!SET.late.off[l.id],"sLateL('"+l.id+"',this)")}</div>`).join('')}</div>
    <p class="pf-note">These rules are saved, but fees are not yet added to tenant balances.</p>`;
  } else if(sub==='reminders'){
    h=head('Reminders')+(window.rfRemindBlock?rfRemindBlock():'');
  } else if(sub==='team'){
    h=head('Team & access')+((session.role==='agent'||session.role==='landlord')&&window.rfTeamBlock?rfTeamBlock():'<p class="pf-note" style="margin-top:0">Only the landlord can manage team access.</p>');
  } else if(sub==='linkup' && (session.role==='agent'||session.role==='landlord') && window.rfLuHTML){
    h=head('Link up')+rfLuHTML();
  } else if(sub==='data'){
    h=head('Data & backup')+`<p class="pf-note" style="margin-top:0">RentFlow keeps your data in this browser. Clearing browser data erases it, so download a backup regularly.</p>
    <div class="sg"><button class="sg-row" type="button" onclick="sExport()"><span class="sg-tx"><b>Download backup</b><small>Landlords, tenants, accounts and settings (.json)</small></span><span class="sg-chev">${CH}</span></button>
    <button class="sg-row" type="button" onclick="document.getElementById('bkFile').click()"><span class="sg-tx"><b>Restore from backup</b><small>Replaces the data on this device</small></span><span class="sg-chev">${CH}</span></button>
    <button class="sg-row" type="button" onclick="sCsv()"><span class="sg-tx"><b>Export tenants</b><small>One row per tenant (.csv)</small></span><span class="sg-chev">${CH}</span></button></div>
    <input id="bkFile" type="file" accept=".json,application/json" hidden onchange="sImport(this)">
    <div class="sg"><button class="sg-row sg-danger" type="button" onclick="sReset()"><span class="sg-tx"><b>Reset demo data</b><small>Clears settings and restored data, then reloads</small></span></button></div>`;
  }
  document.getElementById('main').innerHTML=`<div class="page-fade"><div class="pf">${h}</div></div>`;
}

