(function(){
  var $=function(s,r){ return (r||document).querySelector(s); };
  var E=function(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var KES=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-US'); };
  var ord=function(n){ var v=n%100; return n+(['th','st','nd','rd'][(v-20)%10]||['th','st','nd','rd'][v]||'th'); };
  var P=null, tab='home', host=null, preview=false;
  var COL={ok:'#3FB68B',warn:'#E0A04A',bad:'#E0473E',info:'#4C8DF6'};

  /* ---------- the tenant's data (from the database function, or built from the agent's data for a preview) ---------- */
  function norm(raw){
    if(!raw) return null;
    if(raw.name&&!raw.tenant) return raw;                       /* already flat (preview) */
    var t=raw.tenant||{}, x=t.extra||{};
    return {name:t.name,unit:t.unit,acct:t.acct,rent:Number(t.rent)||0,paid:Number(x.paid)||0,due:Number(x.due)||5,status:x.status||'',phone:x.phone||'',
      history:Array.isArray(x.history)?x.history:[],deposit:x.deposit||null,
//#if app
      landlord:(raw.landlord||{}).name||'',paybill:(raw.landlord||{}).paybill||'',landlordPhone:(raw.landlord||{}).phone||'',caretaker:raw.caretaker||'',caretakerPhone:(raw.landlord||{}).caretakerPhone||'',plot:raw.plot||'',agency:raw.agency||{}};
//#else
      landlord:(raw.landlord||{}).name||'',paybill:(raw.landlord||{}).paybill||'',landlordPhone:(raw.landlord||{}).phone||'',caretaker:raw.caretaker||'',caretakerPhone:(raw.landlord||{}).caretakerPhone||'',plot:raw.plot||'',agency:raw.agency||{},notices:Array.isArray(raw.notices)?raw.notices:[],tickets:Array.isArray(raw.tickets)?raw.tickets:[]};
//#endif
  }
  window.rfPortalSet=function(raw){ P=norm(raw); try{ localStorage.setItem('rf_portal',JSON.stringify(P)); }catch(e){} if(session&&session.role==='tenant'&&host) render(); };
  function loadSaved(){ if(P) return; try{ P=JSON.parse(localStorage.getItem('rf_portal')||'null'); }catch(e){ P=null; } }

  function MNm(){ return ['January','February','March','April','May','June','July','August','September','October','November','December'][new Date().getMonth()]; }
  function calc(p){
    var rent=p.rent||0, paid=p.paid||0, bal=Math.max(0,rent-paid), day=new Date().getDate(), due=p.due||5, k, label, col;
    if(rent>0&&bal===0){ k='paid'; label='Paid in full'; col=COL.ok; }
    else if(paid>0){ k='partial'; label=day>due?'Part paid, balance overdue':'Part paid'; col=day>due?COL.bad:COL.warn; }
    else if(day>due||p.status==='overdue'){ k='overdue'; label='Overdue'; col=COL.bad; }
    else { k='due'; label=(due-day)===0?'Due today':'Due in '+(due-day)+' day'+((due-day)===1?'':'s'); col=COL.info; }
    var MN0=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], nd=new Date(), cur=MN0[nd.getMonth()]+' '+nd.getFullYear(), arr=0, arrN=0;
    (p.history||[]).filter(function(m){ return m.month!==cur; }).slice(0,12).forEach(function(m){ var sh=Math.max(0,(Number(m.due)||0)-(Number(m.paid)||0)); if(sh>0){ arr+=sh; arrN++; } });
    return {rent:rent,paid:paid,bal:bal,pct:rent?Math.min(100,Math.round(paid*100/rent)):0,due:due,k:k,label:label,col:col,arrears:arr,arrN:arrN,total:bal+arr};
  }
  function recent(p,n){ return (p.history||[]).slice(0,n||6); }
  function reliability(p){ var h=recent(p,6); if(!h.length) return null; var ok=h.filter(function(m){ return Number(m.paid)>=Number(m.due)&&Number(m.due)>0; }).length; return {ok:ok,n:h.length,pct:Math.round(ok*100/h.length)}; }
  function toast(t){ if(window.sToast) sToast(t); }
  function copy(t,btn){ try{ navigator.clipboard.writeText(String(t)); if(btn){ var o=btn.textContent; btn.textContent='Copied'; setTimeout(function(){ btn.textContent=o; },1400); } }catch(e){ toast('Copy failed'); } }
  window.rfTpCopy=function(btn,t){ copy(t,btn); };
  window.rfTpManual=function(btn){ var w=btn.nextElementSibling, o=!w.classList.contains('open'); w.classList.toggle('open',o); btn.setAttribute('aria-expanded',o); };

  /* ---------- pages ---------- */
  function head(title,sub){ return '<div class="topline"><div><h1>'+title+'</h1><div class="ov-sub">'+sub+'</div></div></div>'; }
  var IC={
    pay:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/></svg>',
    hist:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2"/></svg>',
    msg:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    call:'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    home:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/></svg>',
    user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
    tool:'<svg viewBox="0 0 24 24"><path d="M14.500 6.500a4 4 0 0 0-5 5L4 17l3 3 5.500-5.500a4 4 0 0 0 5-5l-2.500 2.500-2.500-.5-.5-2.500z"/></svg>',
    phone:'<svg viewBox="0 0 24 24"><rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18h2"/></svg>'};
//#if portal
  function dueTxt(c){ var n=new Date(), d=Number(c.due)||5, t=new Date(n.getFullYear(),n.getMonth()+(c.bal>0?0:1),d), M3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], days=Math.round((t-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);
    return t.getDate()+' '+M3[t.getMonth()]+'<span class="tp-dsub">'+(days<0?'Overdue '+Math.abs(days)+'d':days===0?'Today':'In '+days+' day'+(days===1?'':'s'))+'</span>'; }
  function recCard(p,bars,rel){ if(!bars) return ''; var pc=rel?rel.pct:0, col=pc>=85?COL.ok:pc>=50?COL.warn:COL.bad, msg=!rel?'':pc===100?'A perfect record. Keep it up.':pc>=70?'A good record. A few months were short.':'Some months were short or missed. Clearing what is owed keeps your record clean.';
    return '<div class="panel tp-card tp-rec"><div class="tp-ct"><b>Payment record</b>'+(rel?'<span class="tp-rpill" style="color:'+col+';background:color-mix(in srgb,'+col+' 16%,transparent)">'+rel.ok+' of '+rel.n+' paid in full</span>':'')+'</div><div class="tp-rb">'+bars+'</div>'+(msg?'<p class="tp-rn">'+msg+'</p>':'')+'</div>'; }
//#endif
  function pageHome(p){
    var c=calc(p), first=String(p.name||'').split(' ')[0], rel=reliability(p), ag=p.agency||{};
    var ini=String(p.name||'?').split(/\s+/).map(function(w){ return w[0]; }).join('').slice(0,2).toUpperCase();
    var sw=''; if(session&&session.demo&&!preview){ var opts=''; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ opts+='<option value="'+E(t.acct)+'"'+(t.acct===p.acct?' selected':'')+'>'+E(t.name)+' · '+E(t.unit)+'</option>'; }); }); sw='<label class="tp-demo">View as <select onchange="rfTp.as(this.value)">'+opts+'</select></label>'; }
    var hr=new Date().getHours(), greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
    var hist=(p.history||[]).slice(0,6).reverse(), bars=hist.length?hist.map(function(m){ var d=Number(m.due)||0, v=d?Math.min(100,Math.round((Number(m.paid)||0)*100/d)):0, ch=chipFor(m); return '<div class="tp-bc"><em>'+v+'%</em><div class="tp-bt"><i style="height:'+Math.max(6,v)+'%;background:'+ch[1]+'"></i></div><span>'+E(String(m.month).slice(0,3))+'</span></div>'; }).join(''):'';
    var recents=(p.history||[]).filter(function(m){ return Number(m.paid)>0; }).slice(0,3).map(function(m){ return '<div class="tp-row"><div><b>'+E(m.month)+'</b><small>'+(m.date?'Paid '+E(m.date):'')+'</small></div><div class="r"><b>'+KES(m.paid)+'</b></div></div>'; }).join('');
    var pay=p.paybill
      ?'<div class="tp-copy"><div><small>Paybill number</small><b>'+E(p.paybill)+'</b></div><button type="button" onclick="rfTpCopy(this,\''+E(p.paybill)+'\')">Copy</button></div>'
       +'<div class="tp-copy"><div><small>Account number</small><b>'+E(p.acct)+'</b></div><button type="button" onclick="rfTpCopy(this,\''+E(p.acct)+'\')">Copy</button></div>'
       +'<ol class="tp-steps"><li>Open M-Pesa, then Lipa na M-Pesa, then Paybill.</li><li>Enter the Paybill and your account number above.</li><li>Enter the amount and your PIN.</li></ol>'
      :'<div class="tp-copy"><div><small>Your account number</small><b>'+E(p.acct)+'</b></div><button type="button" onclick="rfTpCopy(this,\''+E(p.acct)+'\')">Copy</button></div><div class="tp-sub" style="margin-top:8px">Paybill details have not been added yet.</div>';
    var mc=function(l,v){ return '<div class="tp-mc"><div><small>'+l+'</small><b>'+E(v)+'</b></div><button type="button" onclick="rfTpCopy(this,\''+E(v)+'\')">Copy</button></div>'; };
    var manual=(p.paybill?mc('Paybill number',p.paybill):'')+mc('Account number',p.acct)
      +(p.paybill?'<ol class="tp-man-s"><li>Open M-Pesa, then Lipa na M-Pesa, then Paybill.</li><li>Enter the Paybill and account number above.</li><li>Enter the amount and your PIN.</li></ol>':'<p class="tp-man-n">Your agent has not added the Paybill number yet. Use the M-Pesa button above to pay now.</p>');
    var tel=function(n){ return String(n||'').replace(/[^\d+]/g,''); };
    var tiles='<button type="button" onclick="rfTp.pay()"><span>'+IC.pay+'</span>Pay</button><button type="button" onclick="rfTp.go(\'pay\')"><span>'+IC.hist+'</span>History</button><button type="button" onclick="rfTp.go(\'req\')"><span>'+IC.msg+'</span>Message</button>'
      +(ag.phone?'<a href="tel:'+E(tel(ag.phone))+'"><span>'+IC.call+'</span>Call</a>':'<button type="button" onclick="rfTp.go(\'req\')"><span>'+IC.call+'</span>Help</button>');
    var debtBox=c.arrears>0?'<div class="tp-debt"><div><small>Previous debt · '+c.arrN+' month'+(c.arrN===1?'':'s')+' unpaid</small><b>'+cu(c.arrears,'KSh ')+'</b></div><button type="button" onclick="rfTp.pay('+c.arrears+')">Clear debt</button></div>'
      +'<div class="tp-tot"><span>Total to pay now</span><b>'+KES(c.total)+'</b></div>':'';
    var hero='<div class="tp-hero2'+(c.bal>0||c.arrears>0?'':' ok')+'" style="--st:'+(c.arrears>0&&c.bal<=0?COL.bad:c.col)+'"><div class="tp-h-top"><div><div class="tp-hl">Rent to pay this month</div><div class="tp-amt">'+(c.bal>0?cu(c.bal,'KSh '):'All clear')+'</div><span class="tp-chip">'+E(c.bal>0?c.label:'Paid in full for '+MNm())+'</span></div>'
      +(c.bal>0?'<div class="tp-ring2" style="--p:'+c.pct+'"><span>'+c.pct+'%<small>paid</small></span></div>':'<div class="tp-ring2" style="--p:100"><span>✓</span></div>')+'</div>'
//#if app
      +'<div class="tp-trio"><div><small>Rent</small><b>'+cu(c.rent,'KSh ')+'</b></div><div><small>Paid</small><b>'+cu(c.paid,'KSh ')+'</b></div><div><small>'+(c.bal>0?'Due date':'Next due')+'</small><b>'+ord(c.due)+'</b></div></div>'
//#else
      +'<div class="tp-trio"><div><small>Rent</small><b>'+cu(c.rent,'KSh ')+'</b></div><div><small>Paid</small><b>'+cu(c.paid,'KSh ')+'</b></div><div><small>'+(c.bal>0?'Due date':'Next due')+'</small><b>'+dueTxt(c)+'</b></div></div>'
//#endif
      +debtBox
      +'<button type="button" class="tp-pay" onclick="rfTp.pay()">'+(c.total>0?'Pay '+KES(c.total)+' with M-Pesa':'Pay in advance')+'</button>'
      +'<button type="button" class="tp-man-t" aria-expanded="false" onclick="rfTpManual(this)"><span>Or pay manually with Paybill</span><i aria-hidden="true">›</i></button>'
      +'<div class="tp-man"><div class="tp-man-in">'+manual+'</div></div></div>';
    var cell=function(ic,l,v,act){ return '<div class="tp-cell"><span class="tp-ci">'+ic+'</span><div><small>'+l+'</small><b>'+v+'</b></div>'+(act||'')+'</div>'; };
    return '<div class="tp2">'
      +'<div class="tp-hd"><span class="tp-av">'+E(ini)+'</span><div><div class="tp-gr">'+greet+'</div><h1>'+E(first)+'</h1></div>'+sw+'</div>'
      +'<div class="tp-cols"><div class="tp-c1">'+hero+'<div class="tp-tiles">'+tiles+'</div>'
      +(hist.length?(window.RF_TP_TREND?ovTrendPanelHTML:function(){return '';})([{history:p.history||[]}]):'')
      +'</div><div class="tp-c2"><div class="panel tp-card"><div class="tp-ct"><b>My home</b></div><div class="tp-cells">'
      +cell(IC.home,'Unit',E(p.unit)+(p.plot?' · '+E(p.plot):''))+cell(IC.user,'Landlord',E(p.landlord||'Not set'))
      +cell(IC.tool,'Caretaker',E(p.caretaker||'Not assigned'),p.caretakerPhone?'<a class="tp-mini" href="tel:'+E(tel(p.caretakerPhone))+'">Call</a>':'')
      +cell(IC.phone,'My M-Pesa number',p.phone?E(mask(p.phone)):'Not added','<button type="button" class="tp-mini" onclick="rfTp.phone()">'+(p.phone?'Change':'Add')+'</button>')
      +'</div></div>'
//#if portal
      +(window.rsNoticesCard?window.rsNoticesCard(p):'')
//#endif
      +(window.rfDepCard?window.rfDepCard(p):'')
      +(recents?'<div class="panel tp-card" style="padding:16px 0 4px"><div class="tp-ct" style="padding:0 18px 6px"><b>Recent payments</b><a href="#" onclick="rfTp.go(\'pay\');return false">See all</a></div>'+recents+'</div>':'')
      +(ag.name?'<div class="tp-foot">Managed by <b>'+E(ag.name)+'</b>'+(ag.phone?' · '+E(ag.phone):'')+'</div>':'')
      +'</div></div></div>';
  }
  function chipFor(m){ var d=Number(m.due)||0, pd=Number(m.paid)||0; if(d>0&&pd>=d) return ['Paid',COL.ok]; if(pd>0) return ['Part paid',COL.warn]; return ['Unpaid',COL.bad]; }
  var payFilter='all', payMore=false, cuTab=null, payYear='all', payMonth='all', payView='list', payOrder='new', calY=null, calM=null, calSel=null;
  var MNs=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MFULL=['January','February','March','April','May','June','July','August','September','October','November','December'];
  /* the real day a payment was made: "Aug 3" or "3 Aug", placed in the year of the rent month */
  /* numbers that count up from 0 to their real value when a page opens */
  function cu(n,pre,suf,ring){ n=Math.round(Number(n)||0); return '<span class="cu" data-n="'+n+'" data-pre="'+(pre||'')+'" data-suf="'+(suf||'')+'"'+(ring?' data-ring="1"':'')+'>'+(pre||'')+n.toLocaleString('en-US')+(suf||'')+'</span>'; }
  function cuRun(root){
    if(!root||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var els=root.querySelectorAll('.cu'); if(!els.length) return; var t0=null, dur=1200;
    els.forEach(function(el){ el.textContent=(el.dataset.pre||'')+'0'+(el.dataset.suf||''); if(el.dataset.ring){ var r=el.closest('.tp-ring2'); if(r) r.style.setProperty('--p',0); } });
    function tick(ts){ if(t0===null) t0=ts; var k=Math.min(1,(ts-t0)/dur), e=1-Math.pow(1-k,4);
      els.forEach(function(el){ var v=Math.round((+el.dataset.n)*e); el.textContent=(el.dataset.pre||'')+v.toLocaleString('en-US')+(el.dataset.suf||''); if(el.dataset.ring){ var r=el.closest('.tp-ring2'); if(r) r.style.setProperty('--p',v); } });
      if(k<1) requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }
  function payDay(m){
    if(!m||!m.date) return null; var t=String(m.date), x=/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})/.exec(t), d, mon;
    if(x){ mon=x[1]; d=+x[2]; } else { x=/(\d{1,2})\s+([A-Za-z]{3})/.exec(t); if(!x) return null; d=+x[1]; mon=x[2]; }
    var mo=MNs.indexOf(mon.charAt(0).toUpperCase()+mon.slice(1,3).toLowerCase()), rm=MNs.indexOf(String(m.month).slice(0,3)), ry=+String(m.month).slice(-4); if(mo<0||rm<0||!ry) return null;
    return {y:mo<rm?ry+1:ry,mo:mo,d:d};
  }
  function calHTML(p,h){
    var now=new Date();
    if(calY===null){ var lt=null; for(var i=0;i<h.length;i++){ lt=payDay(h[i]); if(lt&&Number(h[i].paid)>0) break; lt=null; } calY=lt?lt.y:now.getFullYear(); calM=lt?lt.mo:now.getMonth(); }
    var pays={}, rentRec=null; h.forEach(function(m,i){ var d=payDay(m); if(d&&d.y===calY&&d.mo===calM&&Number(m.paid)>0){ (pays[d.d]=pays[d.d]||[]).push({m:m,i:i}); } if(String(m.month)===MNs[calM]+' '+calY) rentRec=m; });
    var dim=new Date(calY,calM+1,0).getDate(), off=(new Date(calY,calM,1).getDay()+6)%7, due=Number(p.due)||0, cells='';
    ['M','T','W','T','F','S','S'].forEach(function(w){ cells+='<i class="tc-w">'+w+'</i>'; });
    for(var b=0;b<off;b++) cells+='<i></i>';
    for(var d=1;d<=dim;d++){
      var ps=pays[d], cls='tc-d', tip='';
      if(ps){ var k=chipFor(ps[0].m)[0]; cls+=' '+(k==='Paid'?'ok':'part'); }
      if(d===due){ cls+=' due'+(rentRec&&chipFor(rentRec)[0]==='Unpaid'?' miss':''); }
      if(calY===now.getFullYear()&&calM===now.getMonth()&&d===now.getDate()) cls+=' today';
      if(calSel===d) cls+=' sel';
      cells+='<button type="button" class="'+cls+'" onclick="rfTp.calPick('+d+')"><span>'+d+'</span>'+(ps?'<em>'+Math.round(ps.reduce(function(a,r){ return a+(Number(r.m.paid)||0); },0)/1000*10)/10+'k</em>':'')+'</button>';
    }
    var sel=calSel&&pays[calSel]?pays[calSel]:null, all=[]; Object.keys(pays).forEach(function(k){ all=all.concat(pays[k]); });
    var det=sel?sel.map(function(r){ var ch=chipFor(r.m); return '<div class="tc-r"><div><b>'+KES(r.m.paid)+'</b><small>'+MNs[calM]+' '+calSel+', '+calY+' · for '+E(r.m.month)+' rent</small></div><span class="tp-chip sm" style="--c:'+ch[1]+'">'+ch[0]+'</span><button type="button" class="tp-rc" aria-label="Receipt" onclick="rfTp.receipt('+r.i+')"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></button></div>'; }).join('')
      :(all.length?'<div class="tc-n">'+all.length+' payment'+(all.length===1?'':'s')+' in '+MFULL[calM]+' totalling <b>'+KES(all.reduce(function(a,r){ return a+(Number(r.m.paid)||0); },0))+'</b>. Tap a day to see it.</div>':'<div class="tc-n">'+(rentRec&&chipFor(rentRec)[0]==='Unpaid'?'No payment was made for '+MFULL[calM]+'.':'No payments recorded in '+MFULL[calM]+' '+calY+'.')+'</div>');
    return '<div class="tc"><div class="tc-hd"><button type="button" aria-label="Previous month" onclick="rfTp.calNav(-1)">\u2039</button><b>'+MFULL[calM]+' '+calY+'</b><button type="button" aria-label="Next month" onclick="rfTp.calNav(1)">\u203A</button></div>'
      +'<div class="tc-g">'+cells+'</div><div class="tc-k"><span><i class="ok"></i>Paid in full</span><span><i class="part"></i>Part paid</span><span><i class="due"></i>Due date</span><span><i class="miss"></i>Missed</span></div>'+det+'</div>';
  }
  /* ---------- ask the agency for a payment date ---------- */
  var DR=null, drBusy=false;
  function drOK(){ return !preview&&window.rfCtx&&rfCtx()&&rfCtx().role==='tenant'&&window.rfSupabase; }
  function drLoad(){ if(!drOK()||drBusy) return; drBusy=true; rfSupabase().then(function(sb){ return sb.rpc('tenant_date_requests'); }).then(function(r){ drBusy=false; if(r&&!r.error){ var n=JSON.stringify(r.data||[]); if(n!==JSON.stringify(DR)){ DR=r.data||[]; if(tab==='pay'||tab==='home') render(); } } }).catch(function(){ drBusy=false; }); }
  function drFmt(d){ try{ return new Date(d+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); }catch(e){ return d; } }
  function dateCard(p){
    if(!drOK()) return ''; if(DR===null) setTimeout(drLoad,0);
    var cur=(DR||[])[0], iso=function(o){ var d=new Date(Date.now()+o*864e5); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); };
    var st=cur?(cur.status==='pending'?'<span class="tp-chip sm" style="--c:#d97706">Waiting for your agency</span>':cur.status==='accepted'?'<span class="tp-chip sm" style="--c:#16a34a">Accepted</span>':'<span class="tp-chip sm" style="--c:#dc2626">Declined</span>'):'';
    var msg=cur?'<div style="margin:8px 0 0;font-size:13px;opacity:.85">'+(cur.status==='accepted'?'You can pay on <b>'+E(drFmt(cur.req_date))+'</b>.':cur.status==='declined'?'Your request for <b>'+E(drFmt(cur.req_date))+'</b> was declined.':'You asked to pay on <b>'+E(drFmt(cur.req_date))+'</b>.')+(cur.reply?' '+E(cur.reply):'')+'</div>':'';
    return '<div class="panel tp-card" style="margin-bottom:14px"><div class="tp-ct"><b>Choose when you will pay</b>'+st+'</div>'
      +'<div style="font-size:13px;opacity:.8;margin-bottom:10px">Cannot pay on the usual day? Tell your agency the date you can pay. They will accept or decline.</div>'
      +'<div style="display:flex;gap:8px;flex-wrap:wrap"><input type="date" id="tpDrD" min="'+iso(0)+'" max="'+iso(60)+'" style="flex:1;min-width:150px;padding:11px;border-radius:10px;border:1px solid var(--line,#d1d5db);background:var(--panel,#fff);color:inherit">'
      +'<input type="text" id="tpDrN" maxlength="200" placeholder="Reason (optional)" style="flex:2;min-width:150px;padding:11px;border-radius:10px;border:1px solid var(--line,#d1d5db);background:var(--panel,#fff);color:inherit"></div>'
      +'<button type="button" class="tp-pay" style="margin-top:10px;width:100%" onclick="rfTp.dateSend()">Send request</button>'+msg+'</div>';
  }
  function pagePay(p){
    var h=p.history||[], rel=reliability(p), c=calc(p), yr=String(new Date().getFullYear());
    var totalPaid=h.reduce(function(a,m){ return a+(Number(m.paid)||0); },0);
    var yearPaid=h.filter(function(m){ return String(m.month).slice(-4)===yr; }).reduce(function(a,m){ return a+(Number(m.paid)||0); },0);
    var streak=0; for(var k=0;k<h.length;k++){ if(Number(h[k].due)>0&&Number(h[k].paid)>=Number(h[k].due)) streak++; else break; }
    var yrs=[]; h.forEach(function(m){ var y=String(m.month).slice(-4); if(yrs.indexOf(y)<0) yrs.push(y); });
    var base=h.map(function(m,i){ return {m:m,i:i}; }).filter(function(r){ return (payYear==='all'||String(r.m.month).slice(-4)===payYear)&&(payMonth==='all'||String(r.m.month).slice(0,3)===payMonth); });
    var cnt={all:base.length,paid:0,part:0,unpaid:0}; base.forEach(function(r0){ var m=r0.m, x=chipFor(m)[0]; if(x==='Paid') cnt.paid++; else if(x==='Part paid') cnt.part++; else cnt.unpaid++; });
    var rows=base.filter(function(r){ var x=chipFor(r.m)[0]; return payFilter==='all'||(payFilter==='paid'&&x==='Paid')||(payFilter==='part'&&x==='Part paid')||(payFilter==='unpaid'&&x==='Unpaid'); }); if(payOrder==='old') rows=rows.slice().reverse(); rows=rows.slice(0,payMore?200:18);
    var total=cnt[payFilter==='part'?'part':payFilter==='unpaid'?'unpaid':payFilter==='paid'?'paid':'all'];
    var groups={}, order=[]; rows.forEach(function(r){ var y=String(r.m.month).slice(-4); if(!groups[y]){ groups[y]=[]; order.push(y); } groups[y].push(r); });
    var ICN={Paid:'✓','Part paid':'½',Unpaid:'!'};
    var perLbl=payYear==='all'&&payMonth==='all'?'All time':(payMonth!=='all'?MFULL[MNs.indexOf(payMonth)].slice(0,3)+' ':'')+(payYear==='all'?'(any year)':payYear);
    var tool='<div class="tp-tool">'
      +'<button type="button" class="tp-per'+(payYear!=='all'||payMonth!=='all'?' on':'')+'" onclick="rfTp.cal()" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/></svg><span>'+perLbl+'</span><i class="tp-pc">\u203A</i></button>'
      +(payView==='list'?'<button type="button" class="tp-srt" onclick="rfTp.ord()">'+(payOrder==='new'?'Newest first':'Oldest first')+'</button>':'')+'</div>';
    var list=order.length?order.map(function(y){
      var yp=groups[y].reduce(function(a,r){ return a+(Number(r.m.paid)||0); },0);
      var gc={Paid:0,'Part paid':0,Unpaid:0}; groups[y].forEach(function(r){ gc[chipFor(r.m)[0]]++; }); var gn=groups[y].length;
      return '<div class="tp-yh"><div class="tp-yt"><b>'+y+'</b><small>'+gn+' month'+(gn===1?'':'s')+'</small></div><div class="tp-yd" role="img" aria-label="'+gc.Paid+' paid, '+gc['Part paid']+' part, '+gc.Unpaid+' unpaid"><i class="g" style="flex:'+gc.Paid+'"></i><i class="a" style="flex:'+gc['Part paid']+'"></i><i class="r" style="flex:'+gc.Unpaid+'"></i></div><span>'+KES(yp)+' paid</span></div>'+groups[y].map(function(r){
        var m=r.m, ch=chipFor(m), d=Number(m.due)||0, pd=Number(m.paid)||0, pct=d?Math.min(100,Math.round(pd*100/d)):0;
        var mon=String(m.month).replace(/\s*\d{4}$/,'').slice(0,3), yy=String(m.month).slice(-2);
        return '<div class="tp-pr s-'+ch[0].replace(' ','')+'" style="--c:'+ch[1]+';--p:'+pct+'"><span class="tp-mt"><b>'+E(mon)+'</b><small>\u2019'+yy+'</small></span>'
          +'<div class="tp-pm"><div class="tp-l1"><span class="tp-chip sm">'+ch[0]+'</span></div><small>'+(m.date?'Paid '+E(m.date):'No payment yet')+'</small>'+(ch[0]==='Part paid'?'<div class="tp-pb"><i style="width:'+pct+'%;background:'+ch[1]+'"></i></div>':'')+'</div>'
          +'<div class="tp-pa"><b>'+KES(pd)+'</b><small>'+(ch[0]==='Paid'?'of '+KES(d):ch[0]==='Part paid'?KES(Math.max(0,d-pd))+' short':KES(d)+' due')+'</small></div>'
          +(pd>0?'<button type="button" class="tp-rc" title="Receipt" aria-label="Receipt" onclick="rfTp.receipt('+r.i+')"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></button>':'<span class="tp-rc ph"></span>')+'</div>';
      }).join('');
    }).join(''):'<div class="tp-empty">'+(h.length?'Nothing matches this filter.':'No payments recorded yet. They will appear here once your first rent is received.')+'</div>';
    var fl=[['all','All'],['paid','Paid'],['part','Part'],['unpaid','Unpaid']].map(function(f){ return '<button type="button" class="f-'+f[0]+(payFilter===f[0]?' on':'')+'" onclick="rfTp.filter(\''+f[0]+'\')"><b>'+cnt[f[0]]+'</b><span>'+f[1]+'</span></button>'; }).join('');
    var hero='<div class="tp-hero2" style="--st:'+(c.bal>0?COL.bad:COL.ok)+'"><div class="tp-h-top"><div><div class="tp-hl">Paid this year</div><div class="tp-amt">'+cu(yearPaid,'KSh ')+'</div>'+(c.bal>0?'<button type="button" class="tp-chip tp-chip-act" onclick="rfTp.pay()" aria-label="Pay balance of '+KES(c.bal)+'"><span class="tp-cl">Balance</span><span class="tp-cv">'+cu(c.bal,'KSh ')+'</span><b>Pay now \u203A</b></button>':'<span class="tp-chip">All clear this month</span>')+'</div>'
      +(rel?'<div class="tp-ring2" style="--p:'+rel.pct+'"><span>'+cu(rel.pct,'','%',1)+'<small>on time</small></span></div>':'')+'</div>'
      +'<div class="tp-trio"><div><small>Total paid</small><b>'+cu(totalPaid,'KSh ')+'</b></div><div><small>Months on record</small><b>'+cu(h.length)+'</b></div><div><small>Full-pay streak</small><b>'+cu(streak,'',' month'+(streak===1?'':'s'))+'</b></div></div>'
      +'<div class="tp-acts" style="margin:0"><button type="button" class="tp-pay" style="flex:1" onclick="rfTp.pay()">Make a payment</button>'+(h.length?'<button type="button" class="tp-pay ghost" onclick="rfTp.statement()">Statement</button>':'')+'</div></div>';
    return '<div class="tp2"><div class="tp-hd"><div><div class="tp-gr">Everything you have paid for unit '+E(p.unit)+'</div><h1>Payments</h1></div></div>'
      +'<div class="tp-cols pay one" data-v="'+payView+'"><div class="tp-c1">'+dateCard(p)+hero+''
      +'<div class="panel tp-card tp-listp" style="padding:0"><div class="tp-ct" style="padding:16px 18px 0;margin:0"><b>All payments</b><span>'+cnt.all+' months</span></div>'
      +tool
      +'<div class="tp-fl">'+fl+'</div><div class="tp-plist">'+list+'</div>'+(!payMore&&total>18?'<button type="button" class="tp-more" onclick="rfTp.more()">Show all '+total+' months</button>':'')+'</div></div>'
      +'</div></div>';
  }
  var mask=function(ph){ var d=String(ph||'').replace(/\D/g,''); return d.length>=7?d.slice(0,4)+' *** '+d.slice(-3):'*** ***'; };
  var CATS=['Plumbing','Electrical','Security','Noise','Rent question','Other'], reqCat='', reqTo='agency';
  function myReqs(){ try{ return JSON.parse(localStorage.getItem('rf_tp_reqs')||'[]'); }catch(e){ return []; } }
  function pageReq(p){
    var list=myReqs().filter(function(r){ return r.acct===p.acct; }).slice(0,30).reverse();
    var ct=p.caretaker?E(p.caretaker):'', ag=(p.agency||{}).name||'Your agency';
    var day='', bub=list.map(function(r){
      var d=new Date(r.at), dl=d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}), sep=dl!==day?'<div class="tm-day"><span>'+E(dl)+'</span></div>':''; day=dl;
      return sep+'<div class="tm-b"><div class="tm-meta"><span class="tm-tag">'+E(r.cat)+'</span><span>To '+(r.to==='caretaker'?'caretaker':'agency')+'</span></div><div class="tm-tx">'+E(r.text)+'</div><div class="tm-ft">'+E(d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}))+' · Sent <i>&#10003;</i></div></div>';
    }).join('');
    var empty='<div class="tm-empty"><div class="tm-ei"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg></div><b>No messages yet</b><span>Report a problem or ask a question below. Your agency or caretaker will see it straight away.</span></div>';
    return '<div class="tp2 tm">'+'<div class="tp-hd"><div><div class="tp-gr">Unit '+E(p.unit)+'</div><h1>Messages</h1></div></div>'
      +'<div class="panel tm-card">'
      +'<div class="tm-top"><div class="tm-seg" id="tpTo"><button type="button" class="'+(reqTo==='agency'?'on':'')+'" data-to="agency" onclick="rfTp.to(this)"><span class="tm-av">'+E(String(ag).charAt(0).toUpperCase())+'</span><span><b>Agency</b><small>'+E(ag)+'</small></span></button>'
      +'<button type="button" class="'+(reqTo==='caretaker'?'on':'')+'" data-to="caretaker" onclick="rfTp.to(this)"><span class="tm-av c">'+(ct?E(ct.charAt(0).toUpperCase()):'C')+'</span><span><b>Caretaker</b><small>'+(ct||'Building caretaker')+'</small></span></button></div></div>'
//#if portal
      +(window.rsTicketsCard?window.rsTicketsCard(p):'')
//#endif
      +'<div class="tm-thread" id="tmThread">'+(bub||empty)+'</div>'
      +'<div class="tm-comp"><div class="tp-chips tm-cats">'+CATS.map(function(c){ return '<button type="button" class="'+(c===reqCat?'on':'')+'" onclick="rfTp.cat(this)">'+c+'</button>'; }).join('')+'</div>'
      +'<div id="tpReqErr" class="tp-err"></div>'
      +'<div class="tm-row"><textarea id="tpReqTx" class="tp-in" rows="1" maxlength="400" placeholder="Write your message…" oninput="this.style.height=\'auto\';this.style.height=Math.min(this.scrollHeight,120)+\'px\'"></textarea>'
      +'<button type="button" class="tm-send" aria-label="Send message" onclick="rfTp.sendReq()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></div></div>'
      +'</div></div>';
  }
  /* wide screens: Recent payments moves under the rent card so the left column is not empty while the right one is long */
  function balanceHome(){
    var root=preview?$('#tpPvBody'):$('#main'); if(!root||tab!=='home') return;
    var c1=$('.tp-c1',root), c2=$('.tp-c2',root); if(!c1||!c2) return;
    var wide=window.innerWidth>=900;
    var rp=[].slice.call(root.querySelectorAll('.tp-c1 > .panel.tp-card, .tp-c2 > .panel.tp-card')).filter(function(x){ return /^\s*Recent payments/i.test(x.textContent); })[0]; if(!rp) return;
    if(!rp.classList.contains('tp-rp')){
      var ct=rp.querySelector('.tp-ct'), rows=[].slice.call(rp.querySelectorAll(':scope > .tp-row'));
      if(ct&&rows.length){
        var first=rows[0], lm=(first.querySelector('b')||{}).textContent||'', la=(first.querySelector('.r b')||{}).textContent||'', ld=(first.querySelector('small')||{}).textContent||'';
        rp.classList.add('tp-rp'); rp.style.padding='0';
        var wrap=document.createElement('div'); wrap.className='tp-rp-wrap'; var inn=document.createElement('div'); inn.className='tp-rp-in'; rows.forEach(function(r){ inn.appendChild(r); });
        inn.insertAdjacentHTML('beforeend','<a class="tp-rp-all" href="#" onclick="rfTp.go(\'pay\');return false">See all payments ›</a>');
        wrap.appendChild(inn);
        var btn=document.createElement('button'); btn.type='button'; btn.className='tp-rp-btn'; btn.setAttribute('aria-expanded','false');
        btn.innerHTML='<span class="ht-l"><b>Recent payments</b><small>Latest: '+E(la)+' · '+E(lm)+(ld?' ('+E(ld.replace(/^Paid\s*/,''))+')':'')+'</small></span><span class="tp-rp-chev" aria-hidden="true">›</span>';
        btn.removeAttribute('aria-expanded'); btn.setAttribute('aria-label','Recent payments, open the Payments tab');
        btn.onclick=function(){ var n=[].slice.call(document.querySelectorAll('#navItems .nav-item')).filter(function(i){ return /^\s*Payments/i.test(i.textContent); })[0]; try{ TP.go('pay',n); }catch(e){ try{ rfTp.go('pay'); }catch(x){} } };
        rp.innerHTML=''; rp.appendChild(btn);
      }
    }
    if(wide&&rp.parentNode!==c1){ c1.appendChild(rp); rp.style.animation='none'; }
    else if(!wide&&rp.parentNode!==c2){ var f=c2.querySelector('.tp-foot'); c2.insertBefore(rp,f||null); }
  }
  window.addEventListener('resize',function(){ try{ balanceHome(); }catch(e){} });
//#if portal
  /* ---------- Payment history table page ---------- */
  var histDate='';
  function pageHist(p){
    var h=(p.history||[]).slice(), due=Number(p.due)||5, MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var pad=function(n){ return (n<10?'0':'')+n; };
    var rows=h.map(function(m){
      var mon=String(m.month||'').slice(0,3), yr=String(m.month||'').slice(-4), mi=MS.indexOf(mon);
      var pm=String(m.date||'').match(/([A-Za-z]{3})\w*\s+(\d{1,2})/), paidTxt='';
      if(pm&&(Number(m.paid)||0)>0){ var pmi=MS.indexOf(pm[1]); var py=(pmi>=0&&mi>=0&&pmi<mi)?String(Number(yr)-1):yr; paidTxt='Paid: '+pad(Number(pm[2]))+' '+pm[1]+' '+py; }
      return {m:m, mi:mi, yr:yr, full:(mi>=0?MFULL[mi]:mon)+' '+yr+' Rent', dueTxt:pad(due)+' '+mon+' '+yr, paidTxt:paidTxt};
    });
    var shown=rows;
    if(histDate){ var dp=histDate.split('-'), fy=dp[0], fm=Number(dp[1])-1; shown=rows.filter(function(r){ return r.yr===fy&&r.mi===fm; }); }
    var body=shown.map(function(r){
      var m=r.m, ch=chipFor(m), d=Number(m.due)||0, pd=Number(m.paid)||0, pct=d?Math.min(100,Math.round(pd*100/d)):0;
      var k=ch[0]==='Paid'?'paid':ch[0]==='Part paid'?'partial':'unpaid';
      return '<tr><td class="ph-per">'+E(r.full)+'</td><td class="ph-soft">'+E(p.plot||'\u2014')+'</td><td>Unit '+E(p.unit)+'</td>'
        +'<td><span class="ph-acct">'+E(p.acct)+'</span></td>'
        +'<td><div class="ph-d">'+E(r.dueTxt)+'</div>'+(r.paidTxt?'<small>'+E(r.paidTxt)+'</small>':'')+'</td>'
        +'<td class="ph-soft">'+KES(d)+'</td>'
        +'<td><b class="ph-pd">'+KES(pd)+'</b><div class="ph-bar"><i class="'+k+'" style="width:'+pct+'%"></i></div></td>'
        +'<td class="ph-st"><span class="ph-chip '+k+'"><i></i>'+(k==='partial'?'Partial':ch[0])+'</span></td></tr>';
    }).join('');
    var empty='<tr><td colspan="8" class="ph-empty">'+(h.length?'No payments for that date.':'No payments recorded yet. They will appear here once your first rent is received.')+'</td></tr>';
    return '<div class="phx"><div class="ph-eye">'+E(p.plot||'')+(p.plot?' \u2022 ':'')+'Unit '+E(p.unit)+'</div><h1 class="ph-h1">Payment History</h1>'
      +'<div class="panel ph-card"><div class="ph-top"><div class="ph-t"><b>Payment History</b><span class="ph-n">'+shown.length+'</span></div>'
      +'<div class="ph-f"><input type="date" class="ph-date" value="'+E(histDate)+'" aria-label="Filter by date" onchange="rfTp.histDate(this.value)">'+(histDate?'<button type="button" class="ph-clr" onclick="rfTp.histDate(\'\')">Clear</button>':'')+'</div></div>'
      +'<div class="ph-wrap"><table class="ph-tbl"><thead><tr><th>Period</th><th>Plot</th><th>Unit</th><th>Account</th><th>Due date</th><th>Rent</th><th>Paid</th><th class="ph-st">Status</th></tr></thead><tbody>'+(body||empty)+'</tbody></table></div></div></div>';
  }
//#endif
  function render(){
    loadSaved(); var p=P; if(!p){ var m=host||$('#main'); if(m) m.innerHTML='<div class="tp"><div class="panel tp-empty">Loading your details…</div></div>'; return; }
//#if app
    var html=tab==='pay'?pagePay(p):tab==='req'?pageReq(p):pageHome(p);
//#else
    var html=tab==='pay'?pagePay(p):tab==='hist'?pageHist(p):tab==='req'?pageReq(p):pageHome(p);
//#endif
    if(preview){ var b=$('#tpPvBody'); if(b) b.innerHTML=html; $('#rfTpPrev .tp-pills').querySelectorAll('button').forEach(function(x){ x.classList.toggle('on',x.dataset.t===tab); }); }
    else { var m=$('#main'); if(m){ m.innerHTML='<div class="page-fade">'+html+'</div>'; window.scrollTo(0,0); } }
    try{ var th=document.getElementById('tmThread'); if(th) th.scrollTop=th.scrollHeight; }catch(e){}
    try{ if((tab==='home'||tab==='pay')&&document.getElementById('ovTpBody')) ovTpAnimate(document.getElementById('ovTpBody')); }catch(e){ console.warn(e); }
    try{ if(tab!==cuTab){ cuTab=tab; cuRun(preview?$('#tpPvBody'):$('#main')); } }catch(e){ console.warn(e); }
    try{ balanceHome(); }catch(e){ console.warn(e); }
  }

  /* ---------- actions ---------- */
  function sheet(inner){ var b=document.createElement('div'); b.className='tp-back'; b.innerHTML='<div class="tp-sheet" role="dialog" aria-modal="true">'+inner+'</div>'; b.addEventListener('click',function(e){ if(e.target===b) b.remove(); }); document.body.appendChild(b); b.close=function(){ b.remove(); }; return b; }
  function sendNote(n){ if(preview){ toast('Preview only. Nothing was sent.'); return Promise.resolve(true); } return window.rfNotify?rfNotify(n):Promise.resolve(false); }

  function persist(){ try{ localStorage.setItem('rf_portal',JSON.stringify(P)); }catch(e){}
    if(session&&session.demo){ try{ var f=null; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.acct===P.acct) f=t; }); }); if(f){ f.phone=P.phone; f.paid=P.paid; f.status=P.status; f.history=P.history; rfSaveData(); } }catch(e){} } }
  function record(amt,code){
    var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], d=new Date(), lab=MN[d.getMonth()]+' '+d.getFullYear(), dl=MN[d.getMonth()]+' '+d.getDate();
    P.history=P.history||[]; var rem=amt, cleared=0;
    P.history.filter(function(m){ return m.month!==lab&&(Number(m.due)||0)>(Number(m.paid)||0); }).reverse().forEach(function(m){
      if(rem<=0) return; var need=(Number(m.due)||0)-(Number(m.paid)||0), x=Math.min(need,rem); m.paid=(Number(m.paid)||0)+x; rem-=x; cleared+=x; m.status=m.paid>=m.due?'paid':'partial'; m.date=dl; });
    if(rem>0){
      P.paid=(Number(P.paid)||0)+rem; P.status=P.paid>=P.rent?'paid':'partial';
      var h=P.history[0]; if(h&&h.month===lab){ h.paid=P.paid; h.due=P.rent; h.status=P.status; h.date=dl; } else P.history.unshift({month:lab,due:P.rent,paid:P.paid,status:P.status,date:dl});
    }
    persist(); var c=calc(P);
    sendNote({kind:'payment',text:P.name+' (unit '+P.unit+') paid '+KES(amt)+' by M-Pesa, code '+code+'.'+(cleared>0?' '+KES(cleared)+' went to earlier debt.':'')+' '+(c.total>0?'Still owing '+KES(c.total)+(c.arrears>0?' (including '+KES(c.arrears)+' previous debt)':'')+'.':'Fully cleared.'),data:{acct:P.acct,unit:P.unit,amount:amt,code:code,deficit:c.bal,debt:c.arrears}});
  }
  /* real STK push for a signed-in tenant (demo/preview keeps the simulation) */
  function realPay(amt,box,b,phone){
    var ph=phone||P.phone, alive=true, timer=null, tmo=null;
    var stop=function(){ alive=false; if(timer) clearInterval(timer); if(tmo) clearTimeout(tmo); };
    var close=function(){ stop(); try{ b.close(); }catch(e){} render(); };
    var fail=function(title,msg,auto){
      stop(); box.innerHTML='<div class="sx"><svg class="sx-ic sx-bad" viewBox="0 0 52 52"><circle class="sx-c" cx="26" cy="26" r="24"/><path class="sx-p" d="M17 17l18 18M35 17L17 35"/></svg><h3>'+E(title)+'</h3><p>'+E(msg||'')+'</p>'+(auto?'<div class="sx-bar"><i></i></div>':'')+'</div>'+(auto?'':'<div class="tp-acts"><button type="button" class="tp-btn main" id="tpRX">Close</button></div>');
      var x=$('#tpRX',box); if(x) x.onclick=close;
      if(auto) tmo=setTimeout(close,2600);
    };
    var ok=function(d){
//#if app
      stop(); box.innerHTML='<div class="sx"><svg class="sx-ic sx-good" viewBox="0 0 52 52"><circle class="sx-c" cx="26" cy="26" r="24"/><path class="sx-p" d="M14 27l8 8 16-17"/></svg><h3>Payment successful</h3><p class="sx-amt">'+KES(d.amount||amt)+'</p>'+(d.receipt?'<p class="sx-code">M-Pesa code <b>'+E(d.receipt)+'</b></p>':'')+'<p class="sx-sub">Your balance updates shortly.</p></div><div class="tp-acts"><button type="button" class="tp-btn main" id="tpRX">Done</button></div>';
//#else
      stop(); if(direct&&!ok.r){ ok.r=1; try{ record(Number(d.amount)||amt,d.receipt||'M-PESA'); }catch(e){} } box.innerHTML='<div class="sx"><svg class="sx-ic sx-good" viewBox="0 0 52 52"><circle class="sx-c" cx="26" cy="26" r="24"/><path class="sx-p" d="M14 27l8 8 16-17"/></svg><h3>Payment successful</h3><p class="sx-amt">'+KES(d.amount||amt)+'</p>'+(d.receipt?'<p class="sx-code">M-Pesa code <b>'+E(d.receipt)+'</b></p>':'')+'<p class="sx-sub">Your balance updates shortly.</p></div><div class="tp-acts"><button type="button" class="tp-btn main" id="tpRX">Done</button></div>';
//#endif
      $('#tpRX',box).onclick=close;
    };
    box.innerHTML='<div class="tp-wait"><div class="tp-spin"></div><b>Sending request…</b></div>';
//#if app
    var guest=!(window.rfCtx&&rfCtx()&&rfCtx().role==='tenant');
    var sbp; rfSupabase().then(function(sb){ sbp=sb; return guest?sb.functions.invoke('tenant-stk',{body:{action:'pay',code:(session&&session.tcode)||'',amount:amt,phone:ph}}):window.rfApi('mpesa-stk',{body:{amount:amt,phone:ph}}); }).then(async function(r){
//#else
    var direct=!!(window.rsDirectOn&&window.rsDirectOn()&&!preview); var guest=direct||!(window.rfCtx&&rfCtx()&&rfCtx().role==='tenant');
    var sbp; (direct?window.rsDirectPush(amt,ph,P):rfSupabase().then(function(sb){ sbp=sb; return guest?sb.functions.invoke('tenant-stk',{body:{action:'pay',code:(session&&session.tcode)||'',amount:amt,phone:ph}}):window.rfApi('mpesa-stk',{body:{amount:amt,phone:ph}}); })).then(async function(r){
//#endif
      if(!alive) return;
      var err=null;
      if(r.error){ err=r.error.message||'Request failed'; try{ var j=await r.error.context.json(); if(j&&j.error) err=j.error; }catch(e){} if(/Failed to send|fetch/i.test(err)) err='Could not reach the payment service. Try again in a moment.'; }
      else if(r.data&&r.data.error) err=r.data.error;
      if(err){ fail('Could not send the request',err,false); return; }
      var since=Date.now(), cid=(r.data&&r.data.cid)||'';
      box.innerHTML='<div class="tp-wait"><div class="tp-spin"></div><b>Waiting for your approval</b><p style="margin:10px 0 4px">An M-Pesa prompt for <b>'+KES(amt)+'</b> is on <b>'+E(mask(ph))+'</b>.</p><p style="margin:0;opacity:.75">Enter your M-Pesa PIN on your phone to approve.</p></div><div class="tp-acts"><button type="button" class="tp-btn" id="tpRC">Cancel request</button></div>';
      $('#tpRC',box).onclick=close;
      timer=setInterval(async function(){
        if(!alive||!$('.tp-back')){ stop(); return; }
//#if app
        var q; try{ q=guest?await sbp.functions.invoke('tenant-stk',{body:{action:'status',code:(session&&session.tcode)||'',cid:cid}}):await sbp.rpc('tenant_payment_status'); }catch(e){ return; }
//#else
        var q; try{ q=direct?{data:await window.rsDirectStatus(cid)}:guest?await sbp.functions.invoke('tenant-stk',{body:{action:'status',code:(session&&session.tcode)||'',cid:cid}}):await sbp.rpc('tenant_payment_status'); }catch(e){ return; }
//#endif
        var d=q&&q.data; if(guest&&d&&(d.error||d.none)&&Date.now()-since<120000) return; if(!d||d.none||(!guest&&new Date(d.at).getTime()<since-60000)) { if(Date.now()-since>120000) fail('No response','We did not hear back from M-Pesa. If money was taken, it will show shortly.',false); return; }
        if(d.status==='paid') ok(d);
        else if(d.status==='cancelled'||d.status==='failed') fail('Payment cancelled',d.status==='cancelled'?'You cancelled the request on your phone.':(d.desc||'The payment did not go through.'),true);
        else if(Date.now()-since>120000) fail('No response','We did not hear back from M-Pesa. If you approved it, the payment will show shortly.',false);
      },1500);
    }).catch(function(e){ fail('Could not send the request',String(e&&e.message||e),false); });
  }
  var TP={
    dateSend:function(){ var d=($('#tpDrD')||{}).value, n=($('#tpDrN')||{}).value||''; if(!d){ toast('Pick a date first'); return; }
      rfSupabase().then(function(sb){ return sb.rpc('tenant_request_date',{p_date:d,p_note:n}); }).then(function(r){ if(r.error){ toast(String(r.error.message||'Could not send').replace(/^.*exception:\s*/,'')); return; } toast('Sent. Your agency will reply here.'); DR=null; drLoad(); }).catch(function(){ toast('Could not send. Check your internet.'); }); },
    go:function(t,el){ tab=t; if(el&&window.setActiveNav&&!preview) setActiveNav(el); render(); },
    filter:function(f){ payFilter=f; payMore=false; render(); },
    view:function(v){ payView=v; calSel=null; render(); },
    cal:function(){
      var h=(P&&P.history)||[], have={}, yrs=[];
      h.forEach(function(m){ have[m.month]=1; var y=String(m.month).slice(-4); if(yrs.indexOf(y)<0) yrs.push(y); });
      yrs.sort(); var vy=payYear!=='all'?payYear:(yrs[yrs.length-1]||String(new Date().getFullYear()));
      var b=sheet(''); b.classList.add('tp-calb'); var sh=b.querySelector('.tp-sheet'); sh.classList.add('tp-cal');
      function draw(){
        var i=yrs.indexOf(vy), cm=MNs[new Date().getMonth()]+' '+new Date().getFullYear();
        sh.innerHTML='<div class="tc-grab"></div><div class="tc-head"><button type="button" class="tc-nav" '+(i<=0?'disabled':'')+' aria-label="Previous year" data-d="-1">\u2039</button><b>'+vy+'</b><button type="button" class="tc-nav" '+(i>=yrs.length-1?'disabled':'')+' aria-label="Next year" data-d="1">\u203A</button></div>'
          +'<div class="tc-grid">'+MNs.map(function(mn,k){ var key=mn+' '+vy, on=have[key], sel=payYear===vy&&payMonth===mn;
            return '<button type="button" class="tc-m'+(sel?' sel':'')+(key===cm?' now':'')+'" data-m="'+mn+'" '+(on?'':'disabled')+'>'+mn+'</button>'; }).join('')+'</div>'
          +'<div class="tc-foot"><button type="button" class="tc-all" data-a="all">All time</button><button type="button" class="tc-yr" data-a="year">Whole of '+vy+'</button></div>';
      }
      draw();
      sh.addEventListener('click',function(e){
        var t=e.target.closest('button'); if(!t||t.disabled) return;
        if(t.dataset.d){ vy=yrs[yrs.indexOf(vy)+(+t.dataset.d)]||vy; draw(); return; }
        if(t.dataset.m){ payYear=vy; payMonth=t.dataset.m; }
        else if(t.dataset.a==='year'){ payYear=vy; payMonth='all'; }
        else if(t.dataset.a==='all'){ payYear='all'; payMonth='all'; }
        else return;
        payMore=false; calSel=null; sh.classList.add('out'); setTimeout(function(){ b.remove(); render(); },160);
      });
    },
    yr:function(v){ payYear=v; payMore=false; if(v!=='all') calY=+v; calSel=null; render(); },
    mo:function(v){ payMonth=v; payMore=false; if(v!=='all') calM=MNs.indexOf(v); calSel=null; render(); },
    ord:function(){ payOrder=payOrder==='new'?'old':'new'; render(); },
    calNav:function(d){ calM+=d; if(calM<0){ calM=11; calY--; } if(calM>11){ calM=0; calY++; } calSel=null; if(payYear!=='all') payYear=String(calY); if(payMonth!=='all') payMonth=MNs[calM]; render(); },
    calPick:function(d){ calSel=calSel===d?null:d; render(); },
    more:function(){ payMore=true; render(); },
    receipt:function(i){
      var m=(P.history||[])[i]; if(!m) return; var w=window.open('','_blank'); if(!w){ toast('Allow pop-ups to print'); return; }
      w.document.write('<!doctype html><meta charset="utf-8"><title>Receipt</title><style>body{font:15px system-ui,Arial;margin:40px auto;max-width:420px;color:#111}h2{margin:0 0 4px}.r{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #ddd}.big{font-size:28px;font-weight:700;margin:18px 0}small{color:#666}</style><h2>'+E((P.agency||{}).name||'Rent receipt')+'</h2><small>Payment receipt</small><div class="big">'+KES(m.paid)+'</div><div class="r"><span>Tenant</span><b>'+E(P.name)+'</b></div><div class="r"><span>Unit</span><b>'+E(P.unit)+'</b></div><div class="r"><span>Account</span><b>'+E(P.acct)+'</b></div><div class="r"><span>Month</span><b>'+E(m.month)+'</b></div><div class="r"><span>Rent due</span><b>'+KES(m.due)+'</b></div><div class="r"><span>Paid</span><b>'+KES(m.paid)+'</b></div>'+(m.date?'<div class="r"><span>Date</span><b>'+E(m.date)+'</b></div>':'')+'<p><small>'+E((P.agency||{}).footer||'Thank you for your payment.')+'</small></p><script>window.onload=function(){print()}<\/script>'); w.document.close();
    },
    as:function(acct){ DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.acct===acct){ P=flatFrom(L,t); session.demoAcct=acct; } }); }); render(); },
    to:function(b){ reqTo=b.dataset.to; b.parentNode.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on',x===b); }); },
    cat:function(b){ reqCat=b.textContent; b.parentNode.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on',x===b); }); },
    sendReq:function(){
      var tx=($('#tpReqTx').value||'').trim(), er=$('#tpReqErr'); if(tx.length<3){ er.textContent='Write a few words first.'; return; } if(!reqCat) reqCat='Other';
      er.textContent=''; var p=P, to=reqTo, text=p.name+' (unit '+p.unit+') wrote to the '+(to==='caretaker'?'caretaker':'agency')+' about '+reqCat+': '+tx;
      sendNote({kind:'maintenance_request',text:text,data:{acct:p.acct,unit:p.unit,cat:reqCat,desc:tx,to:to}}).then(function(ok){
        if(!preview){ var a=myReqs(); a.unshift({acct:p.acct,cat:reqCat,text:tx,to:to,at:Date.now()}); try{ localStorage.setItem('rf_tp_reqs',JSON.stringify(a.slice(0,60))); }catch(e){} }
        reqCat=''; if(!preview) toast(ok?'Sent to your agent':'Saved. It will reach your agent when you are online.'); render();
      });
    },
    quickMsg:function(to,cat,tx){
      var p=P, text=p.name+' (unit '+p.unit+') wrote to the '+(to==='caretaker'?'caretaker':'agency')+' about '+cat+': '+tx;
      return sendNote({kind:'maintenance_request',text:text,data:{acct:p.acct,unit:p.unit,cat:cat,desc:tx,to:to}}).then(function(ok){
        if(!preview){ var a=myReqs(); a.unshift({acct:p.acct,cat:cat,text:tx,to:to,at:Date.now()}); try{ localStorage.setItem('rf_tp_reqs',JSON.stringify(a.slice(0,60))); }catch(e){} }
        return ok; });
    },
    phone:function(){
      var b=sheet('<h3>My phone number</h3><p>This is the number M-Pesa will send the payment prompt to. It is kept hidden on screen.</p><input id="tpPh" class="tp-in" inputmode="tel" placeholder="07XX XXX XXX" value="'+E(P.phone||'')+'"><div id="tpPhE" class="tp-err"></div><div class="tp-acts" style="margin:0"><button type="button" class="tp-btn" id="tpPhX">Cancel</button><button type="button" class="tp-btn main" id="tpPhS">Save</button></div>');
      $('#tpPhX',b).onclick=b.close;
      $('#tpPhS',b).onclick=function(){ var v=($('#tpPh',b).value||'').replace(/[\s-]/g,''); if(!/^(\+?254|0)?[71]\d{8}$/.test(v)){ $('#tpPhE',b).textContent='Enter a valid Safaricom number, e.g. 0712345678.'; return; } P.phone=v; persist(); b.close(); render(); };
    },
    pay:function(pre){
      pre=Number(pre)>0?Math.round(Number(pre)):0;
      var run=function(){
        try{ var cxw=window.rfCtx?rfCtx():null; if(!preview&&window.rfSupabase&&!cxw&&session&&session.tcode){ rfSupabase().then(function(sb){ sb.functions.invoke('tenant-stk',{body:{action:'ping',code:session.tcode}}); }).catch(function(){}); } }catch(e){}
        var c=calc(P), b=sheet(''), box=$('.tp-sheet',b);
        var full=pre||c.total||c.rent, opts=[];
        if(c.bal>0) opts.push({l:'This month',a:c.bal});
        if(c.arrears>0) opts.push({l:'Clear debt',a:c.arrears});
        if(c.bal>0&&c.arrears>0) opts.push({l:'Everything',a:c.total});
        if(!c.total) opts.push({l:'One month',a:c.rent});
        else if(c.bal>1000&&!c.arrears) opts.push({l:'Half',a:Math.round(c.bal/2)});
        box.innerHTML='<div class="ps-head"><span class="ps-logo">M</span><div><h3>Pay with M-Pesa</h3><p>We will send a prompt to your phone</p></div></div>'
          +'<label class="ps-lab" for="tpPh">Enter your M-Pesa phone number</label><div class="ps-phone"><span>+254</span><input id="tpPh" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="712 345 678" value="'+E(String(P.phone||'').replace(/^\+?254/,'').replace(/^0/,''))+'"></div>'
          +'<label class="ps-save"><input type="checkbox" id="tpPhS"'+(P.phone?'':' checked')+'> Save as my M-Pesa number</label>'
          +'<label class="ps-lab" for="tpA" style="margin-top:16px">How much do you want to pay?</label><div class="ps-big"><span>KSh</span><input id="tpA" type="number" inputmode="numeric" min="1" value="'+full+'"></div>'
          +'<div class="ps-opts">'+opts.map(function(o){ return '<button type="button" data-a="'+o.a+'"><small>'+o.l+'</small><b>'+KES(o.a)+'</b></button>'; }).join('')+'</div>'
          +'<div class="ps-sum"><div><span>Rent this month</span><b>'+KES(c.rent)+'</b></div><div><span>Paid so far</span><b>'+KES(c.paid)+'</b></div>'+(c.arrears>0?'<div><span>Previous debt</span><b style="color:'+COL.bad+'">'+KES(c.arrears)+'</b></div>':'')+'<div class="after"><span id="psL">Balance after paying</span><b id="psB"></b></div></div>'
          +'<div id="tpAE" class="tp-err"></div><button type="button" class="ps-go" id="tpAG">Send M-Pesa prompt</button><button type="button" class="ps-x" id="tpAX">Cancel</button>'
          +((!preview&&((window.rfCtx&&rfCtx()&&rfCtx().role==='tenant')||(session&&session.tcode)))?'':'<div class="ps-demo">Demo mode: no real money moves yet</div>');
        var inp=$('#tpA',box), go=$('#tpAG',box), lbl=$('#psL',box), val=$('#psB',box);
        var upd=function(){ var v=Math.round(Number(inp.value))||0, after=c.rent-c.paid+c.arrears-v;
          box.querySelectorAll('.ps-opts button').forEach(function(x){ x.classList.toggle('on',Number(x.dataset.a)===v); });
          go.textContent=v>0?'Send prompt · '+KES(v):'Send M-Pesa prompt'; $('#tpAE',box).textContent='';
          if(after>0){ lbl.textContent='Balance after paying'; val.textContent=KES(after); val.style.color=''; }
          else if(after===0){ lbl.textContent='Balance after paying'; val.textContent='Cleared'; val.style.color=COL.ok; }
          else { lbl.textContent='Extra credit'; val.textContent='+'+KES(-after); val.style.color='#4C8DF6'; } };
        box.querySelectorAll('.ps-opts button').forEach(function(x){ x.onclick=function(){ inp.value=x.dataset.a; upd(); }; });
        inp.oninput=upd; upd(); setTimeout(function(){ try{ var pe=$('#tpPh',box); (pe&&!pe.value?pe:inp).focus(); }catch(e){} },120);
        $('#tpAX',box).onclick=b.close;
        $('#tpAG',box).onclick=function(){
          var rawPh=($('#tpPh',box).value||'').replace(/[\s-]/g,''), ph=/^(\+?254)/.test(rawPh)?rawPh.replace(/^\+/,''):(rawPh.charAt(0)==='0'?rawPh:'0'+rawPh);
          if(!/^(\+?254|0)?[71]\d{8}$/.test(ph)){ $('#tpAE',box).textContent='Enter a valid Safaricom number, e.g. 0712 345 678.'; try{ $('#tpPh',box).focus(); }catch(e){} return; }
          var amt=Math.round(Number($('#tpA',box).value)); if(!(amt>0)||amt>1000000){ $('#tpAE',box).textContent='Enter a valid amount.'; return; }
          if($('#tpPhS',box).checked&&P.phone!==ph){ P.phone=ph; persist(); }
//#if portal
          if(!preview&&window.rsDirectOn&&window.rsDirectOn()){ realPay(amt,box,b,ph); return; }
//#endif
          var cx0=window.rfCtx?rfCtx():null; if(!preview&&window.rfSupabase&&(cx0?cx0.role==='tenant':(session&&session.tcode))){ realPay(amt,box,b,ph); return; }
          box.innerHTML='<div class="tp-stk"><div class="tp-ph"><div class="tp-ph-h">M-PESA</div><div class="tp-ph-t">Pay <b>'+KES(amt)+'</b> to <b>'+E((P.agency||{}).name||'the agency')+'</b><br>Account <b>'+E(P.acct)+'</b></div><input id="tpPin" class="tp-in tp-pin" type="password" inputmode="numeric" maxlength="4" placeholder="PIN"><div class="tp-acts" style="margin:0"><button type="button" class="tp-btn" id="tpPC">Cancel</button><button type="button" class="tp-btn main" id="tpPO">OK</button></div></div><div class="tp-sub" style="text-align:center;margin-top:12px">This is how the prompt will look on '+E(mask(ph))+'</div></div>';
          $('#tpPC',box).onclick=b.close;
          $('#tpPO',box).onclick=function(){
            if(($('#tpPin',box).value||'').length<4){ $('#tpPin',box).focus(); return; }
            box.innerHTML='<div class="tp-wait"><div class="tp-spin"></div><b>Confirming payment…</b></div>';
            setTimeout(function(){
              var code='S'+Math.random().toString(36).slice(2,11).toUpperCase().replace(/[^A-Z0-9]/g,'X'); record(amt,code); var c2=calc(P);
              box.innerHTML='<div class="tp-ok"><div class="tp-tick">✓</div><h3>Payment received</h3><p>'+KES(amt)+' paid · code '+E(code)+'</p></div>'
                +'<div class="tp-copy" style="display:block"><div class="tp-row" style="padding:6px 0;border:0"><span>Rent this month</span><b>'+KES(c2.rent)+'</b></div><div class="tp-row" style="padding:6px 0;border:0"><span>Paid so far</span><b>'+KES(c2.paid)+'</b></div><div class="tp-row" style="padding:6px 0;border:0"><span>'+(c2.bal>0?'Deficit':'Balance')+'</span><b style="color:'+(c2.bal>0?COL.bad:COL.ok)+'">'+(c2.bal>0?KES(c2.bal):'Cleared'+(c2.paid>c2.rent?' (+'+KES(c2.paid-c2.rent)+' credit)':''))+'</b></div>'+(c2.arrears>0?'<div class="tp-row" style="padding:6px 0;border:0"><span>Debt remaining</span><b style="color:'+COL.bad+'">'+KES(c2.arrears)+'</b></div>':(c.arrears>0?'<div class="tp-row" style="padding:6px 0;border:0"><span>Previous debt</span><b style="color:'+COL.ok+'">Cleared</b></div>':''))+'</div>'
                +'<div class="tp-acts"><button type="button" class="tp-btn main" id="tpD">Done</button></div>';
              $('#tpD',box).onclick=function(){ b.close(); render(); };
            },2200);
          };
        };
      };
      run();
    },
    claim:function(){
      var p=P, c=calc(p), b=sheet('<h3>I have paid</h3><p>Tell your agent so they can match it to your account. They will confirm once it arrives.</p>'
        +'<div class="tp-lab">Amount paid (KSh)</div><input id="tpCAmt" class="tp-in" type="number" inputmode="numeric" value="'+(c.bal||c.rent)+'">'
        +'<div class="tp-lab">M-Pesa code</div><input id="tpCCode" class="tp-in" maxlength="12" autocapitalize="characters" placeholder="e.g. SJK4X9ABCD">'
        +'<div id="tpCErr" class="tp-err"></div><div class="tp-acts" style="margin:0"><button type="button" class="tp-btn" id="tpCX">Cancel</button><button type="button" class="tp-btn main" id="tpCGo">Send</button></div>');
      $('#tpCX',b).onclick=b.close;
      $('#tpCGo',b).onclick=function(){
        var amt=Number($('#tpCAmt',b).value), code=($('#tpCCode',b).value||'').trim().toUpperCase(), er=$('#tpCErr',b);
        if(!(amt>0)){ er.textContent='Enter the amount you paid.'; return; } if(!/^[A-Z0-9]{8,12}$/.test(code)){ er.textContent='Enter the M-Pesa code from your message (8 to 12 letters and numbers).'; return; }
        sendNote({kind:'payment_claim',text:p.name+' (unit '+p.unit+') says they paid '+KES(amt)+'. M-Pesa code '+code+'. Please confirm.',data:{acct:p.acct,unit:p.unit,amount:amt,code:code}}).then(function(ok){ b.close(); if(!preview) toast(ok?'Sent. Your agent will confirm.':'Saved. It will reach your agent when you are online.'); });
      };
    },
    statement:function(){
      var p=P, w=window.open('','_blank'); if(!w){ toast('Allow pop-ups to print'); return; }
      w.document.write('<!doctype html><meta charset="utf-8"><title>Statement</title><style>body{font:14px system-ui,Arial;margin:30px;color:#111}table{border-collapse:collapse;width:100%}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}th:last-child,td:last-child{text-align:right}</style><h2>'+E((p.agency||{}).name||'Rent statement')+'</h2><p>'+E(p.name)+' · Unit '+E(p.unit)+' · Account '+E(p.acct)+'</p><table><tr><th>Month</th><th>Rent</th><th>Paid</th></tr>'
        +(p.history||[]).map(function(m){ return '<tr><td>'+E(m.month)+'</td><td>'+KES(m.due)+'</td><td>'+KES(m.paid)+'</td></tr>'; }).join('')+'</table><script>window.onload=function(){print()}<\/script>'); w.document.close();
    }
  };
//#if portal
  TP.histDate=function(v){ histDate=v||''; render(); };
//#endif
  window.rfTp=TP;
  function tenantDemo(em){
    try{ var all=[]; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ all.push([L,t]); }); }); if(!all.length){ showAuthError('No tenants to show yet.'); return; }
      var pick=all.find(function(x){ return (Number(x[1].rent)||0)>(Number(x[1].paid)||0); })||all[0];
      session={role:'tenant',name:pick[1].name,email:em||'',phone:'',agencyName:'',landlordId:null,cloud:false,demo:true,demoAcct:pick[1].acct,tcode:pick[1].code||undefined};
      P=flatFrom(pick[0],pick[1]); showAuthError(''); enterApp(); }catch(e){ console.warn(e); showAuthError('Could not open the demo portal.'); } }
  window.rfTenantDemo=tenantDemo;
  var oPick=window.pickRole;
  window.pickRole=function(r){ var x=oPick.apply(this,arguments); if(r==='tenant'){ setTimeout(function(){ if(window.rfTenantCode&&window.rfSupabase) window.rfTenantCode(); else tenantDemo(''); },180); } return x; };
  var oAuth=window.doAuth;
  window.doAuth=function(){
    if(typeof pickedRole!=='undefined'&&pickedRole==='tenant'){
      var em=($('#phoneInput')||{}).value||'', pw=($('#passInput')||{}).value||'', args=arguments, self=this;
      var demo=function(){
        try{ var all=[]; DATA.landlords.forEach(function(L){ (L.tenants||[]).forEach(function(t){ all.push([L,t]); }); }); if(!all.length){ showAuthError('No tenants to show yet.'); return; }
          var pick=all.find(function(x){ return (Number(x[1].rent)||0)>(Number(x[1].paid)||0); })||all[0];
          session={role:'tenant',name:pick[1].name,email:em,phone:'',agencyName:'',landlordId:null,cloud:false,demo:true,demoAcct:pick[1].acct};
          P=flatFrom(pick[0],pick[1]); showAuthError(''); enterApp(); }catch(e){ console.warn(e); showAuthError('Could not open the demo portal.'); } };
//#if app
      if(authMode==='signin'&&em&&pw&&window.rfSupabase){
//#else
      if(authMode==='signin'&&em&&pw&&window.rfSupabase&&!window.RF_LOCAL_AUTH){
//#endif
        window.rfSupabase().then(function(sb){ return sb.auth.signInWithPassword({email:em,password:pw}); }).then(function(r){ if(r&&r.data&&r.data.session){ return oAuth.apply(self,args); } demo(); }).catch(demo);
      } else demo();
      return;
    }
    return oAuth.apply(this,arguments);
  };

  /* ---------- wiring into the app shell ---------- */
  var oEnter=window.enterApp, oNav=window.buildNav, oSet=window.renderSettings;
  window.buildNav=function(){
    if(session&&session.role==='tenant'){
      $('#navItems').innerHTML='<div class="nav-item active" onclick="rfTp.go(\'home\',this)"><span class="dot"></span>My rent</div>'
        +'<div class="nav-item" onclick="rfTp.go(\'pay\',this)"><span class="dot"></span>Payments</div>'
//#if portal
        +'<div class="nav-item" onclick="rfTp.go(\'hist\',this)"><span class="dot"></span>Payment history</div>'
//#endif
        +'<div class="nav-item" onclick="rfTp.go(\'req\',this)"><span class="dot"></span>Messages</div>'; return; }
    return oNav.apply(this,arguments);
  };
  window.enterApp=function(){
    var tn=session&&session.role==='tenant'; document.body.classList.toggle('role-tenant',!!tn);
    if(!tn) return oEnter.apply(this,arguments);
    document.getElementById('auth').style.display='none'; document.getElementById('app').classList.add('active');
    document.getElementById('whoName').textContent=session.name; document.getElementById('whoRole').textContent='Tenant';
    preview=false; host=$('#main'); tab='home'; window.buildNav(); render(); try{ TQA.build(); }catch(e){ console.warn(e); }
    try{ if(window.refreshAvatar) refreshAvatar(); }catch(e){}
  };
  window.renderSettings=function(){ if(session&&session.role==='tenant'){ tab='home'; render(); return; } return oSet.apply(this,arguments); };

  /* ---------- the agent: preview the portal, create a tenant login ---------- */
  function ctName(L){ try{ var a=(accounts||[]).find(function(x){ return x.role==='caretaker'&&x.landlordId===L.id; }); return (a&&a.name)||L.caretakerName||''; }catch(e){ return L.caretakerName||''; } }
  function flatFrom(L,t){
    var pl=(L.plots||[]).find(function(x){ return x.id===t.plot; })||{};
    return {name:t.name,unit:t.unit,acct:t.acct,rent:Number(t.rent)||0,paid:Number(t.paid)||0,due:Number(t.due)||5,status:t.status||'',phone:t.phone||'',
      history:(t.history||[]).slice(),deposit:t.deposit||null,moveOut:t.moveOut||null,landlord:L.name,paybill:L.paybill||'',landlordPhone:L.phone||'',caretaker:ctName(L),caretakerPhone:L.caretakerPhone||'',plot:pl.name||'',
//#if app
      agency:{name:(SET.agency&&SET.agency.name)||session.agencyName||'',phone:(SET.agency||{}).phone||'',email:(SET.agency||{}).email||''}};
//#else
      agency:{name:(SET.agency&&SET.agency.name)||session.agencyName||'',phone:(SET.agency||{}).phone||'',email:(SET.agency||{}).email||''},
      notices:(L.notices||[]).filter(function(n){ return !n.plot||n.plot===t.plot; }),tickets:(L.tickets||[]).filter(function(k){ return String(k.acct)===String(t.acct); })};
//#endif
  }
  function openPreview(L,t){
    var old=$('#rfTpPrev'); if(old) old.remove();
    var d=document.createElement('div'); d.id='rfTpPrev';
//#if app
    d.innerHTML='<div class="tp-top"><b>Tenant portal \u00b7 '+E(t.name)+'</b><div class="tp-pills"><button type="button" data-t="home">My rent</button><button type="button" data-t="pay">Payments</button><button type="button" data-t="req">Messages</button></div><button type="button" class="tp-btn" id="tpPvX">Close</button></div><div id="tpPvBody"></div>';
//#else
    d.innerHTML='<div class="tp-top"><b>Preview</b><div class="tp-pills"><button type="button" data-t="home">My rent</button><button type="button" data-t="pay">Payments</button><button type="button" data-t="req">Messages</button></div><button type="button" class="tp-btn" id="tpPvX">Close</button></div><div id="tpPvBody"></div>';
//#endif
    document.body.appendChild(d);
    var saved=P; P=flatFrom(L,t); preview=true; tab='home'; host=d;
    d.querySelectorAll('.tp-pills button').forEach(function(b){ b.onclick=function(){ tab=b.dataset.t; render(); }; });
    $('#tpPvX',d).onclick=function(){ d.remove(); preview=false; host=null; P=saved; document.body.classList.remove('role-tenant'); };
    render();
  }
//#if app
  window.rfTpOpen=function(lid,acct){ var L=(DATA.landlords||[]).filter(function(x){ return x.id===lid; })[0]; if(!L) return; var t=(L.tenants||[]).filter(function(x){ return x.acct===acct; })[0]; if(t) openPreview(L,t); };
//#endif
  function genPass(){ var a='abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789',s='',r=crypto.getRandomValues(new Uint8Array(10)); for(var i=0;i<10;i++) s+=a[r[i]%a.length]; return s; }
  function dbTenantId(L,t){ var pre=rfCtx().pre, used={}, id=null; (L.tenants||[]).forEach(function(x,i){ var k=pre+L.id+':'+(x.id||x.acct||x.unit||('t'+i)); if(used[k]) k+='#'+i; used[k]=1; if(x===t) id=k; }); return id; }
  window.rfTenantPortal=function(landlordId,acct){
    if(!(typeof DATA!=='undefined'&&DATA.landlords.length)){ toast('Add a landlord and tenants first.'); return; }
    var pw=genPass(), L0=DATA.landlords.find(function(l){ return l.id===landlordId; })||DATA.landlords[0];
    var b=sheet('<h3>Tenant portal</h3><p>Give a tenant a login to see their balance, payment history and pay details. They only ever see their own unit.</p>'
      +'<div class="tp-lab">Landlord</div><select id="tpL" class="tp-in">'+DATA.landlords.map(function(l){ return '<option value="'+E(l.id)+'"'+(l.id===L0.id?' selected':'')+'>'+E(l.name)+'</option>'; }).join('')+'</select>'
      +'<div class="tp-lab">Tenant</div><select id="tpT" class="tp-in"></select>'
      +'<div class="tp-lab">Tenant email (their login)</div><input id="tpE" class="tp-in" type="email" placeholder="tenant@example.com" autocomplete="off">'
      +'<div class="tp-lab">Password</div><input id="tpP" class="tp-in" value="'+pw+'" autocomplete="off">'
      +'<div id="tpM" class="tp-err"></div><div class="tp-acts" style="margin:0"><button type="button" class="tp-btn" id="tpPv">Preview</button><button type="button" class="tp-btn" id="tpX">Cancel</button><button type="button" class="tp-btn main" id="tpGo">Create login</button></div>');
    var selL=$('#tpL',b), selT=$('#tpT',b), msg=function(t){ $('#tpM',b).textContent=t||''; };
    function fill(){ var L=DATA.landlords.find(function(l){ return l.id===selL.value; }); selT.innerHTML=(L.tenants||[]).map(function(t,i){ return '<option value="'+i+'"'+(acct&&t.acct===acct?' selected':'')+'>'+E(t.name)+' · '+E(t.unit)+'</option>'; }).join('')||'<option value="">No tenants</option>'; }
    fill(); selL.onchange=function(){ acct=null; fill(); };
    var cur=function(){ var L=DATA.landlords.find(function(l){ return l.id===selL.value; }); return {L:L,t:(L.tenants||[])[+selT.value]}; };
    $('#tpX',b).onclick=b.close;
//#if app
    $('#tpPv',b).onclick=function(){ var c=cur(); if(!c.t){ msg('Choose a tenant.'); return; } b.close(); if(window.rfTpOpen&&c.t.acct) rfTpOpen(c.L.id,c.t.acct); else openPreview(c.L,c.t); };
//#else
    $('#tpPv',b).onclick=function(){ var c=cur(); if(!c.t){ msg('Choose a tenant.'); return; } b.close(); rfTpSwap(c.L,c.t); };
//#endif
    $('#tpGo',b).onclick=async function(){
      var c=cur(), email=($('#tpE',b).value||'').trim().toLowerCase(), pass=$('#tpP',b).value;
      if(!c.t){ msg('Choose a tenant.'); return; } if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){ msg('Enter a valid email address.'); return; } if(pass.length<8){ msg('The password needs at least 8 characters.'); return; }
//#if app
      if(!(session&&session.cloud)||!window.rfSupabase||!window.rfCtx||!rfCtx()){ msg('Tenant logins need your online (Supabase) account. Sign in with your agent email first.'); return; }
//#else
      if(!(session&&session.cloud)||!window.rfSupabase||!window.rfCtx||!rfCtx()){ msg('Tenant logins need your online account. Sign in with your landlord email first.'); return; }
//#endif
      var go=$('#tpGo',b); go.disabled=true; go.textContent='Creating…'; msg('');
      try{
        var sb=await rfSupabase(), r=await sb.functions.invoke('invite-user',{body:{email:email,password:pass,name:c.t.name,role:'tenant',tenant_id:dbTenantId(c.L,c.t)}});
        if(r.error){ var em=''; try{ var j=await r.error.context.json(); em=j.error; }catch(x){} throw new Error(em||'Could not reach the server. Check that the invite-user function is deployed.'); }
        var link=location.origin+location.pathname, txt='Hello '+c.t.name.split(' ')[0]+', your rent portal login:\nEmail: '+email+'\nPassword: '+pass+'\nOpen: '+link+'\nYou can see your balance, payment history and how to pay.';
        b.querySelector('.tp-sheet').innerHTML='<h3>Login created</h3><p>Share these with '+E(c.t.name)+'. The password is shown only now.</p><div class="tp-copy" style="display:block;line-height:1.8"><b style="font-size:14px">Email</b> '+E(email)+'<br><b style="font-size:14px">Password</b> '+E(pass)+'</div><div class="tp-acts"><button type="button" class="tp-btn" id="tpCp">Copy message</button><button type="button" class="tp-btn" id="tpWa">WhatsApp</button><button type="button" class="tp-btn main" id="tpDn">Done</button></div>';
        $('#tpCp',b).onclick=function(){ copy(txt,this); }; $('#tpWa',b).onclick=function(){ window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'); }; $('#tpDn',b).onclick=b.close;
      }catch(e){ msg(String(e.message||e)); go.disabled=false; go.textContent='Create login'; }
    };
  };
  var oLl=window.renderAgentLandlords;
  if(typeof oLl==='function') window.renderAgentLandlords=function(){
    var r=oLl.apply(this,arguments); if(!session||session.role!=='agent') return r;
    var h=document.querySelector('#main .ll-actions');
    if(h&&!h.querySelector('.rf-tp-btn')) h.insertAdjacentHTML('beforeend','<button class="rf-btn rf-tp-btn" onclick="rfTenantPortal()">Tenant portal</button>');
    return r;
  };

  /* ---------- tenant assistant: answers only about the signed-in tenant's own unit ---------- */
  window.TQA=(function(){
    var built=false, isOpen=false, lastAcct=null, voiceOn=false, rec=null;
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    function lev(a,b){ var m=a.length,n=b.length,d=[],i,j; for(i=0;i<=m;i++){ d[i]=[i]; } for(j=1;j<=n;j++) d[0][j]=j;
      for(i=1;i<=m;i++) for(j=1;j<=n;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[m][n]; }
    function norm(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9\s']/g,' ').replace(/\s+/g,' ').trim(); }
    function has(q,words){ var t=q.split(' '); return words.some(function(w){ if(w.indexOf(' ')>0) return q.indexOf(w)>-1;
      return t.some(function(x){ return x===w||(w.length>=4&&x.indexOf(w)===0)||(w.length>=5&&x.length>=4&&lev(x,w)<=1); }); }); }
    var days=function(n){ return n+' day'+(n===1?'':'s'); };
    var tel=function(n){ return String(n||'').replace(/[^\d+]/g,''); };
    function F(){
      var p=P, c=calc(p), h=p.history||[], now=new Date(), day=now.getDate(), label=MN[now.getMonth()]+' '+now.getFullYear();
      var curRec=h[0]&&h[0].month===label, older=(curRec?h.slice(1):h).slice(0,12);
      var prior=0, priorN=0; older.forEach(function(m){ var s=Math.max(0,(Number(m.due)||0)-(Number(m.paid)||0)); if(s>0){ prior+=s; priorN++; } });
      var yr=String(now.getFullYear()), yearPaid=h.filter(function(m){ return String(m.month).slice(-4)===yr; }).reduce(function(a,m){ return a+(Number(m.paid)||0); },0);
      return {p:p,c:c,h:h,day:day,late:day-c.due,mLong:now.toLocaleString('en-GB',{month:'long'}),nextM:MN[(now.getMonth()+1)%12],prior:prior,priorN:priorN,yearPaid:yearPaid,yr:yr};
    }
    function dueLine(f){ var c=f.c; if(c.bal<=0) return 'Your next rent is due on the '+ord(c.due)+' of '+f.nextM+'.';
      return f.late>0?'It was due on the '+ord(c.due)+', so you are '+days(f.late)+' late.':f.late===0?'It is due today.':'It is due on the '+ord(c.due)+', in '+days(-f.late)+'.'; }
    function priorLine(f){ return f.prior>0?'<br>Earlier months on record still show <b>'+KES(f.prior)+'</b> unpaid ('+f.priorN+' month'+(f.priorN===1?'':'s')+'). Total owed: <b>'+KES(f.prior+f.c.bal)+'</b>.':''; }
    var payBtn=function(f){ return f.c.bal>0?'<br><button class="tqa-act" onclick="rfTp.pay()">Pay '+KES(f.c.bal)+' now</button><button class="tqa-act alt" onclick="rfTp.claim()">I already paid</button>':''; };
    function bars(f){ var hh=f.h.slice(0,6).reverse(); if(!hh.length) return ''; return '<div class="tp-bars" style="height:96px;margin-top:10px">'+hh.map(function(m){ var d=Number(m.due)||0, v=d?Math.min(100,Math.round((Number(m.paid)||0)*100/d)):0, ch=chipFor(m); return '<div class="tp-bc"><em>'+v+'%</em><div class="tp-bt"><i style="height:'+Math.max(6,v)+'%;background:'+ch[1]+'"></i></div><span>'+E(String(m.month).slice(0,3))+'</span></div>'; }).join('')+'</div>'; }

    /* ---- smarter conversation: pay amounts, write to caretaker/agency, contacts, deposit, receipts, small talk ---- */
    var pend=null;
    var SW=[[/\bnina deni gani\b/g,'how much do i owe'],[/\bdeni\b/g,'debt'],[/\bkodi\b/g,'rent'],[/\bnalipa vipi\b/g,'how do i pay'],[/\blipa\b/g,'pay'],[/\bmwenye nyumba\b/g,'landlord'],[/\bmsimamizi\b/g,'caretaker']];
    var CATK=[['Plumbing',/\b(tap|leak\w*|water|pipe|sink|toilet|drain\w*|flush|shower|burst)\b/],['Electrical',/\b(electric\w*|power|socket|light|bulb|token|blackout|wiring|fuse)\b/],['Security',/\b(gate|lock|key|thief|theft|security|door|window|break\s?in|guard)\b/],['Noise',/\b(noise|noisy|loud|music|neighbou?r\w*)\b/],['Rent question',/\b(rent|receipt|payment|paid|balance|mpesa|m pesa)\b/]];
    function catOf(t){ for(var i=0;i<CATK.length;i++) if(CATK[i][1].test(t)) return CATK[i][0]; return 'Other'; }
    function cleanTxt(raw){ var t=String(raw||'').trim().replace(/^(please\s+)?(can you\s+|could you\s+)?(tell|inform|notify|message|text|write to|send)\s+(the\s+|my\s+)?(caretaker|care taker|agent|agency|landlord|manager)\s*(that|about|this|:|-)?\s*/i,'').replace(/^(please\s+)?(report|complain)\s*(that|about)?\s*/i,''); return t.trim(); }
    function offerMsg(to,tx,raw){ var cat=catOf((tx||'').toLowerCase()); pend={type:'msg',to:to,cat:cat,tx:tx};
      var who=to==='caretaker'?'your caretaker'+(P.caretaker?' ('+E(P.caretaker)+')':''):to==='agency'?'the agency':null;
      if(who) return 'I will send this to '+who+' as <b>'+cat+'</b>:<div class="tqa-kv" style="display:block;margin-top:8px"><i>“'+E(tx)+'”</i></div><button class="tqa-act" onclick="TQA.confirmMsg()">Send it</button><button class="tqa-act alt" onclick="TQA.cancel()">Cancel</button>';
      return 'Sorry about that. Who should get this message?<div class="tqa-kv" style="display:block;margin-top:8px"><i>“'+E(tx)+'”</i></div><button class="tqa-act" onclick="TQA.confirmMsg(\'caretaker\')">Caretaker</button><button class="tqa-act" onclick="TQA.confirmMsg(\'agency\')">Agency</button><button class="tqa-act alt" onclick="TQA.cancel()">Cancel</button>'; }
    function openPay(a,txt){ setTimeout(function(){ try{ rfTp.pay(a); }catch(e){} },500); return txt; }
    var KEYW=['deposit','balance','receipt','caretaker','landlord','refund','evacuate','payment','damage','message','statement'];
    function lev(a,b){ var m=a.length,n=b.length,d=[],i,j; for(i=0;i<=m;i++){ d[i]=[i]; } for(j=1;j<=n;j++) d[0][j]=j; for(i=1;i<=m;i++) for(j=1;j<=n;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[m][n]; }
    function fuzzy(t){ return String(t).replace(/[a-z]{5,}/g,function(w){ if(KEYW.indexOf(w)>=0) return w; var best=null,bd=3; KEYW.forEach(function(k){ if(Math.abs(k.length-w.length)>2) return; var dd=lev(w,k); if(dd<bd&&dd<=(k.length>=7?2:1)){ bd=dd; best=k; } }); return best||w; }); }
    function smart(raw,q,f){
      var p=f.p, c=f.c, first=String(p.name||'').split(' ')[0], ag=p.agency||{}, low=String(raw).toLowerCase(), tx=raw;
      SW.forEach(function(r){ low=low.replace(r[0],r[1]); }); low=fuzzy(low); q=norm(low);
      /* rent for a chosen year: "rent for 2025", "how much did I pay last year" */
      var ym=low.match(/\b(20\d\d)\b/), yrNow=new Date().getFullYear(), yr=ym?+ym[1]:/\blast year\b/.test(low)?yrNow-1:/\bthis year\b/.test(low)?yrNow:0;
      if(yr&&/\b(rent|pay|paid|payments?|history|owe|owed|statement|arrears|months?)\b/.test(low)&&!/\b(deposit|refund|move|leave|leaving)\b/.test(low)){
        var rows=(f.h||[]).filter(function(m){ return +String(m.month).slice(-4)===yr; });
        if(!rows.length) return 'I have no rent records for <b>'+yr+'</b> on your account.<br><button class="tqa-act alt" onclick="rfTp.go(\'pay\')">See all payments</button>';
        var due=0,paid=0,full=0,part=0,none=0,short=[]; rows.forEach(function(m){ var d=+m.due||0,pd=+m.paid||0; due+=d; paid+=pd; if(d>0&&pd>=d) full++; else if(pd>0){ part++; short.push(m.month.slice(0,3)); } else if(d>0){ none++; short.push(m.month.slice(0,3)); } });
        var gap=Math.max(0,due-paid);
        setTimeout(function(){ try{ chart(yr); }catch(e){ console.warn(e); } },450);
        return 'In <b>'+yr+'</b> you paid <b>'+KES(paid)+'</b> of <b>'+KES(due)+'</b> across '+rows.length+' month'+(rows.length===1?'':'s')+'. '+full+' paid in full'+(part?', '+part+' part paid':'')+(none?', '+none+' unpaid':'')+'. '+(gap>0?'Still short for '+yr+': <b>'+KES(gap)+'</b>'+(short.length?' ('+short.slice(0,6).join(', ')+(short.length>6?'…':'')+')':'')+'.':'Nothing is owing for '+yr+'.')+yearViz(rows)+'<br><button class="tqa-act" onclick="TQA.chart('+yr+')">Full chart and data</button><button class="tqa-act alt" onclick="rfTp.go(\'pay\');rfTp.yr(\''+yr+'\')">Show '+yr+' payments</button>'+(gap>0?'<button class="tqa-act alt" onclick="rfTp.pay('+Math.round(gap)+')">Pay '+KES(gap)+'</button>':''); }
      if(pend&&pend.type==='ask'){ var t=String(raw).trim(); if(/^(cancel|never ?mind|no|stop)$/i.test(t)){ pend=null; return 'Okay, I cancelled it.'; } var to=pend.to; pend=null; return offerMsg(to,t,raw); }
      if(pend&&pend.type==='msg'){ if(/^(yes|yeah|yep|ok|okay|sure|send|send it|confirm|go ahead|sawa)$/i.test(q)) return TQA._c(); if(/^(no|nope|cancel|stop|never ?mind|dont|don t)$/i.test(q)){ pend=null; return 'Okay, I did not send it.'; } }
      var m=q.match(/\b(\d{3,7})\b/);
      /* payments by amount or intent */
      if(/\b(pay|send|put|clear|settle)\b/.test(q)&&!/\b(paid|how do i pay|how to pay|where do i pay|can i pay|paybill|pay bill|did i pay|have i paid|payment record)\b/.test(q)){
        if(m&&+m[1]>=100) return openPay(+m[1],'Opening your payment for <b>'+KES(+m[1])+'</b>. Check the amount, then send the M-Pesa prompt.');
        if(/\b(debt|arrears|old|previous|earlier|behind|owed)\b/.test(q)&&c.arrears>0) return openPay(c.arrears,'Opening a payment for your previous debt of <b>'+KES(c.arrears)+'</b>.');
        if(/\b(half)\b/.test(q)&&c.bal>0) return openPay(Math.round(c.bal/2),'Opening a payment for half of this month’s balance, <b>'+KES(Math.round(c.bal/2))+'</b>.');
        if(/\b(all|everything|total|full|whole)\b/.test(q)&&c.total>0) return openPay(c.total,'Opening a payment for everything you owe, <b>'+KES(c.total)+'</b>.');
        if(c.total>0) return 'You owe <b>'+KES(c.total)+'</b> in total: <b>'+KES(c.bal)+'</b> this month'+(c.arrears>0?' and <b>'+KES(c.arrears)+'</b> from earlier months':'')+'.<br><button class="tqa-act" onclick="rfTp.pay('+c.bal+')">Pay this month</button>'+(c.arrears>0?'<button class="tqa-act alt" onclick="rfTp.pay('+c.arrears+')">Clear debt</button>':'')+'<button class="tqa-act alt" onclick="rfTp.pay()">Pay another amount</button>';
        return 'You are fully paid for '+f.mLong+'. You can still pay in advance if you like.<br><button class="tqa-act" onclick="rfTp.pay()">Pay in advance</button>';
      }
      if(/\b(half|part|partial|instal\w*|bit by bit|little by little|in pieces|split)\b/.test(q)&&/\b(pay|paying|rent)\b/.test(q)) return 'Yes, you can pay in parts. Every payment you make is recorded, and your balance goes down each time. Older debt is cleared first.<br><button class="tqa-act" onclick="rfTp.pay('+(c.bal>0?Math.round(c.bal/2):'')+')">Pay half</button><button class="tqa-act alt" onclick="rfTp.pay()">Choose an amount</button>';
      /* write to caretaker / agency */
      var toC=/\b(caretaker|care taker|watchman|msimamizi)\b/.test(q), toA=/\b(agent|agency|manager)\b/.test(q)&&!toC, toL=/\blandlord\b/.test(q);
      if(/\b(tell|inform|notify|message|text|write|send a message|report|complain|let .* know)\b/.test(q)&&(toC||toA||toL)&&!/\b(number|phone|call|contact|who is)\b/.test(q)){
        var body=cleanTxt(raw); if(body.length<6){ pend={type:'ask',to:toC?'caretaker':'agency'}; return 'Sure. What should I tell '+(toC?'your caretaker':'the agency')+'?'; }
        return offerMsg(toC?'caretaker':'agency',body,raw);
      }
      if(/\b(leak\w*|broken|burst|blocked|no water|no power|blackout|stolen|thief|damaged|not working|faulty|noisy|noise|infestation|rats?|cockroach\w*|bedbugs?)\b/.test(q)&&!/\b(rent|paid|pay|balance|owe)\b/.test(q)) return offerMsg(null,cleanTxt(raw)||raw,raw);
      /* contacts */
      if(/\b(caretaker|care taker)\b/.test(q)&&/\b(who|name|number|phone|call|contact|where)\b/.test(q)){
        return p.caretaker?'Your caretaker is <b>'+E(p.caretaker)+'</b>.'+(p.caretakerPhone?'<br><a class="tqa-act" style="text-decoration:none" href="tel:'+E(tel(p.caretakerPhone))+'">Call '+E(p.caretaker.split(' ')[0])+'</a>':' I do not have their number, but I can send them a message.')+'<br><button class="tqa-act alt" onclick="rfTp.go(\'req\')">Write to caretaker</button>':'No caretaker is linked to your home yet. I can send your message to the agency instead.<br><button class="tqa-act alt" onclick="rfTp.go(\'req\')">Write a message</button>';
      }
      if(/\b(call|phone|ring|contact|reach|speak)\b/.test(q)&&/\b(agent|agency|office|manager|someone|human|person)\b/.test(q)){
        return ag.phone?'You can reach '+E(ag.name||'the agency')+' on <b>'+E(ag.phone)+'</b>.<br><a class="tqa-act" style="text-decoration:none" href="tel:'+E(tel(ag.phone))+'">Call now</a><a class="tqa-act alt" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/'+E(String(ag.phone).replace(/\D/g,''))+'">WhatsApp</a>':'The agency has not added a phone number yet. I can send them a message.<br><button class="tqa-act" onclick="rfTp.go(\'req\')">Write a message</button>';
      }
      if(/\b(who is|name of)\b.*\b(landlord|owner)\b|\bmy landlord\b/.test(q)) return 'Your landlord is <b>'+E(p.landlord||'not set yet')+'</b>'+(p.plot?', and your home is unit <b>'+E(p.unit)+'</b> at '+E(p.plot):'')+'.';
      /* deposit */
      if(/\b(deposit|security deposit|refund)\b/.test(q)){ var li=window.rfDepInfo?rfDepInfo(p.acct):null, d=(li&&li.d)||p.deposit, mo=li?li.m:p.moveOut;
        if(!d||!(Number(d.amount)>0)) return 'There is no deposit recorded for your unit yet. The caretaker, landlord or agency adds it when you move in. If you paid one, please tell the agency.<br><button class="tqa-act alt" onclick="rfTp.go(\'req\')">Message the agency</button>';
        var c=li?li.c:{amt:Number(d.amount),ded:0,ur:0,refund:Number(d.amount)}, ds=d.deductions||[];
        var out='Your deposit is <b>'+KES(c.amt)+'</b>'+(d.paidOn?', paid on '+E(d.paidOn):'')+'. ';
        if(ds.length) out+='Damage recorded: '+ds.map(function(x){ return E(x.r)+' '+KES(x.a); }).join(', ')+'. ';
        if(!mo) return out+(ds.length?'':'No damage is recorded. ')+'It is held until you move out. If you leave with no damage and no unpaid rent, you get all of it back.<br><button class="tqa-act alt" onclick="rfTp.go(\'home\')">See my deposit</button>';
        if(mo.status==='refunded') return out+'Your refund of <b>'+KES(mo.refund!=null?mo.refund:c.refund)+'</b> has been paid.';
        return out+(c.ur?'Unpaid rent of '+KES(c.ur)+' is taken off. ':'')+'You will be paid back <b>'+KES(c.refund)+'</b>'+(mo.status==='evacuated'?'. Evacuation is confirmed, so the agency will pay you now.':' once the tenant and caretaker confirm evacuation.')+'<br><button class="tqa-act alt" onclick="rfTp.go(\'home\')">See my deposit</button>'; }
      /* phone */
      if(/\b(change|update|new|edit|wrong|add|set)\b/.test(q)&&/\b(phone|number|mpesa|m pesa)\b/.test(q)&&!/\bpaybill\b/.test(q)){ setTimeout(function(){ try{ rfTp.phone(); }catch(e){} },400); return 'Opening your phone number so you can '+(p.phone?'change':'add')+' it. That is where the M-Pesa prompt is sent.'; }
      /* late fee */
      if(/\b(late fee|penalt\w*|fine|interest|charged|surcharge)\b/.test(q)) return 'I cannot see any late fee on your account, only your rent and what you have paid. If the agency adds one it will show in your balance. '+dueLine(f)+(c.bal>0?'<br>Paying now keeps things simple.':'')+(c.bal>0?'<br><button class="tqa-act" onclick="rfTp.pay()">Pay now</button>':'');
      /* payment not showing / receipt / last payment */
      var last=null,li=-1; f.h.forEach(function(m,i){ if(!last&&Number(m.paid)>0){ last=m; li=i; } });
      if(/\b(not showing|not reflect\w*|not reflecting|did not reflect|didnt reflect|missing|not received|not updated|not seen|haven t seen|not yet)\b/.test(q)||/\b(did you|have you|was my)\b.*\b(receive|get|record|show|reflect)\w*\b/.test(q)||/\bi (already )?paid\b/.test(q)) return 'M-Pesa payments can take a few minutes to appear. Right now this month shows <b>'+KES(c.paid)+'</b> paid of '+KES(c.rent)+(last?', and your last recorded payment was <b>'+KES(last.paid)+'</b> for '+E(last.month)+(last.date?' ('+E(last.date)+')':''):'')+'.<br>If you paid and it is still missing, send me the M-Pesa code and the agency will confirm.<br><button class="tqa-act" onclick="rfTp.claim()">I already paid</button>';
      if(/\b(receipt|proof|statement)\b/.test(q)){ if(!last) return 'You have no recorded payments yet, so there is no receipt to print.'; return 'Here is the receipt for your latest payment, <b>'+KES(last.paid)+'</b> for '+E(last.month)+'.<br><button class="tqa-act" onclick="rfTp.receipt('+li+')">Print receipt</button><button class="tqa-act alt" onclick="rfTp.statement()">Full statement</button><button class="tqa-act alt" onclick="rfTp.go(\'pay\')">All payments</button>'; }
      if(/\b(last|latest|recent|previous)\b/.test(q)&&/\b(pay|paid|payment)\b/.test(q)&&!/\b(debt|owe)\b/.test(q)){ if(!last) return 'No payments are recorded yet.'; return 'Your last recorded payment was <b>'+KES(last.paid)+'</b> for '+E(last.month)+(last.date?', on '+E(last.date):'')+'.<br><button class="tqa-act alt" onclick="rfTp.go(\'pay\')">See all payments</button>'; }
      /* small talk */
      if(/\b(how are you|how r u|how are u|whats up|sup)\b/.test(q)) return 'I am doing well, '+E(first)+', thank you. '+(c.total>0?'You have <b>'+KES(c.total)+'</b> to pay in total. Want to sort it now?':'You are all paid up, which is great.');
      if(/\b(who are you|what are you|your name)\b/.test(q)) return 'I am your Rent Assistant. I can see your own unit only: your balance, payments, deposit and who to contact. I can also take a message to your caretaker or the agency.';
      if(/\b(good ?night|bye|goodbye|see you|later|kwaheri)\b/.test(q)) return 'Goodnight, '+E(first)+'. Take care.';
      if(/\b(good morning|good afternoon|good evening)\b/.test(q)&&q.split(' ').length<=3) return 'Hello '+E(first)+'. '+(c.total>0?'You have <b>'+KES(c.total)+'</b> left to pay in total.':'You are all paid up.')+' How can I help?';
      return null;
    }
    function reply(raw){
      var q=norm(raw), f=F(), p=f.p, c=f.c, first=String(p.name||'').split(' ')[0], ag=p.agency||{};
//#if portal
      try{ if(!pend&&window.tqaPlus){ var px=tqaPlus(raw,f,KES,E,payBtn,offerMsg); if(px) return px; } }catch(e){ console.warn('tqa plus',e); }
//#endif
      if(/\b(when|what)\b.*\b(last|latest)\b.*\b(pay|paid|payment)\b/.test(q)) raw='my last payment';
    try{ var sx=smart(raw,q,f); if(sx) return sx; }catch(e){ console.warn('tqa smart',e); }
      if(has(q,['who hasn','other tenants','everyone','collected','earnings','portfolio','landlords income','all tenants','other units','expenses']))
        return 'I can only share details about your own unit. For anything else, please ask your agent'+(ag.phone?' on '+E(ag.phone):'')+'.';
      if(q.split(' ').length<=3&&has(q,['hi','hello','hey','habari','mambo','niaje','morning','afternoon','evening']))
        return 'Hello '+E(first)+'. '+(c.bal>0?'You still have <b>'+KES(c.bal)+'</b> left to pay for '+f.mLong+'.':'You are fully paid for '+f.mLong+'.')+' Ask me about your balance, due date, payments or how to pay.';
      if(has(q,['thanks','thank','asante','cheers'])) return 'You are welcome, '+E(first)+'. I am here whenever you need me.';
      if(has(q,['paybill','account number','how do i pay','how to pay','till','lipa'])&&has(q,['pay','paybill','account','till','lipa','how'])){
        return p.paybill?'Open M-Pesa, go to Lipa na M-Pesa, then Paybill.<div class="tqa-kv"><span>Paybill</span><b>'+E(p.paybill)+'</b><span>Account</span><b>'+E(p.acct)+'</b><span>Amount</span><b>'+(c.bal>0?KES(c.bal):KES(c.rent))+'</b></div>Then enter your PIN. Or I can send the prompt to your phone.<br><button class="tqa-act" onclick="rfTp.pay()">Pay with M-Pesa prompt</button>'
          :'Your account number is <b>'+E(p.acct)+'</b>. Your agent has not added the Paybill number yet.<br><button class="tqa-act" onclick="rfTp.pay()">Pay with M-Pesa prompt</button>';
      }
      if(has(q,['pay now','make payment','pay rent','send mpesa','mpesa prompt','stk'])&&!has(q,['how','when','much'])){ setTimeout(function(){ rfTp.pay(); },350); return 'Opening the M-Pesa payment for you.'; }
      if(has(q,['paid','payed'])&&!has(q,['owe','left','remaining','balance','debt','should','still','unpaid','last','history'])){
        return 'For '+f.mLong+' you have paid <b>'+KES(c.paid)+'</b> of '+KES(c.rent)+' ('+c.pct+'%). So far in '+f.yr+' you have paid <b>'+KES(f.yearPaid)+'</b>.'+(c.bal>0?' Balance: <b>'+KES(c.bal)+'</b>.':'');
      }
      if(has(q,['history','last payment','recent','previous','statement','receipts','receipt','payments'])||(has(q,['last'])&&has(q,['pay','payment','paid']))){
        var r=f.h.filter(function(m){ return Number(m.paid)>0; }).slice(0,3); if(!r.length) return 'There are no payments on record yet.';
        return 'Your latest payments:<div class="tqa-kv">'+r.map(function(m){ return '<span>'+E(m.month)+(m.date?' · '+E(m.date):'')+'</span><b>'+KES(m.paid)+'</b>'; }).join('')+'</div><button class="tqa-act alt" onclick="rfTp.go(\'pay\')">See all payments</button>';
      }
      if(has(q,['chart','graph','trend','show me','visual','plot','diagram'])){ if(!f.h.length) return 'There is no payment history to chart yet.'; setTimeout(chart,350); return 'Here is your rent, month by month.'; }
      if(has(q,['due','deadline','when','date','late'])&&!has(q,['owe','balance','debt','how much'])) return dueLine(f)+(c.bal>0?' Remaining to pay: <b>'+KES(c.bal)+'</b>.':'');
      if(has(q,['owe','debt','balance','remaining','left','arrears','outstanding','deficit','short','unpaid','pending','should','must','how much','still','cleared','clear'])){
        if(c.bal<=0) return 'You are fully paid for '+f.mLong+'. Rent '+KES(c.rent)+', paid '+KES(c.paid)+'. '+dueLine(f)+priorLine(f);
        return 'You still need to pay <b>'+KES(c.bal)+'</b> for '+f.mLong+'.<div class="tqa-kv"><span>Rent</span><b>'+KES(c.rent)+'</b><span>Paid so far</span><b>'+KES(c.paid)+'</b><span>Remaining</span><b>'+KES(c.bal)+'</b></div>'+dueLine(f)+priorLine(f)+payBtn(f);
      }
      if(has(q,['landlord','caretaker','agent','agency','contact','call','manager','phone','number'])&&!has(q,['paybill','account'])){
        var o=[]; if(p.landlord) o.push('<span>Landlord</span><b>'+E(p.landlord)+'</b>'); if(p.caretaker) o.push('<span>Caretaker</span><b>'+E(p.caretaker)+(p.caretakerPhone?' · '+E(p.caretakerPhone):'')+'</b>'); if(ag.name) o.push('<span>Agency</span><b>'+E(ag.name)+(ag.phone?' · '+E(ag.phone):'')+'</b>');
        return o.length?'Who looks after your home:<div class="tqa-kv">'+o.join('')+'</div>'+(ag.phone?'<a class="tqa-act" style="text-decoration:none" href="tel:'+E(tel(ag.phone))+'">Call agency</a>':''):'No contacts have been added yet.';
      }
      if(has(q,['record','reliable','punctual','on time','streak','score','behaviour'])){ var rl=reliability(p); return rl?'You paid in full in <b>'+rl.ok+' of your last '+rl.n+' months</b> ('+rl.pct+'%).<br><button class="tqa-act" onclick="TQA.chart()">Show chart</button>':'There is not enough history yet.'; }
      if(has(q,['repair','broken','leak','leaking','complain','report','maintenance','fix','problem','issue','noise','plumbing','electric'])) return 'Sorry about that. You can send it straight to your agent or caretaker.<br><button class="tqa-act" onclick="rfTp.go(\'req\')">Open Messages</button>';
      if(has(q,['rent','monthly','amount','cost','price'])) return 'Your monthly rent is <b>'+KES(c.rent)+'</b>, due on the '+ord(c.due)+'. '+(c.bal>0?'Remaining this month: <b>'+KES(c.bal)+'</b>.':'You are paid up this month.');
      if(has(q,['help','what can you','options','menu'])) return 'I can tell you what you owe, what is left to pay, when rent is due, your recent payments, how to pay by Paybill, and who to contact. I only see your own unit.';
      return 'I did not catch that, '+E(first)+'. Try “How much do I owe?”, “When is rent due?” or “How do I pay?”.';
    }
    function yearViz(rows){ var ord=rows.slice().reverse(), nn=function(v){ return Math.round(v).toLocaleString('en-US'); };
      var bars=ord.map(function(m){ var d=+m.due||0, g=+m.paid||0, v=d?Math.min(100,g*100/d):0, col=d>0&&g>=d?'#5ED3A8':g>0?'#F0B45A':'#FF7A6B'; return '<div class="yv-c"><div class="yv-b"><i style="height:'+Math.max(4,Math.round(v))+'%;background:'+col+'"></i></div><span>'+E(String(m.month).slice(0,1))+'</span></div>'; }).join('');
      var trs=ord.map(function(m){ var d=+m.due||0, g=+m.paid||0, df=g-d; return '<tr><td>'+E(String(m.month).slice(0,3))+'</td><td>'+nn(g)+'</td><td>'+nn(d)+'</td><td class="'+(df<0?'bad':'ok')+'">'+(df<0?'−'+nn(-df):df>0?'+'+nn(df):'✓')+'</td></tr>'; }).join('');
      return '<div class="yv"><div class="yv-bars">'+bars+'</div><div class="yv-k"><span><i style="background:#5ED3A8"></i>Paid</span><span><i style="background:#F0B45A"></i>Part</span><span><i style="background:#FF7A6B"></i>Unpaid</span></div><table class="yv-t"><thead><tr><th>Month</th><th>Paid</th><th>Rent</th><th>Diff</th></tr></thead><tbody>'+trs+'</tbody></table></div>'; }
    function chart(yr){
      if(!window.rfs||!P) return; var f=F(), c=f.c, src=yr?f.h.filter(function(m){ return +String(m.month).slice(-4)===+yr; }):f.h.slice(0,12), hh=src.slice().reverse(); if(!hh.length) return;
      var rows=hh.map(function(m){ var d=Number(m.due)||0, v=d?Math.min(100,(Number(m.paid)||0)*100/d):0, k=chipFor(m)[0]; return {l:String(m.month).slice(0,3),p:v,c:k==='Paid'?'#5ED3A8':k==='Part paid'?'#F0B45A':'#FF7A6B'}; });
      var full=rows.filter(function(r){ return r.p>=100; }).length;
      rfs.reset(yr?'Your rent in '+yr:'Your rent, month by month','You paid in full in '+full+' of '+(yr?'':'the last ')+rows.length+' months'+(yr?' of '+yr:'')+'. '+(c.bal>0?'This month you still owe '+KES(c.bal)+'.':'You are paid up this month.'));
      window.__rfsYear=yr||null; rfs.months(rows); window.__rfsYear=null;
      var n=function(v){ return Math.round(v).toLocaleString('en-US'); }, due=0, got=0;
      var trs=src.map(function(m){ var d=Number(m.due)||0, g=Number(m.paid)||0, diff=g-d; due+=d; got+=g;
        return '<tr><td>'+E(m.month)+'</td><td class="dt">'+(m.date&&g>0?E(m.date):'\u2013')+'</td><td>'+n(g)+'</td><td>'+n(d)+'</td><td class="'+(diff<0?'bad':diff>0?'more':'ok')+'">'+(diff<0?'\u2212'+n(-diff):diff>0?'+'+n(diff):'\u2713')+'</td></tr>'; }).join('');
      var net=got-due, el=document.createElement('div'); el.className='tqc';
      el.innerHTML='<table class="tqc-tb"><thead><tr><th>Month</th><th>Date paid</th><th>Paid</th><th>Rent</th><th>Difference</th></tr></thead><tbody>'+trs+'</tbody><tfoot><tr><td>Total</td><td></td><td>'+n(got)+'</td><td>'+n(due)+'</td><td class="'+(net<0?'bad':net>0?'more':'ok')+'">'+(net<0?'\u2212'+n(-net):net>0?'+'+n(net):'\u2713')+'</td></tr></tfoot></table><div class="tqc-n">Amounts in KSh. A minus means you paid less than the rent, a plus means you paid more.</div>';
      $q('#rfs-c').appendChild(el);
      var act=document.querySelector('#rfs-act'); if(act){ var ab=function(t,fn){ var b=document.createElement('button'); b.textContent=t; b.onclick=fn; act.appendChild(b); };
        if(c.bal>0) ab('Pay '+KES(c.bal),function(){ rfs.close(); rfTp.pay(); }); ab('All payments',function(){ rfs.close(); rfTp.go('pay'); }); }
    }
    function $q(s){ return document.querySelector(s); }
    function msg(html,who,plain){ var m=document.createElement('div'); m.className='ai-m '+who; if(plain) m.textContent=html; else m.innerHTML=html; $q('#tqa-msgs').appendChild(m); $q('#tqa-msgs').scrollTop=1e6; return m; }
    function say(html){ if(!voiceOn||!window.speechSynthesis) return; try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(String(html).replace(/<[^>]+>/g,' ').replace(/KSh/g,'Kenya shillings ')); u.rate=1; speechSynthesis.speak(u); }catch(e){} }
    function send(t){ t=String(t||'').trim(); if(!t||!P) return; $q('#tqa-in').value=''; msg(t,'me',true);
      var d=msg('<span class="tqa-dots"><i></i><i></i><i></i></span>','bot'); setTimeout(function(){ var r; try{ r=reply(t); }catch(e){ console.warn(e); r='Something went wrong. Please try again.'; } d.innerHTML=r; $q('#tqa-msgs').scrollTop=1e6; say(r); },420); }
    function reset(){ var m=$q('#tqa-msgs'); if(m) m.innerHTML=''; var f=F(), c=f.c, first=String(f.p.name||'').split(' ')[0];
      msg('Hi '+E(first)+'. '+(c.bal>0?'You have <b>'+KES(c.bal)+'</b> left to pay for '+f.mLong+'. '+dueLine(f)+priorLine(f)+payBtn(f):'You are fully paid for '+f.mLong+'. '+dueLine(f))+'<br>Ask me anything about your rent.','bot'); lastAcct=P.acct; }
    function toggle(force){ if(!built||!P) return; var pn=$q('#tqa-panel'), fb=$q('#tqa-fab'); isOpen=force===undefined?!pn.classList.contains('on'):force;
      pn.classList.toggle('on',isOpen); fb.classList.toggle('open',isOpen); if(isOpen){ if(lastAcct!==P.acct) reset(); setTimeout(function(){ $q('#tqa-in').focus(); },200); } else if(window.speechSynthesis) speechSynthesis.cancel(); }
    function build(){ if(built) return; built=true; var w=document.createElement('div');
      w.innerHTML='<button id="tqa-fab" type="button" aria-label="Open rent assistant"><span class="ai-orb"></span></button><section id="tqa-panel" aria-label="Rent assistant"><header><span class="ai-orb sm"></span><div class="t"><b>Rent Assistant</b><small>Only your own unit</small></div>'
        +'<button class="ai-ib" id="tqa-mute" type="button" title="Read answers aloud" style="opacity:.5"><svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13"/></svg></button><button class="ai-ib" id="tqa-x" type="button" aria-label="Close">✕</button></header>'
        +'<div id="tqa-msgs"></div><div id="tqa-chips"></div><div id="tqa-bar">'+(SR?'<button class="ai-ib" id="tqa-mic" type="button" title="Speak"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>':'')
        +'<input id="tqa-in" type="text" placeholder="Ask about your rent" autocomplete="off"><button class="ai-ib" id="tqa-send" type="button" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></section>';
      while(w.firstChild) document.body.appendChild(w.firstChild);
//#if app
      ['How much do I owe?','How much is left to pay?','When is rent due?','How do I pay?','My payments','Show chart'].forEach(function(t){ var b=document.createElement('button'); b.type='button'; b.textContent=t; b.onclick=function(){ send(t); }; $q('#tqa-chips').appendChild(b); });
//#else
      ['How much do I owe?','When is rent due?','How do I pay?','There is a water leak','I can’t pay on time','Nadaiwa pesa ngapi?','My payments','Show chart'].forEach(function(t){ var b=document.createElement('button'); b.type='button'; b.textContent=t; b.onclick=function(){ send(t); }; $q('#tqa-chips').appendChild(b); });
//#endif
      $q('#tqa-fab').onclick=function(){ toggle(); }; $q('#tqa-x').onclick=function(){ toggle(false); };
      $q('#tqa-send').onclick=function(){ send($q('#tqa-in').value); }; $q('#tqa-in').onkeydown=function(e){ if(e.key==='Enter') send(this.value); };
      $q('#tqa-mute').onclick=function(){ voiceOn=!voiceOn; this.style.opacity=voiceOn?1:.5; if(!voiceOn&&window.speechSynthesis) speechSynthesis.cancel(); };
      if(SR) $q('#tqa-mic').onclick=function(){ var b=this; if(rec){ rec.stop(); return; } try{ rec=new SR(); rec.lang='en-KE'; rec.interimResults=false; b.classList.add('rec');
        rec.onresult=function(e){ var t=e.results[0][0].transcript; voiceOn=true; $q('#tqa-mute').style.opacity=1; send(t); }; rec.onend=function(){ rec=null; b.classList.remove('rec'); }; rec.onerror=function(){ rec=null; b.classList.remove('rec'); }; rec.start(); }catch(x){ rec=null; b.classList.remove('rec'); } };
      document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&isOpen) toggle(false); });
    }
    /* the full-screen chart's own "ask another question" box must reach the tenant assistant, never the agent's */
    function askFromChart(){ var i=$q('#rfs-q'), t=i&&(i.value||'').trim(); if(!t) return; i.value=''; if(innerWidth<900&&window.rfs) rfs.close(); if(!isOpen) toggle(true); send(t); }
    var isT=function(){ return document.body.classList.contains('role-tenant'); };
    document.addEventListener('click',function(e){ if(!isT()||!e.target||!e.target.closest) return;
      if(e.target.closest('#rfs-go')){ e.stopPropagation(); e.preventDefault(); askFromChart(); return; }
      if(e.target.closest('#tqa-fab')&&$q('#rfs.on')&&innerWidth<900&&window.rfs) rfs.close(); },true);
    document.addEventListener('keydown',function(e){ if(e.key==='Enter'&&isT()&&e.target&&e.target.id==='rfs-q'){ e.stopPropagation(); e.preventDefault(); askFromChart(); } },true);
    /* signing out must take the tenant assistant away with it, so it never floats over the login screen */
    var _so=window.signOut; if(_so) window.signOut=function(){ try{ toggle(false); }catch(e){} lastAcct=null; document.body.classList.remove('role-tenant'); try{ if(window.rfs) rfs.close(); }catch(e){} return _so.apply(this,arguments); };
    function confirmMsg(to){ if(!pend||pend.type!=='msg') return 'There is nothing to send.'; var o=pend; pend=null; var dest=to||o.to||'agency';
      var r='Sending…'; rfTp.quickMsg(dest,o.cat,o.tx).then(function(ok){ msg(ok?'Sent to '+(dest==='caretaker'?'your caretaker':'the agency')+'. They will see it straight away.':'Saved. It will reach '+(dest==='caretaker'?'your caretaker':'the agency')+' when you are online.','bot'); }); return r; }
    function cancel(){ pend=null; msg('Okay, I did not send it.','bot'); }
    function confirmUI(to){ var r=confirmMsg(to); msg(r,'bot'); }
    return {build:build,toggle:toggle,send:send,reply:reply,chart:chart,confirmMsg:confirmUI,cancel:cancel,_c:confirmMsg};
  })();
})();
