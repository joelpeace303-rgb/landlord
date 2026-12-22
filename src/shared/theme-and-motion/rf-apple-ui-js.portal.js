(function(){
  if(window.__rfApplePolish) return; window.__rfApplePolish=1;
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

  window.rfPolishColl=rfPolishColl; window.rfPolishTen=rfPolishTen;
  var t=0;
  function go(){ t=0; try{ rfPolishColl(document); rfPolishTen(document); }catch(e){} }
  function sched(){ if(t) return; t=setTimeout(go,40); }
  try{ new MutationObserver(sched).observe(document.documentElement,{childList:true,subtree:true}); }catch(e){}
  sched();
})();
