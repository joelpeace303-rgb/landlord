/* Print receipts: "print all receipts" prints everything; "print receipts" asks which landlord and tenants */
(function(){
  const E=SE, K=n=>'KSh '+Math.round(Number(n)||0).toLocaleString();
  const nm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const words=(a,b)=>{ const q=' '+nm(b)+' '; return nm(a).split(' ').some(w=>w.length>2&&q.includes(' '+w+' ')); };
  const mine=()=>session&&session.role==='landlord'?DATA.landlords.filter(l=>l.id===session.landlordId):DATA.landlords;
  const paidOf=l=>l.tenants.filter(t=>(Number(t.paid)||0)>0);
  const pairsOf=ls=>{ const o=[]; ls.forEach(l=>l.tenants.forEach(t=>o.push({l,t}))); return o; };
  const today=()=>new Date();

  function one(l,t){
    const d=today(), mon=d.toLocaleString('en',{month:'long',year:'numeric'}), day=d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
    const logo=SET.agency.logo?'<img src="'+SET.agency.logo+'" style="height:44px;margin-right:12px">':'';
    const bal=Math.max(0,(Number(t.rent)||0)-(Number(t.paid)||0));
    return '<section class="rc"><div class="top">'+logo+'<div><h1>'+E(SET.agency.name||'RentFlow')+'</h1><div class="mut">'+E([SET.agency.phone,SET.agency.email].filter(Boolean).join(' · '))+'</div></div></div>'
      +'<h1 style="margin-top:6px">Rent receipt</h1><div class="mut">Receipt no. RC-'+E(t.acct)+'-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+' · '+day+'</div>'
      +'<table><tr><td>Received from</td><td class="r"><b>'+E(t.name)+'</b></td></tr><tr><td>Property</td><td class="r">'+E(l.name)+' · Unit '+E(t.unit)+'</td></tr><tr><td>Account number</td><td class="r">'+E(t.acct)+'</td></tr>'
      +(l.paybill?'<tr><td>Paybill</td><td class="r">'+E(l.paybill)+'</td></tr>':'')
      +'<tr><td>Rent for</td><td class="r">'+mon+'</td></tr><tr><td>Monthly rent</td><td class="r">'+K(t.rent)+'</td></tr><tr><td><b>Amount paid</b></td><td class="r big">'+K(t.paid)+'</td></tr><tr><td>Balance remaining</td><td class="r">'+K(bal)+'</td></tr></table>'
      +'<p class="mut" style="margin-top:28px">'+E(SET.agency.footer||'')+'</p></section>';
  }
  /* returns how many receipts were printed and how many tenants had nothing paid yet */
  window.rfPrintReceipts=pairs=>{
    const paid=pairs.filter(x=>(Number(x.t.paid)||0)>0), skipped=pairs.length-paid.length;
    if(!paid.length) return {n:0,skipped};
    const w=window.open('','_blank'); if(!w){ alert('Allow pop-ups for this page to print or save as PDF.'); return {n:0,skipped,blocked:true}; }
    w.document.write('<!doctype html><meta charset="utf-8"><title>Receipts ('+paid.length+')</title><style>body{font:15px/1.5 system-ui,Arial,sans-serif;color:#111;margin:0}.rc{max-width:720px;margin:32px auto;padding:0 20px}.rc:not(:last-child){page-break-after:always}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:10px 8px;border-bottom:1px solid #e6e6e6;text-align:left}.r{text-align:right}.top{display:flex;align-items:center;border-bottom:3px solid #2E6B62;padding-bottom:14px;margin-bottom:22px}.top h1{color:#2E6B62;letter-spacing:-.01em}tr:last-child td{border-bottom:0}.big{color:#2E6B62}.big{font-size:26px;font-weight:700}.mut{color:#666;font-size:13px}@media print{.rc{margin:0 auto}}</style>'
      +paid.map(x=>one(x.l,x.t)).join('')+'<script>setTimeout(function(){print()},500)<\/script>');
    w.document.close();
    return {n:paid.length,skipped};
  };
  const report=(r,say,label)=>{
    if(r.blocked) return;
    if(!r.n){ say('Nobody'+(label?' '+label:'')+' has paid anything yet this month, so there are no receipts to print.','bot'); return; }
    say('Opening '+r.n+' receipt'+(r.n===1?'':'s')+(label?' '+label:'')+' for printing. Each one is on its own page.'+(r.skipped?' '+r.skipped+' tenant'+(r.skipped===1?' has':'s have')+' not paid anything yet, so they were left out.':''),'bot');
  };
  window.rfPrintAllReceipts=()=>{ const r=window.rfPrintReceipts(pairsOf(mine())); if(r.blocked) return; sToast(r.n?'Opening '+r.n+' receipts':'No payments to print yet'); };

  window.rfReceiptCmd=(raw,say)=>{
    const re=/^(print|download|generate|get|make)\s+(me\s+)?(all\s+)?(the\s+)?(rent\s+)?receipts?\b/i;
    if(!re.test(raw.trim())||typeof session==='undefined'||!session) return false;
    const rest=raw.trim().replace(re,'').trim(), wantsAll=/\ball\b/i.test(raw);
    const ls=mine();
    const printLl=l=>{ const r=window.rfPrintReceipts(l.tenants.map(t=>({l,t}))); report(r,say,'at '+l.name); };
    const askTenants=l=>{
      const p=paidOf(l);
      if(!p.length){ say('Nobody at '+l.name+' has paid anything yet this month, so there are no receipts to print.','bot'); return; }
      const btns=[{label:'All who paid ('+p.length+')',fn:()=>printLl(l)}].concat(p.slice(0,10).map(t=>({label:t.name+' · '+t.unit,fn:()=>{ report(window.rfPrintReceipts([{l,t}]),say,'for '+t.name); }})));
      btns.push({label:'Cancel',fn:()=>say('Okay, nothing printed.','bot')});
      say('Which tenants at '+l.name+'?'+(p.length>10?' The buttons show the first 10. You can also type: print receipt for and the tenant\'s name.':''),'bot',btns);
    };
    const askLandlord=()=>{
      if(ls.length===1){ askTenants(ls[0]); return; }
      say('Which landlord should I print receipts for?','bot',ls.map(l=>({label:l.name+' ('+paidOf(l).length+' paid)',fn:()=>askTenants(l)}))
        .concat([{label:'All landlords',fn:()=>{ report(window.rfPrintReceipts(pairsOf(ls)),say,'across all landlords'); }},{label:'Cancel',fn:()=>say('Okay, nothing printed.','bot')}]));
    };
    if(rest){
      const l=ls.find(x=>words(x.name,rest));
      if(l){ askTenants(l); return true; }
      for(const x of ls) for(const t of x.tenants) if(words(t.name,rest)){
        if(!((Number(t.paid)||0)>0)){ say(t.name+' has not paid anything this month yet, so there is no receipt.','bot'); return true; }
        report(window.rfPrintReceipts([{l:x,t}]),say,'for '+t.name); return true;
      }
    }
    if(wantsAll){ report(window.rfPrintReceipts(pairsOf(ls)),say,'across all landlords'); return true; }
    askLandlord(); return true;
  };

  /* Collections page: one-tap print of every receipt */
  const oldColl=window.renderAgentCollections;
  if(typeof oldColl==='function') window.renderAgentCollections=function(){
    oldColl.apply(this,arguments);
    const tl=document.querySelector('#main .topline');
  };
})();
