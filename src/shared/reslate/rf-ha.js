(function(){
  var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var sig='', qrTried=false;
  function E(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function K(n){ return 'Ksh '+Math.round(+n||0).toLocaleString('en-US'); }
  function paybill(){
    try{ var L=window.parent.eval('DATA.landlords')||[], nm=currentPlot&&currentPlot.landlord; var l=L.filter(function(x){return x.name===nm;})[0]; if(l&&l.paybill) return l.paybill; var SP={l1:'400222',l2:'497686',l3:'550155',l4:'477956',l5:'536086',l6:'447530',l7:'447776',l8:'460842'}; return (l&&SP[l.id])||''; }catch(e){ return ''; }
  }
  function prev(){
    var d=new Date(), pm=d.getMonth()-1, py=d.getFullYear(); if(pm<0){ pm=11; py--; }
    var name=MON[pm], list=(typeof paymentHistory!=='undefined'?paymentHistory:[]).filter(function(p){ var t=String(p.title||''); return (t.indexOf(name)>-1||t.indexOf(name.slice(0,3)+' ')>-1)&&t.indexOf(String(py))>-1; });
    var amt=list.reduce(function(s,p){return s+(+p.amount||0);},0), last=list[0]&&list[0].date;
    var dt=last?new Date(/\d{4}/.test(last)?last:last+', '+py):null, ds=dt&&!isNaN(dt)?MON[dt.getMonth()].slice(0,3)+' '+dt.getDate()+', '+dt.getFullYear():(last||'');
    return {name:name,year:py,amt:amt,date:ds,paid:list.length>0};
  }
  function icon(p){ return '<svg viewBox="0 0 24 24">'+p+'</svg>'; }
  var COPY='<path d="M9 9h10v10H9z"/><path d="M5 15V5h10"/>';
  function html(pb,acct){
    var pv=prev(), cfg=window.__RS_CFG||{}, ct=cfg.ct&&cfg.ct!=='Your caretaker'?cfg.ct:'', plot=(currentPlot&&currentPlot.name)||'', un=(currentUnit&&currentUnit.name)||'';
    return '<div class="ha-card"><div class="ha-h"><b>M-Pesa Quick Pay</b><span class="ha-mp">M-PESA</span></div><div class="ha-pay"><div class="ha-rows">'
      +'<div class="ha-row">Paybill:<b>'+(pb?E(pb):'Not set yet')+'</b>'+(pb?'<button type="button" class="ha-cp" data-copy="'+E(pb)+'" aria-label="Copy paybill">'+icon(COPY)+'</button>':'')+'</div>'
      +'<div class="ha-row">Account:<b>'+E(acct)+'</b><button type="button" class="ha-cp" data-copy="'+E(acct)+'" aria-label="Copy account">'+icon(COPY)+'</button></div></div>'
      +(pb?'<div class="ha-qr"><div class="q" id="ha-qr"><i>QR</i></div>Scan to Pay</div>':'')+'</div></div>'
      +'<div class="ha-card"><div class="ha-h"><b>Your Property Info</b></div><div class="ha-prop"><span class="ha-ph">'+icon('<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/>')+'</span><div><b>'+E(plot)+(un?', '+E(un):'')+'</b><small>Assigned Manager: '+(ct?E(ct)+' (Caretaker)':'Not assigned yet')+'</small></div></div>'
      +'<button type="button" class="ha-lease" id="ha-lease">'+icon('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>')+'View lease details<span class="ch">\u203a</span></button></div>'
      +'<div class="ha-card"><div class="ha-h"><b>Previous Month Summary</b></div><div class="ha-sum"><span>'+(pv.paid?'Paid <b>'+K(pv.amt)+'</b>'+(pv.date?' on '+E(pv.date):''):'No payment recorded for '+pv.name)
      +'</span><span class="ha-bd'+(pv.paid?'':' no')+'">'+(pv.paid?'\u2713 Completed':'Not paid')+'</span></div></div>';
  }
  function qr(text){
    var host=document.getElementById('ha-qr'); if(!host) return;
    function put(){ try{ var q=window.qrcode(0,'M'); q.addData(text); q.make(); host.innerHTML=q.createSvgTag({cellSize:4,margin:1,scalable:true}); }catch(e){ host.innerHTML='<i>QR unavailable</i>'; } }
    if(window.qrcode) return put();
    var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload=put; s.onerror=function(){ host.innerHTML='<i>QR unavailable</i>'; }; document.head.appendChild(s);
  }
  function lease(){
    var u=currentUnit||{}, p=currentPlot||{}, ph=(typeof paymentHistory!=='undefined'?paymentHistory:[])[0], row=function(a,b){ return '<div class="ha-md-r"><span>'+a+'</span><b>'+b+'</b></div>'; };
    var card=document.getElementById('modal-card'); if(!card) return;
    card.innerHTML='<div class="flex items-center justify-between mb-4"><h3 class="text-lg font-bold text-ink">Tenancy details</h3><button onclick="closeModal()" class="text-ink-muted text-2xl leading-none" aria-label="Close">&times;</button></div>'
      +row('Plot',E(p.name||'\u2014'))+row('Unit',E(u.name||'\u2014'))+row('Landlord',E(p.landlord||'\u2014'))+row('Monthly rent',K(u.rent))+row('Rent due',u.dueDay?'Day '+E(u.dueDay)+' of the month':'\u2014')+row('Account number',E(unitAccount()))
      +'<p class="text-xs text-ink-muted mt-4">Your signed lease is kept by your landlord or agency. Ask your caretaker for a copy.</p>';
    document.getElementById('modal-overlay').classList.remove('hidden');
  }
  function ensure(){
    var home=document.getElementById('tab-home'); if(!home||typeof currentUnit==='undefined'||!currentUnit||!currentUnit.name) return;
    var aside=document.getElementById('ha-aside');
    if(!aside){ aside=document.createElement('div'); aside.id='ha-aside'; home.appendChild(aside); home.classList.add('ha-on'); }
    var pb=paybill(), acct=(typeof unitAccount==='function')?unitAccount():'';
    var s=[currentUnit.id,currentUnit.name,acct,pb,(typeof paymentHistory!=='undefined'?paymentHistory.length:0),(window.__RS_CFG||{}).ct].join('|');
    if(s===sig&&aside.firstChild) return; sig=s;
    aside.innerHTML=html(pb,acct); if(pb) qr('Paybill '+pb+' Account '+acct);
    var b=document.getElementById('ha-lease'); if(b) b.onclick=lease;
    [].forEach.call(aside.querySelectorAll('[data-copy]'),function(x){ x.onclick=function(){ var v=x.getAttribute('data-copy'); try{ navigator.clipboard.writeText(v); }catch(e){} try{ showToast('Copied '+v); }catch(e){} }; });
  }
  ensure(); var _n=0, _iv=setInterval(function(){ ensure(); if(++_n>40){ clearInterval(_iv); setInterval(ensure,500); } },100);
})();
