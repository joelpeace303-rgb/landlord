/* Smart assistant layer: typo tolerance, caretaker + landlord shortcuts (expense, leaving, sign-off, damage, portal help, past tenants), and the "what's new" part of the brief. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var myName=function(){ return (typeof session!=='undefined'&&session&&session.name)||''; };
  var Ls=function(){ var r=role(); if(typeof DATA==='undefined') return []; return (r==='caretaker'||r==='landlord')?DATA.landlords.filter(function(l){ return l.id===session.landlordId; }):DATA.landlords; };
  var norm=function(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,''); };
  var title=function(s){ return String(s).trim().replace(/\s+/g,' ').replace(/(^|\s)([a-z])/g,function(_,a,b){ return a+b.toUpperCase(); }); };
  var send=function(t){ if(window.__ai&&__ai.send) __ai.send(t); };
  var A=function(label,fn){ return {label:label,fn:fn}; };

  /* ---------- typo tolerance ---------- */
  var VOC=('expense expenses record register add log enter spent spend paid bought cost amount whole entire general common plot compound estate building unit house houses tenant tenants leaving leave leaves moving vacate vacating evacuate evacuation sign signoff clear cleared inspect inspected damage damages damaged broken burst leak leaking pipe pipes repair repairs water garbage cleaning security electricity portal link code landlord caretaker agency agent brief briefing summary report previous past history download deposit refund balance owes owing vacant occupied overview collections collected payments payment risk risky arrears rent earnings income commission transfer approve decline request requests notify notification').split(' ');
  function lev(a,b){ var m=a.length,n=b.length; if(Math.abs(m-n)>2) return 9; var d=[],i,j; for(i=0;i<=m;i++){ d[i]=[i]; } for(j=0;j<=n;j++) d[0][j]=j;
    for(i=1;i<=m;i++) for(j=1;j<=n;j++){ d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1); } return d[m][n]; }
  function protectedWords(){ var s={}; try{ DATA.landlords.forEach(function(l){ String(l.name).toLowerCase().split(/[^a-z0-9]+/).forEach(function(w){ if(w) s[w]=1; });
      (l.plots||[]).forEach(function(p){ String(p.name).toLowerCase().split(/[^a-z0-9]+/).forEach(function(w){ if(w) s[w]=1; }); });
      (l.tenants||[]).forEach(function(t){ String(t.name).toLowerCase().split(/[^a-z0-9]+/).forEach(function(w){ if(w) s[w]=1; }); s[norm(t.unit)]=1; s[norm(t.acct)]=1; }); }); }catch(e){} return s; }
  window.rfFixRaw=function(raw){
    try{ var P=protectedWords(), voc={}; VOC.forEach(function(w){ voc[w]=1; });
      var SKIP={lease:1,leased:1,least:1,learn:1,clean:1,cleaner:1,plan:1,plans:1,place:1,spend:1,pays:1,paying:1,money:1,month:1,months:1};
      return String(raw).replace(/[A-Za-z]{4,}/g,function(w){ var lw=w.toLowerCase(); if(voc[lw]||P[lw]||SKIP[lw]) return w;
        var best=null,bd=9,max=lw.length>=7?2:1; for(var i=0;i<VOC.length;i++){ var k=VOC[i]; if(Math.abs(k.length-lw.length)>max) continue; var d=lev(lw,k); if(d<bd){ bd=d; best=k; } }
        return best&&bd<=max&&best[0]===lw[0]?best:w; }); }catch(e){ return raw; } };

  /* ---------- helpers on the data ---------- */
  function allT(){ var o=[]; Ls().forEach(function(l){ (l.tenants||[]).forEach(function(t){ o.push({l:l,t:t}); }); }); return o; }
  function findT(q){
    var toks=String(q).toLowerCase().split(/[^a-z0-9\-]+/).filter(Boolean), res=[];
    allT().forEach(function(x){ var u=norm(x.t.unit), a=norm(x.t.acct), nm=String(x.t.name).toLowerCase().replace(/\./g,'').split(/\s+/);
      var hit=toks.some(function(w){ var n=norm(w); return n&&(n===u||n===a); });
      var nh=toks.some(function(w){ return w.length>2&&nm.indexOf(w)>=0; });
      if(hit) res.unshift(x); else if(nh) res.push(x); });
    return res;
  }
  function stripTargets(q){ var out=String(q); allT().forEach(function(x){ [x.t.unit,x.t.acct].forEach(function(v){ if(v) out=out.replace(new RegExp('(^|[^a-z0-9])'+String(v).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^a-z0-9])','ig'),'$1 '); }); }); return out; }
  function amountOf(q){ var s=stripTargets(q).toLowerCase().replace(/(\d),(\d{3})/g,'$1$2'), m=s.match(/(?:ksh?s?\.?\s*)?(\d+(?:\.\d+)?)\s*(k\b|thousand)?/); if(!m) return null; var n=parseFloat(m[1]); if(m[2]) n*=1000; return n>0?Math.round(n):null; }
  function saveAll(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  function tell(kind,text,l,t){ try{ if(window.rfNotify) rfNotify({kind:kind,text:text,data:{landlordId:l.id,acct:t&&t.acct,unit:t&&t.unit}}); }catch(e){} }
  function toast(t){ try{ if(typeof sToast==='function') sToast(t); }catch(e){} }

  var LABELS=[['Water',/\bwater\b/],['Garbage',/\b(garbage|trash|waste|rubbish)\b/],['Electricity',/\b(electric\w*|power|token|bulb|wiring|socket)\b/],['Security',/\b(security|guard|askari|gate)\b/],['Cleaning',/\b(clean\w*|sweep\w*|detergent)\b/],['Plumbing',/\b(plumb\w*|pipe|pipes|tap|taps|sink|toilet|drain\w*|leak\w*)\b/],['Painting',/\b(paint\w*)\b/],['Repairs',/\b(repair\w*|fix\w*|broken|damage\w*|door|window|lock|roof)\b/]];
  var QUICK=['Water','Garbage','Electricity','Security','Cleaning','Plumbing','Repairs','Other'];
  function labelOf(q){ var low=String(q).toLowerCase(); for(var i=0;i<LABELS.length;i++) if(LABELS[i][1].test(low)) return LABELS[i][0]; return null; }

  /* ---------- guided expense ---------- */
  var W=null;
  function unitButtons(verb,filter){ return allT().filter(filter||function(){ return true; }).slice(0,12).map(function(x){ return A(x.t.unit+' · '+String(x.t.name).replace(/\.$/,''),function(){ send(verb+' '+x.t.unit); }); }); }
  function askExpense(){
    if(!W.target) return {title:'Record an expense',text:'Is it for the whole plot, or for one unit?',actions:[A('Whole plot',function(){ send('whole plot'); })].concat(unitButtons('unit',null).slice(0,8))};
    if(!W.label) return {title:'Record an expense',text:'What was it for?',actions:QUICK.map(function(x){ return A(x,function(){ send(x==='Other'?'other':x); }); })};
    if(!W.amount) return {title:'Record an expense',text:'How much was it? Type the amount, for example 1500.',actions:[A('Cancel',function(){ send('cancel'); })]};
    var tg=W.target.t?'unit '+W.target.t.unit+' ('+String(W.target.t.name).replace(/\.$/,'')+')':'the whole plot '+(W.target.plot||'');
    return {title:'Check and save',text:'Record '+W.label+' '+K(W.amount)+' for '+tg+'?',actions:[A('Save expense',function(){ doExpense(); }),A('Cancel',function(){ send('cancel'); })]};
  }
  function doExpense(){
    if(!W) return; var w=W; W=null; var l=w.l||Ls()[0]; if(!l) return;
    var e={id:'ex'+Date.now(),label:w.label,amount:w.amount,date:new Date().toISOString(),by:role(),who:myName()}; if(!l.expenses) l.expenses=[];
    if(w.target&&w.target.t){ e.unit=w.target.t.unit; e.acct=w.target.t.acct; e.target='unit'; } else { e.target='plot'; if(w.target&&w.target.plot) e.plot=w.target.plot; }
    l.expenses.push(e); saveAll();
    tell('expense',(myName()||'The '+role())+' recorded an expense: '+w.label+' '+K(w.amount)+' for '+(e.target==='unit'?'unit '+e.unit:'the whole plot')+' ('+l.name+').',l,w.target&&w.target.t);
    toast('Expense saved'); try{ if(typeof renderCaretaker==='function'&&window.__ctPage!=='units'&&role()==='caretaker'&&0) renderCaretaker(); }catch(x){}
    return {title:'Saved',text:w.label+' '+K(w.amount)+' recorded for '+(e.target==='unit'?'unit '+e.unit:'the whole plot')+'. The landlord and agency can see it.',actions:[A('Record another',function(){ send('record expense'); })]};
  }
  function wizStep(raw,q){
    var low=q.toLowerCase();
    if(/^\s*(cancel|stop|never ?mind|forget it|no)\s*$/.test(low)){ W=null; return {text:'Okay, I stopped. Nothing was saved.'}; }
    var t=findT(raw)[0], lb=labelOf(raw), am=amountOf(raw);
    if(!W.target){ if(/\b(whole|entire|general|common|compound|estate|building|all)\b|\bplot\b/.test(low)&&!t){ var l=Ls()[0], pl=(l&&l.plots&&l.plots[0])||{}; W.target={plot:pl.name||''}; W.l=l; } else if(t){ W.target=t; W.l=t.l; } }
    if(!W.label){ if(lb) W.label=lb; else if(/^\s*other\s*$/.test(low)) W.label='Other'; else if(W.target&&W.target.plot!==undefined||W.target&&W.target.t){ var rest=stripTargets(raw).replace(/[\d,.]+|ksh|kes|k\b|whole|entire|general|common|plot|unit/ig,' ').trim(); if(rest&&/[a-z]{3}/i.test(rest)&&!am) W.label=title(rest); } }
    if(!W.amount&&am) W.amount=am;
    var r=askExpense(); return r;
  }
  function startExpense(raw,q){
    if(role()!=='caretaker') return {title:'Record an expense',text:'Expenses are recorded by the caretaker only. Ask your caretaker to add it from their portal.'};
    var t=findT(raw)[0], l=Ls()[0], low=q.toLowerCase(), whole=/\b(whole|entire|general|common|compound|estate|building)\b|\b(for|on|of) (the )?plot\b|\bplot\b/.test(low);
    W={target:null,label:labelOf(raw),amount:amountOf(raw),l:l};
    if(t){ W.target=t; W.l=t.l; } else if(whole){ var pl=(l&&l.plots&&l.plots[0])||{}; W.target={plot:pl.name||''}; }
    if(!W.label){ var rest=stripTargets(raw).replace(/\b(record|register|add|log|enter|save|new|an|a|the|expense|expenses|spent|spend|paid|bought|for|on|of|whole|entire|general|common|compound|estate|building|plot|unit|ksh|kes|to|i|we|please|pls)\b|[\d,.]+|\bk\b/ig,' ').trim(); if(rest&&/[a-z]{3}/i.test(rest)&&rest.split(/\s+/).length<=4) W.label=title(rest); }
    return askExpense();
  }

  /* ---------- leaving / sign-off / damage / inspection ---------- */
  function clearance(x){ var c=(window.dpCalc&&dpCalc(x.t.acct))||{ur:0,ded:0,refund:0}, m=x.t.moveOut||{}; return {c:c,m:m,owes:c.ur>0,insp:!!m.inspected}; }
  function leavingList(){ return allT().filter(function(x){ return x.t.moveOut&&x.t.moveOut.status==='leaving'; }); }
  function doSignoff(x){ var who=role()==='caretaker'?'caretaker':'office'; if(window.dpEvac) dpEvac(x.t.acct,who); }
  function signOff(raw){
    var t=findT(raw)[0], lv=leavingList();
    if(!t){ if(!lv.length) return {text:'Nobody is marked as leaving right now. Tell me "tenant in A1 is leaving" and I will start it.'}; return {title:'Sign off',text:'Which tenant do you want to sign off?',actions:lv.map(function(x){ return A(x.t.unit+' · '+String(x.t.name).replace(/\.$/,''),function(){ send('sign off '+x.t.unit); }); })}; }
    if(!(t.t.moveOut&&t.t.moveOut.status==='leaving')){ if(t.t.moveOut&&t.t.moveOut.status==='evacuated') return {text:t.t.name+' was already signed off from unit '+t.t.unit+'.'}; return {title:'Not leaving yet',text:t.t.name+' (unit '+t.t.unit+') is not marked as leaving. Mark it first so the agency and landlord are told.',actions:[A('Mark '+t.t.unit+' as leaving',function(){ send('unit '+t.t.unit+' is leaving'); })]}; }
    var s=clearance(t), todo=[], acts=[]; if(s.owes) todo.push('rent balance of '+K(s.c.ur)+' is still owed'); if(!s.insp){ todo.push('the unit has not been inspected'); acts.push(A('No damage found',function(){ if(window.dpInspect) dpInspect(t.t.acct); send('sign off '+t.t.unit); }),A('Record damage',function(){ send('damage '+t.t.unit); })); }
    if(todo.length) return {title:'Not ready to sign off',text:'Unit '+t.t.unit+' ('+String(t.t.name).replace(/\.$/,'')+'): '+todo.join(' and ')+'.'+(s.owes?' Sign-off opens when the balance is zero.':''),actions:acts};
    return {title:'Ready to sign off',text:'Unit '+t.t.unit+': rent cleared, unit inspected'+(s.c.ded>0?', damage '+K(s.c.ded)+' will come off the deposit':'')+'. Refund to the tenant: '+K(s.c.refund)+'.',actions:[A('Sign off '+t.t.unit,function(){ doSignoff(t); })]};
  }
  function leaving(raw){
    var t=findT(raw)[0]; if(!t) return {title:'Tenant is leaving',text:'Which unit is the tenant leaving?',actions:unitButtons('unit',function(x){ return !(x.t.moveOut&&x.t.moveOut.status==='leaving'); }).map(function(a){ return a; }).map(function(a){ var l=a.label; return A(l,function(){ send('tenant in '+l.split(' · ')[0]+' is leaving'); }); })};
    if(t.t.moveOut&&t.t.moveOut.status==='leaving') return {text:'Unit '+t.t.unit+' is already marked as leaving. Say "sign off '+t.t.unit+'" when you have checked everything.',actions:[A('Check '+t.t.unit,function(){ send('sign off '+t.t.unit); })]};
    return {title:'Tenant is leaving',text:t.t.name+' (unit '+t.t.unit+'). I will open the leaving form so you set the date. The agency and landlord are told as soon as you confirm.',actions:[A('Open the form',function(){ if(window.dpLeave) dpLeave(t.t.acct); })]};
  }
  var W2=null; /* pending damage */
  function damage(raw,q){
    var t=findT(raw)[0], am=amountOf(raw); if(!t) return {title:'Damage',text:'Which unit has the damage?',actions:leavingList().map(function(x){ return A(x.t.unit+' · '+String(x.t.name).replace(/\.$/,''),function(){ send('damage '+x.t.unit); }); })};
    if(!(t.t.moveOut&&t.t.moveOut.status==='leaving')) return {text:'Unit '+t.t.unit+' is not marked as leaving. If this is a normal repair, tell me "record expense for '+t.t.unit+'". If the tenant is leaving, mark it first.',actions:[A('Mark '+t.t.unit+' as leaving',function(){ send('unit '+t.t.unit+' is leaving'); })]};
    var rest=stripTargets(raw).replace(/\b(record|register|add|log|enter|damage|damages|damaged|for|on|of|unit|ksh|kes|to|tenant|please)\b|[\d,.]+|\bk\b/ig,' ').trim(); var reason=rest&&/[a-z]{3}/i.test(rest)?title(rest):(labelOf(raw)||'Damage');
    if(!am){ W2={x:t,reason:reason}; return {title:'Damage in '+t.t.unit,text:'How much will it cost to fix "'+reason+'"? Type the amount and I will take it off the deposit.',actions:[A('Cancel',function(){ W2=null; })]}; }
    return confirmDamage(t,reason,am);
  }
  function confirmDamage(t,reason,am){ W2=null; return {title:'Check and save',text:'Record damage "'+reason+'" '+K(am)+' for unit '+t.t.unit+'? It is taken from '+String(t.t.name).replace(/\.$/,'')+'’s deposit.',actions:[A('Save damage',function(){ if(window.dpAddDamage){ dpAddDamage(t.t.acct,reason,am); toast('Damage recorded'); send('sign off '+t.t.unit); } }),A('Cancel',function(){})]}; }

  /* ---------- tenant portal help ---------- */
  function portal(raw){
    var t=findT(raw)[0], guide='How a tenant uses the portal: 1) open the link, 2) choose Tenant, 3) type the code you gave them, 4) they see their balance, 5) press Pay, type their M-Pesa number and approve with their PIN. They get a success or cancel screen straight away. Each code works for one unit only.';
    if(!t) return {title:'Tenant portal',text:guide+' Choose a unit to get its message.',actions:unitButtons('portal link for',null).map(function(a){ var l=a.label; return A(l,function(){ send('portal link for '+l.split(' · ')[0]); }); })};
    if(!t.t.code) return {text:'The code for unit '+t.t.unit+' is not ready yet. It is made when the agency or landlord opens the app. Try again in a minute.'};
    return {title:'Portal for '+t.t.unit,text:String(t.t.name).replace(/\.$/,'')+', unit '+t.t.unit+'. Code: '+t.t.code.slice(0,4)+'-'+t.t.code.slice(4)+'. Send them this message so they can log in and pay directly.',actions:[A('Send on WhatsApp',function(){ if(window.ctuShare) ctuShare(t.t.acct,1,{}); }),A('Copy message',function(){ if(window.ctuShare){ var b={}; ctuShare(t.t.acct,0,b); toast('Message copied'); } }),A('How they use it',function(){ send('how do tenants use the portal'); })]};
  }

  /* ---------- past tenants + pdf ---------- */
  window.rfArchive=function(l,t,c,who){
    try{ if(!l.archive) l.archive=[]; var p=(l.plots||[]).find(function(x){ return x.id===t.plot; })||{}, d=t.deposit||{}, m=t.moveOut||{};
      l.archive.unshift({id:'ar'+Date.now(),name:t.name,phone:t.phone||'',unit:t.unit,acct:t.acct,plot:p.name||l.name,rent:t.rent,left:new Date().toISOString(),leaveDate:m.date||'',by:who,signedBy:myName()||who,deposit:Number(d.amount)||0,depositPaid:d.paidOn||'',deductions:(d.deductions||[]).map(function(x){ return {r:x.r,a:x.a}; }),owed:c?c.ur:0,refund:c?c.refund:0,history:(t.history||[]).slice(0,12).map(function(h){ return {month:h.month,due:h.due,paid:h.paid,status:h.status}; })});
      if(l.archive.length>200) l.archive.length=200;
      tell('move_out','Summary of the previous tenant '+t.name+' (unit '+t.unit+', '+l.name+') is saved. Ask me "past tenants of '+t.unit+'" to download the PDF.',l,t);
    }catch(e){ console.warn('archive',e); }
  };
  function loadPdf(){ return new Promise(function(res,rej){ if(window.jspdf&&window.jspdf.jsPDF) return res(window.jspdf.jsPDF); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload=function(){ res(window.jspdf.jsPDF); }; s.onerror=function(){ rej(new Error('pdf library')); }; document.head.appendChild(s); }); }
  function fd(iso){ var d=new Date(iso); return isNaN(d)?String(iso||''):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  window.rfArchivePdf=async function(id){
    var rec=null,lan=null; DATA.landlords.forEach(function(l){ (l.archive||[]).forEach(function(r){ if(r.id===id){ rec=r; lan=l; } }); }); if(!rec) return;
    try{ var J=await loadPdf(), d=new J({unit:'pt',format:'a4'}), y=60, W=d.internal.pageSize.getWidth();
      var line=function(a,b,bold){ d.setFont('helvetica',bold?'bold':'normal'); d.setFontSize(11); d.text(String(a),50,y); if(b!=null) d.text(String(b),W-50,y,{align:'right'}); y+=20; };
      d.setFont('helvetica','bold'); d.setFontSize(20); d.text('Previous tenant record',50,y); y+=26; d.setFontSize(11); d.setFont('helvetica','normal'); d.text(lan.name+' · '+rec.plot+' · Unit '+rec.unit,50,y); y+=14; d.text('Generated '+fd(new Date().toISOString())+' by RentFlow',50,y); y+=28;
      line('Tenant',rec.name,1); line('Account number',rec.acct); if(rec.phone) line('Phone',rec.phone); line('Monthly rent',K(rec.rent)); line('Left the unit',fd(rec.left)); line('Signed off by',rec.signedBy||rec.by); y+=8;
      line('Deposit held',K(rec.deposit),1); if(rec.depositPaid) line('Deposit received',rec.depositPaid);
      (rec.deductions||[]).forEach(function(x){ line('  Damage: '+x.r,'- '+K(x.a)); }); if(rec.owed>0) line('  Unpaid rent taken from deposit','- '+K(rec.owed)); line('Refund to tenant',K(rec.refund),1); y+=10;
      if((rec.history||[]).length){ d.setFont('helvetica','bold'); d.text('Payment history (latest first)',50,y); y+=18; (rec.history||[]).forEach(function(h){ if(y>780){ d.addPage(); y=60; } line(h.month+'  ['+(h.status||'')+']','Paid '+K(h.paid)+' of '+K(h.due)); }); }
      d.save('Tenant_'+String(rec.unit).replace(/[^A-Za-z0-9]/g,'')+'_'+String(rec.name).replace(/[^A-Za-z0-9]/g,'_')+'.pdf'); toast('PDF downloaded');
    }catch(e){ toast('Could not make the PDF. Check your internet and try again.'); }
  };
  function pastTenants(raw){
    var t=findT(raw)[0], rows=[]; Ls().forEach(function(l){ (l.archive||[]).forEach(function(r){ rows.push(r); }); });
    var u=t?t.t.unit:null; if(u) rows=rows.filter(function(r){ return norm(r.unit)===norm(u); });
    else { var tk=String(raw).toLowerCase().split(/[^a-z0-9]+/); var m=rows.filter(function(r){ return tk.indexOf(norm(r.unit))>=0; }); if(m.length) rows=m; }
    if(!rows.length) return {text:'I have no previous tenants saved'+(u?' for unit '+u:'')+' yet. A summary is saved automatically when a tenant is signed off.'};
    return {title:'Previous tenants',text:rows.length+' previous tenant'+(rows.length>1?'s':'')+(u?' for unit '+u:'')+'. Tap one to download the PDF.',actions:rows.slice(0,10).map(function(r){ return A('Unit '+r.unit+' · '+String(r.name).replace(/\.$/,'')+' · '+fd(r.left),function(){ rfArchivePdf(r.id); }); })};
  }

  /* ---------- what's new, for the brief ---------- */
  window.rfNewBeat=function(S){
    try{ var r=role(); if(r!=='landlord'&&r!=='agent'&&r!=='caretaker') return null;
      var key='rf_seen_'+(S.map(function(l){ return l.id; }).join(',')||'x'), prev=null; try{ prev=JSON.parse(localStorage.getItem(key)||'null'); }catch(e){}
      var cur={t:{},lv:{},ev:{},ex:0,exSum:0,ts:Date.now()}; S.forEach(function(l){ (l.tenants||[]).forEach(function(t){ cur.t[t.acct||t.unit]=t.name+'|'+t.unit; if(t.moveOut) (t.moveOut.status==='leaving'?cur.lv:cur.ev)[t.acct||t.unit]=t.name+'|'+t.unit; }); (l.expenses||[]).forEach(function(e){ cur.ex++; cur.exSum+=Number(e.amount)||0; }); });
      try{ localStorage.setItem(key,JSON.stringify(cur)); }catch(e){}
      if(!prev) return null;
      var nm=function(v){ var a=v.split('|'); return a[0].replace(/\.$/,'')+' (unit '+a[1]+')'; }, ks=function(o){ return Object.keys(o); };
      var added=ks(cur.t).filter(function(k){ return !(k in prev.t); }), lv=ks(cur.lv).filter(function(k){ return !(k in (prev.lv||{})); }), ev=ks(cur.ev).filter(function(k){ return !(k in (prev.ev||{})); });
      var ne=cur.ex-prev.ex, parts=[];
      if(added.length) parts.push(added.length+' new tenant'+(added.length>1?'s':'')+' entered: '+added.slice(0,4).map(function(k){ return nm(cur.t[k]); }).join(', '));
      if(lv.length) parts.push(lv.length+' tenant'+(lv.length>1?'s are':' is')+' now leaving: '+lv.slice(0,4).map(function(k){ return nm(cur.lv[k]); }).join(', '));
      if(ev.length) parts.push(ev.length+' signed off and left: '+ev.slice(0,4).map(function(k){ return nm(cur.ev[k]); }).join(', '));
      if(ne>0) parts.push(ne+' new expense'+(ne>1?'s':'')+' worth '+K(cur.exSum-prev.exSum));
      var pend=window.__jnPending||0; if(pend) parts.push(pend+' request'+(pend>1?'s':'')+' waiting for your approval');
      if(!parts.length) return {s:'Nothing new since your last briefing: no new tenants, no one leaving, no new expenses.',n:'Nothing new'};
      return {s:'New since your last briefing: '+parts.join('. ')+'.',n:'New: '+parts.join(' · ')};
    }catch(e){ return null; }
  };

  /* ---------- the entry point the chat calls first ---------- */
  window.rfSmart=function(raw,q,name){
    var r=role(); if(r!=='caretaker'&&r!=='landlord') return null;
    var low=String(q).toLowerCase();
    if(W){ if(/\b(sign off|leaving|portal|brief|who|how much)\b/.test(low)&&!/^\s*(other|\d)/.test(low)&&!labelOf(raw)) W=null; else return wizStep(raw,q); }
    if(W2){ var am=amountOf(raw); if(am){ var x=W2.x,rs=W2.reason; return confirmDamage(x,rs,am); } if(/^\s*(cancel|stop|no)\s*$/.test(low)){ W2=null; return {text:'Okay, nothing was saved.'}; } W2=null; }
    var hasUnit=findT(raw).length>0;
    if(/\b(how do|how does|how can|guide|teach|show|explain|help)\b.*\b(tenants?|they)\b.*\b(portal|pay|log ?in|use)\b|\bhow (do|does) tenants? (use|pay)\b/.test(low)) return portal('');
    if(/\b(portal|code|link)\b/.test(low)&&(r==='caretaker'||hasUnit)&&!/\b(caretaker|landlord|agency|agent)\b/.test(low)) return portal(raw);
    if(/\b(past|previous|former|old|history of|archive)\b.*\b(tenants?|unit)\b|\btenant (history|record|summary|pdf)\b|\b(pdf|download)\b.*\b(tenant|unit|record)\b/.test(low)) return pastTenants(raw);
    if(/\b(sign off|signoff|sign out|clear|clearance|evacuate|check out|checkout|hand ?over)\b/.test(low)&&!/\b(landlord|agency|expense)\b/.test(low)) return signOff(raw);
    if(/\b(no damage|inspected|inspect|nothing broken)\b/.test(low)){ var tt=findT(raw)[0]; if(tt&&tt.t.moveOut&&tt.t.moveOut.status==='leaving'){ return {title:'Inspection',text:'Mark unit '+tt.t.unit+' as inspected with no damage?',actions:[A('Yes, no damage',function(){ if(window.dpInspect) dpInspect(tt.t.acct); send('sign off '+tt.t.unit); })]}; } }
    if(/\b(broken|burst|damage|damaged|cracked|smashed|missing|stolen|leaking)\b/.test(low)&&(hasUnit||W2)&&!/\bexpense\b/.test(low)) return damage(raw,q);
    if(/\b(leaving|leave|leaves|moving out|move out|vacating|vacate|quitting|gave notice|giving notice)\b/.test(low)&&!/\b(who|which|any|how many|list)\b/.test(low)) return leaving(raw);
    if(/\b(expense|expenses)\b/.test(low)&&/\b(record|register|add|log|enter|new|save|spent)\b/.test(low)||/\b(spent|paid for|bought)\b/.test(low)&&amountOf(raw)||(/\b(record|register|add|log)\b/.test(low)&&/\b(expense|spent|cost)\b/.test(low))) return startExpense(raw,q);
    if(/^\s*(record|register|add) (an? )?expense\s*$/.test(low)) return startExpense(raw,q);
    if(r==='landlord'&&/\bcaretaker\b/.test(low)){ if(/\b(request|approve|waiting|pending|asked|wants)\b/.test(low)) return {title:'Caretaker requests',text:'I can open the caretakers waiting for your approval.',actions:[A('Open requests',function(){ rfJoin.wizard(); })]};
      if(/\b(appoint|add|new|invite|hire|assign|code|link|get|give|set up)\b/.test(low)) return {title:'Appoint a caretaker',text:'Give your caretaker your private code. He registers as Caretaker, enters the code on his Units screen, and you approve him. This works even if you are under an agency.',actions:[A('Show my code',function(){ rfJoin.ctcode(); })]}; }
    return null;
  };
})();
