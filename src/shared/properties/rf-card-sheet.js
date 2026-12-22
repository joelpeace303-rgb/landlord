/* Overview status cards (Paid in full / Partial / Overdue) open a tenant popup. */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var K=function(n){ try{ return money(n); }catch(e){ return 'KSh '+Math.round(n).toLocaleString(); } };
  var STL={paid:['Paid in full','#4fae9b'],partial:['Part-paid','#E0A458'],overdue:['Nothing paid','#E2655B']};
  window.lhSheet=function(kind,plotId){
    var scope=window.__lhScope||DATA.landlords||[]; if(!scope.length) return; var l=scope[0];
    var T=scope.reduce(function(a,x){ return a.concat((x.tenants||[]).map(function(t){ t=Object.assign({},t); t.__l=x; return t; })); },[]).filter(function(t){ return kind==='plot'?String(t.plot)===String(plotId):t.status===kind; });
    var title=kind==='plot'?(((l.plots||[]).filter(function(x){ return String(x.id)===String(plotId); })[0]||{}).name||'Property'):STL[kind][0];
    var col=kind==='plot'?'#2E6B62':STL[kind][1];
    var order={overdue:0,partial:1,paid:2}; T=T.slice().sort(function(a,b){ return (order[a.status]-order[b.status])||((b.rent-b.paid)-(a.rent-a.paid)); });
    var tot=T.reduce(function(a,t){ return a+(+t.rent||0); },0), got=T.reduce(function(a,t){ return a+(+t.paid||0); },0);
    var ini=function(n){ return String(n||'?').split(/\s+/).map(function(w){ return w[0]; }).join('').slice(0,2).toUpperCase(); };
    var pn=function(t){ return ((t.__l.plots||[]).filter(function(x){ return String(x.id)===String(t.plot); })[0]||{}).name||'Other'; };
    var row=function(t){ var c=STL[t.status]||STL.paid, rent=+t.rent||0, paid=+t.paid||0, left=Math.max(0,rent-paid), pc=rent?Math.min(100,Math.round(paid/rent*100)):0;
      var due=''; try{ due=t.due?' · due '+dueLabel(t.due).replace(' of month',''):''; }catch(e){}
      return '<div class="lh-tr s-'+t.status+'" role="button" tabindex="0" style="--c:'+c[1]+';--p:'+pc+'" data-a="'+E(t.acct)+'" data-q="'+E((t.name+' '+t.unit+' '+pn(t)).toLowerCase())+'">'
        +'<span class="lh-av" title="'+E(t.name)+'"><b>'+pc+'%</b></span>'
        +'<span class="lh-ti"><b>'+E(t.name)+'</b><small><em class="lh-unit">'+E(t.unit)+'</em>'+(scope.length>1?E(t.__l.name):E(pn(t)))+E(due)+'</small>'
        +'<span class="lh-pb"><i></i></span></span>'
        +'<span class="lh-tm"><b>'+K(left&&t.status!=='paid'?left:paid)+'</b><small>'+(t.status==='paid'?'paid in full':(t.status==='overdue'?'nothing paid':'still owes'))+'</small>'
        +(t.status!=='paid'?'<button type="button" class="lh-rem" data-a="'+E(t.acct)+'">Remind</button>':'')+'</span>'
        +'<span class="lh-go">›</span></div>'; };
    var groups={}, gk=[]; T.forEach(function(t){ var k=kind==='plot'?'':pn(t); if(!groups[k]){ groups[k]=[]; gk.push(k); } groups[k].push(t); });
    gk.sort();
    var rows=T.length?gk.map(function(k){ var g=groups[k], gs=g.reduce(function(a,t){ return a+(+t.paid||0); },0);
      return '<section class="lh-g">'+(k?'<div class="lh-gh"><span>'+E(k)+'</span><em>'+g.length+' · '+K(gs)+'</em></div>':'')+g.map(row).join('')+'</section>'; }).join('')
      :'<div class="lh-empty">No tenants here yet.</div>';
    var pc=tot?Math.round(got/tot*100):0;
    var old=document.getElementById('lhSheet'); if(old) old.remove();
    var el=document.createElement('div'); el.id='lhSheet'; el.className='lh-ov';
    el.innerHTML='<div class="lh-sheet" role="dialog" aria-modal="true" style="--c:'+col+'"><div class="lh-grab"></div>'
      +'<div class="lh-sh-head"><div><div class="lh-sh-t">'+E(title)+'<span class="lh-n">'+T.length+'</span></div><div class="lh-sh-s"><b>'+K(got)+'</b> of '+K(tot)+' rent · '+pc+'%</div></div><button type="button" class="lh-x" aria-label="Close">✕</button></div>'
      +'<div class="lh-prog"><i style="width:'+pc+'%"></i></div>'
      +(T.length>6?'<input class="lh-q" type="search" placeholder="Search name, unit or plot" autocomplete="off">':'')
      +'<div class="lh-list">'+rows+'<div class="lh-empty lh-none" hidden>No match.</div></div>'
      +(kind==='plot'?'':'<button type="button" class="lh-more">Open in Collections</button>')+'</div>';
    document.body.appendChild(el); requestAnimationFrame(function(){ el.classList.add('on'); });
    var sh=el.querySelector('.lh-sheet'), lst=el.querySelector('.lh-list'), closed=false;
    var close=function(){ if(closed) return; closed=true; sh.style.transform=''; sh.style.transition=''; el.style.background=''; el.classList.remove('on'); el.classList.add('out'); document.removeEventListener('keydown',esc); setTimeout(function(){ el.remove(); },420); };
    /* iPhone-style drag to dismiss: grab the handle/header (or pull the list down when it is at the top) */
    (function(){ var y0=0,dy=0,t0=0,drag=false,armed=false,wide=function(){ return window.innerWidth>700; };
      function start(e){ if(wide()) return; var inList=e.target.closest('.lh-list'); if(inList&&lst.scrollTop>0) return; if(e.target.closest('.lh-x,.lh-q,.lh-more')) return; armed=true; drag=false; y0=e.clientY; t0=Date.now(); dy=0; }
      function move(e){ if(!armed) return; dy=e.clientY-y0; if(!drag){ if(Math.abs(dy)<6) return; if(dy<0){ armed=false; return; } drag=true; sh.style.transition='none'; try{ sh.setPointerCapture(e.pointerId); }catch(x){} }
        var d=dy>0?dy:dy/4; sh.style.transform='translateY('+d+'px)'; el.style.background='rgba(0,0,0,'+(.55*Math.max(0,1-d/sh.offsetHeight))+')'; e.preventDefault(); }
      function end(){ if(!armed) return; armed=false; if(!drag) return; var v=dy/Math.max(1,Date.now()-t0);
        if(dy>sh.offsetHeight*.28||v>.6){ sh.style.transition='transform .32s cubic-bezier(.32,.72,0,1)'; sh.style.transform='translateY(105%)'; el.style.background='rgba(0,0,0,0)'; closed=true; document.removeEventListener('keydown',esc); setTimeout(function(){ el.remove(); },340); }
        else{ sh.style.transition='transform .45s cubic-bezier(.34,1.4,.64,1)'; sh.style.transform=''; el.style.background=''; } drag=false; }
      sh.addEventListener('pointerdown',start); sh.addEventListener('pointermove',move,{passive:false}); sh.addEventListener('pointerup',end); sh.addEventListener('pointercancel',end); })();
    var esc=function(e){ if(e.key==='Escape') close(); }; document.addEventListener('keydown',esc);
    el.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('lh-tr')){ e.preventDefault(); e.target.click(); } });
    var q=el.querySelector('.lh-q'); if(q) q.addEventListener('input',function(){ var v=q.value.trim().toLowerCase(), any=false; [].forEach.call(el.querySelectorAll('.lh-tr'),function(r){ var m=!v||r.getAttribute('data-q').indexOf(v)>-1; r.hidden=!m; if(m) any=true; }); [].forEach.call(el.querySelectorAll('.lh-g'),function(g){ g.hidden=!g.querySelector('.lh-tr:not([hidden])'); }); el.querySelector('.lh-none').hidden=any; });
    el.addEventListener('click',function(e){ if(e.target===el||e.target.closest('.lh-x')) return close();
      var m=e.target.closest('.lh-more'); if(m){ close(); return lhGo(kind==='plot'?'all':kind); }
      var rm=e.target.closest('.lh-rem'); if(rm){ var ra=rm.getAttribute('data-a'); close(); return setTimeout(function(){ try{ rfRemind(ra); }catch(x){} },160); }
      var r=e.target.closest('.lh-tr'); if(r){ var a=r.getAttribute('data-a'); close(); setTimeout(function(){ try{ showTenantHistory(a); }catch(x){} },120); } });
  };
  window.lhGo=function(f){ var it=[].slice.call(document.querySelectorAll('#navItems .nav-item')).filter(function(i){ return /^\s*Collections/i.test(i.textContent); })[0]; if(it) it.click(); else try{ renderAgentCollections(); }catch(e){} setTimeout(function(){ try{ setCollFilter(f); }catch(e){} },60); };
  function wrap(n,scopeFn){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ try{ window.__lhScope=scopeFn.apply(this,arguments); }catch(e){ window.__lhScope=null; } return o.apply(this,arguments); }; }
  wrap('renderLandlordOverview',function(id){ var ls=DATA.landlords||[]; var l=ls.filter(function(x){ return String(x.id)===String(id); })[0]||ls[0]; return l?[l]:null; });
  wrap('renderAgentOverview',function(){ return null; });
  document.addEventListener('click',function(e){
    var c=e.target.closest&&e.target.closest('.ov-gcards > *'); if(!c||e.target.closest('a,button')) return;
    var t=(c.querySelector('.ov-gl,.gc-l,[class*=label]')||c).textContent.toLowerCase();
    var k=/paid in full/.test(t)?'paid':/partial/.test(t)?'partial':/overdue/.test(t)?'overdue':null; if(k) lhSheet(k);
  });
})();
