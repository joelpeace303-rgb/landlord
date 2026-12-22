let session = null; // {role, name, landlordId?}
let authMode = 'signin';
let pickedRole = '';
let expensesLandlordId = null;
let expensesMode = 'total'; /* 'total' = all landlords together, 'landlord' = one landlord at a time */
let financeLandlordId = null; // null = all landlords
let accounts = [];
try{ accounts = JSON.parse(localStorage.getItem('rf_accounts')) || []; }catch(e){ accounts = []; }
function saveAccounts(){ try{ localStorage.setItem('rf_accounts', JSON.stringify(accounts)); }catch(e){} }
function setT(el,t){ const n=el.firstChild; if(n&&n.nodeType===3){ if(n.data!==t) n.data=t; } else el.textContent=t; }
function showAuthError(msg){
  const el = document.getElementById('authError');
  setT(el,msg);
  el.classList.toggle('show', !!msg);
}

const AUTH_COPY = {
//#if app
  agent:{signin:['Sign in to RentFlow Agency',"Collect rent and pay landlords from one place."],
         signup:['Create your agency account','Add your landlords, collect rent and track your commission.']},
  finance:{signin:['Sign in to RentFlow Agency',"Collections, expenses and payouts for the agency."],
           signup:['Create your finance account','Your agent will approve you and link you to the agency.']},
//#else
  agent:{signin:['Sign in to RentFlow','Run rent collection for all the landlords you manage.'],
         signup:['Create your agent account','Manage properties for landlords and give each one their own portal.']},
//#endif
  landlord:{signin:['Sign in to RentFlow',"Track your rent and payouts in one place."],
//#if app
            signup:['Create your landlord account','See your rent and payouts as they come in. Your agent links you to your properties.']},
//#else
            signup:['Create your landlord account','See your rent and payouts as they come in.']},
//#endif
  tenant:{signin:['Sign in to your rent portal','Use the login your landlord gave you.'],
          signup:['Tenant accounts come from your landlord','Ask your landlord for a login, then sign in here.']},
  caretaker:{signin:['Sign in to RentFlow','Record expenses for the property you look after.'],
             signup:['Create your caretaker account','Record expenses like water and repairs for a property.']}
};
const ROLE_PLACEHOLDER = '<span class="ro-ic"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg></span><span class="ro-tx"><b class="ph">Select your role</b></span><span class="rt-chev"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>';
function toggleRoleMenu(force){
  const dd = document.getElementById('roleSelect'), trg = document.getElementById('roleTrigger');
  const open = typeof force==='boolean' ? force : !dd.classList.contains('open');
  dd.classList.toggle('open', open);
  trg.setAttribute('aria-expanded', open ? 'true' : 'false');
  if(open) document.getElementById('roleField').classList.add('settled');
  document.getElementById('auth').classList.toggle('role-open', open);
}
document.addEventListener('click', e=>{
  const dd = document.getElementById('roleSelect');
  if(dd && dd.classList.contains('open') && !dd.contains(e.target)) toggleRoleMenu(false);
});
document.addEventListener('keydown', e=>{
  if(e.key==='Escape'){ const dd=document.getElementById('roleSelect'); if(dd && dd.classList.contains('open')){ toggleRoleMenu(false); document.getElementById('roleTrigger').focus(); } }
});
function pickRole(r){
  pickedRole = r;
  const dd = document.getElementById('roleSelect'), trg = document.getElementById('roleTrigger');
  dd.classList.remove('role-error');
  if(r && document.getElementById('authError').textContent==='Choose a role to continue.') showAuthError('');
  let chosen = null;
  dd.querySelectorAll('.role-opt').forEach(b=>{
    const on = b.dataset.role===r;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    if(on) chosen = b;
  });
  if(chosen){
    trg.classList.add('has');
    trg.innerHTML = chosen.querySelector('.ro-ic').outerHTML + chosen.querySelector('.ro-tx').outerHTML + '<span class="rt-chev"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>';
  } else {
    trg.classList.remove('has');
    trg.innerHTML = ROLE_PLACEHOLDER;
  }
  toggleRoleMenu(false);
  updateAuthCopy();
  if(window.rfLinkRender) rfLinkRender();
}
function updateAuthCopy(){
//#if app
  const [title, sub] = AUTH_COPY[pickedRole || 'agent'][authMode];
//#else
  const [title, sub] = AUTH_COPY[pickedRole || 'landlord'][authMode];
//#endif
  setT(document.getElementById('authTitle'), title);
  setT(document.getElementById('authSub'), sub);
}
function setAuthMode(mode){
  if(authMode===mode) return;
  authMode = mode;
  { const g=document.getElementById('googleBtnT'); if(g) g.textContent = mode==='signup' ? 'Sign up with Google' : 'Continue with Google'; }
  const A=document.getElementById('auth'); A.classList.add('auth-busy');
  clearTimeout(window.__abz); window.__abz=setTimeout(()=>A.classList.remove('auth-busy'),520);
  document.querySelectorAll('.mode-tab').forEach(b=>b.classList.toggle('active', b.dataset.mode===mode));
  document.getElementById('modeTabs').classList.toggle('right', mode==='signup');
  const copy = document.getElementById('authCopy');
  copy.classList.add('swap');
  setTimeout(()=>{
    updateAuthCopy();
    copy.classList.remove('swap');
  }, 90);
  const rf = document.getElementById('roleField');
  rf.classList.toggle('open', mode==='signup');
  clearTimeout(window.__rfSettle);
  if(mode==='signup'){ window.__rfSettle = setTimeout(()=>rf.classList.add('settled'), 380); }
  else { rf.classList.remove('settled'); toggleRoleMenu(false); }
  document.getElementById('nameField').classList.toggle('open', mode==='signup');
  if(window.rfLinkRender) rfLinkRender(true);
  setT(document.getElementById('authBtn'), mode==='signin' ? 'Sign in' : 'Register');
  setT(document.getElementById('asT'), mode==='signin' ? 'New here?' : 'Already have an account?');
  setT(document.getElementById('asA'), mode==='signin' ? 'Create an account' : 'Sign in');
  showAuthError('');
  document.getElementById('phoneInput').style.borderColor = '';
  document.getElementById('passInput').style.borderColor = '';
  { const pi=document.getElementById('passInput'); if(pi) pi.dispatchEvent(new Event('input')); }
}
function doAuth(){
  const email = document.getElementById('phoneInput').value.trim();
  const password = document.getElementById('passInput').value;
  showAuthError('');

  if(authMode==='signup'){
    if(!pickedRole){
      const sel = document.getElementById('roleSelect');
      sel.classList.remove('role-error'); void sel.offsetWidth; sel.classList.add('role-error');
      toggleRoleMenu(true);
      showAuthError('Choose a role to continue.');
      return;
    }
    if(!email || !password){
      showAuthError('Enter an email and password to register.');
      return;
    }
    const name = document.getElementById('nameInput').value.trim();
    const account = {
      role: pickedRole,
//#if app
      name: name || (pickedRole==='caretaker' ? 'Caretaker' : pickedRole==='agent' ? 'Agent' : pickedRole==='finance' ? 'Finance officer' : DATA.landlords[0].name),
//#else
      name: name || (pickedRole==='caretaker' ? 'Caretaker' : DATA.landlords[0].name),
//#endif
      email, password,
      landlordId: (pickedRole==='landlord'||pickedRole==='caretaker') ? DATA.landlords[0].id : null
    };
    if(window.rfLinkCollect) Object.assign(account, rfLinkCollect());
    accounts = accounts.filter(a=>a.email.toLowerCase()!==email.toLowerCase());
    accounts.push(account);
    if(window.rfLinkApply) rfLinkApply(account);
    saveAccounts();
    session = { role: account.role, name: account.name, email, phone:'', agencyName:'', landlordId: account.landlordId };
    try{ localStorage.setItem('rf_session', JSON.stringify(session)); }catch(e){}
    enterApp();
  } else {
    const match = accounts.find(a=>a.email.toLowerCase()===email.toLowerCase() && !a.google && a.password===password);
    if(!match){
      showAuthError(accounts.some(a=>a.email.toLowerCase()===email.toLowerCase())
        ? 'Wrong password. Try again.'
        : 'No account found for that email — please register first.');
      document.getElementById('phoneInput').style.borderColor = 'var(--red)';
      document.getElementById('passInput').style.borderColor = 'var(--red)';
      return;
    }
    session = { role: match.role, name: match.name, email, phone:'', agencyName:'', landlordId: match.landlordId };
    try{ localStorage.setItem('rf_session', JSON.stringify(session)); }catch(e){}
    enterApp();
  }
}
