(function(){
  var COLORS=['#5ED3A8','#FFB4A2','#b57bff','#ff7ab6','#F0B45A','#FFD27A','#FF7A6B','#C9E58F'], st=null;
  var E=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  var ini=function(n){ try{ return initials(n); }catch(e){ return String(n||'?').slice(0,2).toUpperCase(); } };
  var CHEV='<svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  /* "All landlords": one combined landlord (rates are weighted by what each landlord collected in the chosen period) */
  window.rfRateCtx={key:function(){ return window.rfBdKey?window.rfBdKey():null; },paid:function(t,k){ return window.rfBdPaidFor?window.rfBdPaidFor(t,k):(+t.paid||0); }};
  function wRate(field){
    var L=DATA.landlords||[], ctx=window.rfRateCtx, k=ctx.key(), num=0, den=0, sum=0;
    L.forEach(function(l){ var r=+l[field]||0; sum+=r; (l.tenants||[]).forEach(function(t){ var p=ctx.paid(t,k); num+=p*r; den+=p; }); });
    return den?num/den:(L.length?sum/L.length:0);
  }
  window.rfAllLandlord=function(){
    var L=DATA.landlords||[], o={id:'all',name:'All landlords',plots:[],tenants:[],expenses:[],houses:0};
    L.forEach(function(l){ o.plots=o.plots.concat(l.plots||[]); o.tenants=o.tenants.concat(l.tenants||[]); o.expenses=o.expenses.concat(l.expenses||[]); o.houses+=(+l.houses||0); });
    Object.defineProperty(o,'commissionRate',{get:function(){ return wRate('commissionRate'); },enumerable:true});
    Object.defineProperty(o,'caretakerRate',{get:function(){ return wRate('caretakerRate'); },enumerable:true});
    return o;
  };
  var avOf=function(l){ return l.id==='all'?'ALL':ini(l.name); };
  window.rfLLBtn=function(cb,l){
    return '<button type="button" class="exp-pick ll-pick" aria-haspopup="listbox" aria-expanded="false" data-cb="'+E(cb)+'" data-id="'+E(l.id)+'" onclick="rfLL.toggle(this)">'
      +'<span class="exp-pick-av'+(l.id==='all'?' all':'')+'">'+E(avOf(l))+'</span><span class="exp-pick-tx"><small>Landlord</small><b>'+E(l.name)+'</b></span>'+CHEV+'</button>';
  };
  function stats(l){ var t=l.tenants||[], c=t.reduce(function(a,x){ return a+(+x.paid||0); },0), d=t.reduce(function(a,x){ return a+(+x.rent||0); },0); return {n:t.length,c:c,d:d,pct:d?Math.round(c/d*100):0}; }
  function close(){
    if(!st) return; var o=st; st=null;
    o.back.classList.remove('on'); o.menu.classList.remove('on');
    if(o.btn) o.btn.setAttribute('aria-expanded','false');
    document.removeEventListener('keydown',key,true);
    setTimeout(function(){ o.back.remove(); o.menu.remove(); },320);
  }
  function render(){
    var list=document.getElementById('llDDList'); if(!list||!st) return;
    var qe=document.getElementById('llDDQ'), q=qe?qe.value.trim().toLowerCase():'', cur=st.btn.dataset.id;
    var rows=(DATA.landlords||[]).map(function(l,i){ return {l:l,i:i}; }).filter(function(x){ return !q||String(x.l.name).toLowerCase().indexOf(q)>-1; });
    if(!q||'all landlords'.indexOf(q)>-1) rows.unshift({l:window.rfAllLandlord(),i:0,all:true});
    list.innerHTML=rows.length?rows.map(function(x){
      var l=x.l, s=stats(l), on=String(l.id)===String(cur), c=COLORS[x.i%COLORS.length], nL=(DATA.landlords||[]).length;
      return '<div class="exp-dd-item'+(on?' on':'')+'" role="option" aria-selected="'+on+'" tabindex="0" data-id="'+E(l.id)+'" style="--c:'+c+'" onclick="rfLL.pick(\''+E(l.id)+'\')">'
        +'<span class="exp-dd-av'+(x.all?' all':'')+'">'+E(avOf(l))+'</span>'
        +'<span class="exp-dd-mid"><span class="exp-dd-name">'+E(l.name)+'</span><span class="exp-dd-meta">'+(x.all?nL+' landlords \u00b7 ':'')+s.n+' tenant'+(s.n===1?'':'s')+(x.all?'':' \u00b7 '+(l.houses||0)+' house'+((l.houses||0)===1?'':'s'))+'</span>'
        +'<span class="exp-dd-bar"><i style="width:'+s.pct+'%"></i></span></span>'
        +'<span class="exp-dd-amt">'+s.pct+'%</span>'
        +'<svg class="exp-dd-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>';
    }).join(''):'<div class="exp-dd-empty">No landlord matches \u201c'+E(q)+'\u201d</div>';
  }
  function open(btn){
    var back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',close);
    var menu=document.createElement('div'); menu.className='exp-dd-menu ll-dd'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Choose a landlord');
    var many=(DATA.landlords||[]).length>5;
    menu.innerHTML='<div class="exp-dd-grab"></div><div class="exp-dd-head"><b>Choose a landlord</b><button type="button" aria-label="Close" onclick="rfLL.close()">\u2715</button></div>'
      +(many?'<div class="exp-dd-search"><input id="llDDQ" type="search" placeholder="Search landlords" autocomplete="off" oninput="rfLL.render()"></div>':'')
      +'<div class="exp-dd-list" id="llDDList" role="listbox"></div>';
    document.body.append(back,menu); st={back:back,menu:menu,btn:btn};
    if(innerWidth>600){ var r=btn.getBoundingClientRect(); menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,340),460)+'px'; menu.style.maxHeight=Math.max(220,Math.min(440,innerHeight-r.bottom-24))+'px'; }
    render(); btn.setAttribute('aria-expanded','true');
    requestAnimationFrame(function(){ back.classList.add('on'); menu.classList.add('on'); });
    document.addEventListener('keydown',key,true);
    var on=menu.querySelector('.exp-dd-item.on'); if(on&&on.scrollIntoView) on.scrollIntoView({block:'center'});
    if(innerWidth>600){ var q=document.getElementById('llDDQ'); if(q) setTimeout(function(){ q.focus(); },60); }
  }
  function key(e){
    if(!st) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); var b=st.btn; close(); if(b) b.focus(); return; }
    var items=[].slice.call(st.menu.querySelectorAll('.exp-dd-item')), q=document.getElementById('llDDQ');
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(!items.length) return; var cur=items.indexOf(document.activeElement);
      var next=e.key==='ArrowDown'?(cur<0?0:Math.min(items.length-1,cur+1)):(cur<=0?(q?-1:0):cur-1); if(next<0&&q) q.focus(); else items[next].focus(); }
    else if((e.key==='Enter'||e.key===' ')&&document.activeElement&&document.activeElement.classList.contains('exp-dd-item')){ e.preventDefault(); document.activeElement.click(); }
    else if(e.key==='Enter'&&q&&document.activeElement===q&&items[0]){ e.preventDefault(); items[0].click(); }
  }
  function pick(id){
    var btn=st&&st.btn; if(!btn) return; var cb=btn.dataset.cb, l=String(id)==='all'?window.rfAllLandlord():(DATA.landlords||[]).filter(function(x){ return String(x.id)===String(id); })[0];
    var same=String(btn.dataset.id)===String(id);
    close(); if(!l||same) return;
    btn.dataset.id=l.id; var av=btn.querySelector('.exp-pick-av'), nm=btn.querySelector('.exp-pick-tx b'); if(av){ av.textContent=avOf(l); av.classList.toggle('all',l.id==='all'); } if(nm) nm.textContent=l.name;
    try{ window[cb](l.id); }catch(e){ console.warn(e); }
  }
  window.renderAgentExpensesAll=function(){
    var main=document.getElementById('main'); if(!main) return;
    try{ if(typeof setActiveNav==='function') setActiveNav(null); }catch(e){}
    main.innerHTML='<div class="page-fade"><div class="topline"><h1>Expenses</h1></div><div class="xp-bar"><div class="xp-row">'+window.rfLLBtn('rfXpPickLL',window.rfAllLandlord())+'</div></div><div id="expensesArea"></div></div>';
    document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.toggle('active',n.textContent.trim()==='Expenses'); });
    drawExpensesTotal();
  };
  window.rfCollPickLL=function(id){ window.collLandlord=String(id); window.collPlot='all'; if(typeof collectionsFilter!=='undefined') collectionsFilter='all'; document.querySelectorAll('.toolbar .filter-chip').forEach(function(c){ c.classList.toggle('active',c.dataset.f==='all'); }); var chg=function(){ drawCollections(); window.rfCollLLPlots(); }; if(window.rfSwap) window.rfSwap(chg,'#collBody,#collLLPlots,#collEmpty'); else chg(); };
  window.rfCollPlot=function(pid){
    if(String(window.collPlot)===String(pid)) return; window.collPlot=pid;
    document.querySelectorAll('#collLLPlots .filter-chip').forEach(function(c){ c.classList.toggle('active',c.dataset.plot===String(pid)); });   /* the chips stay put and light up at once */
    var chg=function(){ drawCollections(); var l=(DATA.landlords||[]).filter(function(x){ return String(x.id)===String(window.collLandlord); })[0], card=document.getElementById('collPlotCard');
      if(l&&card){ card.innerHTML=plotOneHTML(l,pid); [].forEach.call(card.querySelectorAll('.plot-card'),function(c){ c.classList.add('sel'); }); } else window.rfCollLLPlots(); };
    if(window.rfSwap) window.rfSwap(chg,'#collBody,#collPlotCard,#collEmpty'); else chg();
  };
  window.rfCollLLPlots=function(){
    var host=document.getElementById('collLLPlots'), hero=document.getElementById('collHero'), bar=document.getElementById('collLL');
    var id=window.collLandlord, l=(DATA.landlords||[]).filter(function(x){ return String(x.id)===String(id); })[0];
    if(!id||id==='all'||!l||!bar){ if(host) host.remove(); if(hero) hero.style.display=''; return; }
    var f=window.collPlot||'all', multi=(l.plots||[]).length>1;
    var chips=multi?'<div class="plot-filter"><div class="filter-chip'+(f==='all'?' active':'')+'" data-plot="all" onclick="rfCollPlot(\'all\')">All plots<em>'+l.tenants.length+'</em></div>'
      +l.plots.map(function(pl){ return '<div class="filter-chip'+(String(f)===String(pl.id)?' active':'')+'" data-plot="'+E(pl.id)+'" onclick="rfCollPlot(\''+E(pl.id)+'\')">'+E(pl.name)+'<em>'+l.tenants.filter(function(t){ return String(t.plot)===String(pl.id); }).length+'</em></div>'; }).join('')+'</div>':'';
    var html='<div id="collLLPlots" class="tp-plots"><div id="collPlotCard">'+plotOneHTML(l,f)+'</div>'+chips+'</div>';
    if(host) host.outerHTML=html; else bar.insertAdjacentHTML('afterend',html);
    [].forEach.call(document.querySelectorAll('#collPlotCard .plot-card'),function(c){ c.classList.add('sel'); });
    if(hero) hero.style.display='none';
  };
  window.rfXpPickLL=function(id){ if(String(id)==='all') return window.renderAgentExpensesAll(); expensesLandlordId=id; return window.renderLandlordExpenses(id); };
  window.openLandlordExpenses=function(id){ expensesLandlordId=id; return window.renderLandlordExpenses(id); };
  window.rfLL={toggle:function(btn){ if(st) close(); else open(btn); },close:close,pick:pick,render:render};
})();
