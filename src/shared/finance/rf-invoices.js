/* Invoices: itemised "what you owe" for each tenant. Print it, or send it by SMS / WhatsApp from your own phone. */
(function(){
  var $=function(s){ return document.querySelector(s); };
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString(); };
  var nm=function(x){ return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); };
  var NOW=new Date(), MON=NOW.toLocaleString('en',{month:'long',year:'numeric'}), DAY=NOW.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  var staff=function(){ return typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance'); };
  var agency=function(){ return (SET.agency&&SET.agency.name)||'RentFlow'; };
  var bal=function(t){ return Math.max(0,(Number(t.rent)||0)-(Number(t.paid)||0)); };
  function lateCfg(){ return Object.assign({type:'off',value:0,grace:0},(SET.agency&&SET.agency.late)||{}); }
  function fee(t){ var c=lateCfg(), b=bal(t), d=Number(t.due)||0; if(c.type==='off'||!b||!d||new Date().getDate()<=d+Number(c.grace||0)) return 0; return Math.round(c.type==='pct'?b*Number(c.value)/100:Number(c.value)); }
  function prevList(t){ return (t.history||[]).map(function(h){ return {m:h.month,a:Math.max(0,(Number(h.due)||0)-(Number(h.paid)||0))}; }).filter(function(x){ return x.a>0; }); }
  var prevTotal=function(t){ return prevList(t).reduce(function(a,x){ return a+x.a; },0); };
  var total=function(t){ return bal(t)+prevTotal(t)+fee(t); };
  var phone=function(t){ var d=String(t.phone||'').replace(/\D/g,''); return d?(d.charAt(0)==='0'?'254'+d.slice(1):d):''; };
  var invNo=function(t){ return 'INV-'+t.acct+'-'+NOW.getFullYear()+String(NOW.getMonth()+1).padStart(2,'0'); };
  var payLine=function(l,t){ return l.paybill?'Pay to Paybill '+l.paybill+', account '+t.acct:'Your account number is '+t.acct; };
  var dueTxt=function(t){ var d=Number(t.due)||0; return d?d+(typeof ordinalSuffix==='function'?ordinalSuffix(d):'')+' of the month':''; };
  function find(a){ for(var i=0;i<DATA.landlords.length;i++){ var l=DATA.landlords[i], t=l.tenants.find(function(x){ return x.acct===a; }); if(t) return {l:l,t:t}; } return null; }

  /* A tidy, plain-text invoice. Plain characters only, so it stays a normal (cheap) SMS. */
  function smsText(l,t){
    var f=fee(t), prev=prevList(t), p=prevTotal(t), b=bal(t), due=Number(t.due)||0, now=new Date(), L=[];
    var dueShort=dueTxt(t).replace(' of the month','');
    L.push('RENT INVOICE - '+MON.toUpperCase());
    L.push('No: '+invNo(t));
    L.push('');
    L.push('Hello '+String(t.name||'').split(' ')[0]+',');
    L.push('Unit '+(t.unit||'-')+', '+l.name);
    L.push('');
    L.push('Rent for '+now.toLocaleString('en',{month:'long'})+': '+K(t.rent));
    if(t.paid>0) L.push('Paid so far: -'+K(t.paid));
    L.push('Balance this month: '+K(b));
    if(p){
      if(prev.length<=3) prev.forEach(function(x){ L.push('Unpaid '+x.m+': '+K(x.a)); });
      else L.push('Previous unpaid ('+prev.length+' months): '+K(p));
    }
    if(f) L.push('Late fee: '+K(f));
    L.push('==============');
    L.push('TOTAL DUE: '+K(total(t)));
    if(due){
      var days=now.getDate()-due;
      L.push(b>0&&days>0?'Rent was due on the '+dueShort+' (overdue by '+days+(days===1?' day)':' days)'):'Please pay by the '+dueShort+'.');
    }
    L.push('');
    L.push('HOW TO PAY');
    if(l.paybill){ L.push('Paybill: '+l.paybill); L.push('Account: '+t.acct); }
    else L.push('Account number: '+t.acct);
    L.push('');
    L.push('Thank you.');
    L.push(agency());
    return L.join('\n');
  }
  /* WhatsApp understands *bold*, so highlight the key lines there */
  function waText(text){ return String(text).replace(/^(RENT INVOICE.*|TOTAL DUE:.*|HOW TO PAY)$/gm,'*$1*'); }
  /* ---- the printable invoice ---- */
  function invoiceHTML(l,t){
    var f=fee(t), prev=prevList(t), logo=(SET.agency&&SET.agency.logo)?'<img src="'+SET.agency.logo+'" style="height:44px;margin-right:12px">':'';
    var rows='<tr><td>Rent for '+MON+(t.due?'<br><span class="mut">Due '+E(dueTxt(t))+'</span>':'')+'</td><td class="r">'+K(t.rent)+'</td></tr>';
    if(t.paid>0) rows+='<tr><td>Less: payments received this month</td><td class="r">- '+K(t.paid)+'</td></tr>';
    prev.forEach(function(x){ rows+='<tr><td>Unpaid balance: '+E(x.m)+'</td><td class="r">'+K(x.a)+'</td></tr>'; });
    if(f) rows+='<tr><td>Late fee</td><td class="r">'+K(f)+'</td></tr>';
    return '<section class="inv"><div class="top">'+logo+'<div><h1>'+E(agency())+'</h1><div class="mut">'+E([SET.agency&&SET.agency.phone,SET.agency&&SET.agency.email].filter(Boolean).join(' · '))+'</div></div></div>'
      +'<h1 style="margin-top:10px">Invoice</h1><div class="mut">'+E(invNo(t))+' · Issued '+DAY+'</div>'
      +'<table><tr><td>Billed to</td><td class="r"><b>'+E(t.name)+'</b></td></tr><tr><td>Property</td><td class="r">'+E(l.name)+' · Unit '+E(t.unit)+'</td></tr><tr><td>Account number</td><td class="r">'+E(t.acct)+'</td></tr></table>'
      +'<table><tr><th>Description</th><th class="r">Amount</th></tr>'+rows+'<tr><td><b>Total due</b></td><td class="r big">'+K(total(t))+'</td></tr></table>'
      +'<p><b>How to pay:</b> '+E(payLine(l,t))+'.</p><p class="mut" style="margin-top:24px">'+E((SET.agency&&SET.agency.footer)||'Thank you for your payment.')+'</p></section>';
  }
  function printInvoices(pairs){
    var w=window.open('','_blank'); if(!w){ alert('Allow pop-ups for this page to print or save as PDF.'); return false; }
    w.document.write('<!doctype html><meta charset="utf-8"><title>Invoices ('+pairs.length+')</title><style>body{font:15px/1.5 system-ui,Arial,sans-serif;color:#111;margin:0}.inv{max-width:720px;margin:32px auto;padding:0 20px}.inv:not(:last-child){page-break-after:always}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin:16px 0}td,th{padding:10px 8px;border-bottom:1px solid #e6e6e6;text-align:left}th{font-size:12px;text-transform:uppercase;color:#666}.r{text-align:right}.mut{color:#666;font-size:13px}.big{font-size:20px;font-weight:700}.top{display:flex;align-items:center}</style>'
      +pairs.map(function(x){ return invoiceHTML(x.l,x.t); }).join('')+'<script>setTimeout(function(){print()},500)<\/script>');
    w.document.close(); return true;
  }
  /* ---- sending from your own phone ---- */
  function openSms(t,text){ var p=phone(t), a=document.createElement('a'); a.href=(p?'sms:+'+p:'sms:')+'?body='+encodeURIComponent(text); document.body.appendChild(a); a.click(); a.remove(); }
  function openWa(t,text){ window.open('https://wa.me/'+(phone(t)||'')+'?text='+encodeURIComponent(waText(text)),'_blank'); }
  function mark(t){ try{ if(window.rfRemLog) rfRemLog(t.acct); }catch(e){} }
  function dlg(html){ var o=$('#rf-dlg'); if(!o){ o=document.createElement('div'); o.id='rf-dlg'; o.onclick=function(e){ if(e.target===o) o.remove(); }; document.body.appendChild(o); } o.innerHTML='<div class="rf-card">'+html+'</div>'; }
  var close=function(){ var o=$('#rf-dlg'); if(o) o.remove(); };

  window.rfInvoice=function(a){
    var f=find(a); if(!f) return; var l=f.l,t=f.t;
    if(!total(t)){ if(window.sToast) sToast(t.name+' owes nothing'); return; }
    dlg('<h3>Invoice for '+E(t.name)+'</h3><div class="rf-tl"><div><small>This month</small><b>'+K(bal(t))+'</b></div><div><small>Previous</small><b>'+K(prevTotal(t))+'</b></div><div><small>Total due</small><b>'+K(total(t))+'</b></div></div>'
      +'<textarea id="rf-inv-msg" rows="15" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.45">'+E(smsText(l,t))+'</textarea>'
      +'<div class="rf-acts"><button class="rf-btn pri" onclick="rfInvPrint(\''+E(a)+'\')">Print / PDF</button>'
      +(phone(t)?'<button class="rf-btn" onclick="rfInvSend(\'sms\',\''+E(a)+'\')">SMS</button><button class="rf-btn" onclick="rfInvSend(\'wa\',\''+E(a)+'\')">WhatsApp</button>':'<span class="rf-mut">No phone number saved</span>')
      +'<button class="rf-btn" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById(\'rf-inv-msg\').value);sToast(\'Copied\')">Copy</button><button class="rf-btn ghost" onclick="document.getElementById(\'rf-dlg\').remove()">Close</button></div>');
  };
  window.rfInvPrint=function(a){ var f=find(a); if(f) printInvoices([f]); };
  window.rfInvSend=function(kind,a){ var f=find(a); if(!f) return; var el=$('#rf-inv-msg'), text=el?el.value:smsText(f.l,f.t); if(kind==='sms') openSms(f.t,text); else openWa(f.t,text); mark(f.t); if(window.sToast) sToast('Ready. Tap send in '+(kind==='sms'?'Messages':'WhatsApp')); };

  function owing(){ var out=[]; DATA.landlords.forEach(function(l){ l.tenants.forEach(function(t){ if(total(t)>0) out.push({l:l,t:t}); }); }); out.sort(function(x,y){ return total(y.t)-total(x.t); }); return out; }
  window.rfInvoiceBulk=function(){
    var rows=owing(), sum=rows.reduce(function(a,x){ return a+total(x.t); },0);
    dlg('<h3>Invoices: who owes ('+rows.length+')</h3><div class="rf-mut" style="margin-bottom:8px">Total owed '+K(sum)+'. Tap SMS or WhatsApp on each row. Your phone opens with the message ready.</div>'
      +'<div class="rf-list">'+(rows.map(function(x){ var t=x.t, txt=smsText(x.l,t), p=phone(t), m=encodeURIComponent(txt), mw=encodeURIComponent(waText(txt));
        return '<div class="rf-r"><div><b>'+E(t.name)+'</b><small>Unit '+E(t.unit)+' · owes '+K(total(t))+'</small></div><div class="rf-acts">'
          +(p?'<a class="rf-btn" href="sms:+'+p+'?body='+m+'" onclick="rfInvMark(\''+E(t.acct)+'\',this)">SMS</a><a class="rf-btn" target="_blank" href="https://wa.me/'+p+'?text='+mw+'" onclick="rfInvMark(\''+E(t.acct)+'\',this)">WhatsApp</a>':'<span class="rf-mut">No number</span>')
          +'<button class="rf-btn" onclick="rfInvoice(\''+E(t.acct)+'\')">Open</button></div></div>'; }).join('')||'<div class="rf-mut">Nobody owes anything.</div>')+'</div>'
      +'<div class="rf-acts">'+(rows.length?'<button class="rf-btn pri" onclick="rfInvPrintAll()">Print all invoices</button>':'')+'<button class="rf-btn ghost" onclick="document.getElementById(\'rf-dlg\').remove()">Close</button></div>');
  };
  window.rfInvMark=function(a,el){ var f=find(a); if(f) mark(f.t); if(el&&el.closest){ var r=el.closest('.rf-r'); if(r) r.style.opacity='.55'; } };
  window.rfInvPrintAll=function(){ var r=owing(); if(r.length) printInvoices(r); };

  /* ---- buttons in the app ---- */
  var oldShow=window.showTenantHistory;
  if(typeof oldShow==='function') window.showTenantHistory=function(a){
    var r=oldShow.apply(this,arguments); if(!staff()) return r;
    var bar=document.querySelector('#tenantModalCard .rf-tools .rf-acts');
    if(bar&&!bar.querySelector('.rf-inv-b')) bar.insertAdjacentHTML('afterbegin','<button class="rf-btn pri rf-inv-b" onclick="rfInvoice(\''+E(a)+'\')">Invoice</button>');
    return r;
  };
  var oldColl=window.renderAgentCollections;
  if(typeof oldColl==='function') window.renderAgentCollections=function(){
    var r=oldColl.apply(this,arguments); var tl=document.querySelector('#main .topline');
    return r;
  };
  /* ---- chat: "invoice for Jane", "send invoices" ---- */
  function chatSay(text,cls){ var b=$('#ai-msgs'); if(!b) return; var m=document.createElement('div'); m.className='ai-m '+cls; m.textContent=text; b.appendChild(m); b.scrollTop=b.scrollHeight; }
  document.addEventListener('keydown',function(e){
    var inp=e.target; if(!inp||inp.id!=='ai-in'||e.key!=='Enter') return; var v=(inp.value||'').trim(); if(!v) return;
    var m=v.match(/^(?:send|print|make|create|generate|get|show)?\s*(?:me\s+)?(?:an?\s+|the\s+)?invoices?(?:\s+(?:for|to)\s+(.+))?$/i); if(!m) return;
    e.stopImmediatePropagation(); e.preventDefault(); inp.value=''; chatSay(v,'me');
    if(!staff()){ chatSay('Only the agent or finance account can create invoices.','bot'); return; }
    var rest=(m[1]||'').trim();
    if(!rest||/^(all|everyone|everybody|all tenants|those who owe|tenants who owe|unpaid|owing)$/i.test(rest)){ chatSay('Here are all tenants who owe. Tap SMS or WhatsApp next to each one.','bot'); window.rfInvoiceBulk(); return; }
    var q=' '+nm(rest)+' ', hit=null;
    DATA.landlords.forEach(function(l){ l.tenants.forEach(function(t){ if(!hit&&(nm(t.name)===nm(rest)||nm(t.name).split(' ').some(function(w){ return w.length>2&&q.indexOf(' '+w+' ')>=0; }))) hit={l:l,t:t}; }); });
    if(!hit){ chatSay('I could not find a tenant matching "'+rest+'". Try the name as it is saved, or say "send invoices" to see everyone who owes.','bot'); return; }
    chatSay('Opening the invoice for '+hit.t.name+'.','bot'); window.rfInvoice(hit.t.acct);
  },true);
})();
