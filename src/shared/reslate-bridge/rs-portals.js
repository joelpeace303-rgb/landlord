//#if app
/* Reslate look for the caretaker portal and the tenant portal. Reads and saves the same data as the rest of RentFlow. */
//#else
/* RentFlow look for the caretaker portal and the tenant portal. Reads and saves the same data as the rest of RentFlow. */
//#endif
(function(){
  'use strict';
  var root=null, M=null, joinOn=false;
  var esc=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ return 'Ksh '+Math.round(+n||0).toLocaleString('en-KE'); };
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var now=function(){ try{ return typeof NOW==='function'?NOW():new Date(); }catch(e){ return new Date(); } };
  var monthLabel=function(){ var d=now(); return MON[d.getMonth()]+' '+d.getFullYear(); };
  var dayLabel=function(){ var d=now(); return MON[d.getMonth()]+' '+d.getDate(); };
  var ord=function(n){ n=+n||0; return n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th'); };
  var Ls=function(){ try{ return DATA.landlords||[]; }catch(e){ return []; } };
  var sess=function(){ try{ return session; }catch(e){ return null; } };
  var first=function(s){ return String(s||'').trim().split(/\s+/)[0]||''; };
  var IC={
    home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',wrench:'<path d="M14.7 6.3a4 4 0 005 5L21 17a2.1 2.1 0 01-3 3l-5.7-5.7a4 4 0 01-5-5l3 3 2-2z"/>',
    bell:'<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5a6.5 6.5 0 013.5 5.5"/>',
    link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',chev:'<path d="M9 6l6 6-6 6"/>',back:'<path d="M15 6l-6 6 6 6"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',out:'<path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4M20 12H9"/>',plus:'<path d="M12 5v14M5 12h14"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14 3h-4l-.6 2.6a7 7 0 00-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 005 12a7 7 0 00.1 1.2l-2 1.5 2 3.4 2.3-.9a7 7 0 002 1.2L10 21h4l.6-2.6a7 7 0 002-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
    wallet:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',camera:'<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.8.6-1.500 1-1.500 2M12 17h.01"/>'
  };
  var ic=function(n){ return '<svg class="ic" viewBox="0 0 24 24">'+(IC[n]||'')+'</svg>'; };

  /* ---------- data helpers ---------- */
  function persist(){
    try{ rfSaveData(); }catch(e){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e2){ return false; } }
    try{ if(window.rfSyncSoon) rfSyncSoon(); }catch(e){}
    return true;
  }
  var bal=function(t){ return Math.max(0,(+t.rent||0)-(+t.paid||0)); };
  var stat=function(t){ var b=bal(t); return b===0?{k:'paid',l:'Paid'}:(+t.paid>0?{k:'part',l:'Partial'}:{k:'due',l:'Unpaid'}); };
  var plotName=function(L,id){ var p=(L.plots||[]).filter(function(x){ return x.id===id; })[0]; return p?p.name:''; };
  var inMonth=function(iso){ if(!iso) return true; var d=new Date(iso), n=now(); return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear(); };
  var tid=function(L,t){ return L.id+'|'+(t.acct||t.unit); };
  function findTenant(key){ var r=null; Ls().forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(tid(L,t)===key) r={L:L,t:t}; }); }); return r; }
  function myL(){ var s=sess()||{}; return Ls().filter(function(l){ return l.id===s.landlordId; })[0]||Ls()[0]; }
  function pinFor(t){ if(!t.pin){ var a=new Uint32Array(1); (window.crypto||{getRandomValues:function(x){ x[0]=Math.random()*4e9; }}).getRandomValues(a); t.pin=String(1000+(a[0]%9000)); } return t.pin; }
  function ensurePins(L){ var ch=false; (L.tenants||[]).forEach(function(t){ if(!t.pin){ pinFor(t); ch=true; } }); if(ch) persist(); }
  function tenantsOf(L,plot){ return (L.tenants||[]).filter(function(t){ return plot==='all'||t.plot===plot; }); }
  function wa(phone,text){ var d=String(phone||'').replace(/\D/g,''); if(d.length===10&&d[0]==='0') d='254'+d.slice(1); else if(d.length===9) d='254'+d; return 'https://wa.me/'+d+'?text='+encodeURIComponent(text); }
  var digits=function(s){ return String(s||'').replace(/\D/g,''); };
  function applyPay(t,amt,ref){
    t.paid=(+t.paid||0)+amt; t.status=t.paid>=(+t.rent||0)?'paid':'partial';
    var lab=monthLabel(), h=(t.history=t.history||[]), r=h[0];
    if(r&&r.month===lab){ r.paid=t.paid; r.status=t.status; r.date=dayLabel(); if(ref) r.ref=ref; }
    else h.unshift({month:lab,due:+t.rent||0,paid:t.paid,status:t.status,date:dayLabel(),ref:ref||''});
  }
  function toast(msg){ var d=document.createElement('div'); d.className='rs-toast'; d.textContent=msg; root.appendChild(d); setTimeout(function(){ d.remove(); },2400); }
  function sheet(html){ closeSheet(); var o=document.createElement('div'); o.className='rs-ov'; o.id='rs-ov'; o.innerHTML='<div class="rs-sh">'+html+'</div>'; o.addEventListener('mousedown',function(e){ if(e.target===o) closeSheet(); }); root.appendChild(o); return o; }
  function closeSheet(){ var o=document.getElementById('rs-ov'); if(o) o.remove(); }
  function copy(text,msg){
    var done=function(){ toast(msg||'Copied'); };
    var fb=function(){ var i=document.createElement('input'); i.value=text; root.appendChild(i); i.select(); try{ document.execCommand('copy'); }catch(e){} i.remove(); done(); };
    if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(text).then(done,fb); else fb();
  }
  function shrink(file,cb){
    var r=new FileReader(); r.onerror=function(){ cb(null); };
    r.onload=function(){ var im=new Image(); im.onerror=function(){ cb(null); }; im.onload=function(){ var s=Math.min(1,1000/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s); c.getContext('2d').drawImage(im,0,0,c.width,c.height); cb(c.toDataURL('image/jpeg',.7)); }; im.src=r.result; };
    r.readAsDataURL(file);
  }
  function policy(){ try{ return (SET.agency&&SET.agency.evidence)||'optional'; }catch(e){ return 'optional'; } }
//#if app
  function base(){ return location.href.split('#')[0].split('?')[0]; }
//#else
  function base(){ return parent.location.href.split('#')[0].split('?')[0]; }
//#endif
  function joinLink(L,p){ return base()+'#join-'+L.id+(p?'-'+p.id:''); }

  /* ---------- mount / unmount ---------- */
  function ensureRoot(){
    if(root) return;
    root=document.createElement('div'); root.id='rs-root'; document.body.appendChild(root);
    root.addEventListener('click',onClick); root.addEventListener('input',onInput); root.addEventListener('change',onChange);
  }
  function show(){ ensureRoot(); root.classList.add('on'); document.body.classList.add('rs-on'); }
  function unmount(){ if(!root) return; root.classList.remove('on'); root.innerHTML=''; document.body.classList.remove('rs-on'); M=null; }
  function render(){ if(!M) return; mountFrame(); M.keep=false; }

  function mountCaretaker(){
    var L=myL(); if(!L) return; ensurePins(L);
    var lim=false; try{ lim=!!(window.rfCtLimited&&rfCtLimited()); }catch(e){}
    if(M&&M.kind==='caretaker'&&root.classList.contains('on')) return;
    M={kind:'caretaker',lid:L.id,tab:lim?'access':'overview',plot:'all',q:'',limited:lim,cat:'',photo:null};
    show(); render();
  }
  function mountTenantFlow(lid,pid){
    joinOn=true; var saved=null; try{ saved=JSON.parse(sessionStorage.getItem('rs_tenant')||'null'); }catch(e){}
    var f=saved&&findTenant(saved.key);
    M={kind:'tenant',step:'plots',lid:lid||null,plot:pid||null,q:'',tab:'home',key:null,fromLink:!!lid};
    if(f){ M.step='portal'; M.key=saved.key; }
    else if(pid){ var Lx=Ls().filter(function(l){ return l.id===lid; })[0]; if(Lx&&(Lx.plots||[]).some(function(p){ return p.id===pid; })) M.step='units'; else M.plot=null; }
    show(); render();
  }
  /* the agent, landlord or caretaker opening a tenant's own portal (same screens the tenant sees, with that tenant's real details) */
  window.rsPreviewTenant=function(lid,acct){
    var L=Ls().filter(function(l){ return l.id===lid; })[0]; if(!L) return false;
    var t=(L.tenants||[]).filter(function(x){ return String(x.acct)===String(acct); })[0]; if(!t) return false;
    ensurePins(L); M={kind:'tenant',step:'portal',lid:null,plot:null,q:'',tab:'home',key:tid(L,t),preview:true}; show(); render();
    var bk=document.createElement('button'); bk.type='button'; bk.id='rsPvBack'; bk.textContent=((sess()||{}).role==='agent')?'Back to agency':'Close preview';
    bk.style.cssText='position:absolute;top:10px;right:14px;z-index:9;padding:9px 16px;border:0;border-radius:999px;background:#2f7a66;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    bk.onclick=function(){ unmount(); }; root.appendChild(bk); return true;
  };
  function mountTenantPortal(key,fromSession){ M={kind:'tenant',step:'portal',lid:null,plot:null,q:'',tab:'home',key:key,fromSession:!!fromSession}; show(); render(); }

  function sync(){
    var s=sess(); if(joinOn) return;
    if(s&&s.role==='caretaker') { mountCaretaker(); return; }
    if(s&&s.role==='tenant'&&s.demoAcct){ var key=null; Ls().forEach(function(L){ (L.tenants||[]).forEach(function(t){ if(t.acct===s.demoAcct) key=tid(L,t); }); }); if(key){ if(!(M&&M.kind==='tenant'&&M.key===key&&root.classList.contains('on'))) mountTenantPortal(key,true); return; } }
    if(M) unmount();
  }
  function hashJoin(){
    var m=/^#join(?:-(.+))?$/.exec(location.hash); if(!m) return false;
    var rest=m[1]||'', lid=null, pid=null;
    Ls().forEach(function(L){ if(rest===L.id) lid=L.id; else if(rest.indexOf(L.id+'-')===0){ lid=L.id; pid=rest.slice(L.id.length+1); } });
    mountTenantFlow(lid,pid); return true;
  }
  function leaveTenant(){
    if(M&&M.preview){ unmount(); return; }
    joinOn=false; try{ sessionStorage.removeItem('rs_tenant'); }catch(e){}
    if(/^#join/.test(location.hash)){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
    unmount();
    var s=sess(); if(s&&s.role==='tenant'){ try{ signOut(); }catch(e){} } else sync();
  }

  /* ---------- shell ---------- */
  var CT_TABS=[['access','Tenant access','link'],['overview','Overview','grid'],['units','Plots & Units','home'],['expenses','Expenses','receipt'],['tickets','Maintenance','wrench'],['notices','Notices','bell'],['helpers','Helpers','users']];
  function greet(){ var h=now().getHours(); return h<12?'Good morning':h<17?'Good afternoon':'Good evening'; }
  function overdue(t){ return bal(t)>0&&now().getDate()>(+t.due||5); }
  function openCount(L){ var n=0; (L.tenants||[]).forEach(function(t){ (t.tickets||[]).forEach(function(k){ if(k.status!=='Resolved') n++; }); }); return n; }
  function claimCount(L){ var n=0; (L.tenants||[]).forEach(function(t){ (t.claims||[]).forEach(function(c){ if(c.status==='pending') n++; }); }); return n; }
  function remindText(L,t){ return 'Hello '+first(t.name)+', a friendly reminder that rent for unit '+t.unit+' ('+monthLabel()+') has a balance of '+K(bal(t))+'.'+(L.paybill?' Pay by M-Pesa paybill '+L.paybill+', account '+(t.acct||t.unit)+'.':'')+' Thank you.'; }
  function badgeFor(L,k){ var n=k==='tickets'?openCount(L):k==='overview'?claimCount(L):0; return n?'<span class="rs-nb">'+n+'</span>':''; }
//#if app
  /* ---------- Caretaker portal + tenant portal: original Reslate screens, wired to RentFlow data ---------- */
  var RS_B64='{{base64:reslate}}';
//#else
  /* ---------- Caretaker portal + tenant portal: original RentFlow screens, wired to RentFlow data ---------- */
  var RS_B64='{{base64:reslate-portal}}';
//#endif
  var RS_BADGE=['bg-blue-50 text-blue-700','bg-emerald-50 text-emerald-700','bg-amber-50 text-amber-700','bg-purple-50 text-purple-700'];
  var rsJs=function(o){ return JSON.stringify(o).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029'); };
  var safeId=function(s){ return String(s).replace(/[^A-Za-z0-9_-]/g,'_'); };
  var stMap=function(s){ return s==='In progress'?'In Progress':s; };
  var stBack=function(s){ return s==='In Progress'?'In progress':s; };
  var rid=function(p){ return p+Date.now()+Math.floor(Math.random()*1000); };
  var fdate=function(iso){ try{ return iso?new Date(iso).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'This month'; }catch(e){ return 'This month'; } };
  function rsHtml(){ var b=atob(RS_B64), u=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return new TextDecoder('utf-8').decode(u); }
  function frameKey(){ return [M.kind,M.lid,M.step,M.plot,M.key].join('|'); }

  function themeVars(){
    var cs=getComputedStyle(document.documentElement), g=function(n){ return cs.getPropertyValue(n).trim(); }, v={};
    ['--ink','--ink-soft','--ink-faint','--line','--bg','--panel','--panel-2','--teal','--teal-ink','--teal-dim','--amber','--amber-ink','--amber-dim','--red-ink'].forEach(function(n){ v[n]=g(n); });
    var ch=function(c,d){ var r=/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(c||''); if(r) return r[1]+' '+r[2]+' '+r[3]; var m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c||''); if(!m) return d; var x=m[1]; if(x.length===3) x=x.replace(/./g,'$&$&'); return parseInt(x.slice(0,2),16)+' '+parseInt(x.slice(2,4),16)+' '+parseInt(x.slice(4,6),16); };
    v['--t-teal']=ch(v['--teal'],'46 107 98'); v['--t-amber']=ch(v['--amber'],'181 131 74'); v['--t-bg']=ch(v['--bg'],'245 245 247'); v['--t-panel']=ch(v['--panel'],'255 255 255');
    var dk=document.documentElement.getAttribute('data-theme')==='dark';
    v['--ink-soft']=dk?'#A9A9AE':'#4F4F54'; v['--ink-faint']=dk?'#8E8E93':'#6B6B70';
    return {vars:v,mode:dk?'dark':'light',font:g('--font')};
  }
  try{ new MutationObserver(function(){ var f=document.getElementById('rs-frame'); if(f&&f.contentWindow){ f.style.colorScheme=(document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light'); f.contentWindow.postMessage({rsTheme:themeVars()},'*'); } }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']}); }catch(e){}
  function buildState(){
    var sc=M.kind==='caretaker'?[myL()]:(M.lid?Ls().filter(function(l){ return l.id===M.lid; }):Ls());
    sc=sc.filter(Boolean);
    var mine=sc[0]||null, umap={}, pmap={}, plots=[], tickets=[], notices=[], helpers=[], exps=[], staged={}, act=[], enter=null, ctL=mine;
    sc.forEach(function(L){
      ensurePins(L);
      (L.plots||[]).forEach(function(p){
        var units=[];
        tenantsOf(L,p.id).forEach(function(t,i){
          var uid=safeId(t.acct||t.unit)+'_'+i, key=tid(L,t); umap[p.id+'|'+uid]=key;
          if(M.key===key){ enter={plot:p.id,unit:uid}; ctL=L; }
          units.push({id:uid,name:'Unit '+t.unit,floor:p.county||'Rental unit',status:t.name?'Occupied':'Available',rent:+t.rent||0,water:0,serviceFee:0,phone:t.phone||'',pin:pinFor(t),dueDay:+t.due||0,hist:(t.history||[]).map(function(h){ return {m:h.month,due:+h.due||0,paid:+h.paid||0,st:h.status||'',date:h.date||''}; }),acct:t.acct||'',_dueSet:!!t.due,tenant:t.name||'Vacant',isPaid:bal(t)===0,_bal:bal(t),dep:+(t.deposit&&t.deposit.amount)||0,since:t.since||'',depOn:(t.deposit&&t.deposit.paidOn)||'',_due:ord(t.due||5),
            paymentHistory:(t.history||[]).filter(function(h){ return +h.paid>0; }).map(function(h){ return {title:h.month+' Rent',date:h.date||'',ref:h.ref||'—',amount:+h.paid}; })});
          (t.tickets||[]).forEach(function(k){ tickets.push({id:k.id,plotId:p.id,unitId:uid,unit:'Unit '+t.unit+' • '+p.name,category:String(k.title||'General').replace(/ issue$/,''),priority:k.priority||'Normal',desc:k.note||k.title||'',status:stMap(k.status||'Open'),caretakerNote:k.caretakerNote||''}); });
          var h0=(t.history||[])[0]; if(act.length<6&&h0&&h0.month===monthLabel()&&+h0.paid>0) act.push({type:'payment',plotId:p.id,title:'Payment • Unit '+t.unit+' ('+p.name+')',sub:t.name||'',amount:'+'+K(h0.paid),time:h0.date||''});
        });
        pmap[p.id]=L.id;
        plots.push({id:p.id,token:p.token||'',name:p.name,shortName:String(p.name).split(' ')[0],landlord:L.name,category:p.county||'Residential',badgeBg:RS_BADGE[plots.length%4],units:units});
      });
    });
    if(mine&&M.kind==='caretaker'){
      (mine.notices||[]).slice().reverse().forEach(function(n){ notices.push({id:n.id,title:n.title,plot:'All Estates',message:n.body||'',date:n.date||''}); });
      (mine.helpers||[]).slice().reverse().forEach(function(h){ helpers.push({id:h.id,name:h.name,category:h.trade||'General',phone:h.phone||'',area:'All Estates',note:h.note||''}); });
      var fp=plots[0]&&plots[0].id;
//#if app
      (mine.expenses||[]).concat(mine.pendingExp||[]).filter(function(e){ return inMonth(e.date); }).forEach(function(e){
//#else
      (mine.expenses||[]).concat(mine.pendingExp||[]).forEach(function(e){
//#endif
        var pid=e.plot&&pmap[e.plot]?e.plot:(fp||'all');
//#if app
        exps.push({id:e.id,date:fdate(e.date),plotId:pid,plot:plotName(mine,pid)||'All Estates',category:e.label||'Other',desc:e.note||e.label||'',amount:+e.amount||0});
        if(e.by==='caretaker') (staged[pid]=staged[pid]||[]).push({id:e.id,category:e.label||'Other',amount:+e.amount||0,note:e.note||''});
//#else
        if(inMonth(e.date)) exps.push({id:e.id,date:fdate(e.date),plotId:pid,plot:plotName(mine,pid)||'All Estates',category:e.label||'Other',desc:e.note||e.label||'',amount:+e.amount||0});
        if(e.by==='caretaker') (M.sent=M.sent||{})[e.id]=1;
        if(e.by==='caretaker') (staged[pid]=staged[pid]||[]).push({id:e.id,category:e.label||'Other',amount:+e.amount||0,note:e.note||'',date:e.date||''});
//#endif
      });
    }
    var s=sess()||{}, link=joinLink(ctL||mine||{id:''});
    var cfg={mode:M.kind,step:M.step,plot:M.plot,fromLink:!!M.fromLink,preview:!!(M.preview||(sess()||{}).__real==='landlord'),theme:themeVars(),logo:(function(){var e=document.querySelector('.lmk');return e?getComputedStyle(e).backgroundImage:'';})(),role:((sess()||{}).__real==='landlord'||M.preview)?'Caretaker view':'Caretaker',enter:enter,link:link,name:s.name||'Caretaker',est:plots.length,
      ct:(ctL&&ctL.caretakerName)||'Your caretaker',ctp:(ctL&&(ctL.caretakerPhone||ctL.phone))||'',rate:(ctL&&(+ctL.caretakerRate||+ctL._ctRate))||0,full:!(window.rfCtLimited&&rfCtLimited()),perm:(function(){ try{ return (M.kind==='caretaker'&&ctL&&window.rfCtPermsFor)?rfCtPermsFor(ctL):null; }catch(e){ return null; } })()};
    return {state:{plotsData:plots,maintenanceTickets:tickets,expensesData:exps,noticesData:notices,activityFeed:act,helperContacts:helpers,staged:staged,past:(window.rfPastList&&mine&&M.kind==='caretaker')?(function(){ try{ return rfPastList(mine); }catch(e){ return []; } })():[]},cfg:cfg,umap:umap,pmap:pmap};
  }
  function rsDoc(st){
    var h=rsHtml(), c=st.cfg;
    var inj='<script>window.__RS_STATE='+rsJs(st.state)+';window.__RS_CFG='+rsJs(c)+';(function(){var first=true,set=function(t){var r=document.documentElement;for(var k in t.vars)r.style.setProperty(k,t.vars[k]);r.style.setProperty("--font",t.font);r.setAttribute("data-theme",t.mode);r.style.colorScheme=t.mode;},ap=function(t){var r=document.documentElement,prev=r.getAttribute("data-theme"),fast=first||prev===t.mode||!document.startViewTransition||matchMedia("(prefers-reduced-motion: reduce)").matches||matchMedia("(max-width:900px), (pointer:coarse)").matches;first=false;if(fast){set(t);return;}r.classList.add("theme-vt");var done=function(){r.classList.remove("theme-vt");};try{document.startViewTransition(function(){set(t);}).finished.then(done,done);}catch(e){set(t);done();}};ap(window.__RS_CFG.theme);addEventListener("message",function(e){if(e.data&&e.data.rsTheme)ap(e.data.rsTheme);});})();<\/script>';
    h=h.replace('<head>',function(){ return '<head>'+inj; });
    /* testing: show the unit check (phone or 4-digit PIN, Demo Autofill, Skip) even when a landlord, caretaker or agent is signed in */
    h=h.split("staff = r === 'caretaker' || r === 'landlord' || r === 'agent';").join("staff = false;");
    /* the caretaker's 'Switch to Tenant View' button used to turn the PIN check off; keep it on so the unit check always appears */
    h=h.split("pinVerificationEnabled=false;goToStep('plots')").join("pinVerificationEnabled=true;goToStep('plots')");
    /* tenant portal: navy rent card, payment calendar, tidier Bills & History */
    try{ var pcs=document.getElementById('rf-pt-css'), pjs=document.getElementById('rf-pt-js'), bi=h.lastIndexOf('</body>');
      if(pcs&&pjs&&bi>-1) h=h.slice(0,bi)+'<style>'+pcs.textContent+'</style><scr'+'ipt>'+pjs.textContent+'</scr'+'ipt>'+h.slice(bi); }catch(e){}
//#if app
    /* tenant sidebar branding (LeaseStream logo, white text, footer card) also when the caretaker opens the tenant view */
//#else
    /* tenant sidebar branding (RentFlow logo, white text, footer card) also when the caretaker opens the tenant view */
//#endif
    h=h.split("if(C.mode==='tenant'){ (function(){ try{\n    var side=document.querySelector('#view-portal>aside');").join("if(C.mode==='tenant'||C.mode==='caretaker'){ (function(){ try{\n    var side=document.querySelector('#view-portal>aside');");
    h=h.replace('</head>','<style>#view-portal>aside .text-ink{color:#fff!important}#view-portal>aside .text-ink-subtle{color:rgba(226,232,246,.55)!important}</style></head>');
    var sub={'__RS_SHARE__':c.link,'__RS_NAME__':esc(c.name),'__RS_EST__':c.est+(c.est===1?' Estate':' Estates'),'__RS_CT__':esc(c.ct),'__RS_CTP__':esc(c.ctp||'Number not saved')};
    Object.keys(sub).forEach(function(k){ h=h.split(k).join(sub[k]); });
    return h;
  }
  function seedCaretakerDemo(L){
    if(!L||L.ctDemo) return; L.ctDemo=true;
    var n=now(), top=Math.max(1,n.getDate()), mk=function(d){ return new Date(n.getFullYear(),n.getMonth(),Math.min(top,d),9,0).toISOString(); };
    var ps=L.plots||[], pid=function(i){ return ps.length?ps[i%ps.length].id:''; }, who=(sess()||{}).name||'Caretaker';
    var E=[['Water',1850,'Borehole pump and tank refill',2],['Electricity',950,'Compound and staircase lights',3],['Garbage',600,'Weekly bin collection',5],['Security',1500,'Night guard and gate lock',6],['Cleaning',700,'Compound sweeping',8],['Plumbing',2400,'Main valve and tap repairs',10]];
    L.expenses=L.expenses||[]; E.forEach(function(x,i){ L.expenses.push({id:rid('ex')+i,label:x[0],amount:x[1],note:x[2],date:mk(x[3]),by:'caretaker',who:who,plot:pid(i)}); });
    L.notices=L.notices||[]; L.notices.push({id:rid('n')+'a',title:'Water maintenance',body:'Water will be off on Tuesday from 10 AM to 2 PM during tank cleaning.',date:dayLabel()},{id:rid('n')+'b',title:'Garbage collection',body:'Collection is every Wednesday and Saturday at 7:30 AM. Please place bins at the gate.',date:dayLabel()});
    L.helpers=L.helpers||[]; [['David Mwenda','Plumbers','+254 712 880 114','Main pipes, taps and pumps'],['Simon Kariuki','Electricians','+254 722 334 902','Breakers, lights and meters'],['Grace Wanjiru','Cleaning','+254 701 445 618','Compound and tank cleaning'],['Patrick Ochieng','Security','+254 733 519 240','Gate locks and night patrol'],['John Njoroge','General','+254 715 772 309','Painting, carpentry and hinges']].forEach(function(h,i){ L.helpers.push({id:rid('h')+i,name:h[0],trade:h[1],phone:h[2],note:h[3]}); });
    var T=(L.tenants||[]).filter(function(t){ return t.name; }), K=[['Plumbing issue','Kitchen sink tap dripping slowly.','In progress'],['Electrical issue','Balcony socket trips the main breaker.','Open'],['Security issue','Back door lock feels loose.','Resolved'],['Other issue','Corridor bulb is not working.','Open']];
    K.forEach(function(k,i){ var t=T[i*2%Math.max(1,T.length)]; if(!t) return; (t.tickets=t.tickets||[]).push({id:rid('k')+i,title:k[0],note:k[1],status:k[2],date:dayLabel(),priority:i===1?'High':'Normal'}); });
    persist();
  }
  window.rsOpenCaretakerPortal=function(){ var L=myL(); if(!L) return; ensurePins(L); M={kind:'caretaker',lid:L.id,tab:'overview',plot:'all',q:'',limited:false,cat:'',photo:null,preview:true}; show(); render(); };
  function mountFrame(){
    if(M&&M.kind==='caretaker') seedCaretakerDemo(myL());
    var k=frameKey(), cur=document.getElementById('rs-frame');
    if(cur&&M.fk===k) return;
    M.fk=k; root.innerHTML='';
    var st=buildState(); M.pv=!!st.cfg.preview; M.umap=st.umap; M.pmap=st.pmap; M.idmap={};
    var f=document.createElement('iframe'); f.id='rs-frame'; f.title='Portal';
    f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--bg)'; f.style.colorScheme=(document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light');
    f.setAttribute('allow','clipboard-write'); f.srcdoc=rsDoc(st); root.appendChild(f);
  }
  function applyState(s){
    if(!s||!M||!M.umap) return;
    var ch=false, cm=M.kind==='caretaker', umap=M.umap, L;
    (s.plotsData||[]).forEach(function(p){
      var LL=Ls().filter(function(l){ return l.id===M.pmap[p.id]; })[0]; if(!LL) return;
      (p.units||[]).forEach(function(u){
        var key=umap[p.id+'|'+u.id], R=key&&findTenant(key);
        if(!R){
          var nm=u.tenant&&u.tenant!=='Vacant'?u.tenant:''; if(!cm||!nm) return;
          var un=String(u.name).replace(/^Unit\s+/i,'');
          var nt={name:nm,unit:un,plot:p.id,acct:un.replace(/\s+/g,'')+'-'+Date.now().toString(36).slice(-3).toUpperCase(),rent:+u.rent||0,paid:0,status:'pending',due:5,phone:u.phone||'',pin:String(u.pin||''),history:[],tickets:[],claims:[]};
          (LL.tenants=LL.tenants||[]).push(nt); umap[p.id+'|'+u.id]=tid(LL,nt); ch=true; return;
        }
        var t=R.t;
        if(u.isPaid&&bal(t)>0){ var h=(u.paymentHistory||[])[0]; applyPay(t,bal(t),h&&h.ref&&h.ref!=='—'?h.ref:''); ch=true; }
        else if(!u.isPaid&&bal(t)===0&&(+t.rent||0)>0){ t.paid=0; t.status=overdue(t)?'overdue':'pending'; var h0=(t.history||[])[0]; if(h0&&h0.month===monthLabel()){ h0.paid=0; h0.status=t.status; } ch=true; }
      });
    });
    (s.maintenanceTickets||[]).forEach(function(k){
      var key=umap[k.plotId+'|'+k.unitId], R=key&&findTenant(key); if(!R) return;
      var arr=R.t.tickets=R.t.tickets||[], id=M.idmap[k.id]||k.id, ex=arr.filter(function(x){ return x.id===id; })[0];
      if(ex){ var ns=stBack(k.status); if(ex.status!==ns){ ex.status=ns; ch=true; } if((ex.caretakerNote||'')!==(k.caretakerNote||'')){ ex.caretakerNote=k.caretakerNote||''; ch=true; } }
      else { var nid=rid('k'); arr.push({id:nid,title:k.category+' issue',note:k.desc,status:'Open',date:dayLabel(),priority:k.priority}); M.idmap[k.id]=nid; ch=true; }
    });
    if(cm){ L=myL(); if(L){
      var seen={}, n0;
      (s.noticesData||[]).forEach(function(n){ var id=M.idmap[n.id]||n.id; seen[id]=1;
        if(!(L.notices||[]).some(function(x){ return x.id===id; })){ var nid=rid('n'); (L.notices=L.notices||[]).push({id:nid,title:n.title,body:n.message,date:dayLabel()}); M.idmap[n.id]=nid; seen[nid]=1; ch=true; } });
      n0=(L.notices||[]).length; L.notices=(L.notices||[]).filter(function(x){ return seen[x.id]; }); if(L.notices.length!==n0) ch=true;
      seen={};
      (s.helperContacts||[]).forEach(function(h){ var id=M.idmap[h.id]||h.id; seen[id]=1;
        if(!(L.helpers||[]).some(function(x){ return x.id===id; })){ var hid=rid('h'); (L.helpers=L.helpers||[]).push({id:hid,name:h.name,trade:h.category,phone:h.phone,note:h.note||''}); M.idmap[h.id]=hid; seen[hid]=1; ch=true; } });
      n0=(L.helpers||[]).length; L.helpers=(L.helpers||[]).filter(function(x){ return seen[x.id]; }); if(L.helpers.length!==n0) ch=true;
//#if app
      var keep={}, sg=s.staged||{};
//#else
      var keep={}, sg=s.staged||{}; M.sent=M.sent||{};
//#endif
      Object.keys(sg).forEach(function(pid){ (sg[pid]||[]).forEach(function(it){
        var id=M.idmap[it.id]||it.id; keep[id]=1;
        if(!(L.expenses||[]).concat(L.pendingExp||[]).some(function(x){ return x.id===id; })){
//#if app
          var e={id:rid('ex'),label:it.category,amount:+it.amount||0,date:new Date().toISOString(),note:it.note||'',by:'caretaker',who:(sess()||{}).name||'Caretaker',plot:pid};
          var dest=window.rfExpDest?rfExpDest(L,e):(L.expenses=L.expenses||[]); dest.push(e); M.idmap[it.id]=e.id; keep[e.id]=1; ch=true; } }); });
      ['expenses','pendingExp'].forEach(function(k){ var a=L[k]; if(!a) return; var n=a.length; L[k]=a.filter(function(e){ return !(e.by==='caretaker'&&inMonth(e.date))||keep[e.id]; }); if(L[k].length!==n) ch=true; });
//#else
          var e={id:rid('ex'),label:it.category,amount:+it.amount||0,date:it.date||new Date().toISOString(),note:it.note||'',by:'caretaker',who:(sess()||{}).name||'Caretaker',plot:pid};
          var dest=window.rfExpDest?rfExpDest(L,e):(L.expenses=L.expenses||[]); dest.push(e); M.idmap[it.id]=e.id; M.sent[e.id]=1; keep[e.id]=1; ch=true; } }); });
      ['expenses','pendingExp'].forEach(function(k){ var a=L[k]; if(!a) return; var n=a.length; L[k]=a.filter(function(e){ return e.by!=='caretaker'||!M.sent[e.id]||keep[e.id]; }); if(L[k].length!==n) ch=true; });
//#endif
    } }
    if(ch) persist();
  }
  addEventListener('message',function(e){
    var f=document.getElementById('rs-frame'), d=e.data; if(!f||e.source!==f.contentWindow||!M||!d||!d.rs) return;
    if(d.rs==='back'){ var ss=sess(); if(ss&&(M.pv||ss.__real==='landlord')){ ss.role='landlord'; delete ss.__real; try{ localStorage.setItem('rf_session',JSON.stringify(ss)); }catch(x){} M.preview=false; unmount(); try{ document.body.classList.remove('role-caretaker'); enterApp(); }catch(x){ location.reload(); } } else unmount(); }
    else if(d.rs==='theme'){ try{ toggleTheme(); }catch(x){} }
    else if(d.rs==='leave') leaveTenant();
    else if(d.rs==='out'){ try{ signOut(); }catch(x){ unmount(); } }
    else if(d.rs==='entered'&&M.kind==='tenant'){ var k=M.umap&&M.umap[d.plot+'|'+d.unit]; if(k){ M.step='portal'; M.key=k; M.fk=frameKey(); try{ sessionStorage.setItem('rs_tenant',JSON.stringify({key:k})); }catch(x){} } }
    else if(d.rs==='step'&&M.kind==='tenant'&&d.step==='plots'){ M.step='plots'; M.key=null; M.fk=frameKey(); try{ sessionStorage.removeItem('rs_tenant'); }catch(x){} }
    else if(d.rs==='state') applyState(d.s);
    else if(d.rs==='pay'){
      /* a tenant paid by M-Pesa in the portal: write it into the shared tenant record so the landlord, agent and caretaker all see it */
      var pk=M.umap&&M.umap[d.plot+'|'+d.unit], PR=pk&&findTenant(pk), pa=Math.round(+d.amount)||0;
      if(PR&&pa>0){
        var pt=PR.t; pt._pr=pt._pr||[];
        if(!d.ref||pt._pr.indexOf(d.ref)<0){
          if(d.ref) pt._pr.push(d.ref);
          applyPay(pt,pa,d.ref||'');
          persist();
          try{ if(window.rfNotify) rfNotify({kind:'payment',text:(pt.name||'Tenant')+' (unit '+pt.unit+') paid '+K(pa)+' by M-Pesa, code '+(d.ref||'')+'. '+(bal(pt)>0?'Still owing '+K(bal(pt))+'.':'Fully cleared.'),data:{acct:pt.acct,unit:pt.unit,amount:pa,code:d.ref||'',landlordId:PR.L.id}}); }catch(x){}
        }
      }
    }
  });

  function catBars(list){
    var m={}, tot=0; list.forEach(function(e){ if(e.status==='rejected') return; var k=e.label||'Other'; m[k]=(m[k]||0)+(+e.amount||0); tot+=(+e.amount||0); });
    var ks=Object.keys(m).sort(function(a,b){ return m[b]-m[a]; }).slice(0,4); if(!tot||ks.length<2) return '';
    return '<div style="margin:14px 0 4px">'+ks.map(function(k){ var pc=Math.round(m[k]/tot*100); return '<div style="margin-top:10px"><div class="rs-split" style="font-size:12.5px"><span>'+esc(k)+'</span><b>'+K(m[k])+' · '+pc+'%</b></div><div class="rs-bar" style="margin-top:6px;height:6px"><i style="width:'+pc+'%"></i></div></div>'; }).join('')+'</div>';
  }
  var CATS=['Water','Electricity','Garbage','Security','Cleaning','Plumbing','Other'];
  function ctExpenses(L){
    var ps=L.plots||[], pol=policy(), all=(L.expenses||[]).concat(L.pendingExp||[]).filter(function(e){ return inMonth(e.date); }).sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); });
    return '<div class="rs-grid rs-g2" style="align-items:start"><div class="rs-card"><h2 class="rs-h">New expense</h2><p class="rs-p">Pick what it was for, then enter the amount.</p>'
      +'<div class="rs-chips" style="flex-wrap:wrap;margin-top:12px">'+CATS.map(function(c){ return '<button class="rs-chip'+(M.cat===c?' on':'')+'" data-a="cat" data-v="'+c+'">'+c+'</button>'; }).join('')+'</div>'
      +'<div id="rs-otherwrap" style="display:'+(M.cat==='Other'?'':'none')+'"><label class="rs-lab">What was it for?</label><input class="rs-in" id="rs-other" placeholder="e.g. Gate repair"></div>'
      +'<label class="rs-lab">Amount (Ksh)</label><input class="rs-in" id="rs-amt" type="number" inputmode="numeric" min="1" placeholder="0">'
      +(ps.length>1?'<label class="rs-lab">Estate</label><select class="rs-in" id="rs-eplot"><option value="">Whole property</option>'+ps.map(function(p){ return '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>'; }).join('')+'</select>':'')
      +'<label class="rs-lab">Note (optional)</label><input class="rs-in" id="rs-note" placeholder="Short note">'
      +(pol!=='off'?'<label class="rs-lab">Receipt photo'+(pol==='required'?' (required)':' (optional)')+'</label>'+'<div id="rs-photo">'+photoBox()+'</div><input type="file" id="rs-file" accept="image/*" capture="environment" hidden>':'')
      +'<div class="rs-err" id="rs-err"></div><button class="rs-btn block" data-a="saveexp" style="margin-top:6px">Save expense</button></div>'
      +'<div class="rs-card"><div class="rs-split"><div><h2 class="rs-h">This month</h2><p class="rs-p">'+all.length+' recorded</p></div><div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums">'+K(all.filter(function(e){ return e.status!=='rejected'; }).reduce(function(a,e){ return a+(+e.amount||0); },0))+'</div></div>'+catBars(all)
      +(all.length?all.map(function(e){ var mine=e.by==='caretaker', w=e.status==='pending';
        return '<div class="rs-row"><div class="rs-dot rs-t2">'+ic('receipt')+'</div><div class="rs-grow"><div style="font-size:13.5px;font-weight:600">'+esc(e.label)+' · '+K(e.amount)+'</div><div class="rs-sub" style="font-size:12px">'+(e.date?new Date(e.date).toLocaleDateString('en-KE',{day:'numeric',month:'short'}):'')+(e.plot?' · '+esc(plotName(L,e.plot)):'')+(e.note?' · '+esc(e.note):'')+'</div></div>'
          +(w?'<span class="rs-badge wait">Waiting</span>':e.status==='rejected'?'<span class="rs-badge bad">Not approved</span>':'')+(mine?'<button class="rs-btn soft sm" data-a="delexp" data-v="'+esc(e.id)+'" aria-label="Remove">'+ic('x')+'</button>':'')+'</div>'; }).join(''):'<div class="rs-empty">No expenses recorded this month.</div>')+'</div></div>';
  }
  function ctTickets(L){
    var list=[]; tenantsOf(L,M.plot).forEach(function(t){ (t.tickets||[]).forEach(function(k){ list.push({t:t,k:k}); }); });
    list.sort(function(a,b){ return String(b.k.date).localeCompare(String(a.k.date)); });
    var NEXT={Open:'In progress','In progress':'Resolved',Resolved:'Open'};
    return plotChips(L)+(list.length?'<div class="rs-grid rs-g2">'+list.map(function(x){ var k=x.k, cl=k.status==='Resolved'?'ok':k.status==='In progress'?'info':'wait';
      return '<div class="rs-card"><div class="rs-split"><h3 class="rs-h">'+esc(k.title)+'</h3><span class="rs-badge '+cl+'">'+esc(k.status)+'</span></div><p class="rs-p">Unit '+esc(x.t.unit)+' · '+esc(x.t.name)+' · '+esc(k.date)+'</p>'+(k.note?'<p style="font-size:13.5px;margin:10px 0 0">'+esc(k.note)+'</p>':'')
        +'<div style="display:flex;gap:8px;margin-top:12px"><button class="rs-btn sm" data-a="tkt" data-v="'+esc(tid(L,x.t))+'" data-c="'+esc(k.id)+'">Mark '+NEXT[k.status].toLowerCase()+'</button>'+(x.t.phone?'<a class="rs-btn soft sm" href="tel:'+esc(x.t.phone)+'">Call tenant</a>':'')+'</div></div>'; }).join('')+'</div>':'<div class="rs-card rs-empty">No maintenance requests yet. Tenants send them from their portal.</div>');
  }
  function ctNotices(L){
    var n=(L.notices||[]).slice().reverse();
    return '<div class="rs-grid rs-g2" style="align-items:start"><div class="rs-card"><h2 class="rs-h">New notice</h2><p class="rs-p">Tenants see it on their home screen.</p><label class="rs-lab">Title</label><input class="rs-in" id="rs-nt" placeholder="e.g. Water maintenance on Tuesday"><label class="rs-lab">Message</label><textarea class="rs-in" id="rs-nb" rows="3" placeholder="Details"></textarea><div class="rs-err" id="rs-err"></div><button class="rs-btn block" data-a="addnotice" style="margin-top:6px">Publish notice</button></div>'
      +'<div class="rs-card"><h2 class="rs-h">Published</h2>'+(n.length?n.map(function(x){ return '<div class="rs-row"><div class="rs-dot rs-t2">'+ic('bell')+'</div><div class="rs-grow"><b style="font-size:13.5px">'+esc(x.title)+'</b><div class="rs-sub" style="font-size:12px">'+esc(x.body||'')+' · '+esc(x.date)+'</div></div><button class="rs-btn soft sm" data-a="delnotice" data-v="'+esc(x.id)+'" aria-label="Delete">'+ic('x')+'</button></div>'; }).join(''):'<div class="rs-empty">No notices yet.</div>')+'</div></div>';
  }
  function ctHelpers(L){
    var h=L.helpers||[];
    return '<div class="rs-grid rs-g2" style="align-items:start"><div class="rs-card"><h2 class="rs-h">Add a contact</h2><label class="rs-lab">Name</label><input class="rs-in" id="rs-hn" placeholder="e.g. John the plumber"><label class="rs-lab">Trade</label><input class="rs-in" id="rs-ht" placeholder="Plumber, electrician, cleaner…"><label class="rs-lab">Phone</label><input class="rs-in" id="rs-hp" type="tel" placeholder="07…"><div class="rs-err" id="rs-err"></div><button class="rs-btn block" data-a="addhelper" style="margin-top:6px">Save contact</button></div>'
      +'<div class="rs-card"><h2 class="rs-h">Trusted contacts</h2>'+(h.length?h.map(function(x){ return '<div class="rs-row"><div class="rs-dot rs-t0">'+ic('users')+'</div><div class="rs-grow"><b style="font-size:13.5px">'+esc(x.name)+'</b><div class="rs-sub" style="font-size:12px">'+esc(x.trade||'')+' · '+esc(x.phone)+'</div></div><a class="rs-btn soft sm" href="tel:'+esc(x.phone)+'">Call</a><button class="rs-btn soft sm" data-a="delhelper" data-v="'+esc(x.id)+'" aria-label="Remove">'+ic('x')+'</button></div>'; }).join(''):'<div class="rs-empty">No contacts yet.</div>')+'</div></div>';
  }

  /* ---------- tenant: step 1 plots, step 2 units, step 3 portal ---------- */
  function tenantView(){ mountFrame(); return ''; }
  function caretakerView(){ mountFrame(); return ''; }
  function pendingClaim(t){ return (t.claims||[]).filter(function(c){ return c.status==='pending'; }).reduce(function(a,c){ return a+(+c.amount||0); },0); }
  function tBody(L,t,tab){
    var b=bal(t), pc=pendingClaim(t), pct=(+t.rent?Math.min(100,Math.round((+t.paid||0)/(+t.rent)*100)):0);
    if(tab==='home'){
      var notes=(L.notices||[]).slice(-3).reverse();
      return '<div class="rs-card rs-hero"><div class="rs-split"><div><div class="rs-p" style="margin:0;font-weight:600">Current rent due</div><div style="font-size:34px;font-weight:700;letter-spacing:-.02em;margin-top:6px">'+K(b)+'</div></div><span class="rs-badge '+stat(t).k+'">'+stat(t).l+'</span></div>'
        +'<div class="rs-p" style="margin-top:6px">'+(b?'Due on the '+ord(t.due||5)+' of the month':'You are fully paid for '+monthLabel())+'</div><div class="rs-bar"><i style="width:'+pct+'%"></i></div><div class="rs-split rs-sub" style="font-size:12px;margin-top:6px"><span>Paid '+K(t.paid)+'</span><span>Rent '+K(t.rent)+'</span></div>'
        +(pc?'<div class="rs-badge wait" style="margin-top:12px">Waiting for your caretaker to confirm '+K(pc)+'</div>':'')
        +'<button class="rs-btn block" data-a="pay" style="margin-top:14px"'+(b?'':' disabled')+'>'+(b?'Pay rent now':'Rent paid')+'</button></div>'
        +'<div class="rs-grid rs-g2" style="grid-template-columns:repeat(2,1fr);margin-top:14px">'
        +'<button class="rs-tile" data-a="ttab" data-v="bills"><span class="rs-dot rs-t1">'+ic('wallet')+'</span>Rent breakdown</button>'
        +'<button class="rs-tile" data-a="ttab" data-v="support"><span class="rs-dot rs-t0">'+ic('wrench')+'</span>Request maintenance</button>'
        +'<button class="rs-tile" data-a="ttab" data-v="bills"><span class="rs-dot rs-t2">'+ic('receipt')+'</span>Payment history</button>'
        +'<button class="rs-tile" data-a="contact"><span class="rs-dot rs-t3">'+ic('phone')+'</span>Contact caretaker</button></div>'
        +'<div class="rs-card" style="margin-top:14px"><h2 class="rs-h">Recent notices</h2>'+(notes.length?notes.map(function(n){ return '<div class="rs-row"><div class="rs-dot rs-t2">'+ic('bell')+'</div><div class="rs-grow"><b style="font-size:13.5px">'+esc(n.title)+'</b><div class="rs-sub" style="font-size:12px">'+esc(n.body||'')+' · '+esc(n.date)+'</div></div></div>'; }).join(''):'<div class="rs-empty">No notices right now.</div>')+'</div>';
    }
    if(tab==='bills'){
      var h=t.history||[];
      return '<div class="rs-grid rs-g2" style="align-items:start"><div class="rs-card"><h2 class="rs-h">'+monthLabel()+'</h2><div style="margin-top:8px"><div class="rs-kv"><span>Monthly rent</span><b>'+K(t.rent)+'</b></div><div class="rs-kv"><span>Paid so far</span><b>'+K(t.paid)+'</b></div><div class="rs-kv"><span>Balance</span><b>'+K(b)+'</b></div><div class="rs-kv"><span>Due day</span><b>'+ord(t.due||5)+' of the month</b></div></div><button class="rs-btn block" data-a="pay" style="margin-top:14px"'+(b?'':' disabled')+'>'+(b?'Pay rent now':'Rent paid')+'</button></div>'
        +'<div class="rs-card"><h2 class="rs-h">Payment history</h2>'+(h.length?h.slice(0,12).map(function(x){ var st=x.status==='paid'?'paid':(+x.paid>0?'part':'due'); return '<div class="rs-row"><div class="rs-dot rs-t1">'+ic('receipt')+'</div><div class="rs-grow"><div style="font-size:13.5px;font-weight:600">'+esc(x.month)+'</div><div class="rs-sub" style="font-size:12px">'+esc(x.date||'')+(x.ref?' · '+esc(x.ref):'')+'</div></div><div style="text-align:right"><b style="font-size:13.5px">'+K(x.paid)+'</b><div><span class="rs-badge '+st+'">'+(st==='paid'?'Paid':st==='part'?'Partial':'Unpaid')+'</span></div></div></div>'; }).join(''):'<div class="rs-empty">No payments yet.</div>')+'</div></div>';
    }
    if(tab==='support'){
      var tk=(t.tickets||[]).slice().reverse(), cs=['Plumbing','Electrical','Security','Other'];
      return '<div class="rs-grid rs-g2" style="align-items:start"><div class="rs-card"><h2 class="rs-h">Report an issue</h2><p class="rs-p">Your caretaker sees it straight away.</p><div class="rs-chips" style="margin-top:12px">'+cs.map(function(c){ return '<button class="rs-chip'+(M.tcat===c?' on':'')+'" data-a="tcat" data-v="'+c+'">'+c+'</button>'; }).join('')+'</div>'
        +'<label class="rs-lab">What is wrong?</label><textarea class="rs-in" id="rs-tn" rows="3" placeholder="Describe the problem"></textarea><div class="rs-err" id="rs-err"></div><button class="rs-btn block" data-a="tsend" style="margin-top:6px">Send request</button>'
        +'<div style="display:flex;gap:8px;margin-top:12px"><button class="rs-btn soft block" data-a="contact">'+ic('phone')+'Contact caretaker</button></div></div>'
        +'<div class="rs-card"><h2 class="rs-h">Your requests</h2>'+(tk.length?tk.map(function(k){ var cl=k.status==='Resolved'?'ok':k.status==='In progress'?'info':'wait'; return '<div class="rs-row"><div class="rs-dot rs-t0">'+ic('wrench')+'</div><div class="rs-grow"><b style="font-size:13.5px">'+esc(k.title)+'</b><div class="rs-sub" style="font-size:12px">'+esc(k.note||'')+' · '+esc(k.date)+'</div></div><span class="rs-badge '+cl+'">'+esc(k.status)+'</span></div>'; }).join(''):'<div class="rs-empty">No requests yet.</div>')+'</div></div>';
    }
    return '<div class="rs-card"><h2 class="rs-h">Your unit</h2><div style="margin-top:8px"><div class="rs-kv"><span>Tenant</span><b>'+esc(t.name)+'</b></div><div class="rs-kv"><span>Unit</span><b>'+esc(t.unit)+'</b></div><div class="rs-kv"><span>Estate</span><b>'+esc(plotName(L,t.plot))+'</b></div><div class="rs-kv"><span>Landlord</span><b>'+esc(L.name)+'</b></div><div class="rs-kv"><span>Monthly rent</span><b>'+K(t.rent)+'</b></div><div class="rs-kv"><span>Rent due</span><b>'+ord(t.due||5)+' of each month</b></div><div class="rs-kv"><span>Phone</span><b>'+esc(t.phone||'Not saved')+'</b></div>'+(t.since?'<div class="rs-kv"><span>In the unit since</span><b>'+esc(t.since)+'</b></div>':'')+'</div><button class="rs-btn soft block" data-a="texit" style="margin-top:14px">'+ic('out')+'Exit portal</button></div>';
  }
  function paySheet(){
    var R=findTenant(M.key); if(!R) return; var L=R.L,t=R.t,b=bal(t);
    sheet('<div class="rs-split"><h3>Pay rent</h3><button class="rs-back" data-a="closesheet" aria-label="Close">'+ic('x')+'</button></div><p class="rs-p">Pay with M-Pesa, then tell your caretaker so they can confirm it.</p>'
      +'<div style="margin-top:10px"><div class="rs-kv"><span>Paybill number</span><b class="rs-mono">'+esc(L.paybill||'Ask your caretaker')+'</b></div><div class="rs-kv"><span>Account number</span><b class="rs-mono">'+esc(t.acct||t.unit)+'</b></div><div class="rs-kv"><span>Balance</span><b>'+K(b)+'</b></div></div>'
      +'<div style="display:flex;gap:8px;margin:10px 0 4px"><button class="rs-btn soft sm" data-a="cpy" data-v="'+esc(L.paybill||'')+'">Copy paybill</button><button class="rs-btn soft sm" data-a="cpy" data-v="'+esc(t.acct||t.unit)+'">Copy account</button></div>'
      +'<label class="rs-lab">Amount you paid (Ksh)</label><input class="rs-in" id="rs-pamt" type="number" inputmode="numeric" value="'+b+'" min="1"><label class="rs-lab">M-Pesa confirmation code (optional)</label><input class="rs-in" id="rs-pref" placeholder="e.g. SJK3L9X2PQ" autocomplete="off"><div class="rs-err" id="rs-err"></div><button class="rs-btn block" data-a="claim" style="margin-top:8px">I have paid</button>');
  }
  function contactSheet(){
    var R=findTenant(M.key); if(!R) return; var L=R.L, ph=L.caretakerPhone||'', nm=L.caretakerName||'Your caretaker';
    sheet('<div class="rs-split"><h3>Contact caretaker</h3><button class="rs-back" data-a="closesheet" aria-label="Close">'+ic('x')+'</button></div><p class="rs-p">'+esc(nm)+'</p>'
      +(ph?'<div style="display:grid;gap:8px;margin-top:12px"><a class="rs-btn block" href="tel:'+esc(ph)+'">'+ic('phone')+'Call '+esc(ph)+'</a><a class="rs-btn gold block" target="_blank" rel="noopener" href="'+esc(wa(ph,'Hello, this is '+R.t.name+' from unit '+R.t.unit+'.'))+'">WhatsApp</a></div>':'<div class="rs-empty">No caretaker phone number is saved yet. Send a request from the Support tab instead.</div>')
      +(L.phone?'<a class="rs-btn soft block" style="margin-top:8px" href="tel:'+esc(L.phone)+'">Call landlord '+esc(L.phone)+'</a>':''));
  }
  function shareSheet(){
    var L=myL(); if(!L) return; M.links=[joinLink(L)];
    sheet('<div class="rs-split"><h3>Share tenant link</h3><button class="rs-back" data-a="closesheet" aria-label="Close">'+ic('x')+'</button></div><p class="rs-p">One link for every tenant. They open it, pick their plot and unit, then enter their PIN. You can see each unit\'s PIN under '+(M.limited?'Tenant access':'Plots & Units')+'.</p>'
      +'<div class="rs-link" style="display:block;margin-top:14px"><div class="rs-sub" style="font-size:12.5px;word-break:break-all;line-height:1.5">'+esc(M.links[0])+'</div>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px"><button class="rs-btn" data-a="cplink" data-v="0">'+ic('copy')+'Copy link</button><button class="rs-btn gold" data-a="walink" data-v="0">WhatsApp</button></div></div>'
      +(/^file:/.test(location.protocol)?'<p class="rs-p" style="margin-top:12px;color:var(--red-ink)">This page is open from a file on this device. Put RentFlow online first, then share the link.</p>':''));
  }

  /* ---------- events ---------- */
  function onInput(e){
    if(e.target.id==='rs-q'){ M.q=e.target.value; M.keep=true; render(); var q=document.getElementById('rs-q'); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); } }
  }
  function photoBox(){ return M.photo?'<div class="rs-split"><img src="'+M.photo+'" alt="Receipt" style="height:70px;border-radius:12px"><button class="rs-btn soft sm" data-a="nophoto">Remove</button></div>':'<button class="rs-btn soft block" data-a="photo">'+ic('camera')+'Add photo</button>'; }
  function onChange(e){
    if(e.target.id==='rs-file'){ var f=e.target.files&&e.target.files[0]; if(!f) return; shrink(f,function(d){ var er=document.getElementById('rs-err'); if(!d){ if(er) er.textContent='I could not read that photo. Try another one.'; return; } M.photo=d; var pb=document.getElementById('rs-photo'); if(pb) pb.innerHTML=photoBox(); }); e.target.value=''; }
  }
  function onClick(e){
    var el=e.target.closest('[data-a]'); if(!el) return; var a=el.dataset.a, v=el.dataset.v, L, R;
    if(a==='tab'){ M.tab=v; M.q=''; closeSheet(); render(); root.scrollTop=0; }
    else if(a==='plot'){ M.plot=v; M.keep=true; render(); }
    else if(a==='ustat'){ M.ustat=v; M.keep=true; render(); }
    else if(a==='more') moreSheet();
    else if(a==='tabclose'){ closeSheet(); M.tab=v; M.q=''; render(); root.scrollTop=0; }
    else if(a==='remindsheet') remindSheet();
    else if(a==='rsremind'){ R=findTenant(v); if(!R) return; var rt=remindText(R.L,R.t); if(R.t.phone) window.open(wa(R.t.phone,rt),'_blank','noopener'); else copy(rt,'No phone saved. Message copied'); }
    else if(a==='share') shareSheet();
    else if(a==='closesheet') closeSheet();
    else if(a==='out'){ try{ signOut(); }catch(x){ unmount(); } }
    else if(a==='cplink') copy(M.links[+v],'Link copied');
    else if(a==='walink') window.open('https://wa.me/?text='+encodeURIComponent('Open your RentFlow tenant portal here: '+M.links[+v]),'_blank','noopener');
    else if(a==='cpy') copy(v,'Copied');
    else if(a==='cat'){ M.cat=v; root.querySelectorAll('[data-a="cat"]').forEach(function(b){ b.classList.toggle('on',b.dataset.v===v); }); var ow=document.getElementById('rs-otherwrap'); if(ow){ ow.style.display=v==='Other'?'':'none'; if(v==='Other'){ var o=document.getElementById('rs-other'); if(o) o.focus(); } } }
    else if(a==='photo'){ var f=document.getElementById('rs-file'); if(f) f.click(); }
    else if(a==='nophoto'){ M.photo=null; var pb=document.getElementById('rs-photo'); if(pb) pb.innerHTML=photoBox(); }
    else if(a==='saveexp') saveExpense();
    else if(a==='delexp'){ L=myL(); ['expenses','pendingExp'].forEach(function(k){ var i=(L[k]||[]).findIndex(function(x){ return x.id===v&&x.by==='caretaker'; }); if(i>-1) L[k].splice(i,1); }); persist(); M.keep=true; render(); toast('Expense removed'); }
    else if(a==='sendpin'){ R=findTenant(v); if(!R) return; var txt='Hello '+first(R.t.name)+', open your RentFlow tenant portal here: '+joinLink(R.L)+'\nChoose your plot and unit '+R.t.unit+', then enter your PIN: '+pinFor(R.t); persist(); if(R.t.phone) window.open(wa(R.t.phone,txt),'_blank','noopener'); else copy(txt,'No phone saved. Message copied'); }
    else if(a==='newpin'){ R=findTenant(v); if(!R) return; R.t.pin=null; pinFor(R.t); persist(); M.keep=true; render(); toast('New PIN for unit '+R.t.unit); }
    else if(a==='claimok'||a==='claimno'){ R=findTenant(v); if(!R) return; var ci=(R.t.claims||[]).findIndex(function(c){ return c.id===el.dataset.c; }); if(ci<0) return; var c=R.t.claims.splice(ci,1)[0]; if(a==='claimok') applyPay(R.t,+c.amount||0,c.ref); persist(); M.keep=true; render(); toast(a==='claimok'?'Payment confirmed':'Payment declined'); }
    else if(a==='tkt'){ R=findTenant(v); if(!R) return; var k=(R.t.tickets||[]).filter(function(x){ return x.id===el.dataset.c; })[0]; if(!k) return; k.status={Open:'In progress','In progress':'Resolved',Resolved:'Open'}[k.status]||'Open'; persist(); M.keep=true; render(); }
    else if(a==='addnotice'){ L=myL(); var tt=(document.getElementById('rs-nt').value||'').trim(), bb=(document.getElementById('rs-nb').value||'').trim(); if(!tt){ document.getElementById('rs-err').textContent='Give the notice a title.'; return; } (L.notices=L.notices||[]).push({id:'n'+Date.now(),title:tt,body:bb,date:dayLabel()}); persist(); M.keep=true; render(); toast('Notice published'); }
    else if(a==='delnotice'){ L=myL(); L.notices=(L.notices||[]).filter(function(n){ return n.id!==v; }); persist(); M.keep=true; render(); }
    else if(a==='addhelper'){ L=myL(); var hn=(document.getElementById('rs-hn').value||'').trim(), hp=(document.getElementById('rs-hp').value||'').trim(); if(!hn||!hp){ document.getElementById('rs-err').textContent='Enter a name and a phone number.'; return; } (L.helpers=L.helpers||[]).push({id:'h'+Date.now(),name:hn,trade:(document.getElementById('rs-ht').value||'').trim(),phone:hp}); persist(); M.keep=true; render(); toast('Contact saved'); }
    else if(a==='delhelper'){ L=myL(); L.helpers=(L.helpers||[]).filter(function(h){ return h.id!==v; }); persist(); M.keep=true; render(); }
    /* tenant side */
    else if(a==='tplot'){ M.lid=el.dataset.l; M.plot=v; M.step='units'; M.q=''; render(); root.scrollTop=0; }
    else if(a==='tback'){ if(M.step==='units'){ M.step='plots'; M.q=''; render(); } else leaveTenant(); }
    else if(a==='unitpick') verifySheet(v);
    else if(a==='verify') doVerify();
    else if(a==='ttab'){ M.tab=v; render(); root.scrollTop=0; }
    else if(a==='pay') paySheet();
    else if(a==='contact') contactSheet();
    else if(a==='claim'){ R=findTenant(M.key); if(!R) return; var amt=Math.round(Number(document.getElementById('rs-pamt').value)||0); if(amt<=0){ document.getElementById('rs-err').textContent='Enter the amount you paid.'; return; } (R.t.claims=R.t.claims||[]).push({id:'c'+Date.now(),amount:amt,ref:(document.getElementById('rs-pref').value||'').trim().toUpperCase(),date:new Date().toISOString(),status:'pending'}); persist(); closeSheet(); render(); toast('Sent. Your caretaker will confirm it.'); }
    else if(a==='tcat'){ M.tcat=v; root.querySelectorAll('[data-a="tcat"]').forEach(function(b){ b.classList.toggle('on',b.dataset.v===v); }); }
    else if(a==='tsend'){ R=findTenant(M.key); if(!R) return; var nt=(document.getElementById('rs-tn').value||'').trim(); if(!M.tcat){ document.getElementById('rs-err').textContent='Choose what kind of problem it is.'; return; } if(!nt){ document.getElementById('rs-err').textContent='Describe the problem.'; return; } (R.t.tickets=R.t.tickets||[]).push({id:'k'+Date.now(),title:M.tcat+' issue',note:nt,status:'Open',date:dayLabel()}); persist(); M.tcat=''; render(); toast('Request sent to your caretaker'); }
    else if(a==='texit') leaveTenant();
  }
  function saveExpense(){
    var L=myL(), s=sess()||{}, err=document.getElementById('rs-err'), pol=policy(), amt=Math.round(Number(document.getElementById('rs-amt').value)||0);
    var label=M.cat==='Other'?(document.getElementById('rs-other').value||'').trim():M.cat;
    if(!label){ err.textContent=M.cat==='Other'?'Describe what the expense was for.':'Choose what the expense was for.'; return; }
    if(amt<=0){ err.textContent='Enter the amount spent.'; return; }
    if(pol==='required'&&!M.photo){ err.textContent='A receipt photo is required for every expense.'; return; }
    var pe=document.getElementById('rs-eplot'), e={id:'ex'+Date.now(),label:label,amount:amt,date:new Date().toISOString(),note:(document.getElementById('rs-note').value||'').trim(),by:'caretaker',who:s.name||'Caretaker'};
    if(pe&&pe.value) e.plot=pe.value; if(M.photo&&pol!=='off') e.photo=M.photo;
    var dest=window.rfExpDest?rfExpDest(L,e):(L.expenses=L.expenses||[]); dest.push(e);
    if(!persist()){ dest.pop(); err.textContent='Storage on this device is full, so the expense was not saved.'; return; }
    M.cat=''; M.photo=null; render(); toast(e.status==='pending'?'Saved. Waiting for the landlord to approve it.':'Expense saved');
  }

  /* ---------- wiring ---------- */
  var oE=window.enterApp; if(typeof oE==='function') window.enterApp=function(){ var r=oE.apply(this,arguments); try{ sync(); }catch(x){ console.warn('rs',x); } return r; };
  var oS=window.signOut; if(typeof oS==='function') window.signOut=function(){ joinOn=false; unmount(); return oS.apply(this,arguments); };
  var oP=window.pickRole; if(typeof oP==='function') window.pickRole=function(r){ if(r==='tenant'){ Ls().forEach(ensurePins); mountTenantFlow(null,null); return; } return oP.apply(this,arguments); };
  addEventListener('hashchange',function(){ if(!hashJoin()&&joinOn){ joinOn=false; sync(); } });
  window.rsOpenTenantFlow=function(){ Ls().forEach(ensurePins); mountTenantFlow(null,null); };
  try{ Ls().forEach(function(L){ if(/^#join/.test(location.hash)) ensurePins(L); }); if(!hashJoin()) sync(); }catch(x){ console.warn('rs boot',x); }
})();
