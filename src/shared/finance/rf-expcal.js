/* Landlord Expenses: smooth period dropdown (like the agent's landlord picker), in-place updates, add dated expenses */
(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var st={mode:'this',key:null,add:false}, dd=null, orig=window.renderLandlordExpenses;
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function P2(n){ return (n<10?'0':'')+n; }
  function mk(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+P2(x.getMonth()+1); }
  function curKey(){ return mk(new Date()); }
  function lastKey(){ var d=new Date(); return mk(new Date(d.getFullYear(),d.getMonth()-1,1)); }
  function kLabel(k){ var p=k.split('-'); return MF[+p[1]-1]+' '+p[0]; }
  function hKey(label){ var m=/^([A-Za-z]{3})[a-z]*\s+(20\d\d)/.exec(String(label||'')); if(!m) return null; var i=MS.indexOf(m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()); return i<0?null:m[2]+'-'+P2(i+1); }
  function eKey(e){ return (e.date&&mk(e.date))||curKey(); }
  function selKey(){ return st.mode==='this'?curKey():st.mode==='last'?lastKey():st.mode==='month'?st.key:null; }
  function paidFor(t,k){ var cur=curKey(), s=0, hist=t.history||[];
    if(k===null){ s+=+t.paid||0; hist.forEach(function(h){ if(hKey(h.month)!==cur) s+=+h.paid||0; }); return s; }
    if(k===cur) return +t.paid||0; hist.forEach(function(h){ if(hKey(h.month)===k) s+=+h.paid||0; }); return s; }
//#if app
  function myL(id){ var ag=role()==='agent'||role()==='finance', want=id||(ag?(typeof expensesLandlordId!=='undefined'&&expensesLandlordId):session.landlordId); return (DATA.landlords||[]).filter(function(l){ return l.id===want; })[0]||DATA.landlords[0]; }
//#else
  function myL(id){ return (DATA.landlords||[]).filter(function(l){ return l.id===(id||session.landlordId); })[0]||DATA.landlords[0]; }
//#endif
  function save(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  function totals(all){ var m={}; all.forEach(function(e){ var k=eKey(e); m[k]=(m[k]||0)+(+e.amount||0); }); return m; }
  function periodTotal(all,k){ return all.reduce(function(a,e){ return (k===null||eKey(e)===k)?a+(+e.amount||0):a; },0); }
  function pName(k){ return k===null?'All time':k===curKey()?'This month':k===lastKey()?'Last month':kLabel(k); }
  /* ---- run the original page for one period (own data, then restore) ---- */
  function runOrig(l,key,target){
    var all=l.expenses||[], rows=all.filter(function(e){ return key===null||eKey(e)===key; }), coll=0, saveP=(l.tenants||[]).map(function(t){ return t.paid; }), sa=window.setActiveNav, real=target&&document.getElementById('main'), saveId=null;
    (l.tenants||[]).forEach(function(t){ coll+=paidFor(t,key); });
    if(target){ real.id='main-live'; target.id='main'; }
    window.setActiveNav=function(el){ if(!target&&sa) return sa.call(this,el); };
    try{ l.expenses=rows; if(key!==curKey()) (l.tenants||[]).forEach(function(t){ t.paid=paidFor(t,key); }); orig.call(window,l.id); }
    finally{ l.expenses=all; (l.tenants||[]).forEach(function(t,i){ t.paid=saveP[i]; }); window.setActiveNav=sa; if(target){ target.id='xp-tmp'; real.id='main'; } }
    return coll; }
  function labelFix(root,l,key,first){ var lab=root.querySelector('.net-hero-label'), cur=curKey(); if(lab) lab.textContent='Total expenses · '+(key===null?'since the system started ('+kLabel(first)+')':kLabel(key===cur?cur:key))+' — '+l.name; }
  /* ---- the dropdown button + menu (same look as the agent's landlord picker) ---- */
  function pickerHTML(l){ var all=l.expenses||[], key=selKey();
    return '<button type="button" class="exp-pick" id="xpPickBtn" aria-haspopup="listbox" aria-expanded="false" onclick="rfXp.dd()"><span class="exp-pick-av" id="xpAv">'+avTxt(key)+'</span><span class="exp-pick-tx"><small>Period</small><b id="xpName">'+E(pName(key))+'</b></span><span class="exp-pick-amt" id="xpAmt">'+money(periodTotal(all,key))+'</span><svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>'; }
  function avTxt(k){ return k===null?'∞':MS[+(k||curKey()).split('-')[1]-1].toUpperCase(); }
  function syncPicker(l){ var all=l.expenses||[], key=selKey(), s=function(id,v){ var e=document.getElementById(id); if(e) e.textContent=v; }; s('xpAv',avTxt(key)); s('xpName',pName(key)); s('xpAmt',money(periodTotal(all,key))); }
  function firstKey(all,l){ var ks=Object.keys(totals(all)).sort(), f=ks[0]||curKey(); (l.tenants||[]).forEach(function(t){ (t.history||[]).forEach(function(h){ var k=hKey(h.month); if(k&&k<f) f=k; }); }); return f; }
  function menuItems(l){ var all=l.expenses||[], tot=totals(all), cur=curKey(), lastK=lastKey(), first=firstKey(all,l), sum=periodTotal(all,null), mx=Math.max.apply(null,Object.keys(tot).map(function(k){return tot[k];}).concat([1])), out=[];
    out.push({k:'this',name:'This month',meta:kLabel(cur),t:tot[cur]||0,av:MS[+cur.slice(5)-1].toUpperCase(),n:null,bar:(tot[cur]||0)/mx});
    out.push({k:'last',name:'Last month',meta:kLabel(lastK),t:tot[lastK]||0,av:MS[+lastK.slice(5)-1].toUpperCase(),bar:(tot[lastK]||0)/mx});
    out.push({k:'all',name:'All time',meta:'Since '+kLabel(first),t:sum,av:'∞',bar:1});
    var d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-2); var k, guard=0; while(guard++<60){ k=mk(d); if(k<first&&guard>12) break; out.push({k:k,name:kLabel(k),meta:tot[k]!=null?'':'No expenses',t:tot[k]||0,av:MS[+k.slice(5)-1].toUpperCase(),bar:(tot[k]||0)/mx,sec:out.length===3?'Earlier months':null}); d.setMonth(d.getMonth()-1); }
    var cnt={}; all.forEach(function(e){ var kk=eKey(e); cnt[kk]=(cnt[kk]||0)+1; }); out.forEach(function(o){ var kk=o.k==='this'?cur:o.k==='last'?lastK:o.k; if(o.k==='all') o.meta=o.meta+' · '+all.length+' item'+(all.length===1?'':'s'); else if(cnt[kk]) o.meta=cnt[kk]+' item'+(cnt[kk]===1?'':'s')+(sum?' · '+Math.round(o.t/sum*100)+'% of all':''); });
    return out; }
  function selId(){ return st.mode==='month'?st.key:st.mode; }
  var calY=null;
  function kfmt(n){ n=Math.round(n||0); return n>=1000000?(Math.round(n/100000)/10)+'M':n>=1000?(Math.round(n/100)/10)+'k':String(n); }
  function ddRender(){ var box=document.getElementById('xpCal'); if(!box) return; var l=myL(), all=l.expenses||[], tot=totals(all), cur=curKey(), first=firstKey(all,l), fy=+first.slice(0,4), cy=+cur.slice(0,4), sel=selKey(), m, k;
    if(calY==null) calY=sel?+sel.slice(0,4):cy; calY=Math.max(fy,Math.min(cy,calY));
    var mx=1, yt=0, yn=0; for(m=1;m<=12;m++){ k=calY+'-'+P2(m); mx=Math.max(mx,tot[k]||0); yt+=tot[k]||0; }
    all.forEach(function(e){ if(eKey(e).slice(0,4)==String(calY)) yn++; });
    var cells='';
    for(m=1;m<=12;m++){ k=calY+'-'+P2(m); var v=tot[k]||0, fut=k>cur, on=(k===sel), isCur=(k===cur), h=v?Math.max(.25,v/mx):0;
      cells+='<button type="button" class="xc-m'+(on?' on':'')+(isCur?' now':'')+(v?' has':'')+(fut?' fut':'')+'" style="--h:'+h.toFixed(2)+'"'+(fut?' disabled':'')+' aria-pressed="'+on+'" onclick="rfXp.pick(\''+k+'\')"><span class="xc-n">'+MS[m-1]+'</span><span class="xc-v">'+(v?kfmt(v):(fut?'':'—'))+'</span></button>'; }
    var chip=function(key,label,onc){ return '<button type="button" class="xc-q'+(onc?' on':'')+'" onclick="rfXp.pick(\''+key+'\')">'+label+'</button>'; };
    box.innerHTML='<div class="xc-quick">'+chip('this','This month',st.mode==='this')+chip('last','Last month',st.mode==='last')+chip('all','All time',st.mode==='all')+'</div>'
      +'<div class="xc-yr"><button type="button" class="xc-nav" aria-label="Previous year" '+(calY<=fy?'disabled':'')+' onclick="rfXp.yr(-1)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>'
      +'<div class="xc-yt"><b>'+calY+'</b><small>'+(yn?money(yt)+' · '+yn+' expense'+(yn===1?'':'s'):'No expenses')+'</small></div>'
      +'<button type="button" class="xc-nav" aria-label="Next year" '+(calY>=cy?'disabled':'')+' onclick="rfXp.yr(1)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>'
      +'<div class="xc-grid">'+cells+'</div>'
      +'<div class="xc-foot"><span><i class="xc-dot"></i>Shaded months have expenses</span><span>Amounts in KSh</span></div>'; }
  function ddYear(d){ calY=(calY==null?+curKey().slice(0,4):calY)+d; ddRender(); }
  function ddClose(){ if(!dd) return; var b=dd.back, m=dd.menu; dd=null; b.classList.remove('on'); m.classList.remove('on'); var btn=document.getElementById('xpPickBtn'); if(btn) btn.setAttribute('aria-expanded','false'); document.removeEventListener('keydown',ddKey,true); setTimeout(function(){ b.remove(); m.remove(); },320); }
  function ddKey(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); ddClose(); } }
  function ddOpen(){ var btn=document.getElementById('xpPickBtn'); if(!btn) return; var back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',ddClose);
    var menu=document.createElement('div'); menu.className='exp-dd-menu'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Choose a period');
    calY=null; menu.classList.add('xc-menu'); menu.innerHTML='<div class="exp-dd-grab"></div><div class="exp-dd-head"><b>Choose a period</b><button type="button" aria-label="Close" onclick="rfXp.ddClose()">✕</button></div><div class="xc-body" id="xpCal"></div>';
    document.body.append(back,menu); dd={back:back,menu:menu};
    if(innerWidth>600){ var r=btn.getBoundingClientRect(); menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,340),460)+'px'; menu.style.maxHeight=Math.max(240,Math.min(460,innerHeight-r.bottom-24))+'px'; }
    ddRender(); btn.setAttribute('aria-expanded','true'); requestAnimationFrame(function(){ back.classList.add('on'); menu.classList.add('on'); }); document.addEventListener('keydown',ddKey,true); }
  /* ---- first draw (arriving on the page) ---- */
  function shell(l){ var pf=document.querySelector('#main .page-fade'); if(!pf) return; var tl=pf.querySelector('.topline'), all=l.expenses||[];
    var cats=Object.keys(all.reduce(function(a,e){ a[String(e.label).trim()]=1; return a; },{})).map(function(c){ return '<option value="'+E(c)+'">'; }).join(''), today=new Date().toISOString().slice(0,10);
//#if app
    var sw=(role()==='agent'||role()==='finance')?window.rfLLBtn('rfXpPickLL',l):'';
    var bar='<div class="xp-bar"><div class="xp-row">'+sw+pickerHTML(l)+'<button type="button" class="xp-c pri" id="xpAddBtn" onclick="rfXp.addToggle()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add expense</span></button></div>'
//#else
    var bar='<div class="xp-bar"><div class="xp-row">'+pickerHTML(l)+'<button type="button" class="xp-c pri" id="xpAddBtn" onclick="rfXp.addToggle()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add expense</span></button></div>'
//#endif
      +'<div class="xp-fw" id="xpFW"><div class="xp-fi"><div class="panel xp-form"><div class="xp-fr"><label>What for<input id="xpL" list="xpCats" placeholder="e.g. Water, Plumbing" autocomplete="off"></label><label>Amount (KSh)<input id="xpA" type="number" inputmode="numeric" min="0" placeholder="e.g. 2500"></label><label>Date<input id="xpD" type="date" max="'+today+'" value="'+today+'"></label></div><datalist id="xpCats">'+cats+'</datalist><div id="xpE" class="xp-err"></div><div class="xp-fa"><button type="button" class="xp-c" onclick="rfXp.addToggle()">Cancel</button><button type="button" class="xp-c pri" onclick="rfXp.add()">Save expense</button></div><small>Pick an earlier date to record past expenses.</small></div></div></div></div>';
    if(tl) tl.insertAdjacentHTML('afterend',bar);
    /* Month by month and Entries panels removed */ lists(l); labelFix(pf,l,selKey(),firstKey(all,l)); }
  function lists(l){ var all=l.expenses||[], key=selKey(), cur=curKey(), tot=totals(all), first=firstKey(all,l), ks=Object.keys(tot).sort().reverse(); if(ks.indexOf(cur)<0) ks.unshift(cur);
    var mx=Math.max.apply(null,ks.map(function(k){return tot[k]||0;}).concat([1])), sum=periodTotal(all,null), mm=document.getElementById('xpMM'), en=document.getElementById('xpEnt'); if(!mm||!en) return;
    mm.innerHTML='<div class="panel-head">Month by month</div><div class="xp-mrows">'+ks.slice(0,18).map(function(k){ var on=selKey()===k||(k===cur&&st.mode==='this')||(k===lastKey()&&st.mode==='last'); return '<button type="button" class="xp-r'+(on?' on':'')+'" onclick="rfXp.pick(\''+k+'\')"><span>'+kLabel(k)+'</span><i><u style="width:'+Math.round((tot[k]||0)/mx*100)+'%"></u></i><b>'+money(tot[k]||0)+'</b></button>'; }).join('')+'</div><div class="xp-all">Since '+kLabel(first)+': <b>'+money(sum)+'</b> across '+all.length+' expense'+(all.length===1?'':'s')+'</div>';
    var list=all.map(function(e,i){ return {e:e,i:i}; }).filter(function(x){ return key===null||eKey(x.e)===key; }).sort(function(a,b){ return new Date(b.e.date||0)-new Date(a.e.date||0); }).slice(0,40);
    en.innerHTML='<div class="panel-head">Entries · '+E(pName(key))+'</div>'+(list.length?list.map(function(x){ var d=x.e.date?new Date(x.e.date):null; return '<div class="xp-e"><span class="xp-d">'+(d&&!isNaN(d)?d.getDate()+' '+MS[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():''):'No date')+'</span><span class="xp-l">'+E(x.e.label)+(x.e.who&&x.e.by==='caretaker'?'<small>by '+E(x.e.who)+'</small>':'')+'</span><b>'+money(x.e.amount)+'</b><button type="button" class="xp-x" onclick="rfXp.del('+x.i+')" aria-label="Remove">×</button></div>'; }).join(''):'<div class="empty-note">Nothing recorded for this period.</div>'); }
  window.renderLandlordExpenses=function(id){
//#if app
    var l=myL(id); if(['landlord','agent','finance'].indexOf(role())<0||typeof orig!=='function'||!l) return orig&&orig.apply(this,arguments);
    if(role()!=='landlord') expensesLandlordId=l.id;
//#else
    var l=myL(id); if(role()!=='landlord'||typeof orig!=='function'||!l) return orig&&orig.apply(this,arguments);
//#endif
    ddClose(); st.mode='this'; st.key=null; st.add=false; runOrig(l,selKey()); shell(l); };
  /* ---- changing the period: update the panels in place, no page rebuild ---- */
  function swapIn(pf,sel,tmpPf,finder){ var o=finder?finder(pf):pf.querySelector(sel), n=finder?finder(tmpPf):tmpPf.querySelector(sel);
    if(n){ n.classList.add('xp-in'); if(o) o.replaceWith(n); else { var after=pf.querySelector('.exp-hero'); if(after) after.insertAdjacentElement('afterend',n); } } else if(o) o.remove(); }
  function catPanel(root){ return [].slice.call(root.querySelectorAll('.panel')).filter(function(p){ var h=p.querySelector('.panel-head'); return h&&/^By category/.test(h.textContent); })[0]; }
  function refresh(l){ var main=document.getElementById('main'), pf=main&&main.querySelector('.page-fade'); if(!pf||!pf.querySelector('#xpPickBtn')){ window.renderLandlordExpenses(l.id); return; }
    var tmp=document.createElement('div'); tmp.id='xp-tmp'; tmp.style.display='none'; document.body.appendChild(tmp); var coll;
    try{ coll=runOrig(l,selKey(),tmp); } catch(e){ tmp.remove(); window.renderLandlordExpenses(l.id); return; }
    var tp=tmp.querySelector('.page-fade'); if(!tp){ tmp.remove(); return; }
    labelFix(tp,l,selKey(),firstKey(l.expenses||[],l)); /* the category chart stays for every period that has expenses, even with no rent collected */
    swapIn(pf,'.exp-hero',tp); swapIn(pf,'.panel.rg',tp); swapIn(pf,null,tp,catPanel); tmp.remove();
    syncPicker(l); [].forEach.call(pf.querySelectorAll('#xpMM,#xpEnt'),function(e){ e.classList.remove('xp-in'); void e.offsetWidth; e.classList.add('xp-in'); }); lists(l); }
  window.rfXp={
    dd:function(){ dd?ddClose():ddOpen(); }, ddClose:ddClose, ddRender:ddRender, yr:ddYear,
    pick:function(k){ var cur=curKey(); if(k==='this'||k===cur){ st.mode='this'; st.key=null; } else if(k==='last'||k===lastKey()){ st.mode='last'; st.key=null; } else if(k==='all'){ st.mode='all'; st.key=null; } else { st.mode='month'; st.key=k; } ddClose(); refresh(myL()); },
//#if app
    addToggle:function(){ var w=document.getElementById('xpFW'); if(!w) return; st.add=!st.add; w.classList.toggle('on',st.add); var b=document.getElementById('xpAddBtn'); if(b) b.textContent=st.add?'Close':'+ Add expense'; if(st.add) setTimeout(function(){ var i=document.getElementById('xpL'); if(i) i.focus({preventScroll:true}); },260); },
//#else
    addToggle:function(){ if(window.rfExpForm){ rfExpForm(); return; } var w=document.getElementById('xpFW'); if(!w) return; st.add=!st.add; w.classList.toggle('on',st.add); var b=document.getElementById('xpAddBtn'); if(b) b.textContent=st.add?'Close':'+ Add expense'; if(st.add) setTimeout(function(){ var i=document.getElementById('xpL'); if(i) i.focus({preventScroll:true}); },260); },
//#endif
    add:function(){ var l=myL(), lb=document.getElementById('xpL').value.trim(), am=parseFloat(document.getElementById('xpA').value), dt=document.getElementById('xpD').value, er=document.getElementById('xpE');
      if(!lb||!(am>0)||!dt){ er.textContent='Add what it was for, the amount and the date.'; return; } var d=new Date(dt+'T12:00:00'), nw=new Date(), td=nw.getFullYear()+'-'+String(nw.getMonth()+1).padStart(2,'0')+'-'+String(nw.getDate()).padStart(2,'0'); if(isNaN(d)||dt>td){ er.textContent='Pick a date that is not in the future.'; return; } if(dt===td&&d>nw) d=nw; er.textContent='';
      (l.expenses=l.expenses||[]).push({id:'ex'+Date.now(),label:lb,amount:am,date:d.toISOString(),by:'landlord',who:(session&&session.name)||''}); save();
      document.getElementById('xpL').value=''; document.getElementById('xpA').value=''; rfXp.addToggle(); rfXp.pick(mk(d)); if(window.sToast) sToast('Expense added to '+kLabel(mk(d))); },
    del:function(i){ var l=myL(), e=(l.expenses||[])[i]; if(!e||!confirm('Remove "'+e.label+'" ('+money(e.amount)+')?')) return; l.expenses.splice(i,1); save(); refresh(l); } };
})();

