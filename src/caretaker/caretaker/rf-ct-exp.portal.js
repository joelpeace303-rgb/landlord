/* Caretaker Expenses: month-aware hero, category tiles, slide-open form, grouped entries, no page rebuilds */
(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function E(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function P2(n){ return (n<10?'0':'')+n; }
  function mk(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+P2(x.getMonth()+1); }
  function cur(){ return mk(new Date()); }
  function last(){ var d=new Date(); return mk(new Date(d.getFullYear(),d.getMonth()-1,1)); }
  function kl(k){ var p=k.split('-'); return MF[+p[1]-1]+' '+p[0]; }
  function ek(e){ return (e.date&&mk(e.date))||cur(); }
  function myL(){ return DATA.landlords.filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }
  function persist(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){ return false; } try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} return true; }
  var IC={w:'<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>',r:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',e:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',g:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',s:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',c:'<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',o:'<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>'};
  var CATS=[['Water','w','#4AA8FF'],['Repairs','r','#F5A524'],['Electricity','e','#F2C94C'],['Garbage collection','g','#34C759'],['Security','s','#A78BFA'],['Cleaning','c','#3DD6B0'],['Other','o','#9AA0A6']];
  function catOf(e){ var l=String(e.label||'').toLowerCase(); if(e.cat){ var f=CATS.filter(function(c){ return c[0]===e.cat; })[0]; if(f) return f; }
    if(/water|tap|pipe|sewer/.test(l)) return CATS[0]; if(/repair|plumb|fix|paint|door|lock|window|roof/.test(l)) return CATS[1]; if(/electric|power|bulb|light|token|kplc/.test(l)) return CATS[2]; if(/garbage|trash|waste|rubbish/.test(l)) return CATS[3]; if(/secur|guard|alarm/.test(l)) return CATS[4]; if(/clean|sweep|wash/.test(l)) return CATS[5]; return CATS[6]; }
  function svg(k,c){ return '<svg viewBox="0 0 24 24" fill="none" stroke="'+(c||'currentColor')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'; }
  function pol(){ try{ return SET.agency.evidence||'optional'; }catch(e){ return 'optional'; } }
  var st={mode:'this',key:null,cat:'',photo:null,open:false};
  function selKey(){ return st.mode==='this'?cur():st.mode==='last'?last():st.mode==='month'?st.key:null; }
  function name(k){ return k===null?'All time':k===cur()?'This month':k===last()?'Last month':kl(k); }
  function sum(arr,k){ return arr.reduce(function(a,e){ return (k===null||ek(e)===k)?a+(+e.amount||0):a; },0); }
  function dayLabel(d){ var n=new Date(), t=new Date(n.getFullYear(),n.getMonth(),n.getDate()), x=new Date(d.getFullYear(),d.getMonth(),d.getDate()), diff=Math.round((t-x)/864e5); return diff===0?'Today':diff===1?'Yesterday':d.getDate()+' '+MF[d.getMonth()]+(d.getFullYear()!==n.getFullYear()?' '+d.getFullYear():''); }
  function tm(d){ return P2(d.getHours())+':'+P2(d.getMinutes()); }
  function countTo(el,to){ var from=+el._v||0; el._v=to; if(from===to){ el.textContent=money(to); return; } var t0=performance.now(); (function f(t){ var p=Math.min(1,(t-t0)/900), e=1-Math.pow(1-p,3); el.textContent=money(from+(to-from)*e); if(p<1) requestAnimationFrame(f); })(t0); }
  function resize(file,cb){ var rd=new FileReader(); rd.onload=function(){ var im=new Image(); im.onload=function(){ var r=Math.min(1,900/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*r); c.height=Math.round(im.height*r); c.getContext('2d').drawImage(im,0,0,c.width,c.height); cb(c.toDataURL('image/jpeg',.72)); }; im.onerror=function(){ cb(null); }; im.src=rd.result; }; rd.readAsDataURL(file); }
  var CAM='<svg viewBox="0 0 24 24"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
  /* ---- the page (built once) ---- */
  window.renderCaretaker=function(){
    try{ setActiveNav(typeof event!=='undefined'&&event?event.currentTarget:null); }catch(e){} window.__ctPage='';
    var l=myL(), main=document.getElementById('main'); st.cat=''; st.photo=null; st.open=false;
    if(!l){ main.innerHTML='<div class="page-fade"><div class="panel empty-note">No property is linked to your account yet. Ask your landlord to connect you, then reload.</div></div>'; return; }
    if(!l.plots) l.plots=[]; if(!l.expenses) l.expenses=[]; st.mode='this'; st.key=null;
    var p=pol();
    main.innerHTML='<div class="page-fade xe"><div class="topline"><div><h1>Expenses</h1><div class="ov-sub">'+E(l.name)+(l.plots.length?' · '+l.plots.map(function(x){ return E(x.name); }).join(', '):'')+'</div></div></div>'
      +'<div class="xe-seg" id="xeSeg"><button type="button" data-m="this">This month</button><button type="button" data-m="last">Last month</button><button type="button" data-m="all">All time</button></div>'
      +'<div class="panel xe-hero"><div class="xe-h1"><span id="xeLab">This month</span><b id="xeTot" class="xe-tot">'+money(0)+'</b><small id="xeSub"></small></div><div class="xe-bars" id="xeBars"></div></div>'
      +'<div class="xe-cards" id="xeCards"></div>'
      +'<button type="button" class="xe-addb" id="xeAddB"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Add an expense</span></button>'
      +'<div class="xe-fw" id="xeFW"><div class="xe-fi"><div class="panel xe-form"><div class="xe-lab">What was it for?</div><div class="xe-cats" id="xeCats">'+CATS.map(function(c){ return '<button type="button" class="xe-cat" data-c="'+c[0]+'" style="--cc:'+c[2]+'"><i>'+svg(c[1])+'</i><span>'+c[0].replace(' collection','')+'</span></button>'; }).join('')+'</div><input id="xeOther" class="xe-in" placeholder="Describe the expense" style="display:none">'
      +'<div class="xe-row2"><div><div class="xe-lab">Amount</div><div class="xe-amt"><span>KSh</span><input id="xeAmt" type="number" inputmode="numeric" min="0" placeholder="0"></div></div><div><div class="xe-lab">Date</div><input id="xeDate" class="xe-in" type="date" max="'+new Date().toISOString().slice(0,10)+'" value="'+new Date().toISOString().slice(0,10)+'"></div></div>'
      +'<div class="xe-lab">Which unit or property?</div><select id="xeFor" class="xe-in">'+forOpts(l)+'</select>'
      +'<div class="xe-lab">Note <em>(optional)</em></div><input id="xeNote" class="xe-in" maxlength="140" placeholder="e.g. Fixed leaking tap in unit B3">'
      +(p==='off'?'':'<div class="xe-lab">Photo evidence <em>'+(p==='required'?'(required)':'(optional)')+'</em></div><input id="xeFile" type="file" accept="image/*" capture="environment" hidden><div id="xePrev" class="xe-prev"><button type="button" class="xe-ph" id="xePh">'+CAM+'<span>Take or choose a photo</span></button></div>')
      +'<div id="xeErr" class="xe-err"></div><div class="xe-fa"><button type="button" class="xe-btn" id="xeCancel">Cancel</button><button type="button" class="xe-btn pri" id="xeSave">Save expense</button></div></div></div></div>'
      +'<div id="xeInl" class="panel xe-inl"></div><div class="panel xe-list"><div class="panel-head" id="xeLH">Your entries</div><div id="xeEnt"></div></div></div>';
    wire(); paint(true);
    if(!window.__xeNoAuto&&window.rfExpFormInline&&document.getElementById('xeInl')){ try{ document.getElementById('xeAddB').click(); window.scrollTo(0,0); }catch(z){} } };
  function wire(){
    var $=function(i){ return document.getElementById(i); };
    [].forEach.call($('xeSeg').querySelectorAll('button'),function(b){ b.onclick=function(){ pick(b.getAttribute('data-m')); }; });
    $('xeAddB').onclick=function(){ var bx=$('xeInl'); if(bx&&window.rfExpFormInline){ if(bx.firstChild){ bx.innerHTML=''; var e2=document.querySelector('.xe-list'); if(e2) e2.style.display=''; $('xeAddB').style.removeProperty('display'); return; } rfExpFormInline(bx); $('xeAddB').style.setProperty('display','none','important'); } else if(window.rfExpForm) rfExpForm(); else toggle(); }; $('xeCancel').onclick=toggle; $('xeSave').onclick=save;
    [].forEach.call($('xeCats').querySelectorAll('.xe-cat'),function(b){ b.onclick=function(){ st.cat=b.getAttribute('data-c'); [].forEach.call($('xeCats').children,function(x){ x.classList.toggle('on',x===b); }); var o=$('xeOther'); o.style.display=st.cat==='Other'?'':'none'; if(st.cat==='Other') o.focus(); $('xeErr').textContent=''; }; });
    var f=$('xeFile'); if(f){ $('xePh').onclick=function(){ f.click(); }; f.onchange=function(){ var fl=f.files&&f.files[0]; if(!fl) return; resize(fl,function(d){ if(!d){ $('xeErr').textContent='I could not read that photo. Try another one.'; return; } st.photo=d; $('xeErr').textContent=''; $('xePrev').innerHTML='<div class="xe-shot"><img src="'+d+'" alt="Evidence preview"><button type="button" id="xeNo">Remove photo</button></div>'; $('xeNo').onclick=noPhoto; }); f.value=''; }; } }
  function noPhoto(){ st.photo=null; var p=document.getElementById('xePrev'); if(p){ p.innerHTML='<button type="button" class="xe-ph" id="xePh">'+CAM+'<span>Take or choose a photo</span></button>'; document.getElementById('xePh').onclick=function(){ document.getElementById('xeFile').click(); }; } }
  function toggle(){ st.open=!st.open; document.getElementById('xeFW').classList.toggle('on',st.open); var b=document.getElementById('xeAddB'); b.classList.toggle('open',st.open); b.querySelector('span').textContent=st.open?'Close':'Add an expense'; if(st.open) setTimeout(function(){ var a=document.getElementById('xeAmt'); if(a&&!st.cat) document.getElementById('xeCats').firstChild.focus({preventScroll:true}); },300); }
  function pick(m){ st.mode=m==='all'?'all':m; st.key=null; paint(false); }
  /* ---- fill the numbers, bars and list in place ---- */
  function forOpts(l){ var o='', pl=(l.plots||[]); pl.forEach(function(p){ o+='<option value="p:'+E(p.name)+'">Whole '+E(p.name)+'</option>'; }); if(!pl.length) o+='<option value="g:">Whole property</option>';
    var ts=(l.tenants||[]).filter(function(t){ return t&&t.unit&&!t.pending; }).slice().sort(function(a,b){ return String(a.unit).localeCompare(String(b.unit),undefined,{numeric:true}); });
    ts.forEach(function(t){ var pn=''; pl.forEach(function(p){ if(p.id===t.plot) pn=p.name; }); o+='<option value="u:'+E(t.acct||t.unit)+'|'+E(t.unit)+'|'+E(pn)+'">Unit '+E(t.unit)+(pn?' · '+E(pn):'')+'</option>'; }); return o; }
  function cards(allT,k){
    var el=document.getElementById('xeCards'); if(!el) return; var g={}, order=[];
    allT.forEach(function(e){ if(!(k===null||ek(e)===k)) return; var u=e.target==='unit'&&e.unit, key=u?'u|'+e.unit+'|'+(e.plot||''):'p|'+(e.plot||''); if(!g[key]){ g[key]={u:!!u,name:u?'Unit '+e.unit:(e.plot?'Whole '+e.plot:'General'),sub:u?(e.plot||''):'Property',t:0,n:0}; order.push(key); } g[key].t+=(+e.amount||0); g[key].n++; });
    order.sort(function(a,b){ return (g[a].u-g[b].u)||(g[b].t-g[a].t); });
    el.innerHTML=order.length?order.map(function(x){ var c=g[x]; return '<div class="xe-card'+(c.u?' u':'')+'"><small>'+E(c.name)+'</small><b>'+money(c.t)+'</b><span>'+(c.sub?E(c.sub)+' · ':'')+c.n+' item'+(c.n===1?'':'s')+'</span></div>'; }).join(''):'';
  }
  function paint(first){
    var l=myL(), all=(l.expenses||[]).concat(l.pendingExp||[]), allT=all.filter(function(e){ return e.status!=='rejected'; }), k=selKey(), $=function(i){ return document.getElementById(i); };
    [].forEach.call($('xeSeg').querySelectorAll('button'),function(b){ var m=b.getAttribute('data-m'); b.classList.toggle('on',(m==='all'&&st.mode==='all')||(m===st.mode)); });
    $('xeSeg').setAttribute('data-i',st.mode==='this'?0:st.mode==='last'?1:st.mode==='all'?2:-1);
    var tot=sum(allT,k), mine=all.filter(function(e){ return e.by==='caretaker'&&(k===null||ek(e)===k); });
    cards(allT,k);
    $('xeLab').textContent=name(k)+(k&&k!==cur()&&k!==last()?'':''); countTo($('xeTot'),tot);
    $('xeSub').textContent=allT.filter(function(e){ return k===null||ek(e)===k; }).length+' item'+(allT.filter(function(e){ return k===null||ek(e)===k; }).length===1?'':'s')+' · '+money(mine.reduce(function(a,e){ return a+(+e.amount||0); },0))+' recorded by you'+((l.pendingExp||[]).filter(function(e){ return e.status==='pending'; }).length?' · '+(l.pendingExp||[]).filter(function(e){ return e.status==='pending'; }).length+' waiting for approval':'');
    /* six-month bars: tap one to open that month */
    var d=new Date(), ks=[], i; for(i=5;i>=0;i--) ks.push(mk(new Date(d.getFullYear(),d.getMonth()-i,1))); var tt=ks.map(function(x){ return sum(allT,x); }), mx=Math.max.apply(null,tt.concat([1]));
    $('xeBars').innerHTML=ks.map(function(x,j){ var on=(st.mode==='this'&&x===cur())||(st.mode==='last'&&x===last())||(st.mode==='month'&&st.key===x); return '<button type="button" class="xe-b'+(on?' on':'')+'" data-k="'+x+'" title="'+kl(x)+': '+money(tt[j])+'"><u style="height:'+Math.max(6,Math.round(tt[j]/mx*100))+'%"></u><small>'+MS[+x.slice(5)-1]+'</small></button>'; }).join('');
    [].forEach.call($('xeBars').querySelectorAll('.xe-b'),function(b){ b.onclick=function(){ var x=b.getAttribute('data-k'); if(x===cur()){ st.mode='this'; st.key=null; } else if(x===last()){ st.mode='last'; st.key=null; } else { st.mode='month'; st.key=x; } paint(false); }; });
    /* entries grouped by day */
    $('xeLH').textContent='Your entries · '+name(k);
    var rows=mine.slice().sort(function(a,b){ return new Date(b.date||0)-new Date(a.date||0); }).slice(0,60), html='', lastDay='';
    rows.forEach(function(e){ var dt=e.date?new Date(e.date):null, dl=dt&&!isNaN(dt)?dayLabel(dt):'No date', c=catOf(e); if(dl!==lastDay){ html+='<div class="xe-day">'+dl+'</div>'; lastDay=dl; }
      var fresh=Date.now()-new Date(e.date||0).getTime()<864e5||e.status==='pending'||e.status==='rejected';
      html+='<div class="xe-row" data-id="'+E(e.id)+'"><div class="xe-ic" style="--cc:'+c[2]+'">'+svg(c[1])+'</div><div class="xe-tx"><b>'+E(e.label)+'</b><small>'+(dt&&!isNaN(dt)?tm(dt):'')+(e.note?' · '+E(e.note):'')+'</small></div>'+(e.photo?'<button type="button" class="xe-th" data-v="'+E(e.id)+'"><img src="'+e.photo+'" alt="Evidence"></button>':'')+'<div class="xe-am"><b>'+money(e.amount)+'</b>'+window.rfExpChip(e)+(fresh?'<button type="button" class="xe-rm" data-d="'+E(e.id)+'">Remove</button>':'')+'</div></div>'; });
    var en=$('xeEnt'); en.innerHTML=html||'<div class="empty-note">Nothing recorded for this period.</div>'; if(!first){ en.classList.remove('xe-in'); void en.offsetWidth; en.classList.add('xe-in'); }
    [].forEach.call(en.querySelectorAll('[data-v]'),function(b){ b.onclick=function(){ window.ctView(l.id,b.getAttribute('data-v')); }; });
    [].forEach.call(en.querySelectorAll('[data-d]'),function(b){ b.onclick=function(){ if(b.classList.contains('ask')){ del(b.getAttribute('data-d')); return; } b.classList.add('ask'); b.textContent='Tap again to remove'; setTimeout(function(){ if(b.isConnected){ b.classList.remove('ask'); b.textContent='Remove'; } },3000); }; }); }
  function save(){
    var $=function(i){ return document.getElementById(i); }, err=$('xeErr'), l=myL(), amt=Math.round(Number($('xeAmt').value)||0), p=pol(), label=st.cat==='Other'?($('xeOther').value.trim()||''):st.cat, dv=$('xeDate').value;
    if(!label){ err.textContent=st.cat==='Other'?'Describe what the expense was for.':'Choose what the expense was for.'; return; }
    if(amt<=0){ err.textContent='Enter the amount spent.'; return; } if(p==='required'&&!st.photo){ err.textContent='A photo is required for every expense.'; return; }
    var d=dv?new Date(dv+'T'+tm(new Date())+':00'):new Date(); if(isNaN(d)||d>new Date(Date.now()+6e4)){ err.textContent='Pick a date that is not in the future.'; return; }
    var entry={id:'ex'+Date.now(),label:label,amount:amt,date:d.toISOString(),note:$('xeNote').value.trim(),by:'caretaker',who:session.name,cat:CATS.some(function(c){ return c[0]===st.cat; })?st.cat:'Other'}; if(st.photo&&p!=='off') entry.photo=st.photo; var fv=($('xeFor')||{}).value||''; if(fv.indexOf('u:')===0){ var fp=fv.slice(2).split('|'); entry.target='unit'; entry.acct=fp[0]; entry.unit=fp[1]; if(fp[2]) entry.plot=fp[2]; } else if(fv.indexOf('p:')===0){ entry.target='plot'; entry.plot=fv.slice(2); }
    var dest=window.rfExpDest(l,entry); dest.push(entry); if(!persist()){ dest.pop(); err.textContent='Storage on this device is full, so the expense was not saved. Ask the landlord to back up and clear old photos.'; return; }
    sToast(entry.status==='pending'?'Saved. Waiting for your landlord to approve it':'Expense saved'); var k=mk(d); if(k===cur()) { st.mode='this'; st.key=null; } else if(k===last()){ st.mode='last'; st.key=null; } else { st.mode='month'; st.key=k; }
    $('xeAmt').value=''; $('xeNote').value=''; $('xeOther').value=''; st.cat=''; [].forEach.call($('xeCats').children,function(x){ x.classList.remove('on'); }); $('xeOther').style.display='none'; noPhoto(); err.textContent=''; toggle(); paint(false); }
  function del(id){ var l=myL(), arr=(l.pendingExp||[]).some(function(e){ return e.id===id; })?l.pendingExp:l.expenses, i=(arr||[]).findIndex(function(e){ return e.id===id; }); if(i<0) return; arr.splice(i,1); persist(); sToast('Expense removed'); paint(false); }
  window.ctDel=function(id){ del(id); };
})();

