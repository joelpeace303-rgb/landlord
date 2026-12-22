function roleLabel(role){
  return role==='caretaker' ? 'Caretaker' : role==='tenant' ? 'Tenant' : 'Landlord';
}
function renderAgentProfile(){
  setActiveNav([...document.querySelectorAll('.nav-item')].find(n=>/Settings/.test(n.textContent))||null);
  const E=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PEN='<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
  const BACK='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  const EYE='<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const fields=[
    {k:'name',label:'Name',ph:'Your full name',type:'text'},
    ...(session.role==='landlord'?[]:[{k:'agencyName',label:'Agency or business',ph:'Add your agency name',type:'text'}]),
    {k:'email',label:'Email',ph:'you@example.com',type:'email'},
    {k:'phone',label:'Phone',ph:'Add a phone number',type:'tel'}
  ];
  const row=f=>`<div class="pf-item" data-k="${f.k}">
      <div class="pf-row">
        <div class="pf-main"><div class="pf-lab">${f.label}</div>
          <div class="pf-val">${session[f.k]?E(session[f.k]):'<span class="pf-empty">'+f.ph+'</span>'}</div>
          <input class="pf-in" type="${f.type}" placeholder="${f.ph}" value="${E(session[f.k]||'')}" autocomplete="off"></div>
        <button class="pf-edit" type="button" onclick="pfToggle('${f.k}')">Edit</button>
      </div><div class="pf-msg"></div></div>`;
  document.getElementById('main').innerHTML=`
  <div class="page-fade"><div class="pf" id="pf">
    <div class="pf-top"><button class="pf-back" type="button" onclick="pfBack()" aria-label="Back">${BACK}</button><h1>Edit profile</h1><span></span></div>
    <div class="pf-ava-wrap"><div class="pf-ava" id="pfAva"></div>
      <button class="pf-pen" type="button" aria-label="Change photo" onclick="document.getElementById('pfFile').click()">${PEN}</button>
      <input id="pfFile" type="file" accept="image/*" hidden onchange="pfPhoto(this)"></div>
    <div class="pf-who"><b id="pfWho">${E(session.name)}</b><span class="role-pill">${roleLabel(session.role)}</span></div>
    ${fields.map(row).join('')}
    <h2 class="pf-h">Change password</h2>
    <div class="pf-item"><div class="pf-row"><div class="pf-main"><div class="pf-lab">Old password</div>
      <input class="pf-in pf-show" id="pwOld" type="password" placeholder="Enter old password" autocomplete="current-password"></div>
      <button class="pf-eye" type="button" onclick="pfEye(this)" aria-label="Show password">${EYE}</button></div></div>
    <div class="pf-item"><div class="pf-row"><div class="pf-main"><div class="pf-lab">New password</div>
      <input class="pf-in pf-show" id="pwNew" type="password" placeholder="At least 6 characters" autocomplete="new-password"></div>
      <button class="pf-eye" type="button" onclick="pfEye(this)" aria-label="Show password">${EYE}</button></div></div>
    <div class="pf-msg" id="pwMsg"></div>
    <button class="pf-save" type="button" onclick="pfPassword()">Update password</button>
  </div></div>`;
  pfAva();
  document.getElementById('pf').addEventListener('keydown',e=>{
    const item=e.target.closest&&e.target.closest('.pf-item[data-k]'); if(!item||e.target.tagName!=='INPUT') return;
    if(e.key==='Enter'){ e.preventDefault(); pfSave(item.dataset.k); }
    if(e.key==='Escape'){ pfCancel(item.dataset.k); }
  });
}
function pfItem(k){ return document.querySelector('.pf-item[data-k="'+k+'"]'); }
function pfAva(){
  const a=document.getElementById('pfAva'); if(!a) return;
  if(session.photo){ a.style.backgroundImage='url('+session.photo+')'; a.textContent=''; }
  else { a.style.backgroundImage=''; a.textContent=initials(session.name||'?'); }
}
function pfPersist(){ try{ localStorage.setItem('rf_session', JSON.stringify(session)); }catch(e){} if(window.refreshAvatar) refreshAvatar(); }
function pfBack(){ renderSettings(); }
function pfToggle(k){
  const it=pfItem(k), row=it.querySelector('.pf-row');
  if(row.classList.contains('editing')) return pfSave(k);
  row.classList.add('editing'); it.querySelector('.pf-edit').textContent='Save';
  const inp=it.querySelector('input'); inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length);
}
function pfCancel(k){
  const it=pfItem(k), row=it.querySelector('.pf-row');
  it.querySelector('input').value=session[k]||''; it.querySelector('.pf-msg').textContent='';
  row.classList.remove('editing'); it.querySelector('.pf-edit').textContent='Edit';
}
function pfSave(k){
  const it=pfItem(k), msg=it.querySelector('.pf-msg'), v=it.querySelector('input').value.trim();
  msg.textContent='';
  if(k==='name' && !v) return msg.textContent="Name can't be empty.";
  if(k==='email'){
    if(!/^\S+@\S+\.\S+$/.test(v)) return msg.textContent='Enter a valid email address.';
    const taken=accounts.some(a=>a.email.toLowerCase()===v.toLowerCase() && a.email.toLowerCase()!==String(session.email).toLowerCase());
    if(taken) return msg.textContent='That email is already in use.';
  }
  const oldEmail=String(session.email||'').toLowerCase();
  session[k]=v;
  const i=accounts.findIndex(a=>a.email.toLowerCase()===oldEmail);
  if(i>=0){ if(k==='name') accounts[i].name=v; if(k==='email') accounts[i].email=v; saveAccounts(); }
  pfPersist();
  it.querySelector('.pf-val').innerHTML=v?v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])):'<span class="pf-empty">Not set</span>';
  if(k==='name'){ document.getElementById('whoName').textContent=v; document.getElementById('pfWho').textContent=v; pfAva(); window.refreshAvatar&&refreshAvatar(); }
  it.querySelector('.pf-row').classList.remove('editing');
  const b=it.querySelector('.pf-edit'); b.textContent='Saved ✓';
  setTimeout(()=>{ if(!it.querySelector('.pf-row').classList.contains('editing')) b.textContent='Edit'; },1300);
}
function pfPhoto(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{ const img=new Image(); img.onload=()=>{
    const S=256, c=document.createElement('canvas'); c.width=c.height=S;
    const m=Math.min(img.width,img.height), sx=(img.width-m)/2, sy=(img.height-m)/2;
    c.getContext('2d').drawImage(img,sx,sy,m,m,0,0,S,S);
    session.photo=c.toDataURL('image/jpeg',.82); pfPersist(); pfAva();
  }; img.src=rd.result; };
  rd.readAsDataURL(f); inp.value='';
}
function pfEye(btn){
  const i=btn.parentNode.querySelector('input'), show=i.type==='password';
  i.type=show?'text':'password'; btn.style.color=show?'var(--teal-ink)':'';
  btn.setAttribute('aria-label',show?'Hide password':'Show password');
}
function pfPassword(){
  const msg=document.getElementById('pwMsg'), o=document.getElementById('pwOld').value, n=document.getElementById('pwNew').value;
  const say=(t,ok)=>{ msg.textContent=t; msg.classList.toggle('ok',!!ok); };
  const i=accounts.findIndex(a=>a.email.toLowerCase()===String(session.email||'').toLowerCase());
  if(i<0) return say('No saved account found for this email.');
  if(!o||!n) return say('Enter your old and new password.');
  if(accounts[i].password!==o) return say('Old password is incorrect.');
  if(n.length<6) return say('New password needs at least 6 characters.');
  if(n===o) return say('New password must be different.');
  accounts[i].password=n; saveAccounts();
  document.getElementById('pwOld').value=''; document.getElementById('pwNew').value='';
  say('Password updated.',true);
}

