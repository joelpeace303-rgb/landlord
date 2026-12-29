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
//#if app
    l.expenses.push(e); saveAll();
//#else
    window.rfExpDest(l,e).push(e); saveAll();
//#endif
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
  /* "import expenses: water 1500, garbage 800, plumbing 2,000" -> review in the pop-up, then save */
  function importList(raw){
    var body=String(raw).replace(/^[^a-z0-9]*import\s+(my\s+)?expenses?\s*[:\-]?/i,'').replace(/(\d),(?=\d{3}(?!\d))/g,'$1'), got=[], missed=[];
    body.split(/[\n;,]+/).forEach(function(line){ line=line.trim(); if(!line) return;
      var m=line.match(/^(.*?)[\s:=\-]+(?:ksh?s?\.?\s*)?(\d+(?:\.\d+)?)\s*(?:\/[=\-])?$/i);
      if(m&&+m[2]>0&&m[1].trim()) got.push({label:labelOf(m[1])||title(m[1].trim()),amount:Math.round(+m[2])}); else missed.push(line); });
    if(!got.length) return {title:'Import expenses',text:'Type or paste them like this: import expenses water 1500, garbage 800, security 3000'};
    var pre={items:got,l:Ls()[0]}; setTimeout(function(){ expForm(pre); },700);
    return {title:'Import expenses',text:'I read '+got.length+(got.length===1?' expense':' expenses')+'. Check the plot, date and amounts, then save.'+(missed.length?' I could not read: '+missed.join('; '):''),actions:[A('Open it again',function(){ expForm(pre); })]};
  }
  function startExpense(raw,q){
    var t=findT(raw)[0], l=Ls()[0], low=q.toLowerCase(), whole=/\b(whole|entire|general|common|compound|estate|building)\b|\b(for|on|of) (the )?plot\b|\bplot\b/.test(low);
    W={target:null,label:labelOf(raw),amount:amountOf(raw),l:l};
    if(t){ W.target=t; W.l=t.l; } else if(whole){ var pl=(l&&l.plots&&l.plots[0])||{}; W.target={plot:pl.name||''}; }
    if(!W.label){ var rest=stripTargets(raw).replace(/\b(record|register|add|log|enter|save|new|an|a|the|expense|expenses|spent|spend|paid|bought|for|on|of|whole|entire|general|common|compound|estate|building|plot|unit|ksh|kes|to|i|we|please|pls)\b|[\d,.]+|\bk\b/ig,' ').trim(); if(rest&&/[a-z]{3}/i.test(rest)&&rest.split(/\s+/).length<=4) W.label=title(rest); }
    var pre=W; W=null; setTimeout(function(){ expForm(pre); },700);
    return {title:'Record an expense',text:'I opened the expense form for you.',actions:[A('Open it again',function(){ expForm(pre); })]};
  }
  var EPI={"Water": "<path d=\"M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z\"/>", "Garbage": "<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/>", "Electricity": "<path d=\"M13 3L5 14h6l-1 7 8-11h-6z\"/>", "Security": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>", "Cleaning": "<path d=\"M12 3l1.8 4.7L19 9.5l-5.2 1.8L12 16l-1.8-4.7L5 9.5l5.2-1.8zM18 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z\"/>", "Plumbing": "<path d=\"M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z\"/>", "Repairs": "<path d=\"M14 4l6 6-3 1-8 8H5v-4l8-8z\"/>", "Other": "<path d=\"M12 5v14M5 12h14\"/>"}, EPC={"Water": "#3b82c4", "Garbage": "#d9534f", "Electricity": "#e0a21b", "Security": "#64748b", "Cleaning": "#2e9e8a", "Plumbing": "#6366c9", "Repairs": "#e07a2f", "Other": "#7a8794"};
  function expForm(pre,opt){
    var old=document.getElementById('rfExpPop'); if(old) old.remove();
    var l0=(pre&&pre.l)||Ls()[0]; if(!l0) return; var ts=allT().filter(function(x){ return x.l===l0||!pre||!pre.l; });
    var PL=[]; Ls().forEach(function(l){ (l.plots||[]).forEach(function(pl){ PL.push({v:l.id+'|'+pl.id,l:l,pl:pl,n:(l.tenants||[]).filter(function(t){ return t.plot===pl.id; }).length}); }); }); if(!PL.length) PL.push({v:l0.id+'|',l:l0,pl:{id:'',name:l0.name},n:(l0.tenants||[]).length});
    if(role()==='caretaker'){ var PL0=PL.slice(); PL0.forEach(function(x){ (x.l.tenants||[]).filter(function(t){ return t&&t.unit&&!t.pending&&(t.plot===x.pl.id||!x.pl.id); }).sort(function(a,b){ return String(a.unit).localeCompare(String(b.unit),undefined,{numeric:true}); }).forEach(function(t){ PL.push({v:x.v+'|u:'+(t.acct||t.unit),l:x.l,pl:x.pl,u:t,n:0}); }); }); }
    var multiL=Ls().length>1, tpl=pre&&pre.target&&pre.target.t?pre.target.t.plot:null;
    var tv=(PL.filter(function(x){ return x.l===l0&&(!tpl||x.pl.id===tpl); })[0]||PL[0]).v;
    var o=document.createElement('div'); o.id='rfExpPop';
    var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
    var svg=function(k,n){ return '<svg viewBox="0 0 24 24" width="'+(n||20)+'" height="'+(n||20)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+k+'</svg>'; };
    var fm=function(n){ return 'KSh '+Number(n).toLocaleString('en-KE'); };
    var chev=svg('<path d="M6 9l6 6 6-6"/>',16);
    var items=[], editId=null, popCat=null, photo=null;
    o.innerHTML='<div class="ep-card" role="dialog" aria-modal="true" aria-label="New expenses">'
    +'<div class="ep-main"><div class="ep-head"><h3>New expenses</h3><button class="ep-x" type="button" aria-label="Close">&times;</button></div>'
    +'<div class="ep-tools"><div class="ep-dd"><select class="ep-tg" aria-label="Which plot" hidden>'+PL.map(function(x){ return '<option value="'+esc(x.v)+'"'+(x.v===tv?' selected':'')+'>'+esc(x.u?'Unit '+x.u.unit+' · '+x.pl.name:x.pl.name)+'</option>'; }).join('')+'</select><button class="ep-ddb" type="button" aria-haspopup="listbox" aria-expanded="false"><i class="ep-ddi"></i><span class="ep-ddt"></span>'+chev+'</button><div class="ep-ddm" role="listbox" hidden></div></div>'
    +'<label class="ep-sel"><input class="ep-date" type="date" aria-label="Date" max="'+new Date().toISOString().slice(0,10)+'" value="'+new Date().toISOString().slice(0,10)+'"></label>'
    +'<button class="ep-add" type="button" aria-haspopup="true" aria-expanded="false">'+svg('<path d="M12 5v14M5 12h14"/>',18)+'<span>Add expense</span>'+chev+'</button>'
    +'<div class="ep-menu" role="menu" hidden>'+QUICK.map(function(x){ return '<button type="button" role="menuitem" data-c="'+x+'"><i style="--c:'+EPC[x]+'">'+svg(EPI[x],18)+'</i><span>'+(x==='Other'?'Other…':x)+'</span></button>'; }).join('')+'</div>'
    +'<div class="ep-pop" hidden><div class="ep-ph"><i class="ep-pi"></i><div><b class="ep-pn"></b><small>Enter expense amount</small></div><button class="ep-px" type="button" aria-label="Cancel">&times;</button></div><input class="ep-pname" type="text" maxlength="40" placeholder="What was it for?" hidden><div class="ep-money"><span>KSh</span><input class="ep-pamt" type="number" inputmode="numeric" min="1" placeholder="0"></div><div class="ep-perr" aria-live="polite"></div><button class="ep-pgo" type="button">Add expense &rarr;</button></div></div>'
    +'<div class="ep-list" aria-live="polite"></div></div>'
    +'<aside class="ep-side"><h4>Summary</h4><div class="ep-sumcard"><div class="ep-cnt">0 items</div><div class="ep-lines"></div><div class="ep-tot"><span>Total:</span><b>KSh 0</b></div>'+(role()==='caretaker'?'<div class="ep-ph2"><input class="ep-file" type="file" accept="image/*" capture="environment" hidden><button type="button" class="ep-phb">Add a photo of the receipt'+((function(){try{return SET.agency.evidence==='required'?' (required)':' (optional)';}catch(e){return '';}})())+'</button></div>':'')+'<div class="ep-err" aria-live="polite"></div><button class="ep-save" type="button" disabled>Save expenses</button></div></aside></div>';
    var inl=opt&&opt.inline, page=!inl&&!!window.rfs&&!(opt&&opt.overlay);
    if(inl){ var en0=document.querySelector('.xe-list'); if(en0) en0.style.display='none'; o.classList.add('ep-page','on','ep-inl'); inl.innerHTML=''; inl.appendChild(o); try{ o.scrollIntoView({behavior:'smooth',block:'start'}); }catch(z){} }
    else if(page){ rfs.reset('Record an expense','Add each expense, check the summary, then save them together.'); o.classList.add('ep-page','on'); document.getElementById('rfs-c').appendChild(o); document.getElementById('rfs').classList.add('on'); document.body.classList.add('rfs-on'); try{ var ax=document.getElementById('ai-x'); if(innerWidth<700&&ax&&document.getElementById('ai-panel')&&document.getElementById('ai-panel').classList.contains('on')) ax.click(); }catch(z){} }
    else { document.body.appendChild(o); requestAnimationFrame(function(){ o.classList.add('on'); }); }
    var q=function(c){ return o.querySelector(c); }, qa=function(c){ return [].slice.call(o.querySelectorAll(c)); };
    var close=function(){ document.removeEventListener('keydown',kd,true); if(inl){ window.__xeNoAuto=true; o.remove(); var en1=document.querySelector('.xe-list'); if(en1) en1.style.display=''; var bb=document.getElementById('xeAddB'); if(bb) bb.style.removeProperty('display'); } else if(page){ rfs.close(); o.remove(); } else { o.classList.remove('on'); setTimeout(function(){ o.remove(); },200); } };
    var tgName=function(){ var c=PL.filter(function(x){ return x.v===q('.ep-tg').value; })[0]||PL[0]; return (c.u?'Unit '+c.u.unit+' · ':'')+c.pl.name+(multiL?' · '+c.l.name:''); };
    var recAll=function(){
      var c=PL.filter(function(x){ return x.v===q('.ep-tg').value; })[0]||PL[0], l=c.l, now=new Date(), ym=now.getFullYear()+'-'+now.getMonth();
      var rec=(l.expenses||[]).filter(function(e){ return e.by==='caretaker'; }).concat(l.pendingExp||[]).filter(function(e){ var d=e.date?new Date(e.date):null; return d&&!isNaN(d)&&(d.getFullYear()+'-'+d.getMonth())===ym; }).sort(function(a,b){ return new Date(b.date)-new Date(a.date); });
      return rec;
    };
    var recHTML=function(nd){
      var rec=recAll().slice(0,40);
      var h='<div class="ep-lg ep-rh"><span>Recorded this month</span></div>';
      if(!rec.length) return h+'<div class="ep-empty">'+(nd?'':'No expenses recorded yet.<br>Tap <b>Add expense</b> to start.')+'</div>';
      var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return h+rec.map(function(e){ var d=new Date(e.date), cat=EPC[e.cat]?e.cat:(EPC[e.label]?e.label:'Other'), fresh=e.status==='pending'||e.status==='rejected'||Date.now()-d.getTime()<864e5;
        return '<div class="ep-it ep-rec"><i style="--c:'+(EPC[cat]||'#8a94a6')+'">'+svg(EPI[cat]||EPI.Other||'<circle cx="12" cy="12" r="8"/>',20)+'</i><span class="ep-il">'+esc(e.label)+' <em>&bull;</em> '+fm(e.amount)+'<small class="ep-rs">'+d.getDate()+' '+MS[d.getMonth()]+(e.target==='unit'?' · Unit '+esc(e.unit):(e.plot?' · '+esc(e.plot):''))+'</small></span>'+(window.rfExpChip?window.rfExpChip(e):'')+(fresh?'<button class="ep-rm2" type="button" data-rm="'+esc(e.id)+'">Remove</button>':'')+'</div>'; }).join('');
    };
    var draw=function(){
      var tot=items.reduce(function(a,i){ return a+i.amount; },0), n=items.length;
      q('.ep-list').innerHTML='<div class="ep-lg">'+svg('<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>',20)+'<span>'+esc(tgName())+'</span></div>'
        +(n?items.map(function(i){ return '<div class="ep-it" data-id="'+i.id+'"><i style="--c:'+EPC[i.cat]+'">'+svg(EPI[i.cat],20)+'</i><span class="ep-il">'+esc(i.label)+' <em>&bull;</em> '+fm(i.amount)+'</span><button class="ep-ic ep-ed" type="button" aria-label="Edit '+esc(i.label)+'">'+svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>',17)+'</button><button class="ep-ic ep-rm" type="button" aria-label="Remove '+esc(i.label)+'">'+svg('<path d="M6 6l12 12M18 6L6 18"/>',17)+'</button></div>'; }).join(''):(inl?'':'<div class="ep-empty">No expenses yet.<br>Tap <b>Add expense</b> to start.</div>'))+(inl?recHTML(n):'');
      [].forEach.call(o.querySelectorAll('[data-rm]'),function(b){ b.onclick=function(){ if(!b.classList.contains('ask')){ b.classList.add('ask'); b.textContent='Tap again to remove'; setTimeout(function(){ if(b.isConnected){ b.classList.remove('ask'); b.textContent='Remove'; } },3000); return; } if(window.ctDel) ctDel(b.getAttribute('data-rm')); draw(); }; });
      var done=recAll().filter(function(e){ return e.status!=='rejected'; }), doneTot=done.reduce(function(a,e){ return a+(Number(e.amount)||0); },0), all=done.length+n;
      var rows=done.slice().reverse().concat(items.map(function(i){ return {label:i.label,amount:i.amount,photo:photo}; }));
      q('.ep-cnt').textContent=all?'':'0 items'; q('.ep-cnt').style.display=all?'none':'';
      var box=q('.ep-lines'); box.style.maxHeight='320px'; box.style.overflowY='auto';
      box.innerHTML=rows.map(function(x,k){ var img=/^(data:image\/|https:\/\/)/.test(x.photo||'')?'<img src="'+esc(x.photo)+'" alt="Receipt for '+esc(x.label)+'" style="width:28px;height:28px;object-fit:cover;border-radius:6px;flex:none">':''; return '<div style="display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(k+1)+'. '+esc(x.label)+'</span>'+img+'<b style="white-space:nowrap">'+fm(x.amount)+'</b></div>'; }).join('');
      q('.ep-tot b').textContent=fm(doneTot+tot);
      var sv=q('.ep-save'); sv.disabled=!n; sv.textContent=n?'Save '+n+(n===1?' expense':' expenses')+' • '+fm(tot):'Save expenses';
    };
    var menu=q('.ep-menu'), pop=q('.ep-pop'), addb=q('.ep-add');
    var openMenu=function(v){ menu.hidden=!v; addb.setAttribute('aria-expanded',!!v); addb.classList.toggle('open',!!v); };
    var openPop=function(cat,it){ popCat=cat; editId=it?it.id:null; openMenu(false); var ic=q('.ep-pi'); ic.style.setProperty('--c',EPC[cat]); ic.innerHTML=svg(EPI[cat],20);
      var nm=q('.ep-pname'); nm.hidden=cat!=='Other'; nm.value=it&&cat==='Other'?it.label:''; q('.ep-pn').textContent=cat==='Other'?'Other expense':cat;
      q('.ep-pamt').value=it?it.amount:lastAmt(cat); q('.ep-perr').textContent=''; q('.ep-pgo').innerHTML=it?'Update expense &rarr;':'Add expense &rarr;'; pop.hidden=false; setTimeout(function(){ (cat==='Other'&&!nm.value?nm:q('.ep-pamt')).focus(); },30); };
    var lastAmt=function(cat){ if(cat==='Other') return ''; var c=PL.filter(function(x){ return x.v===q('.ep-tg').value; })[0]||PL[0];
      var m=(c.l.expenses||[]).filter(function(e){ return e.label===cat&&e.status!=='rejected'&&(c.pl.id&&e.plotId?e.plotId===c.pl.id:!e.plot||e.plot===c.pl.name); }).sort(function(a,b){ return new Date(b.date||0)-new Date(a.date||0); })[0];
      return m?m.amount:''; };
    var closePop=function(){ pop.hidden=true; editId=null; };
    addb.onclick=function(){ pop.hidden=true; openMenu(menu.hidden); };
    qa('.ep-menu button').forEach(function(b){ b.onclick=function(){ openPop(b.getAttribute('data-c')); }; });
    q('.ep-px').onclick=closePop;
    var commit=function(){ var amt=Math.round(parseFloat(q('.ep-pamt').value)||0), lab=popCat==='Other'?q('.ep-pname').value.trim():popCat, er=q('.ep-perr');
      if(!lab){ er.textContent='Type what it was for.'; q('.ep-pname').focus(); return; } if(!(amt>0)){ er.textContent='Enter the amount.'; q('.ep-pamt').focus(); return; }
      if(editId){ items.forEach(function(i){ if(i.id===editId){ i.label=lab; i.amount=amt; i.cat=popCat; } }); } else items.push({id:'i'+Date.now()+Math.random().toString(36).slice(2,5),cat:popCat,label:lab,amount:amt});
      q('.ep-err').textContent=''; closePop(); draw(); };
    q('.ep-pgo').onclick=commit;
    o.addEventListener('keydown',function(e){ if(e.key==='Enter'&&pop.contains(e.target)){ e.preventDefault(); commit(); } });
    o.addEventListener('click',function(e){ var it=e.target.closest&&e.target.closest('.ep-it'); if(it){ var id=it.getAttribute('data-id'); if(e.target.closest('.ep-rm')){ items=items.filter(function(i){ return i.id!==id; }); draw(); } else if(e.target.closest('.ep-ed')){ var f=items.filter(function(i){ return i.id===id; })[0]; if(f) openPop(f.cat,f); } }
      if(!e.target.closest('.ep-menu,.ep-add')) openMenu(false); if(!page&&e.target===o) close(); });
    var kd=function(e){ if(!document.getElementById('rfExpPop')){ document.removeEventListener('keydown',kd,true); return; } if(e.key==='Escape'){ if(!pop.hidden){ closePop(); e.stopPropagation(); } else if(!menu.hidden){ openMenu(false); e.stopPropagation(); } } };
    document.addEventListener('keydown',kd,true);
    var dd=q('.ep-dd'), ddb=q('.ep-ddb'), ddm=q('.ep-ddm'), tgs=q('.ep-tg');
    var HOUSE='<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>', DOOR='<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="15" cy="12" r="1"/>', CHK='<path d="M5 12l5 5 9-10"/>';
    var ddOpts=PL.map(function(x){ return x.u?{v:x.v,t:'Unit '+x.u.unit,sub:x.pl.name,ic:DOOR}:{v:x.v,t:x.pl.name,sub:(multiL?x.l.name+' · ':'')+x.n+' unit'+(x.n===1?'':'s'),ic:HOUSE}; });
    var ddPaint=function(){ var cur=ddOpts.filter(function(d){ return d.v===tgs.value; })[0]||ddOpts[0]; q('.ep-ddt').textContent=cur.t; q('.ep-ddi').innerHTML=svg(cur.ic,18);
      ddm.innerHTML=ddOpts.map(function(d){ var on=d.v===cur.v; return '<button type="button" role="option" aria-selected="'+on+'" data-v="'+esc(d.v)+'" class="'+(on?'on':'')+'"><i>'+svg(d.ic,18)+'</i><span><b>'+esc(d.t)+'</b><small>'+esc(d.sub)+'</small></span><em>'+(on?svg(CHK,18):'')+'</em></button>'; }).join(''); };
    var ddOpen=function(v){ ddm.hidden=!v; ddb.setAttribute('aria-expanded',!!v); ddb.classList.toggle('open',!!v); };
    ddb.onclick=function(e){ e.stopPropagation(); if(typeof openMenu==='function') openMenu(false); ddOpen(ddm.hidden); };
    ddm.addEventListener('click',function(e){ var b=e.target.closest('button[data-v]'); if(!b) return; e.stopPropagation(); tgs.value=b.getAttribute('data-v'); tgs.dispatchEvent(new Event('change')); ddPaint(); ddOpen(false); ddb.focus(); });
    document.addEventListener('click',function(e){ if(!dd.contains(e.target)) ddOpen(false); });
    dd.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!ddm.hidden){ ddOpen(false); ddb.focus(); e.stopPropagation(); } });
    ddPaint();
    q('.ep-x').onclick=close; q('.ep-tg').addEventListener('change',draw);
    var pb=q('.ep-phb'), pf=q('.ep-file'); if(pb&&pf){ pb.onclick=function(){ pf.click(); }; pf.onchange=function(){ var fl=pf.files&&pf.files[0]; if(!fl) return; var rd=new FileReader(); rd.onload=function(){ var im=new Image(); im.onload=function(){ var r=Math.min(1,900/Math.max(im.width,im.height)), cv=document.createElement('canvas'); cv.width=Math.round(im.width*r); cv.height=Math.round(im.height*r); cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height); photo=cv.toDataURL('image/jpeg',.72); pb.textContent='Photo added · tap to change'; q('.ep-err').textContent=''; draw(); }; im.src=rd.result; }; rd.readAsDataURL(fl); pf.value=''; }; }
    q('.ep-save').onclick=function(){
      if(!items.length){ q('.ep-err').textContent='Add at least one expense.'; return; }
      var tg=q('.ep-tg').value, c=PL.filter(function(y){ return y.v===tg; })[0]||PL[0], l=c.l, d=q('.ep-date').value, when=d?new Date(d+'T12:00:00').toISOString():new Date().toISOString(), base=Date.now();
      if(!l.expenses) l.expenses=[];
      var needPh=false; try{ needPh=role()==='caretaker'&&SET.agency.evidence==='required'; }catch(z){} if(needPh&&!photo){ q('.ep-err').textContent='A photo is required for every expense.'; return; }
      items.forEach(function(i,k){ var e={id:'ex'+(base+k),label:i.label,amount:i.amount,date:when,by:role(),who:myName(),target:'plot',plot:c.pl.name}; if(c.pl.id) e.plotId=c.pl.id; if(c.u){ e.target='unit'; e.unit=c.u.unit; e.acct=c.u.acct||c.u.unit; } if(photo) e.photo=photo; window.rfExpDest(l,e).push(e); });
      saveAll(); var tot=items.reduce(function(a,i){ return a+i.amount; },0);
      tell('expense',(myName()||'The '+role())+' recorded '+(items.length>1?items.length+' expenses ('+items.map(function(i){ return i.label+' '+K(i.amount); }).join(', ')+', total '+K(tot)+')':'an expense: '+items[0].label+' '+K(tot))+' for '+c.pl.name+' ('+l.name+').',l,null);
      toast(items.length>1?items.length+' expenses saved':'Expense saved'); close();
      try{ var m=document.getElementById('main'); if(m&&document.getElementById('xpFW')&&window.rfXp&&rfXp.pick) rfXp.pick('this'); }catch(z){} try{ if(role()==='caretaker'&&window.renderCaretaker&&document.getElementById('xeCards')){ window.__xeNoAuto=false; renderCaretaker(); } }catch(z){}
    };
    if(pre&&pre.label&&pre.amount){ var pc=QUICK.indexOf(pre.label)>-1?pre.label:'Other'; items.push({id:'i0',cat:pc,label:pre.label,amount:Math.round(+pre.amount)||0}); }
    if(pre&&pre.items) pre.items.forEach(function(x,k){ items.push({id:'m'+k,cat:QUICK.indexOf(x.label)>-1?x.label:'Other',label:x.label,amount:x.amount}); });
    draw();
  }

//#if portal
  window.rfExpForm=function(){ expForm(null,{overlay:true}); };
  window.rfExpFormPage=function(){ expForm(null,{}); };
  window.rfExpFormInline=function(box){ expForm(null,{inline:box}); };
//#endif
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
    var r=role(); if(r!=='caretaker'&&r!=='landlord'&&r!=='agent') return null;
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
    if(/^\W*import\s+(my\s+)?expenses?\b/.test(low)) return importList(raw);
    if(/\b(expense|expenses)\b/.test(low)&&/\b(record|register|add|log|enter|new|save|spent)\b/.test(low)||/\b(spent|paid for|bought)\b/.test(low)&&amountOf(raw)||(/\b(record|register|add|log)\b/.test(low)&&/\b(expense|spent|cost)\b/.test(low))) return startExpense(raw,q);
    if(/^\s*(record|register|add) (an? )?expense\s*$/.test(low)) return startExpense(raw,q);
    if(r==='landlord'&&/\bcaretaker\b/.test(low)){ if(/\b(request|approve|waiting|pending|asked|wants)\b/.test(low)) return {title:'Caretaker requests',text:'I can open the caretakers waiting for your approval.',actions:[A('Open requests',function(){ rfJoin.wizard(); })]};
      if(/\b(appoint|add|new|invite|hire|assign|code|link|get|give|set up)\b/.test(low)) return {title:'Appoint a caretaker',text:'Give your caretaker your private code. He registers as Caretaker, enters the code on his Units screen, and you approve him. This works even if you are under an agency.',actions:[A('Show my code',function(){ rfJoin.ctcode(); })]}; }
    return null;
  };
})();
