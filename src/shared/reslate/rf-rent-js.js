/* Caretaker Rent tab: an exact copy of the landlord's Collections page.
   It runs in its own frame that carries the app's own stylesheets, so it looks identical. */
(function(){
  function childMain(){
    var plot='all', flt='all', q='', D={rows:[],plots:[],landlord:''}, shown=0, built=false;
    var $=function(i){ return document.getElementById(i); };
    var E=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
    var money=function(n){ return 'KSh '+Math.round(n||0).toLocaleString(); };
    var PC=['#2E6B62','#B5834A','#5B7FD6','#A05BC4','#D9822B'];
function rfPolishColl(root){
      root=root||document;
      var body=root.querySelector('#collBody'); if(!body) return;
      var tbl=body.closest('table');
      if(tbl&&!tbl.getAttribute('data-rp')){
        [].forEach.call(tbl.querySelectorAll('thead th'),function(th){ var x=th.textContent.trim().toLowerCase(); if(x==='plot'||x==='unit') th.classList.add('rr-hide'); });
        tbl.setAttribute('data-rp','1');
      }
      [].forEach.call(body.querySelectorAll('tr:not([data-rp])'),function(tr){
        tr.setAttribute('data-rp','1');
        var g=function(l){ return tr.querySelector('td[data-label="'+l+'"]'); };
        var tn=g('Tenant'); if(!tn) return;
        var name=tn.textContent.trim(), plot=((g('Plot')||{}).textContent||'').trim(), unit=((g('Unit')||{}).textContent||'').trim();
        var b=tr.querySelector('.badge'), st='overdue';
        if(b){ if(b.classList.contains('paid')) st='paid'; else if(b.classList.contains('partial')) st='partial'; }
        tr.setAttribute('data-st',st);
        var ini=name.split(/\s+/).map(function(w){ return w.charAt(0); }).join('').slice(0,2).toUpperCase()||'?';
        var wrap=document.createElement('div'); wrap.className='rr-ten';
        var av=document.createElement('span'); av.className='rr-av'; av.textContent=ini;
        var nm=document.createElement('span'); nm.className='rr-nm';
        var nb=document.createElement('b'); nb.textContent=name;
        var sm=document.createElement('small'); sm.textContent=(plot&&plot!=='—'?plot+' · ':'')+'Unit '+unit;
        nm.appendChild(nb); nm.appendChild(sm); wrap.appendChild(av); wrap.appendChild(nm);
        tn.textContent=''; tn.appendChild(wrap);
        var p=g('Plot'), u=g('Unit'); if(p) p.classList.add('rr-hide'); if(u) u.classList.add('rr-hide');
      });
    }
    function rfPolishTen(root){
      root=root||document;
      var body=root.querySelector('#tenRows'); if(!body) return;
      var tbl=body.closest('table');
      if(tbl&&!tbl.getAttribute('data-rp')){
        [].forEach.call(tbl.querySelectorAll('thead th'),function(th){ if(th.textContent.trim().toLowerCase()==='deposit paid on') th.classList.add('rr-hide'); });
        tbl.setAttribute('data-rp','1');
      }
      var MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
      var now=new Date(); try{ if(typeof NOW==='function') now=NOW(); }catch(e){}
      [].forEach.call(body.querySelectorAll('tr.ten-row:not([data-rp])'),function(tr){
        tr.setAttribute('data-rp','1');
        var g=function(l){ return tr.querySelector('td[data-label="'+l+'"]'); };
        var ph=g('Phone'); if(ph&&ph.textContent.trim()==='—'){ ph.innerHTML='<span class="ten-none">Not added</span>'; }
        var mv=g('Moved in');
        if(mv){ var tx=mv.textContent.trim(), m=/^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(tx);
          if(m&&MON[m[1].toLowerCase()]!==undefined){ var months=(now.getFullYear()-(+m[2]))*12+(now.getMonth()-MON[m[1].toLowerCase()]); if(months>=0){ var y=Math.floor(months/12), mo=months%12, s=(y?y+(y===1?' yr':' yrs'):'')+(y&&mo?' ':'')+(mo?mo+(mo===1?' mo':' mos'):''); if(!s) s='This month'; var sp=document.createElement('span'); sp.className='ten-sub'; sp.textContent=s; mv.appendChild(sp); } } }
        var dp=g('Deposit'), dpo=g('Deposit paid on'), paidOn=dpo?dpo.textContent.trim():'';
        if(dp){ var dt=dp.textContent.trim();
          if(/none/i.test(dt)){ dp.innerHTML='<span class="ten-nodep">No deposit</span>'; }
          else{ dp.textContent=''; var d=document.createElement('span'); d.className='ten-dep'; d.textContent=dt; dp.appendChild(d); if(paidOn&&paidOn!=='—'){ var s2=document.createElement('span'); s2.className='ten-sub'; s2.textContent='Paid '+paidOn; dp.appendChild(s2); } } }
        if(dpo) dpo.classList.add('rr-hide');
      });
    }
    
    function build(){
      if(!document.getElementById('rs-cp-dark')){ var cpd=document.createElement('style'); cpd.id='rs-cp-dark'; cpd.textContent="html[data-theme=\"dark\"] #collPlots .cp-tab{height:48px;padding:0 22px;gap:10px;font-size:16px;font-weight:650;background:var(--panel)!important;border:1px solid color-mix(in srgb,var(--ink) 9%,transparent)!important;color:var(--ink-soft)!important;transition:color .3s ease,background-color .3s ease,border-color .3s ease}\nhtml[data-theme=\"dark\"] #collPlots .cp-tab:hover{color:var(--ink)!important;background:color-mix(in srgb,var(--ink) 7%,var(--panel))!important}\nhtml[data-theme=\"dark\"] #collPlots .cp-tab em{font-size:13.5px;padding:2px 10px;min-width:26px;text-align:center;background:color-mix(in srgb,var(--ink) 9%,transparent)!important;color:var(--ink-soft)!important;font-weight:650}\nhtml[data-theme=\"dark\"] #collPlots .cp-tab.on,html[data-theme=\"dark\"] #collPlots .cp-tab.on:hover{background:transparent!important;border-color:transparent!important;color:#fff!important;font-weight:700}\nhtml[data-theme=\"dark\"] #collPlots .cp-tab.on em{background:rgba(255,255,255,.16)!important;color:#fff!important}\nhtml #collPlots{gap:10px}\nhtml #collPlots .cp-tab{height:48px!important;padding:0 22px!important;gap:10px;font-size:16px!important;font-weight:650}\nhtml #collPlots .cp-tab em{font-size:13.5px!important;padding:2px 10px!important;min-width:26px;text-align:center}\n@media(max-width:640px){html #collPlots .cp-tab{height:46px!important;padding:0 18px!important;font-size:15.5px!important}}\nhtml #collPlots .cp-tab i{width:12px;height:12px}\nhtml[data-theme=\"dark\"] #collPlots>.fn-ind{background:#162544;box-shadow:0 10px 22px -14px rgba(4,9,24,.8)}\n"; document.head.appendChild(cpd); }
      document.body.innerHTML='<div class="main" id="main" style="padding:0;overflow:visible"><div class="page-fade">'
        +'<div class="cp-tabs" id="collPlots" role="tablist" aria-label="Plots"></div>'
        +'<div class="panel exp-hero coll-hero coll-static" id="collHero" data-f="all">'
        +'<div class="net-hero-label" id="chLabel">Collected this month</div><div class="net-hero-value" id="chVal">'+money(0)+'</div><div class="net-hero-sub" id="chSub"></div>'
        +'<div class="split-bar" id="chBar"><div class="split-seg ch-seg" data-f="paid" style="background:#7FE0CF"></div><div class="split-seg ch-seg" data-f="partial" style="background:#FFE08A"></div><div class="split-seg ch-seg" data-f="overdue" style="background:#FF8FB1"></div></div>'
        +'<div class="exp-legend" id="chLeg"><button type="button" class="exp-legend-item ch-pill" data-f="paid"><span class="dot" style="background:#7FE0CF"></span><span class="t"></span><span class="amt"></span></button><button type="button" class="exp-legend-item ch-pill" data-f="partial"><span class="dot" style="background:#FFE08A"></span><span class="t"></span><span class="amt"></span></button><button type="button" class="exp-legend-item ch-pill" data-f="overdue"><span class="dot" style="background:#FF8FB1"></span><span class="t"></span><span class="amt"></span></button></div></div>'
        +'<div id="collPlotCard"></div>'
        +'<div class="toolbar"><input class="search-input" id="collSearch" placeholder="Search tenant, landlord, plot, or unit"><div class="filter-chip active" data-f="all">All</div><div class="filter-chip" data-f="paid">Paid</div><div class="filter-chip" data-f="partial">Partial</div><div class="filter-chip" data-f="overdue">Overdue</div></div>'
        +'<div class="panel" id="tenantsPanel"><div class="panel-head ov-panel-head"><span>Tenants</span><span class="ov-count" id="collCount">0</span></div>'
        +'<div class="table-wrap responsive-table"><table><thead><tr><th>Tenant</th><th>Plot</th><th>Unit</th><th>Account</th><th>Due date</th><th>Rent</th><th>Paid</th><th>Status</th></tr></thead><tbody id="collBody"></tbody></table></div><div id="collEmpty"></div></div>'
        +'</div></div>';
      $('collPlots').addEventListener('click',function(e){ var b=e.target.closest('.cp-tab'); if(b){ plot=b.getAttribute('data-plot'); draw(); } });
      document.querySelector('.toolbar').addEventListener('click',function(e){ var c=e.target.closest('.filter-chip'); if(c){ flt=c.getAttribute('data-f'); draw(); } });
      $('collSearch').addEventListener('input',function(){ q=this.value; draw(); });
      built=true;
    }
    function draw(){
      if(!built) build();
      var rows=D.rows, ql=q.trim().toLowerCase();
      var matchQ=function(t){ return !ql||[t.name,t.landlord,t.plotNm,t.unit].join(' ').toLowerCase().indexOf(ql)>-1; };
      var scope=rows.filter(function(t){ return matchQ(t)&&(plot==='all'||t.plot===plot); });
      var filtered=scope.filter(function(t){ return flt==='all'||t.status===flt; });
      /* plot tabs */
      $('collPlots').innerHTML='<button type="button" class="cp-tab'+(plot==='all'?' on':'')+'" data-plot="all"><i></i>All<em>'+rows.length+'</em></button>'
        +D.plots.map(function(p,i){ return '<button type="button" class="cp-tab'+(plot===p.id?' on':'')+'" data-plot="'+E(p.id)+'" style="--pc:'+PC[i%PC.length]+'"><i></i>'+E(p.name)+'<em>'+rows.filter(function(t){ return t.plot===p.id; }).length+'</em></button>'; }).join('');
      /* hero */
      var G={paid:{n:0,rent:0,paid:0},partial:{n:0,rent:0,paid:0},overdue:{n:0,rent:0,paid:0}};
      scope.forEach(function(t){ var g=G[t.status]||G.overdue; g.n++; g.rent+=t.rent; g.paid+=t.paid; });
      var due=G.paid.rent+G.partial.rent+G.overdue.rent, got=G.paid.paid+G.partial.paid+G.overdue.paid, pct=due?Math.round(got/due*100):0;
      var pn=''; D.plots.forEach(function(p){ if(p.id===plot) pn=p.name; });
      $('chLabel').textContent='Collected this month — '+(ql?'matching “'+q.trim()+'”':(plot==='all'?D.landlord:pn));
      $('chSub').textContent=scope.length?pct+'% collected · '+money(due-got)+' still to come · '+scope.length+' tenant'+(scope.length===1?'':'s'):'No tenants match that search.';
      var txt={paid:['Paid in full · '+G.paid.n,money(G.paid.paid)],partial:['Part-paid · '+G.partial.n,money(G.partial.rent-G.partial.paid)+' left'],overdue:['Nothing paid · '+G.overdue.n,money(G.overdue.rent)+' owed']};
      var nm={paid:'Paid in full',partial:'Part-paid',overdue:'Nothing paid'};
      document.querySelectorAll('#collHero .ch-seg').forEach(function(el){ var g=G[el.getAttribute('data-f')], w=due?g.rent/due*100:0; el.style.width=w+'%'; el.style.display=g.n?'':'none'; el.title=nm[el.getAttribute('data-f')]+' · '+g.n+' tenant'+(g.n===1?'':'s'); });
      document.querySelectorAll('#collHero .ch-pill').forEach(function(el){ var f=el.getAttribute('data-f'); el.querySelector('.t').textContent=txt[f][0]; el.querySelector('.amt').textContent=txt[f][1]; });
      var ve=$('chVal'), from=shown, to=got, t0=performance.now(); shown=to;
      (function f(t){ var k=Math.min(1,(t-t0)/700), e=1-Math.pow(1-k,3); ve.textContent=money(Math.round(from+(to-from)*e)); if(k<1) requestAnimationFrame(f); })(t0);
      /* plot card: a specific plot swaps the summary banner for that plot's card, as on the landlord's Collections page */
      var pfd=document.querySelector('.page-fade'); if(pfd) pfd.setAttribute('data-cp',plot);
      var host=$('collPlotCard'), pi=null; D.plots.forEach(function(p){ if(p.id===plot) pi=p; });
      if(pi){ var pts=rows.filter(function(t){ return t.plot===plot; }), pc={paid:0,partial:0,overdue:0}, pd=0, pg=0;
        pts.forEach(function(t){ pc[t.status]=(pc[t.status]||0)+1; pd+=t.rent; pg+=t.paid; });
        var vac=Math.max(0,pi.houses-pts.length), pp=pd?Math.round(pg/pd*100):0, cls=pp>=90?'ok':pp>=60?'warn':'low', owe=Math.max(0,pd-pg), occ=pi.houses?Math.min(100,Math.round(pts.length/pi.houses*100)):0, col=pi.color||'#2E6B62';
        host.innerHTML='<div class="plot-card pc2 sel" style="--pc:'+col+'"><div class="plot-top"><div class="plot-ic" style="background:color-mix(in srgb,'+col+' 16%,var(--panel));color:'+col+'"><svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 11h.01M15 11h.01"/></svg></div>'
          +'<div class="pc-id"><div class="plot-name">'+E(pi.name)+'</div><div class="plot-sub">'+pi.houses+' houses · '+pts.length+' tenant'+(pts.length===1?'':'s')+'</div></div><span class="pc-pct '+cls+'">'+pp+'%</span></div>'
          +(pi.county?'<div class="plot-loc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg><span>'+E(pi.county)+' County</span></div>':'')
          +'<div class="plot-amt">'+money(pg)+'<span>of '+money(pd)+' collected</span></div>'
          +'<div class="pc-seg">'+(pc.paid?'<i class="p" style="flex:'+pc.paid+'"></i>':'')+(pc.partial?'<i class="a" style="flex:'+pc.partial+'"></i>':'')+(pc.overdue?'<i class="r" style="flex:'+pc.overdue+'"></i>':'')+(vac?'<i class="v" style="flex:'+vac+'"></i>':'')+'</div>'
          +'<div class="ov-mix"><span><i class="d paid"></i>'+pc.paid+' paid</span>'+(pc.partial?'<span><i class="d partial"></i>'+pc.partial+' partial</span>':'')+(pc.overdue?'<span><i class="d overdue"></i>'+pc.overdue+' overdue</span>':'')+(vac?'<span><i class="d" style="background:var(--ink-faint)"></i>'+vac+' vacant</span>':'')+'</div>'
          +'<div class="pc-foot"><span>Outstanding<b class="'+(owe?'owing':'')+'">'+money(owe)+'</b></span><span>Occupancy<b>'+occ+'%</b></span></div></div>';
      } else host.innerHTML='';
      /* filters */
      document.querySelectorAll('.toolbar .filter-chip').forEach(function(c){ c.classList.toggle('active',c.getAttribute('data-f')===flt); });
      /* table */
      $('collBody').innerHTML=filtered.map(function(t){ var p=t.rent?Math.max(0,Math.min(100,Math.round(t.paid/t.rent*100))):0, lab=t.status==='paid'?'Paid':t.status==='partial'?'Partial':'Overdue';
        return '<tr data-acct="'+E(t.acct)+'" style="--pct:'+p+'"><td data-label="Tenant">'+E(t.name)+'</td><td data-label="Plot">'+(E(t.plotNm)||'—')+'</td><td data-label="Unit">'+E(t.unit)+'</td>'
          +'<td data-label="Account"><span class="acct-code">'+(E(t.acct)||'—')+'</span></td><td data-label="Due date">'+(t.due?E(t.due)+' of month':'<span style="color:var(--ink-soft)">— not set</span>')+'</td>'
          +'<td data-label="Rent">'+money(t.rent)+'</td><td data-label="Paid">'+money(t.paid)+'</td><td data-label="Status"><span class="badge '+t.status+'">'+lab+'</span></td></tr>'; }).join('');
      $('collEmpty').innerHTML=filtered.length===0?'<div class="empty-note">No tenants match that search.</div>':'';
      $('collCount').textContent=filtered.length;
      try{ rfPolishColl(document); }catch(e){}
      fit();
    }
    function fit(){ try{ var h=document.getElementById('main').offsetHeight; if(h&&window.frameElement) window.frameElement.style.height=(h+8)+'px'; }catch(e){} }
    /* same sliding highlight as the landlord's Collections page */
    (function(){
      var raf=0;
      function sync(){ raf=0;
        [].forEach.call(document.querySelectorAll('.fn-seg,.plot-filter,.cp-tabs'),function(seg){
          var on=seg.querySelector(':scope>button.on,:scope>.filter-chip.active'), ind=seg.querySelector(':scope>.fn-ind'), fresh=false;
          if(!ind){ ind=document.createElement('i'); ind.className='fn-ind'; ind.setAttribute('aria-hidden','true'); ind.style.transition='none'; seg.insertBefore(ind,seg.firstChild); fresh=true; }
          if(!on||!on.offsetWidth){ ind.style.opacity='0'; return; }
          ind.style.opacity='1';
          var x=on.offsetLeft, w=on.offsetWidth, h=on.offsetHeight, y=on.offsetTop, k=x+'|'+w+'|'+h+'|'+y;
          if(ind.getAttribute('data-k')===k) return;
          var key=(seg.id||'')+'.'+seg.className.replace(/\s+/g,'.'), P=(window.__indPrev=window.__indPrev||{}), pv=P[key];
          var first=fresh||!ind.hasAttribute('data-k'), from=(first&&pv&&Date.now()-pv.t<1500&&pv.k!==k)?pv:null;
          if(first){
            ind.style.transition='none'; try{ ind.style.borderRadius=getComputedStyle(on).borderRadius; }catch(e){}
            var f=from||{x:x,y:y,w:w,h:h};
            ind.style.width=f.w+'px'; ind.style.height=f.h+'px'; ind.style.transform='translate('+f.x+'px,'+f.y+'px)'; void ind.offsetWidth;
            ind.style.transition='';
          }
          if(!first||from){ ind.style.width=w+'px'; ind.style.height=h+'px'; ind.style.transform='translate('+x+'px,'+y+'px)'; }
          ind.setAttribute('data-k',k); P[key]={x:x,y:y,w:w,h:h,k:k,t:Date.now()};
        });
      }
      var SEL='.fn-seg,.plot-filter,.cp-tabs';
      function rel(n){ if(!n||n.nodeType!==1) return false; if(n.matches&&n.matches(SEL)) return true; if(n.closest&&n.closest(SEL)) return true; return !!(n.querySelector&&n.querySelector(SEL)); }
      function q(){ if(!raf) raf=requestAnimationFrame(function(){ raf=requestAnimationFrame(sync); }); }
      new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var r=ms[i]; if(r.type==='attributes'){ if(rel(r.target)){ q(); return; } } else { for(var j=0;j<r.addedNodes.length;j++){ if(rel(r.addedNodes[j])){ q(); return; } } if(rel(r.target)){ q(); return; } } } }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
      window.addEventListener('resize',q); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(q); q();
    })();
    window.rfDraw=function(d){ D=d; draw(); };
    window.rfTheme=function(m){ document.documentElement.setAttribute('data-theme',m); };
    try{ new ResizeObserver(fit).observe(document.documentElement); }catch(e){}
    build();
    if(window.__rrPending){ D=window.__rrPending; window.__rrPending=null; draw(); }
  }

  var fr=null, ready=false, pending=null;
  function rows(){
    var out=[], names=[];
    var LL=[]; try{ LL=parent.eval('DATA').landlords||[]; }catch(e){}
    var plots=plotsData.map(function(p){ if(p.landlord&&names.indexOf(p.landlord)<0) names.push(p.landlord); var real=null,own=null; LL.forEach(function(L){ (L.plots||[]).forEach(function(q){ if(String(q.id)===String(p.id)){ real=q; own=L; } }); }); var col=''; try{ if(own&&parent.plotColor) col=parent.plotColor(own,p.id); }catch(e){} return {id:p.id,name:p.name,houses:(real&&+real.houses)||(p.units||[]).length,county:(real&&real.county)||'',color:col}; });
    plotsData.forEach(function(p){ p.units.forEach(function(u){
      if(u.status==='Available') return;
      var rent=Number(u.rent)||0, bal=u.isPaid?0:(u._bal>0?Math.min(u._bal,rent||u._bal):rent), paid=Math.max(0,rent-bal);
      out.push({name:u.tenant,landlord:p.landlord||'',plot:p.id,plotNm:p.name,unit:String(u.name).replace(/^Unit\s+/i,''),acct:u.acct||'',due:u._dueSet===false?'':(u._due||''),rent:rent,paid:paid,status:bal===0?'paid':(paid>0?'partial':'overdue')});
    }); });
    return {rows:out,plots:plots,landlord:names.join(', ')};
  }
  function css(){
    var h='';
    try{ var P=parent.document; try{ var T=parent.parent.document; if(T&&T.getElementById('navItems')) P=T; }catch(x){}
      [].forEach.call(P.querySelectorAll('link[rel="stylesheet"]'),function(l){ h+=l.outerHTML; });
      [].forEach.call(P.querySelectorAll('style'),function(s){ if(s.id==='rs-theme') return; h+='<style>'+s.textContent+'</style>'; });
    }catch(e){}
    return h;
  }
  function topDoc(){ return document; }   /* the portal's own root always carries the current theme */
  function mode(){ var t=topDoc().documentElement.getAttribute('data-theme'); if(!t){ try{ t=window.getSystemTheme?getSystemTheme():(parent.parent.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'); }catch(e){ t='dark'; } } return t==='light'?'light':'dark'; }
  function mount(){
    var root=document.getElementById('rf-rent'); if(!root) return false;
    if(fr) return true;
    fr=document.createElement('iframe'); fr.id='rr-frame'; fr.title='Rent collection'; fr.setAttribute('scrolling','no');
    fr.style.cssText='width:100%;border:0;display:block;height:640px;background:transparent';
    fr.srcdoc='<!DOCTYPE html><html data-theme="'+mode()+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+css()
      +'<style>html,body{height:auto!important;min-height:0!important;overflow:visible!important;background:transparent!important;margin:0!important;padding:0!important;display:block!important}body::before,body::after{display:none!important}html,body{width:100%!important;max-width:100%!important}.main{margin:0!important;padding:0!important;width:100%!important;max-width:100%!important;min-height:0!important}.page-fade{animation:none!important}#collPlotCard:not(:empty){margin-bottom:14px}.table-wrap{overflow-x:auto}@media(min-width:641px) and (max-width:1120px){.responsive-table th:nth-child(2),.responsive-table td:nth-child(2),.responsive-table th:nth-child(3),.responsive-table td:nth-child(3){display:none}}</style></head><body></body>'
      +'<script>'+(pending?'window.__rrPending=null;':'')+'('+childMain.toString()+')()<\/script></html>';
    fr.addEventListener('load',function(){ ready=true; if(pending){ try{ fr.contentWindow.rfDraw(pending); }catch(e){} } });
    root.appendChild(fr); try{ fr.style.colorScheme=mode(); }catch(e){}
    new MutationObserver(function(){ try{ fr.style.colorScheme=mode(); if(fr.contentWindow&&fr.contentWindow.rfTheme) fr.contentWindow.rfTheme(mode()); }catch(e){} }).observe(topDoc().documentElement,{attributes:true,attributeFilter:['data-theme']});
    return true;
  }
  function render(){
    try{ if(!mount()) return; pending=rows(); if(ready&&fr.contentWindow&&fr.contentWindow.rfDraw) fr.contentWindow.rfDraw(pending); }catch(e){ console.warn('rent tab',e); }
  }
  /* tenants asking for a payment date (caretaker with the rent permission) */
  function drCard(){
    var root=document.getElementById('rf-rent'); if(!root) return; var D=null; try{ D=window.parent&&window.parent.rfDateReqs; }catch(e){} if(!D||!D.mayDecide()) return;
    var box=document.getElementById('rf-dr'); if(!box){ box=document.createElement('div'); box.id='rf-dr'; root.parentNode.insertBefore(box,root); }
    D.list('pending').then(function(rows){
      if(!rows.length){ box.innerHTML=''; return; }
      var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
      box.innerHTML='<div style="border:1px solid rgba(245,158,11,.45);background:rgba(245,158,11,.08);border-radius:14px;padding:14px 16px;margin-bottom:14px"><b style="font-size:14px">Payment date requests ('+rows.length+')</b>'
        +rows.map(function(x){ return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 0;border-top:1px solid rgba(128,128,128,.2);margin-top:8px"><div style="font-size:13px"><b>'+E(x.name)+'</b> (unit '+E(x.unit)+') wants to pay on <b>'+E(D.nice(x.req_date))+'</b>'+(x.note?'<div style="opacity:.75">"'+E(x.note)+'"</div>':'')+'</div><div style="display:flex;gap:6px"><button type="button" data-id="'+E(x.id)+'" data-ok="1" style="padding:8px 14px;border-radius:9px;border:0;background:#16a34a;color:#fff;font-weight:600">Accept</button><button type="button" data-id="'+E(x.id)+'" data-ok="0" style="padding:8px 14px;border-radius:9px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit">Decline</button></div></div>'; }).join('')+'</div>';
      box.querySelectorAll('button[data-id]').forEach(function(b){ b.onclick=function(){ b.disabled=true; D.decide(b.dataset.id,b.dataset.ok==='1','').then(function(){ drCard(); }); }; });
    });
  }
  var _r0=render; render=function(){ _r0(); try{ drCard(); }catch(e){} };
  window.renderCaretakerRent=render;
  render();
})();
