(function(){
  window.__rfExpOn=false;
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('#navItems .nav-item')) window.__rfExpOn=false; },true);
  var oc=window.catCardsHTML;
  window.catCardsHTML=function(cats){
    if(!window.__rfExpOn) return oc.apply(this,arguments);
    var tot=cats.reduce(function(a,c){ return a+c.amount; },0);
    var rows=cats.map(function(c,i){ var col=catColor(c,i);
      return '<div class="bd-row"><span><span class="row-dot" style="background:'+col+'"></span>'+c.label+(c.ph?'<button type="button" class="cat-photo" onclick="ctView(\''+c.ph.l+'\',\''+c.ph.e+'\')">View photo</button>':'')+'</span><span style="color:'+col+'">− '+money(c.amount)+'</span></div>'; }).join('');
    return '<div class="breakdown bd-tiles">'+rows+'<div class="bd-row total"><span><span class="row-dot" style="background:var(--ink)"></span>Total expenses</span><span style="color:var(--red-ink)">− '+money(tot)+'</span></div></div>';
  };
  /* the donut follows the tiles next to it: one slice per expense category, total in the middle */
  window.__rfXg=[];
  window.xgSel=function(el,i){ var r=el.closest('.rg'), d=window.__rfXg[i]; if(!r||!d) return; var c=r.querySelector('.rg-in'); r.classList.add('hov');
    r.querySelectorAll('.rg-seg,.bd-tiles .bd-row').forEach(function(n){ n.classList.toggle('on',n.dataset.i!=null&&+n.dataset.i===i); });
    c.querySelector('small').textContent=d.n; c.querySelector('b').textContent=d.v; c.querySelector('span').textContent=d.p; c.style.setProperty('--c',d.c); };
  window.xgOff=function(el){ var r=el.closest('.rg'); if(!r) return; r.classList.remove('hov'); r.querySelectorAll('.on').forEach(function(n){ n.classList.remove('on'); });
    var c=r.querySelector('.rg-in'), t=r.dataset.t&&JSON.parse(r.dataset.t); c.style.removeProperty('--c'); if(t){ c.querySelector('small').textContent=t.a; c.querySelector('b').textContent=t.b; c.querySelector('span').textContent=t.c; } };
  function chart(rg){
    var tiles=rg.querySelector('.bd-tiles'), svg=rg.querySelector('.rg-donut2 svg'), cen=rg.querySelector('.rg-in'); if(!tiles||!svg||!cen) return;
    var rows=[].slice.call(tiles.querySelectorAll('.bd-row:not(.total):not(.empty)')).map(function(r){
      var f=r.children[0], dot=f&&f.querySelector('.row-dot'), cl=f.cloneNode(true); [].forEach.call(cl.querySelectorAll('.row-dot,button'),function(x){ x.remove(); });
      return {el:r,n:cl.textContent.trim(),v:parseInt((r.children[1].textContent||'').replace(/[^0-9]/g,''),10)||0,c:(dot&&dot.style.background)||'#FF8F7A'}; });
    var tot=rows.reduce(function(a,x){ return a+x.v; },0);
    if(!rows.length||!tot){   /* nothing logged: empty ring, total KSh 0 */
      if(rg.dataset.xg==='empty') return;
      [].forEach.call(svg.querySelectorAll('.rg-seg'),function(c){ c.remove(); }); window.__rfXg=[];
      var t0={a:'Total expenses',b:money(0),c:'0 categories'}; rg.dataset.t=JSON.stringify(t0);
      cen.querySelector('small').textContent=t0.a; cen.querySelector('b').textContent=t0.b; cen.querySelector('span').textContent=t0.c; cen.querySelector('b').style.color='var(--ink-soft)';
      rg.dataset.xg='empty'; return;
    }
    var sig=rows.map(function(x){ return x.n+':'+x.v; }).join('|'); if(rg.dataset.xg===sig) return;
    var k=rows.length, GAP=k>1?1.4:0, st=0;
    window.__rfXg=rows.map(function(x){ return {n:x.n,v:money(x.v),p:Math.round(x.v/tot*100)+'% of expenses',c:x.c}; });
    [].forEach.call(svg.querySelectorAll('.rg-seg'),function(c){ c.remove(); });
    rows.forEach(function(x,i){ var share=x.v/tot*100, len=Math.max(share-GAP,0.01), off=-(st+GAP/2); st+=share;
      var c=document.createElementNS('http://www.w3.org/2000/svg','circle'); c.setAttribute('class','rg-seg'); c.setAttribute('data-i',i); c.setAttribute('cx','110'); c.setAttribute('cy','110'); c.setAttribute('r','84'); c.setAttribute('pathLength','100');
      c.setAttribute('style','--c:'+x.c+';--len:'+len+';stroke-dasharray:'+len+' '+(100-len)+';stroke-dashoffset:'+off+';animation-delay:'+(i*120)+'ms');
      c.setAttribute('onmouseenter','xgSel(this,'+i+')'); c.setAttribute('onmouseleave','xgOff(this)'); c.setAttribute('ontouchstart','xgSel(this,'+i+')'); svg.appendChild(c);
      x.el.dataset.i=i; x.el.style.setProperty('--c',x.c); x.el.setAttribute('onmouseenter','xgSel(this,'+i+')'); x.el.setAttribute('onmouseleave','xgOff(this)'); });
    var t={a:'Total expenses',b:money(tot),c:k+' categor'+(k===1?'y':'ies')}; rg.dataset.t=JSON.stringify(t);
    cen.querySelector('small').textContent=t.a; cen.querySelector('b').textContent=t.b; cen.querySelector('span').textContent=t.c; cen.querySelector('b').style.color='var(--red-ink)';
    rg.dataset.xg=sig;
  }
  /* the tiles take the place of the three cards inside "Where your rent goes"; the separate By category panel is then not needed */
  function fold(){
    try{
      var pf=document.querySelector('#main .page-fade'); if(!pf||!window.__rfExpOn||!pf.querySelector('#xpPickBtn')) return;
      var rg=pf.querySelector('.panel.rg'), list=rg&&rg.querySelector('.rg-list'); if(!list) return;
      var tiles=[].slice.call(pf.querySelectorAll('.bd-tiles')).filter(function(t){ return !rg.contains(t); })[0], host;
      if(tiles){ host=tiles.closest('.panel'); }
      else{   /* a period with nothing logged: same layout, empty */
        host=[].slice.call(pf.querySelectorAll('.panel')).filter(function(p){ var hd=p.querySelector('.panel-head'); return hd&&/^By category/i.test(hd.textContent.trim())&&!rg.contains(p); })[0];
        if(!host) return;
        tiles=document.createElement('div'); tiles.className='breakdown bd-tiles';
        tiles.innerHTML='<div class="bd-row empty xe-empty"><span class="xe-t"><b>No expenses this period</b><small>Nothing has been logged here yet.</small></span><span class="xe-b"><button type="button" onclick="rfXp.addToggle()">+ Add expense</button><button type="button" class="alt" onclick="rfXp.pick(\'last\')">View last month</button></span></div><div class="bd-row total"><span><span class="row-dot" style="background:var(--ink)"></span>Total expenses</span><span style="color:var(--red-ink)">− '+money(0)+'</span></div>';
      }
      list.replaceWith(tiles);
      if(host&&host!==rg&&host.parentNode) host.remove();
    }catch(e){ console.warn(e); }
  }
  function sync(){ fold(); try{ var pf=document.querySelector('#main .page-fade'); var rg=pf&&window.__rfExpOn&&pf.querySelector('#xpPickBtn')&&pf.querySelector('.panel.rg'); if(rg) chart(rg); }catch(e){ console.warn(e); } }
  (function arm(){ var m=document.getElementById('main'); if(!m) return setTimeout(arm,300); new MutationObserver(function(){ sync(); }).observe(m,{childList:true,subtree:true}); })();

  var o=window.renderLandlordExpenses;
  window.renderLandlordExpenses=function(){
//#if app
    var landlord=typeof session!=='undefined'&&session&&['caretaker'].indexOf(session.role)<0;
//#else
    var landlord=typeof session!=='undefined'&&session&&['agent','finance','caretaker'].indexOf(session.role)<0;
//#endif
    if(landlord) window.__rfExpOn=true;
    try{ return o.apply(this,arguments); }catch(e){ window.__rfExpOn=false; throw e; }
  };
})();
