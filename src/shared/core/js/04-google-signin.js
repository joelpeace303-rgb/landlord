/* ---------- Continue with Google ---------- */
/* Paste your Google OAuth Client ID here (Google Cloud Console -> Credentials -> OAuth client ID, type "Web application").
   Add the address you open this page from under "Authorised JavaScript origins". It must be https:// or http://localhost. */
const GOOGLE_CLIENT_ID = '';
function googleFinish(u){
  const email=u.email, low=email.toLowerCase(); let acc=accounts.find(a=>a.email.toLowerCase()===low);
  if(!acc){
    if(authMode!=='signup'){ showAuthError('No RentFlow account for '+email+'. Choose "Create an account" first.'); return; }
    acc={role:pickedRole,name:u.name||(pickedRole==='caretaker'?'Caretaker':DATA.landlords[0].name),email,google:true,password:'g-'+Math.random().toString(36).slice(2)+Date.now(),landlordId:(pickedRole==='landlord'||pickedRole==='caretaker')?DATA.landlords[0].id:null};
    if(window.rfLinkCollect) Object.assign(acc, rfLinkCollect());
    accounts.push(acc); if(window.rfLinkApply) rfLinkApply(acc); saveAccounts();
  }
  session={role:acc.role,name:acc.name,email,phone:'',agencyName:'',landlordId:acc.landlordId};
  try{ localStorage.setItem('rf_session',JSON.stringify(session)); }catch(e){}
  enterApp();
}
