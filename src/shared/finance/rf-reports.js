/* Monthly landlord reports: year-to-date analysis and the agent's commission. Email it from your own mail app, or print / save as PDF. */
(function(){
  var $=function(s){ return document.querySelector(s); };
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString(); };
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var staff=function(){ return typeof session!=='undefined'&&session&&(session.role==='agent'||session.role==='finance'); };
  var agency=function(){ return (SET.agency&&SET.agency.name)||'RentFlow'; };
  var pct=function(a,b){ return b>0?Math.round(a/b*100):0; };

  function report(l){
    var now=new Date(), Y=now.getFullYear(), cm=now.getMonth(), mo={};
    var add=function(i,due,paid){ var m=mo[i]||(mo[i]={due:0,paid:0}); m.due+=Number(due)||0; m.paid+=Number(paid)||0; };
    l.tenants.forEach(function(t){
      (t.history||[]).forEach(function(h){ var m=String(h.month||'').match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/); if(!m||+m[2]!==Y) return; var i=MS.indexOf(m[1].charAt(0).toUpperCase()+m[1].slice(1,3).toLowerCase()); if(i<0||i===cm) return; add(i,h.due,h.paid); });
      add(cm,t.rent,t.paid);
    });
    var ar=Number(l.commissionRate)||0, cr=Number(l.caretakerRate)||0, rows=[];
    Object.keys(mo).map(Number).sort(function(a,b){ return a-b; }).forEach(function(i){ var m=mo[i]; if(m.due<=0&&m.paid<=0) return; rows.push({i:i,label:MS[i]+' '+Y+(i===cm?' (so far)':''),due:m.due,paid:m.paid,rate:pct(m.paid,m.due),agent:Math.round(m.paid*ar),care:Math.round(m.paid*cr)}); });
    var due=0,paid=0,agent=0,care=0; rows.forEach(function(r){ due+=r.due; paid+=r.paid; agent+=r.agent; care+=r.care; });
    var exp=(l.expenses||[]).reduce(function(a,e){ return a+(Number(e.amount)||0); },0);
    var best=null,worst=null; rows.forEach(function(r){ if(r.i===cm) return; if(!best||r.rate>best.rate) best=r; if(!worst||r.rate<worst.rate) worst=r; });
    var owing=l.tenants.map(function(t){ var prev=(t.history||[]).reduce(function(a,h){ var m=String(h.month||'').match(/(\d{4})$/); return a+(m&&+m[1]===Y?Math.max(0,(h.due||0)-(h.paid||0)):0); },0); return {t:t,amt:prev+Math.max(0,(Number(t.rent)||0)-(Number(t.paid)||0))}; }).filter(function(x){ return x.amt>0; }).sort(function(a,b){ return b.amt-a.amt; });
    var stOf=function(d,pd){ return pd>=d&&d>0?'Paid':pd>0?'Partial':'Unpaid'; };
    var tenants=l.tenants.map(function(t){
      var hs=[];
      (t.history||[]).forEach(function(h){ var m=String(h.month||'').match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/); if(!m||+m[2]!==Y) return; var i=MS.indexOf(m[1].charAt(0).toUpperCase()+m[1].slice(1,3).toLowerCase()); if(i<0||i===cm) return; hs.push({i:i,label:MS[i]+' '+Y,due:Number(h.due)||0,paid:Number(h.paid)||0,date:h.date||''}); });
      hs.sort(function(a,b){ return a.i-b.i; });
      hs.push({i:cm,label:MS[cm]+' '+Y+' (so far)',due:Number(t.rent)||0,paid:Number(t.paid)||0,date:''});
      hs.forEach(function(h){ h.bal=Math.max(0,h.due-h.paid); h.st=stOf(h.due,h.paid); });
      var d=0,pd=0; hs.forEach(function(h){ d+=h.due; pd+=h.paid; });
      return {t:t,hist:hs,due:d,paid:pd,bal:Math.max(0,d-pd),full:hs.filter(function(h){ return h.st==='Paid'; }).length,now:hs[hs.length-1].st};
    });
    var paidNow=l.tenants.filter(function(t){ return (Number(t.paid)||0)>=(Number(t.rent)||0)&&t.rent>0; }).length;
    return {l:l,Y:Y,cm:cm,rows:rows,due:due,paid:paid,out:Math.max(0,due-paid),rate:pct(paid,due),agent:agent,care:care,exp:exp,net:paid-agent-care-exp,ar:ar,cr:cr,best:best,worst:worst,owing:owing,tenants:tenants,paidNow:paidNow,n:l.tenants.length,period:(rows[0]?LONG[rows[0].i]:LONG[cm])+' to '+LONG[cm]+' '+Y};
  }
  function pctTxt(x){ return (Math.round(x*1000)/10)+'%'; }
  function text(R,compact){
    var L=[],l=R.l;
    L.push('MONTHLY REPORT - '+l.name.toUpperCase()); L.push('Year to date: '+R.period); L.push('From '+agency()+', '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})); L.push('');
    L.push('SUMMARY');
    L.push('Rent expected: '+K(R.due)); L.push('Rent collected: '+K(R.paid)+' ('+R.rate+'%)'); L.push('Still outstanding: '+K(R.out));
    L.push('Agent commission ('+pctTxt(R.ar)+'): '+K(R.agent)); if(R.cr) L.push('Caretaker ('+pctTxt(R.cr)+'): '+K(R.care));
    L.push('Expenses (this month): '+K(R.exp)); L.push('=============='); L.push('NET PAYABLE TO YOU: '+K(R.net)); L.push('');
    L.push('MONTH BY MONTH');
    R.rows.forEach(function(r){ L.push(r.label+': collected '+K(r.paid)+' of '+K(r.due)+' ('+r.rate+'%), commission '+K(r.agent)); }); L.push('');
    L.push('HIGHLIGHTS');
    L.push('Tenants fully paid this month: '+R.paidNow+' of '+R.n);
    if(R.best) L.push('Best month: '+R.best.label+' ('+R.best.rate+'% collected)');
    if(R.worst&&R.worst!==R.best) L.push('Weakest month: '+R.worst.label+' ('+R.worst.rate+'% collected)');
    if(R.owing.length){ L.push('Largest balances:'); R.owing.slice(0,5).forEach(function(x){ L.push('  '+x.t.name+' (unit '+x.t.unit+'): '+K(x.amt)); }); }
    L.push(''); L.push('TENANTS ('+R.n+')');
    R.tenants.forEach(function(x){ L.push(x.t.name+' (unit '+x.t.unit+'): rent '+K(x.t.rent)+', paid this year '+K(x.paid)+' of '+K(x.due)+', balance '+K(x.bal)+', this month '+x.now.toLowerCase()); });
    L.push(''); L.push('PAYMENT HISTORY');
    R.tenants.forEach(function(x){
      L.push(x.t.name+' (unit '+x.t.unit+')');
      if(compact){ L.push('  '+x.hist.map(function(h){ return h.label.slice(0,3)+' '+Math.round(h.paid/1000*10)/10+'k/'+Math.round(h.due/1000*10)/10+'k'; }).join(', ')); }
      else x.hist.forEach(function(h){ L.push('  '+h.label+': paid '+K(h.paid)+' of '+K(h.due)+' ('+h.st.toLowerCase()+(h.date&&h.paid>0?', on '+h.date:'')+')'); });
    });
    L.push(''); L.push('Net payable is collected rent less commission, caretaker share and this month\'s expenses.'+(compact?' The full payment history is in the attached PDF.':'')); L.push(''); L.push('Regards,'); L.push(agency());
    return L.join('\n');
  }
  function html(R){
    var l=R.l, logo=(SET.agency&&SET.agency.logo)?'<img src="'+SET.agency.logo+'" style="height:44px;margin-right:12px">':'';
    var th='padding:8px;text-align:left;font-size:12px;text-transform:uppercase;color:#666;border-bottom:2px solid #ddd', td='padding:8px;border-bottom:1px solid #eee';
    var tile=function(a,b,c){ return '<td style="padding:12px;border:1px solid #e5e5e5;border-radius:8px;width:25%"><div style="font-size:12px;color:#666">'+a+'</div><div style="font-size:18px;font-weight:700;color:'+(c||'#111')+'">'+b+'</div></td>'; };
    return '<section class="rp"><div style="display:flex;align-items:center">'+logo+'<div><h1 style="margin:0;font-size:22px">'+E(agency())+'</h1><div class="mut">'+E([SET.agency&&SET.agency.phone,SET.agency&&SET.agency.email].filter(Boolean).join(' · '))+'</div></div></div>'
      +'<h1 style="margin:18px 0 2px;font-size:22px">Monthly report: '+E(l.name)+'</h1><div class="mut">Year to date: '+E(R.period)+'</div>'
      +'<table style="width:100%;border-collapse:separate;border-spacing:8px;margin:10px -8px"><tr>'+tile('Collected',K(R.paid))+tile('Collection rate',R.rate+'%')+tile('Agent commission',K(R.agent))+tile('Net payable to you',K(R.net),'#1a7f5a')+'</tr></table>'
      +'<table style="width:100%;border-collapse:collapse;margin:14px 0"><tr><th style="'+th+'">Month</th><th style="'+th+';text-align:right">Expected</th><th style="'+th+';text-align:right">Collected</th><th style="'+th+';text-align:right">Rate</th><th style="'+th+';text-align:right">Commission</th></tr>'
      +R.rows.map(function(r){ return '<tr><td style="'+td+'">'+E(r.label)+'</td><td style="'+td+';text-align:right">'+K(r.due)+'</td><td style="'+td+';text-align:right">'+K(r.paid)+'</td><td style="'+td+';text-align:right">'+r.rate+'%</td><td style="'+td+';text-align:right">'+K(r.agent)+'</td></tr>'; }).join('')
      +'<tr><td style="'+td+';font-weight:700">Total</td><td style="'+td+';text-align:right;font-weight:700">'+K(R.due)+'</td><td style="'+td+';text-align:right;font-weight:700">'+K(R.paid)+'</td><td style="'+td+';text-align:right;font-weight:700">'+R.rate+'%</td><td style="'+td+';text-align:right;font-weight:700">'+K(R.agent)+'</td></tr></table>'
      +'<table style="width:100%;border-collapse:collapse;margin:14px 0"><tr><td style="'+td+'">Rent collected</td><td style="'+td+';text-align:right">'+K(R.paid)+'</td></tr><tr><td style="'+td+'">Less: agent commission ('+pctTxt(R.ar)+')</td><td style="'+td+';text-align:right">- '+K(R.agent)+'</td></tr>'
      +(R.cr?'<tr><td style="'+td+'">Less: caretaker ('+pctTxt(R.cr)+')</td><td style="'+td+';text-align:right">- '+K(R.care)+'</td></tr>':'')+'<tr><td style="'+td+'">Less: expenses this month</td><td style="'+td+';text-align:right">- '+K(R.exp)+'</td></tr><tr><td style="'+td+';font-weight:700">Net payable to you</td><td style="'+td+';text-align:right;font-weight:700;font-size:18px">'+K(R.net)+'</td></tr></table>'
      +'<h3 style="margin:18px 0 6px">Highlights</h3><ul style="line-height:1.7;margin:0;padding-left:20px"><li>'+R.paidNow+' of '+R.n+' tenants have paid in full this month.</li>'
      +(R.best?'<li>Best month: '+E(R.best.label)+' ('+R.best.rate+'% collected).</li>':'')+(R.worst&&R.worst!==R.best?'<li>Weakest month: '+E(R.worst.label)+' ('+R.worst.rate+'% collected).</li>':'')
      +(R.owing.length?'<li>Largest balances: '+R.owing.slice(0,5).map(function(x){ return E(x.t.name)+' ('+K(x.amt)+')'; }).join(', ')+'.</li>':'')+'</ul>'
      +'<h3 style="margin:22px 0 6px">Tenants</h3><table style="width:100%;border-collapse:collapse"><tr><th style="'+th+'">Tenant</th><th style="'+th+'">Unit</th><th style="'+th+';text-align:right">Monthly rent</th><th style="'+th+';text-align:right">Paid this year</th><th style="'+th+';text-align:right">Balance</th><th style="'+th+'">This month</th></tr>'
      +R.tenants.map(function(x){ var c=x.now==='Paid'?'#1a7f5a':x.now==='Partial'?'#b7791f':'#c0392b'; return '<tr><td style="'+td+'">'+E(x.t.name)+(x.t.phone?'<div class="mut">'+E(x.t.phone)+'</div>':'')+'</td><td style="'+td+'">'+E(x.t.unit)+'</td><td style="'+td+';text-align:right">'+K(x.t.rent)+'</td><td style="'+td+';text-align:right">'+K(x.paid)+'</td><td style="'+td+';text-align:right">'+K(x.bal)+'</td><td style="'+td+';color:'+c+';font-weight:600">'+x.now+'</td></tr>'; }).join('')+'</table>'
      +'<h3 style="margin:22px 0 6px">Payment history per tenant</h3>'
      +R.tenants.map(function(x){ return '<div style="page-break-inside:avoid;margin:0 0 16px"><div style="font-weight:700;margin-bottom:2px">'+E(x.t.name)+' <span class="mut" style="font-weight:400">· unit '+E(x.t.unit)+' · account '+E(x.t.acct)+'</span></div>'
        +'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th style="'+th+'">Month</th><th style="'+th+';text-align:right">Due</th><th style="'+th+';text-align:right">Paid</th><th style="'+th+';text-align:right">Balance</th><th style="'+th+'">Status</th><th style="'+th+'">Paid on</th></tr>'
        +x.hist.map(function(h){ var c=h.st==='Paid'?'#1a7f5a':h.st==='Partial'?'#b7791f':'#c0392b'; return '<tr><td style="'+td+'">'+E(h.label)+'</td><td style="'+td+';text-align:right">'+K(h.due)+'</td><td style="'+td+';text-align:right">'+K(h.paid)+'</td><td style="'+td+';text-align:right">'+K(h.bal)+'</td><td style="'+td+';color:'+c+';font-weight:600">'+h.st+'</td><td style="'+td+'">'+E(h.paid>0?h.date||'':'')+'</td></tr>'; }).join('')
        +'<tr><td style="'+td+';font-weight:700">Total</td><td style="'+td+';text-align:right;font-weight:700">'+K(x.due)+'</td><td style="'+td+';text-align:right;font-weight:700">'+K(x.paid)+'</td><td style="'+td+';text-align:right;font-weight:700">'+K(x.bal)+'</td><td style="'+td+'" colspan="2">'+x.full+' of '+x.hist.length+' months paid in full</td></tr></table></div>'; }).join('')
      +'<p class="mut" style="margin-top:20px">Net payable is collected rent less commission, caretaker share and this month\'s expenses.</p><p class="mut">'+E((SET.agency&&SET.agency.footer)||'')+'</p></section>';
  }
  function printReports(list){
    var w=window.open('','_blank'); if(!w){ alert('Allow pop-ups for this page to print or save as PDF.'); return false; }
    w.document.write('<!doctype html><meta charset="utf-8"><title>Monthly reports</title><style>body{font:14px/1.5 system-ui,Arial,sans-serif;color:#111;margin:0}.rp{max-width:760px;margin:28px auto;padding:0 20px}.rp:not(:last-child){page-break-after:always}.mut{color:#666;font-size:13px}</style>'+list.map(function(R){ return html(R); }).join('')+'<script>setTimeout(function(){print()},500)<\/script>');
    w.document.close(); return true;
  }
  function dlg(h){ var o=$('#rf-dlg'); if(!o){ o=document.createElement('div'); o.id='rf-dlg'; o.onclick=function(e){ if(e.target===o) o.remove(); }; document.body.appendChild(o); } o.innerHTML='<div class="rf-card">'+h+'</div>'; }
  var ym=function(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };
  function mailto(R,email){
    var subj='Monthly report - '+R.l.name+' - '+LONG[R.cm]+' '+R.Y;
    var url=function(c){ return 'mailto:'+encodeURIComponent(email||'')+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(text(R,c)); };
    var u=url(false); if(u.length>6500) u=url(true);       /* long lists: shorten the history so mail apps do not cut it off */
    return u;
  }
  var find=function(id){ return DATA.landlords.find(function(x){ return x.id===id; }); };

  window.rfReport=function(id){
    var l=find(id); if(!l) return; var R=report(l);
    dlg('<h3>Monthly report: '+E(l.name)+'</h3><div class="rf-tl"><div><small>Collected (year to date)</small><b>'+K(R.paid)+'</b></div><div><small>Your commission</small><b>'+K(R.agent)+'</b></div><div><small>Net to landlord</small><b>'+K(R.net)+'</b></div></div>'
      +'<label class="rf-f">Landlord email<input id="rf-rp-mail" type="email" placeholder="landlord@example.com" value="'+E(l.email||'')+'" onchange="rfReportMail(\''+E(id)+'\',this.value)"></label>'
      +'<textarea id="rf-rp-text" rows="14" readonly style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.45">'+E(text(R))+'</textarea>'
      +'<div class="rf-acts"><button class="rf-btn pri" onclick="rfReportEmail(\''+E(id)+'\')">Email report</button><button class="rf-btn" onclick="rfReportPrint(\''+E(id)+'\')">Print / PDF</button><button class="rf-btn" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById(\'rf-rp-text\').value);sToast(\'Copied\')">Copy</button><button class="rf-btn ghost" onclick="document.getElementById(\'rf-dlg\').remove()">Close</button></div>');
  };
  window.rfReportMail=function(id,v){ var l=find(id); if(!l) return; l.email=String(v||'').trim(); try{ rfSaveData(); }catch(e){} };
  window.rfReportPrint=function(id){ var l=find(id); if(l) printReports([report(l)]); };
  window.rfReportEmail=function(id){
    var l=find(id); if(!l) return; var el=$('#rf-rp-mail'), em=(el?el.value:l.email||'').trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){ if(window.sToast) sToast('Enter the landlord\'s email first'); if(el) el.focus(); return; }
    l.email=em; l.reportSent=ym(); try{ rfSaveData(); }catch(e){}
    var a=document.createElement('a'); a.href=mailto(report(l),em); document.body.appendChild(a); a.click(); a.remove();
    if(window.sToast) sToast('Your mail app is open. Tap send.');
  };
  window.rfReportsBulk=function(){
    var rows=DATA.landlords.map(function(l){ return report(l); });
    dlg('<h3>Monthly reports ('+rows.length+' landlords)</h3><div class="rf-mut" style="margin-bottom:8px">Year to date, with your commission. Tap Email to open your mail app with the report ready, or Print for a PDF.</div><div class="rf-list">'
      +rows.map(function(R){ var l=R.l, sent=l.reportSent===ym();
        return '<div class="rf-r"><div><b>'+E(l.name)+(sent?' <small style="color:#5ED3A8">sent this month</small>':'')+'</b><small>Collected '+K(R.paid)+' · your commission '+K(R.agent)+(l.email?'':' · no email saved')+'</small></div><div class="rf-acts"><button class="rf-btn" onclick="rfReport(\''+E(l.id)+'\')">'+(l.email?'Email':'Open')+'</button></div></div>'; }).join('')
      +'</div><div class="rf-acts"><button class="rf-btn pri" onclick="rfReportsPrintAll()">Print all</button><button class="rf-btn ghost" onclick="document.getElementById(\'rf-dlg\').remove()">Close</button></div>');
  };
  window.rfReportsPrintAll=function(){ printReports(DATA.landlords.map(report)); };

  /* ---- buttons in the app ---- */
  var oldLl=window.renderAgentLandlords;
  if(typeof oldLl==='function') window.renderAgentLandlords=function(){
    var r=oldLl.apply(this,arguments); if(!staff()) return r;
    var host=document.querySelector('#main .ll-actions')||document.querySelector('#main .topline');
    if(host&&!host.querySelector('.rf-rep-all')) host.insertAdjacentHTML('beforeend','<button class="rf-btn rf-rep-all" onclick="rfReportsBulk()">Monthly reports</button>');
    return r;
  };
  var oldDrill=window.renderLandlordDrilldown;
  if(typeof oldDrill==='function') window.renderLandlordDrilldown=function(id){
    var r=oldDrill.apply(this,arguments); if(!staff()) return r;
    var tl=document.querySelector('#main .topline');
    if(tl&&!tl.querySelector('.rf-rep-one')) tl.insertAdjacentHTML('beforeend','<button class="rf-btn rf-rep-one" onclick="rfReport(\''+E(id)+'\')">Monthly report</button>');
    return r;
  };
  window.rfReportData=report;
})();
