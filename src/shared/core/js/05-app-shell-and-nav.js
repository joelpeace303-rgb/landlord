function signOut(){
  session = null;
  try{ localStorage.removeItem('rf_session'); }catch(e){}
  document.getElementById('app').classList.remove('active');
  document.getElementById('auth').style.display = '';   // let the stylesheet decide (grid on desktop, flex on phones)
  pickedRole = '';
  pickRole('');
  showAuthError('');
}

function enterApp(){
  document.getElementById('auth').style.display = 'none';
  document.getElementById('app').classList.add('active');
  document.getElementById('whoName').textContent = session.name;
//#if app
  document.getElementById('whoRole').textContent = session.role==='caretaker' ? 'Caretaker' : session.role==='tenant' ? 'Tenant' : session.role==='agent' ? 'Agent' : session.role==='finance' ? 'Finance officer' : 'Landlord';
//#else
  document.getElementById('whoRole').textContent = session.role==='caretaker' ? 'Caretaker' : session.role==='tenant' ? 'Tenant' : 'Landlord';
//#endif
  document.body.classList.toggle('role-caretaker', session.role==='caretaker');
  buildNav();
  if(session.role==='agent') renderAgentOverview();
  else if(session.role==='finance') renderAgentFinance();
//#if app
  else if(session.role==='caretaker') (window.renderUnits||renderCaretaker)();
//#else
  else if(session.role==='caretaker') (window.rsLand||window.renderUnits||renderCaretaker)();
//#endif
  else renderLandlordOverview(session.landlordId);
}

function buildNav(){
  const nav = document.getElementById('navItems');
  if(session.role==='agent'){
    nav.innerHTML = `
      <div class="nav-item active" onclick="renderAgentOverview()"><span class="dot"></span>Overview</div>
      <div class="nav-item" onclick="renderAgentLandlords()"><span class="dot"></span>Landlords</div>
      <div class="nav-item" onclick="renderAgentCollections()"><span class="dot"></span>Collections</div>
      <div class="nav-item" onclick="renderWorkers()"><span class="dot"></span>Workers</div>
      <div class="nav-item" onclick="rfTL.open()"><span class="dot"></span>Tenant sign-ups<span class="tl-badge" data-tl-badge></span></div>
      <div class="nav-item" onclick="renderAgentEarnings()"><span class="dot"></span>Earnings</div>
      <div class="nav-item" onclick="renderAgentExpenses()"><span class="dot"></span>Expenses</div>
      <div class="nav-item" onclick="renderAgentFinance()"><span class="dot"></span>Finance</div>
      <div class="nav-item" onclick="renderSettings()"><span class="dot"></span>Settings</div>`;
  } else if(session.role==='finance'){
    nav.innerHTML = `
      <div class="nav-item active" onclick="renderAgentFinance()"><span class="dot"></span>Finance</div>
      <div class="nav-item" onclick="renderAgentCollections()"><span class="dot"></span>Collections</div>
      <div class="nav-item" onclick="renderAgentExpenses()"><span class="dot"></span>Expenses</div>
      <div class="nav-item" onclick="renderSettings()"><span class="dot"></span>Settings</div>`;
  } else if(session.role==='caretaker'){
    nav.innerHTML = `<div class="nav-item active" onclick="renderCaretaker()"><span class="dot"></span>Expenses</div>`;
  } else {
    nav.innerHTML = `
      <div class="nav-item active" onclick="renderLandlordOverview(session.landlordId)"><span class="dot"></span>Overview</div>
      <div class="nav-item" onclick="renderAgentCollections()"><span class="dot"></span>Collections</div>
      <div class="nav-item" onclick="renderLandlordBreakdown(session.landlordId)"><span class="dot"></span>Payout breakdown</div>
      <div class="nav-item" onclick="renderLandlordExpenses(session.landlordId)"><span class="dot"></span>Expenses</div>
      <div class="nav-item" onclick="rfTL.open()"><span class="dot"></span>Tenant sign-ups<span class="tl-badge" data-tl-badge></span></div>
      <div class="nav-item" onclick="renderWorkers()"><span class="dot"></span>Workers</div>
      <div class="nav-item" onclick="rfMpesaPage()"><span class="dot"></span>Payments</div>
      <div class="nav-item" onclick="renderSettings()"><span class="dot"></span>Settings</div>`;
  }
}
function setActiveNav(el){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  if(el) el.classList.add('active');
  closeSidebar();
}
function toggleSidebar(){
  document.querySelector('.sidebar').classList.toggle('open');
  document.querySelector('.overlay').classList.toggle('show');
}
function closeSidebar(){
  document.querySelector('.sidebar').classList.remove('open');
  document.querySelector('.overlay').classList.remove('show');
}

