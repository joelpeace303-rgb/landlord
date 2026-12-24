(function(){
  window.rfTpSwap=function(L,t){
    var saved=window.__rfTpSaved||session; window.__rfTpSaved=saved;
    var old=document.getElementById('rfTpSwapBar'); if(old) old.remove();
    session={role:'tenant',name:t.name,email:'',phone:'',agencyName:'',landlordId:null,cloud:false,demo:true,demoAcct:t.acct,viewAs:true};
    try{ enterApp(); }catch(e){ console.warn(e); }
    var b=document.createElement('div'); b.id='rfTpSwapBar';
    b.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 16px;border-radius:99px;background:#17202b;color:#fff;font:600 13.5px system-ui,sans-serif;box-shadow:0 12px 30px -10px rgba(0,0,0,.5);max-width:calc(100vw - 24px)';
    b.innerHTML='<span>Viewing '+String(t.name).replace(/[<&]/g,'')+' · tenant portal</span><button type="button" style="border:0;border-radius:99px;background:#2E6B62;color:#fff;font:inherit;padding:9px 16px;cursor:pointer">Back</button>';
    b.querySelector('button').onclick=function(){ session=saved; window.__rfTpSaved=null; b.remove(); try{ enterApp(); }catch(e){ console.warn(e); } };
    document.body.appendChild(b);
  };
})();
