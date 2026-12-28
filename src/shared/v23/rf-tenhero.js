(function(){
  var PIN='<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
  var HOME='<svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M9 11h.01M15 11h.01"/></svg>';
  function E(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function M(n){ return typeof money==='function'?money(n):'KSh '+Math.round(n).toLocaleString('en-US'); }
  function sum(a,f){ return a.reduce(function(s,x){ return s+f(x); },0); }
  var last='';
  function scope(){
    var chips=[].slice.call(document.querySelectorAll('#tenPlots>.filter-chip')); if(!chips.length) return null;
    var k=0; chips.forEach(function(c,i){ if(c.classList.contains('active')) k=i; });
    var L=(typeof DATA!=='undefined'&&DATA.landlords)||[], agency=session&&(session.role==='agent'||session.role==='finance')&&!document.querySelector('#navItems [data-tenants]');
    var isAgPage=!!document.querySelector('#navItems [data-agten].active, #navItems [data-agten].on')||(agency&&chips.length===L.length+1&&chips[0].textContent.indexOf('landlords')>-1);
    if(isAgPage||chips[0].textContent.indexOf('landlords')>-1){
      var pick=k?[L[k-1]]:L; if(!pick[0]) return null;
      var plots=[],ts=[]; pick.forEach(function(l){ (l.plots||[]).forEach(function(p){plots.push(p);}); (l.tenants||[]).forEach(function(t){ts.push(t);}); });
      var pc=[].slice.call(document.querySelectorAll('#tenPlotsB>.filter-chip.active[data-pid]'))[0];
      if(pc){ var pid=pc.getAttribute('data-pid'), pp=plots.filter(function(p){return String(p.id)===pid;}), owner=pick.filter(function(l){return (l.plots||[]).some(function(p){return String(p.id)===pid;});})[0];
        if(pp[0]&&owner){ var tt=ts.filter(function(t){return String(t.plot)===pid;}); return {title:pp[0].name,sub:owner.name+' \u00b7 '+(+pp[0].houses||0)+' houses \u00b7 '+tt.length+' tenant'+(tt.length===1?'':'s'),plots:pp,ts:tt,key:'p'+pid}; } }
      return {title:k?pick[0].name:'All landlords',sub:(k?'':pick.length+' landlords · ')+plots.length+' plot'+(plots.length===1?'':'s')+' · '+sum(plots,function(p){return +p.houses||0;})+' houses · '+ts.length+' tenant'+(ts.length===1?'':'s'),plots:plots,ts:ts,key:'a'+k};
    }
    var l=null; try{ l=L.filter(function(x){return String(x.id)===String(session.landlordId);})[0]; }catch(e){} if(!l&&L.length===1) l=L[0]; if(!l) return null;
    var pl=k?l.plots[k-1]:null; if(k&&!pl) return null;
    var plots2=pl?[pl]:(l.plots||[]), ts2=(l.tenants||[]).filter(function(t){ return !pl||String(t.plot)===String(pl.id); });
    return {title:pl?pl.name:'All plots',sub:(pl?'':plots2.length+' plot'+(plots2.length===1?'':'s')+' · ')+sum(plots2,function(p){return +p.houses||0;})+' houses · '+ts2.length+' tenant'+(ts2.length===1?'':'s'),plots:plots2,ts:ts2,key:'l'+k};
  }
  function html(s){
    var houses=sum(s.plots,function(p){return +p.houses||0;}), n=s.ts.length;
    var col=sum(s.ts,function(t){return +t.paid||0;}), due=sum(s.ts,function(t){return +t.rent||0;});
    var paid=s.ts.filter(function(t){return t.status==='paid';}).length, part=s.ts.filter(function(t){return t.status==='partial';}).length, over=s.ts.filter(function(t){return t.status==='overdue';}).length;
    var vac=Math.max(0,houses-n), pct=due?Math.round(col/due*100):0, occ=houses?Math.min(100,Math.round(n/houses*100)):0, owe=Math.max(0,due-col);
    var cs=[]; s.plots.forEach(function(p){ var c=String(p.county||'').replace(/\s+county$/i,'').trim(); if(c&&cs.indexOf(c)<0) cs.push(c); });
    var seg=function(c,v){ return '<i class="'+c+(v?'':' z')+'" style="flex-grow:'+v+'"></i>'; };
    var lg=function(c,v,t){ return v?'<span><i style="background:'+c+'"></i>'+v+' '+t+'</span>':''; };
    return '<div class="thr"><div class="thr-id"><span class="thr-ic">'+HOME+'</span><div class="thr-t">'+E(s.title)+'</div><div class="thr-s">'+E(s.sub)+'</div>'
      +'<div class="thr-loc"'+(cs.length?'':' style="display:none"')+'>'+PIN+(cs.length>2?cs.length+' counties':E(cs.join(' \u00b7 '))+(cs.length>1?' Counties':' County'))+'</div></div>'
      +'<div class="thr-mid"><div class="thr-top"><span class="thr-amt">'+M(col)+'</span><span class="thr-pct">'+pct+'%</span></div><div class="thr-of">of '+M(due)+' collected</div>'
      +'<div class="thr-bar">'+seg('p',paid)+seg('a',part)+seg('r',over)+seg('v',vac)+'</div>'
      +'<div class="thr-lg">'+lg('#fff',paid,'paid')+lg('#F4D26E',part,'partial')+lg('#F19B94',over,'overdue')+lg('rgba(255,255,255,.4)',vac,'vacant')+'</div></div>'
      +'<div class="thr-side"><div><small>Outstanding</small><b>'+M(owe)+'</b></div><div><small>Occupancy</small><b>'+occ+'%</b></div></div></div>';
  }
  /* switching plots: keep the card on screen and change only what differs */
  function patch(host,h){
    var card=host.querySelector('.thr'); if(!card){ host.innerHTML=h; return; }
    var tmp=document.createElement('div'); tmp.innerHTML=h;
    var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    ['.thr-t','.thr-s','.thr-loc','.thr-amt','.thr-pct','.thr-of','.thr-lg','.thr-side>div:first-child b','.thr-side>div:last-child b'].forEach(function(q){
      var a=card.querySelector(q), b=tmp.querySelector(q); if(!a||!b) return;
      a.style.cssText=b.style.cssText; if(a.innerHTML===b.innerHTML) return; a.innerHTML=b.innerHTML;
      if(!calm&&a.animate) a.animate([{opacity:.15},{opacity:1}],{duration:380,easing:'ease-out'});
    });
    var to=tmp.querySelectorAll('.thr-bar i');
    [].forEach.call(card.querySelectorAll('.thr-bar i'),function(i,k){ i.className=to[k].className; i.style.flexGrow=to[k].style.flexGrow; });
  }
  function run(){
    var body=document.getElementById('tenBody'); if(!body){ last=''; return; }
    var s=scope(), host=document.getElementById('rfTenHero');
    if(!s){ if(host) host.remove(); last=''; return; }
    if(!host){ host=document.createElement('div'); host.id='rfTenHero'; body.parentNode.insertBefore(host,body); last=''; }
    var h=html(s); if(h===last&&host.firstChild) return; last=h; patch(host,h);
  }
  var raf=0; function q(){ if(raf) return; raf=requestAnimationFrame(function(){ raf=0; try{ run(); }catch(e){} }); }
  function arm(){ if(!document.body) return setTimeout(arm,100); new MutationObserver(q).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']}); q(); }
  arm();
})();
