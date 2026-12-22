/* Payout breakdown: choose the period (this month, last month, any past month, all time) from a smooth dropdown; panels update in place */
(function(){
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var st={mode:'this',key:null}, dd=null, orig=window.renderBreakdownBody;
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function P2(n){ return (n<10?'0':'')+n; }
  function mk(d){ var x=new Date(d); return isNaN(x)?null:x.getFullYear()+'-'+P2(x.getMonth()+1); }
  function cur(){ return mk(new Date()); }
  function last(){ var d=new Date(); return mk(new Date(d.getFullYear(),d.getMonth()-1,1)); }
  function kl(k){ var p=k.split('-'); return MF[+p[1]-1]+' '+p[0]; }
  function hk(label){ var m=/^([A-Za-z]{3})[a-z]*\s+(20\d\d)/.exec(String(label||'')); if(!m) return null; var i=MS.indexOf(m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()); return i<0?null:m[2]+'-'+P2(i+1); }
  function ek(e){ return (e.date&&mk(e.date))||cur(); }
  function selKey(){ return st.mode==='this'?cur():st.mode==='last'?last():st.mode==='month'?st.key:null; }
  function pName(k){ return k===null?'All time':k===cur()?'This month':k===last()?'Last month':kl(k); }
  function paidFor(t,k){ var c=cur(), s=0, h=t.history||[]; if(k===null){ s+=+t.paid||0; h.forEach(function(r){ if(hk(r.month)!==c) s+=+r.paid||0; }); return s; } if(k===c) return +t.paid||0; h.forEach(function(r){ if(hk(r.month)===k) s+=+r.paid||0; }); return s; }
//#if app
  function myL(id){ var ag=role()==='agent'||role()==='finance', want=id||(ag?window.__rfPayLL:session.landlordId); if(ag&&want==='all'&&window.rfAllLandlord) return window.rfAllLandlord(); return (DATA.landlords||[]).filter(function(l){ return l.id===want; })[0]||DATA.landlords[0]; }
  function figs(l,k){ var coll=0, ex=0, n=0, sec=0, nsec=0; (l.tenants||[]).forEach(function(t){ coll+=paidFor(t,k); }); (l.expenses||[]).forEach(function(e){ if(k===null||ek(e)===k){ ex+=+e.amount||0; n++; if(/security|guard/i.test(String(e.label||e.cat||''))){ sec+=+e.amount||0; nsec++; } } });
    var cc=Math.round(coll*(+l.caretakerRate||0)), ac=Math.round(coll*(+l.commissionRate||0)); return {coll:coll,ex:ex,n:n,sec:sec,nsec:nsec,net:coll-cc-ac-ex}; }
//#else
  function myL(id){ return (DATA.landlords||[]).filter(function(l){ return l.id===(id||session.landlordId); })[0]||DATA.landlords[0]; }
  function figs(l,k){ var coll=0, ex=0, n=0; (l.tenants||[]).forEach(function(t){ coll+=paidFor(t,k); }); (l.expenses||[]).forEach(function(e){ if(k===null||ek(e)===k){ ex+=+e.amount||0; n++; } });
    var cc=Math.round(coll*(+l.caretakerRate||0)), ac=Math.round(coll*(+l.commissionRate||0)); return {coll:coll,ex:ex,n:n,net:coll-cc-ac-ex}; }
//#endif
  function firstKey(l){ var f=cur(); (l.expenses||[]).forEach(function(e){ var k=ek(e); if(k<f) f=k; }); (l.tenants||[]).forEach(function(t){ (t.history||[]).forEach(function(h){ var k=hk(h.month); if(k&&k<f) f=k; }); }); return f; }
  /* run the original page for one period, into a hidden holder or the real page, then put the real data back */
  function runOrig(l,k,holder){
//#if app
    if(l&&l.id==='all'){ (holder||document.getElementById('main')).innerHTML='<div class="page-fade"><div class="topline"><div><h1>Earnings</h1></div></div></div>'; return; }
//#endif
    var allE=l.expenses||[], saveP=(l.tenants||[]).map(function(t){ return t.paid; }), real=holder&&document.getElementById('main');
    try{ if(window.rfCareApply) rfCareApply(); }catch(e){}
    if(holder){ real.id='main-live'; holder.id='main'; }
    try{ l.expenses=allE.filter(function(e){ return k===null||ek(e)===k; }); if(k!==cur()) (l.tenants||[]).forEach(function(t){ t.paid=paidFor(t,k); }); orig.call(window,l.id); }
    finally{ l.expenses=allE; (l.tenants||[]).forEach(function(t,i){ t.paid=saveP[i]; }); if(holder){ holder.id='bd-tmp'; real.id='main'; } } }
  function relabel(root,l,k){ var sub=root.querySelector('.net-hero-sub'); if(sub){ var f=figs(l,k); sub.textContent=money(f.coll)+' collected · '+(k===null?'since the system started':kl(k===cur()?cur():k)); }
    [].forEach.call(root.querySelectorAll('.panel-head'),function(h){ if(/^This month/.test(h.textContent)) h.textContent=(k===null?'All time':pName(k)==='This month'?'This month':kl(k))+', '+l.name; }); }
  /* ---- dropdown (same look and menu as the Expenses page) ---- */
  function avTxt(k){ return k===null?'∞':MS[+(k||cur()).split('-')[1]-1].toUpperCase(); }
  function btnHTML(l){ var k=selKey(), f=figs(l,k); return '<button type="button" class="exp-pick" id="bdPickBtn" aria-haspopup="listbox" aria-expanded="false" onclick="rfBd.dd()"><span class="exp-pick-av" id="bdAv">'+avTxt(k)+'</span><span class="exp-pick-tx"><small>Payout for</small><b id="bdName">'+E(pName(k))+'</b></span><span class="exp-pick-amt" id="bdAmt">'+money(f.net)+'</span><svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>'; }
  function syncBtn(l){ var k=selKey(), f=figs(l,k), s=function(i,v){ var e=document.getElementById(i); if(e) e.textContent=v; }; s('bdAv',avTxt(k)); s('bdName',pName(k)); s('bdAmt',money(f.net)); }
  function items(l){ var c=cur(), lk=last(), first=firstKey(l), out=[], all=figs(l,null);
    var mx=1; var months=[], d=new Date(); d.setDate(1); var guard=0; while(guard++<60){ var k=mk(d); months.push(k); if(k<=first&&guard>=3) break; d.setMonth(d.getMonth()-1); }
    var fm={}; months.forEach(function(k){ fm[k]=figs(l,k); mx=Math.max(mx,fm[k].coll); });
    var row=function(id,name,meta,f,av,bar,sec){ return {k:id,name:name,meta:meta,net:f.net,av:av,bar:bar,sec:sec}; };
    var meta=function(f){ return f.coll||f.n?(f.n+' expense'+(f.n===1?'':'s')+' · collected '+money(f.coll)):'No rent recorded'; };
    out.push(row('this','This month',meta(fm[c]),fm[c],MS[+c.slice(5)-1].toUpperCase(),fm[c].coll/mx)); if(fm[lk]) out.push(row('last','Last month',meta(fm[lk]),fm[lk],MS[+lk.slice(5)-1].toUpperCase(),fm[lk].coll/mx));
    out.push(row('all','All time','Since '+kl(first)+' · collected '+money(all.coll),all,'∞',1));
    months.filter(function(k){ return k!==c&&k!==lk; }).forEach(function(k,i){ out.push(row(k,kl(k),meta(fm[k]),fm[k],MS[+k.slice(5)-1].toUpperCase(),fm[k].coll/mx,i===0?'Earlier months':null)); }); return out; }
  function selId(){ return st.mode==='month'?st.key:st.mode; }
  var calY=null;
  function kfmt(n){ var neg=n<0, a=Math.abs(Math.round(n||0)), t=a>=1000000?(Math.round(a/100000)/10)+'M':a>=1000?(Math.round(a/100)/10)+'k':String(a); return (neg?'−':'')+t; }
  function ddRender(){ var box=document.getElementById('bdCal'); if(!box) return; var l=myL(), c=cur(), first=firstKey(l), fy=+first.slice(0,4), cy=+c.slice(0,4), sel=selKey(), m, k, f;
    if(calY==null) calY=sel?+sel.slice(0,4):cy; calY=Math.max(fy,Math.min(cy,calY));
    var fm={}, mx=1, yNet=0, yColl=0; for(m=1;m<=12;m++){ k=calY+'-'+P2(m); if(k<=c){ f=figs(l,k); fm[k]=f; mx=Math.max(mx,f.coll); yNet+=f.net; yColl+=f.coll; } }
    var cells='';
    for(m=1;m<=12;m++){ k=calY+'-'+P2(m); var fut=k>c, f2=fm[k]||{coll:0,n:0,net:0}, has=!fut&&(f2.coll||f2.n), on=(k===sel), h=has?Math.max(.25,f2.coll/mx):0;
      cells+='<button type="button" class="xc-m'+(on?' on':'')+(k===c?' now':'')+(has?' has':'')+(has&&f2.net<0?' neg':'')+(fut?' fut':'')+'" style="--h:'+h.toFixed(2)+'"'+(fut?' disabled':'')+' aria-pressed="'+on+'" onclick="rfBd.pick(\''+k+'\')"><span class="xc-n">'+MS[m-1]+'</span><span class="xc-v">'+(has?kfmt(f2.net):(fut?'':'—'))+'</span></button>'; }
    var chip=function(key,label,onc){ return '<button type="button" class="xc-q'+(onc?' on':'')+'" onclick="rfBd.pick(\''+key+'\')">'+label+'</button>'; };
    box.innerHTML='<div class="xc-quick">'+chip('this','This month',st.mode==='this')+chip('last','Last month',st.mode==='last')+chip('all','All time',st.mode==='all')+'</div>'
      +'<div class="xc-yr"><button type="button" class="xc-nav" aria-label="Previous year" '+(calY<=fy?'disabled':'')+' onclick="rfBd.yr(-1)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>'
      +'<div class="xc-yt"><b>'+calY+'</b><small>'+(yColl?'Payout '+money(yNet)+' · collected '+money(yColl):'No rent recorded')+'</small></div>'
      +'<button type="button" class="xc-nav" aria-label="Next year" '+(calY>=cy?'disabled':'')+' onclick="rfBd.yr(1)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>'
      +'<div class="xc-grid">'+cells+'</div>'
      +'<div class="xc-foot"><span><i class="xc-dot"></i>Shaded by rent collected</span><span>Your payout in KSh</span></div>'; }
  function ddYear(d){ calY=(calY==null?+cur().slice(0,4):calY)+d; ddRender(); }
  function ddKey(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); ddClose(); } }
  function ddClose(){ if(!dd) return; var b=dd.back, m=dd.menu; dd=null; b.classList.remove('on'); m.classList.remove('on'); var btn=document.getElementById('bdPickBtn'); if(btn) btn.setAttribute('aria-expanded','false'); document.removeEventListener('keydown',ddKey,true); setTimeout(function(){ b.remove(); m.remove(); },320); }
  function ddOpen(){ var btn=document.getElementById('bdPickBtn'); if(!btn) return; var back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',ddClose); var menu=document.createElement('div'); menu.className='exp-dd-menu'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Choose a period');
    calY=null; menu.classList.add('xc-menu','bd-menu'); menu.innerHTML='<div class="exp-dd-grab"></div><div class="exp-dd-head"><b>Choose a period</b><button type="button" aria-label="Close" onclick="rfBd.ddClose()">✕</button></div><div class="xc-body" id="bdCal"></div>';
    document.body.append(back,menu); dd={back:back,menu:menu};
    if(innerWidth>600){ var r=btn.getBoundingClientRect(); menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,340),460)+'px'; menu.style.maxHeight=Math.max(240,Math.min(460,innerHeight-r.bottom-24))+'px'; }
    ddRender(); btn.setAttribute('aria-expanded','true'); requestAnimationFrame(function(){ back.classList.add('on'); menu.classList.add('on'); }); document.addEventListener('keydown',ddKey,true); }
  /* ---- the page ---- */
  window.renderBreakdownBody=function(id){
//#if app
    var l=myL(id); if(['landlord','agent','finance'].indexOf(role())<0||typeof orig!=='function'||!l) return orig&&orig.apply(this,arguments);
    if(role()!=='landlord') window.__rfPayLL=l.id;
//#else
    var l=myL(id); if(role()!=='landlord'||typeof orig!=='function'||!l) return orig&&orig.apply(this,arguments);
//#endif
    var pf=document.querySelector('#main .page-fade');
    if(pf&&pf.querySelector('#bdPickBtn')){ refresh(l); return; }
    ddClose(); st.mode='this'; st.key=null; runOrig(l,selKey());
//#if app
    var pf2=document.querySelector('#main .page-fade'), tl=pf2&&pf2.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend','<div class="bd-pickrow">'+((role()==='agent'||role()==='finance')?window.rfLLBtn('renderAgentBreakdownFor',l):'')+btnHTML(l)+'</div>'); relabel(document.getElementById('main'),l,selKey()); };
//#else
    var pf2=document.querySelector('#main .page-fade'), tl=pf2&&pf2.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend','<div class="bd-pickrow">'+btnHTML(l)+'</div>'); relabel(document.getElementById('main'),l,selKey()); };
//#endif
  function swap(pf,tp,find){ var o=find(pf), n=find(tp); if(n){ n.classList.add('xp-in'); if(o) o.replaceWith(n); else pf.appendChild(n); } else if(o) o.remove(); }
  function heroOf(r){ return r.querySelector('.net-hero')||r.querySelector('.panel'); }
  function listOf(r){ var ps=[].slice.call(r.querySelectorAll('.panel')); return ps.filter(function(p){ var h=p.querySelector('.panel-head'); return h&&/,/.test(h.textContent)&&p.querySelector('.breakdown'); })[0]; }
  function refresh(l){ var main=document.getElementById('main'), pf=main&&main.querySelector('.page-fade'); if(!pf) return; var tmp=document.createElement('div'); tmp.id='bd-tmp'; tmp.style.display='none'; document.body.appendChild(tmp);
    try{ runOrig(l,selKey(),tmp); }catch(e){ tmp.remove(); return; } var tp=tmp.querySelector('.page-fade'); if(!tp){ tmp.remove(); return; } relabel(tp,l,selKey());
    swap(pf,tp,function(r){ return r.querySelector('.net-hero'); }); swap(pf,tp,listOf); tmp.remove(); syncBtn(l); try{ if(window.rfRgSync) rfRgSync(l); }catch(e){} }
  window.rfBdFigs=function(l){ return figs(l,selKey()); };
//#if app
  window.rfBdPaidFor=paidFor; window.rfBdKey=selKey; window.rfBdCur=cur; window.rfBdMonthName=function(k){ return MS[+k.split('-')[1]-1]; }; window.rfBdPrev=function(n){ var d=new Date(); return mk(new Date(d.getFullYear(),d.getMonth()-n,1)); };
//#endif
  window.rfBd={ dd:function(){ dd?ddClose():ddOpen(); }, ddClose:ddClose, ddRender:ddRender, yr:ddYear,
    pick:function(k){ var c=cur(); if(k==='this'||k===c){ st.mode='this'; st.key=null; } else if(k==='last'||k===last()){ st.mode='last'; st.key=null; } else if(k==='all'){ st.mode='all'; st.key=null; } else { st.mode='month'; st.key=k; } ddClose(); refresh(myL()); } };
})();

