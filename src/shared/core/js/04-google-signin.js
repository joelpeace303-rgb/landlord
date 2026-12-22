/* ---------- Continue with Google ---------- */
/* Paste your Google OAuth Client ID here (Google Cloud Console -> Credentials -> OAuth client ID, type "Web application").
   Add the address you open this page from under "Authorised JavaScript origins". It must be https:// or http://localhost. */
const GOOGLE_CLIENT_ID = '';
function googleSignIn(){
  showAuthError('');
  if(!GOOGLE_CLIENT_ID){ showAuthError('Google sign-in is not connected yet. Add your Google Client ID in the file (GOOGLE_CLIENT_ID) to turn it on.'); return; }
  if(authMode==='signup' && !pickedRole){ const sel=document.getElementById('roleSelect'); sel.classList.remove('role-error'); void sel.offsetWidth; sel.classList.add('role-error'); toggleRoleMenu(true); showAuthError('Choose a role first, then continue with Google.'); return; }
  const go=()=>{
    const tc=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:'openid email profile',callback:async r=>{
      if(!r||!r.access_token){ showAuthError('Google sign-in was cancelled.'); return; }
      try{
        const u=await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+r.access_token}})).json();
        if(!u.email||u.email_verified===false){ showAuthError('Google did not return a verified email.'); return; }
        googleFinish(u);
      }catch(e){ showAuthError('Could not reach Google. Check your connection and try again.'); }
    },error_callback:()=>showAuthError('Google sign-in was cancelled.')});
    tc.requestAccessToken();
  };
  if(window.google&&google.accounts&&google.accounts.oauth2) return go();
  const sc=document.createElement('script'); sc.src='https://accounts.google.com/gsi/client'; sc.onload=go; sc.onerror=()=>showAuthError('Could not load Google sign-in. Check your connection.'); document.head.appendChild(sc);
}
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
