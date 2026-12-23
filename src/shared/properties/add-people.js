/* ---------- Agent: add landlords and finance users ---------- */
function rfSaveData(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} }
function rfEsc(x){ return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function rfModal(title,sub,body,saveLabel,onSave){
  const old=document.getElementById('rfAdd'); if(old) old.remove();
  const o=document.createElement('div'); o.id='rfAdd';
  o.innerHTML=`<div class="rfa-card" role="dialog" aria-modal="true" aria-label="${rfEsc(title)}"><div class="rfa-head"><div><h3>${rfEsc(title)}</h3><p>${rfEsc(sub)}</p></div><button class="rfa-x" type="button" aria-label="Close">✕</button></div><div class="rfa-body">${body}</div><div class="rfa-err" id="rfaErr" role="alert"></div><div class="rfa-foot"><button type="button" class="rfa-cancel">Cancel</button><button type="button" class="rfa-save">${rfEsc(saveLabel)}</button></div></div>`;
  document.body.appendChild(o);
  const close=()=>o.remove();
  o.querySelector('.rfa-x').onclick=close; o.querySelector('.rfa-cancel').onclick=close;
  o.addEventListener('mousedown',e=>{ if(e.target===o) close(); });
  o.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); if(e.key==='Enter'&&e.target.tagName==='INPUT') o.querySelector('.rfa-save').click(); });
  o.addEventListener('input',()=>{ o.querySelector('#rfaErr').textContent=''; });
  o.querySelector('.rfa-save').onclick=()=>{ const err=onSave(o); if(err) o.querySelector('#rfaErr').textContent=err; else close(); };
  setTimeout(()=>{ const f=o.querySelector('input'); if(f) f.focus(); },60);
  return o;
}
function rfCountyList(){ if(!document.getElementById('rfCounties')){ const d=document.createElement('datalist'); d.id='rfCounties'; d.innerHTML=KE_COUNTIES.map(c=>`<option value="${c}">`).join(''); document.body.appendChild(d); } return ''; }
function rfPlotRow(){ rfCountyList(); return `<div class="rfa-plot"><input type="text" class="rfa-pn" placeholder="Plot name, e.g. Sunrise Court" autocomplete="off"><input type="number" class="rfa-ph" min="1" max="500" placeholder="Houses" inputmode="numeric"><button type="button" class="rfa-rm" aria-label="Remove plot" onclick="rfRemovePlot(this)">✕</button><input type="text" class="rfa-pc" list="rfCounties" placeholder="County, e.g. Nyeri" autocomplete="off"></div>`; }
function rfEditCounty(lid,pid){
  const l=DATA.landlords.find(x=>x.id===lid), pl=l&&l.plots.find(x=>x.id===pid); if(!pl||!session||!(session.role==='agent'||session.role==='landlord')) return;
  rfCountyList();
  rfModal('County for '+pl.name,'Which county is this plot in?',`<div class="field"><label>County</label><input type="text" id="rfaCounty" list="rfCounties" value="${rfEsc(pl.county||'')}" placeholder="e.g. Nyeri" autocomplete="off"></div>`,'Save county',o=>{
    const v=rfCountyNorm(o.querySelector('#rfaCounty').value);
    if(v) pl.county=v; else delete pl.county;
    rfSaveData(); try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){}
    try{ renderLandlordDrilldown(l.id); }catch(e){ try{ renderAgentLandlords(); }catch(_){} }
    return '';
  });
}
function rfRemovePlot(b){ const w=b.closest('#rfaPlots'); if(w.children.length>1) b.parentNode.remove(); }
function rfAddPlot(){ document.getElementById('rfaPlots').insertAdjacentHTML('beforeend',rfPlotRow()); const r=document.querySelectorAll('#rfaPlots .rfa-pn'); r[r.length-1].focus(); }
function rfEmailTaken(e){ return accounts.some(a=>a.email.toLowerCase()===e.toLowerCase()); }
function openAddLandlord(){
  if(!session||session.role!=='agent') return;
  const ca=(typeof SET!=='undefined'&&SET.commission&&SET.commission.agent!=null)?SET.commission.agent:10, cc=(typeof SET!=='undefined'&&SET.commission&&SET.commission.caretaker!=null)?SET.commission.caretaker:3;
  rfModal('Add landlord','Add someone you collect rent for. You can add their tenants afterwards.',`
    <div class="field"><label>Full name</label><input type="text" id="rfaName" placeholder="e.g. Jane Wanjiku" autocomplete="off"></div>
    <div class="field"><label>Phone <span class="rfa-opt">optional</span></label><input type="tel" id="rfaPhone" placeholder="e.g. 0712 345 678" autocomplete="off"></div>
    <div class="field"><label>Plots, houses and county</label><div id="rfaPlots">${rfPlotRow()}</div><button type="button" class="rfa-link" onclick="rfAddPlot()">+ Add another plot</button></div>
    <div class="rfa-two"><div class="field"><label>Your commission %</label><input type="number" id="rfaComm" min="0" max="50" step="0.1" value="${ca}" inputmode="decimal"></div><div class="field"><label>Caretaker %</label><input type="number" id="rfaCare" min="0" max="20" step="0.1" value="${cc}" inputmode="decimal"></div></div>
    <div class="rfa-sec">Landlord login <span class="rfa-opt">created automatically</span></div>
    <p class="rfa-hint">A sign-in email and a strong password are made for you as you type the name. When you add the landlord you get a card to share them. Clear both boxes if you do not want a login.</p>
    <div class="rfa-two"><div class="field"><label>Email</label><input type="text" id="rfaEmail" placeholder="made from the name" autocomplete="off"></div><div class="field"><label>Password</label><input type="text" id="rfaPass" value="${rfEsc(rfGenPass())}" autocomplete="off"><button type="button" class="rfa-link" onclick="document.getElementById('rfaPass').value=rfGenPass()">Make a new password</button></div></div>`,
  'Add landlord',o=>{
    const g=id=>o.querySelector('#'+id).value.trim();
    const name=g('rfaName'); if(!name) return 'Enter the landlord\'s name.';
    if(DATA.landlords.some(l=>l.name.toLowerCase()===name.toLowerCase())) return 'A landlord with that name already exists.';
    const id='l'+Date.now().toString(36); const plots=[];
    for(const r of o.querySelectorAll('.rfa-plot')){
      const pn=r.querySelector('.rfa-pn').value.trim(), ph=parseInt(r.querySelector('.rfa-ph').value,10);
      if(!pn&&!r.querySelector('.rfa-ph').value) continue;
      if(!pn) return 'Give every plot a name.';
      if(!(ph>=1)) return 'Enter how many houses "'+pn+'" has.';
      const pc=rfCountyNorm(r.querySelector('.rfa-pc')?r.querySelector('.rfa-pc').value:'');
      plots.push(pc?{id:id+'p'+(plots.length+1),name:pn,houses:ph,county:pc}:{id:id+'p'+(plots.length+1),name:pn,houses:ph});
    }
    if(!plots.length) return 'Add at least one plot with its number of houses.';
    const comm=parseFloat(g('rfaComm')), care=parseFloat(g('rfaCare'));
    if(isNaN(comm)||comm<0||comm>50) return 'Commission should be between 0 and 50%.';
    if(isNaN(care)||care<0||care>20) return 'Caretaker share should be between 0 and 20%.';
    const email=g('rfaEmail'), pass=g('rfaPass');
    if(email||pass){
      if(!email||/\s/.test(email)) return 'Enter a valid login email (no spaces).';
      if(pass.length<4) return 'The password needs at least 4 characters.';
      if(rfEmailTaken(email)) return 'That email already has an account.';
    }
//#if app
    const l={id,name,phone:g('rfaPhone'),plots,commissionRate:comm/100,caretakerRate:care/100,expenses:[],tenants:[]}; if(comm===0) l.commissionManual=true;
//#else
    const l={id,name,phone:g('rfaPhone'),plots,commissionRate:0,caretakerRate:care/100,expenses:[],tenants:[]};
//#endif
    l.houses=plots.reduce((a,p)=>a+p.houses,0);
    DATA.landlords.push(l); rfSaveData();
    if(email){ accounts=accounts.filter(x=>!(x.role==='landlord'&&x.landlordId===id)); accounts.push({role:'landlord',name,email,password:pass,landlordId:id,agentEmail:(session&&session.email)||'',autoCreds:true}); saveAccounts(); }
    renderAgentLandlords(); if(typeof sToast==='function') sToast(name+' added');
    if(email) setTimeout(()=>rfCredDialog(name,email,pass,l.phone),250);
    return '';
  });
}
function openAddFinance(){
  if(!session||session.role!=='agent') return;
  rfModal('Add finance user','Finance users can see collections, expenses, risk and the finance statements for every landlord.',`
    <div class="field"><label>Full name</label><input type="text" id="rfaFName" placeholder="e.g. Mercy Atieno" autocomplete="off"></div>
    <div class="field"><label>Email (their login)</label><input type="text" id="rfaFEmail" placeholder="mercy@example.com" autocomplete="off"></div>
    <div class="field"><label>Password</label><input type="text" id="rfaFPass" placeholder="At least 4 characters" autocomplete="off"></div>
    <p class="rfa-hint">Share these details with them. They can change the password from Settings after signing in.</p>`,
  'Add finance user',o=>{
    const g=id=>o.querySelector('#'+id).value.trim();
    const name=g('rfaFName'), email=g('rfaFEmail'), pass=g('rfaFPass');
    if(!name) return 'Enter their name.';
    if(!email||/\s/.test(email)) return 'Enter a valid login email (no spaces).';
    if(pass.length<4) return 'The password needs at least 4 characters.';
    if(rfEmailTaken(email)) return 'That email already has an account.';
    accounts.push({role:'finance',name,email,password:pass,landlordId:null}); saveAccounts();
    drawTeam(); if(typeof sToast==='function') sToast(name+' added as finance user');
    return '';
  });
}
function drawTeam(){
  if(document.getElementById('tmPage')){ renderSettings('team'); return; }
  const el=document.getElementById('teamArea'); if(!el||!session||!(session.role==='agent'||session.role==='landlord')) return;
  const me=String(session.email||'').toLowerCase(), list=accounts.filter(a=>a.role!=='agent'&&a.email.toLowerCase()!==me);
  el.innerHTML=`<div class="panel rfa-team"><div class="panel-head ov-panel-head"><span>People with access</span><span class="ov-count">${list.length}</span></div>${list.length?list.map(a=>`<div class="rfa-person"><div class="avatar">${initials(a.name)}</div><div class="rfa-pi"><b>${rfEsc(a.name)}</b><small>${rfEsc(a.email)}</small></div><span class="rfa-role ${a.role}">${a.role==='finance'?'Finance':a.role==='caretaker'?'Caretaker':'Landlord'}</span><button type="button" class="rfa-del" onclick="removeAccess('${rfEsc(a.email).replace(/'/g,'&#39;')}')">Remove</button></div>`).join(''):`<div class="empty-note">No finance users or landlord logins yet. Use "Add finance user" to give someone access.</div>`}</div>`;
}
function removeAccess(email){
  const a=accounts.find(x=>x.email.toLowerCase()===String(email).toLowerCase()); if(!a) return;
  if(!confirm('Remove access for '+a.name+'? They will no longer be able to sign in.')) return;
  accounts=accounts.filter(x=>x!==a); saveAccounts(); drawTeam();
}
