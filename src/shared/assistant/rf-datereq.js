/* Tenant payment-date requests: the tenant asks "I can pay on <date>", the agency, the landlord or a caretaker
   with the rent permission accepts or declines. Accepting also records it as a promise to pay. */
(function(){
  if(window.rfDateReqs) return;
  var sess=function(){ return (typeof session!=='undefined'&&session)||null; };
  var role=function(){ var s=sess(); return s&&s.role; };
  function mayDecide(){ var r=role(); if(r==='agent'||r==='finance'||r==='landlord') return true; if(r==='caretaker') return !window.rfCtCan||rfCtCan('rent'); return false; }
  async function sb(){ return window.rfSupabase?await rfSupabase():null; }
  async function list(status){
    if(!mayDecide()) return [];
    try{ var c=await sb(); if(!c) return []; var r=await c.from('pay_date_requests').select('*').eq('status',status||'pending').order('created_at',{ascending:false}).limit(50); return r.error?[]:(r.data||[]); }catch(e){ return []; }
  }
  function findTenant(r){
    var out=null; try{ (DATA.landlords||[]).forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(!out&&String(t.acct)===String(r.acct)) out=t; }); }); }catch(e){}
    return out;
  }
  function apply(r){
    var t=findTenant(r); if(!t) return false;
    t.promises=t.promises||[]; if(t.promises.some(function(p){ return p.reqId===r.id; })) return true;
    var rent=Number(t.rent)||0, owed=Math.max(0,rent-(Number(t.paid)||0));
    t.promise={amount:Math.round(owed||rent),date:r.req_date,note:r.note||'Date asked for by the tenant',at:new Date().toISOString(),by:r.decided_by||'',paid0:Number(t.paid)||0,reqId:r.id};
    t.promises.unshift(Object.assign({},t.promise));
    try{ if(window.rfSaveData) rfSaveData(); }catch(e){} try{ if(window.rfSyncNow) rfSyncNow(); }catch(e){}
    return true;
  }
  async function decide(id,ok,reply){
    if(!mayDecide()) return {error:'You do not have permission to decide this.'};
    var s=sess(), c=await sb(); if(!c) return {error:'Offline'};
    var r=await c.from('pay_date_requests').update({status:ok?'accepted':'declined',reply:reply||'',decided_by:s&&s.name||'',decided_at:new Date().toISOString()}).eq('id',id).eq('status','pending').select();
    if(r.error) return {error:r.error.message}; var row=(r.data||[])[0]; if(!row) return {error:'Already decided.'};
    if(ok) apply(row);
    return {row:row};
  }
  /* requests accepted by someone without the tenant list (a caretaker) are turned into promises here */
  async function syncAccepted(){
    var r=role(); if(r!=='agent'&&r!=='landlord'&&r!=='finance') return;
    var rows=await list('accepted'); var ch=false; rows.forEach(function(x){ var t=findTenant(x); if(t&&!(t.promises||[]).some(function(p){ return p.reqId===x.id; })) ch=apply(x)||ch; });
  }
  var nice=function(d){ try{ return new Date(d+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); }catch(e){ return d; } };
  window.rfDateReqs={list:list,decide:decide,apply:apply,mayDecide:mayDecide,nice:nice,syncAccepted:syncAccepted,find:findTenant};
  var _t=setInterval(function(){ if(sess()&&window.DATA){ clearInterval(_t); setTimeout(syncAccepted,4000); } },2000);
})();
