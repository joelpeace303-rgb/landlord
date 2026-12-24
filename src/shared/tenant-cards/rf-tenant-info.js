/* Landlord Tenants page: tap a row to open that tenant's information card */
(function(){
  function me(){ var sid=(typeof session!=='undefined'&&session)?session.landlordId:null; return (DATA.landlords||[]).filter(function(x){ return String(x.id)===String(sid); })[0]||(DATA.landlords||[])[0]; }
  function Ex(x){ return rfEsc(x==null?'':x); }
  function wa(p){ var d=String(p||'').replace(/\D/g,''); if(!d) return ''; if(d.charAt(0)==='0') d='254'+d.slice(1); return d; }
  function close(){ var o=document.getElementById('tenInfo'); if(!o) return; o.classList.remove('on'); setTimeout(function(){ if(o.parentNode) o.parentNode.removeChild(o); },200); document.removeEventListener('keydown',esc); }
  function esc(e){ if(e.key==='Escape') close(); }
  window.rfOpenTenantInfo=function(acct){
    var l=me(); if(!l) return;
    var t=(l.tenants||[]).filter(function(x){ return String(x.acct)===String(acct); })[0];
    if(!t){ (DATA.landlords||[]).some(function(x){ var f=(x.tenants||[]).filter(function(y){ return String(y.acct)===String(acct); })[0]; if(f){ l=x; t=f; return true; } }); }
    if(!t) return;
    var old=document.getElementById('tenInfo'); if(old) old.remove();
    var rent=Number(t.rent)||0, paid=Number(t.paid)||0, bal=Math.max(0,rent-paid), pct=rent?Math.min(100,Math.round(paid/rent*100)):0;
    var st=bal<=0&&rent>0?'paid':paid>0?'partial':'overdue';
    var stT={paid:'Paid',partial:'Partly paid',overdue:'Not paid yet'}[st];
    var d=t.deposit||{}, amt=Number(d.amount)||0;
    var pl=(l.plots||[]).filter(function(p){ return String(p.id)===String(t.plot); })[0];
    var col=''; try{ col=plotColor(l,t.plot); }catch(e){}
    var ini=(t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase();
    var w=wa(t.phone);
    var o=document.createElement('div'); o.id='tenInfo'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
    o.innerHTML='<div class="ti-card">'
      +'<div class="ti-head" style="'+(col?'--c:'+col:'')+'"><div class="ti-av">'+Ex(ini)+'</div><div style="min-width:0;padding-right:36px"><div class="ti-nm">'+Ex(t.name)+'</div>'
      +'<div class="ti-chips"><span class="ti-chip">House '+Ex(t.unit)+'</span>'+(pl?'<span class="ti-chip o">'+Ex(pl.name)+'</span>':'')+(t.acct?'<span class="ti-chip o">'+Ex(t.acct)+'</span>':'')+'</div></div>'
      +'<button class="ti-x" type="button" aria-label="Close">✕</button></div>'
      +'<div class="ti-body">'
      +'<div class="ti-contact"><div class="p"><small>Phone</small><b>'+(t.phone?Ex(t.phone):'Not recorded')+'</b></div>'
      +(t.phone?'<a class="ti-act" href="tel:'+Ex(String(t.phone).replace(/[^\d+]/g,''))+'">Call</a>':'')
      +(w?'<a class="ti-act" href="https://wa.me/'+w+'" target="_blank" rel="noopener">WhatsApp</a>':'')+'</div>'
      +'<div class="ti-rent '+st+'"><div class="r1"><span>This month\'s rent</span><span class="st">'+stT+'</span></div>'
      +'<div class="big">'+(bal>0?money(bal)+' <small style="font-size:14px;font-weight:600;opacity:.9">to pay</small>':'KSh 0 <small style="font-size:14px;font-weight:600;opacity:.9">to pay</small>')+'</div>'
      +'<div class="bar"><i style="width:'+pct+'%"></i></div>'
      +'<div class="r2"><span>Paid <b>'+money(paid)+'</b></span><span>Rent <b>'+money(rent)+'</b></span></div></div>'
      +'<div class="ti-grid">'
      +'<div class="ti-t"><small>Moved in</small><b>'+Ex(t.since||'—')+'</b></div>'
      +'<div class="ti-t"><small>Rent due</small><b>'+(t.due?'Day '+Ex(t.due)+' of month':'—')+'</b></div>'
      +'<div class="ti-t"><small>Deposit</small><b>'+(amt>0?money(amt):'None recorded')+'</b></div>'
      +'<div class="ti-t"><small>Deposit paid on</small><b>'+Ex(d.paidOn||'—')+'</b></div></div>'
      +'<button class="ti-hist" type="button">View payment history</button>'+'<button class="ti-tp" type="button"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg> Tenant portal</button>'
      +(t.moveOut&&t.moveOut.status==='refunded'?'':'<button class="ti-leave'+(t.moveOut?' going':'')+'" type="button"><svg viewBox="0 0 24 24"><path d="M14 4h5v16h-5"/><path d="M4 12h10M10 8l4 4-4 4"/></svg>'+(t.moveOut?(t.moveOut.status==='leaving'?'Continue move-out':'View settlement'):'Leave')+'</button>')
      +'</div></div>';
    document.body.appendChild(o);
    o.addEventListener('click',function(e){ if(e.target===o) close(); });
    o.querySelector('.ti-x').onclick=close;
    var lb=o.querySelector('.ti-leave'); if(lb) lb.onclick=function(){ document.removeEventListener('keydown',esc); rfLv.open(t.acct); };
    o.querySelector('.ti-hist').onclick=function(){ close(); try{ showTenantHistory(t.acct); }catch(e){} }; o.querySelector('.ti-tp').onclick=function(){ close(); try{ if(window.rfTpSwap) rfTpSwap(l,t); else rfTpOpenAcct(t.acct); }catch(e){} };
    document.addEventListener('keydown',esc);
    requestAnimationFrame(function(){ o.classList.add('on'); });
  };
  document.addEventListener('click',function(e){
    var tr=e.target.closest&&e.target.closest('#tenRows tr.ten-row'); if(tr) rfOpenTenantInfo(tr.getAttribute('data-acct'));
  });
  document.addEventListener('keydown',function(e){
    if(e.key!=='Enter'&&e.key!==' ') return;
    var tr=document.activeElement&&document.activeElement.matches&&document.activeElement.matches('#tenRows tr.ten-row')?document.activeElement:null;
    if(tr){ e.preventDefault(); rfOpenTenantInfo(tr.getAttribute('data-acct')); }
  });
})();
