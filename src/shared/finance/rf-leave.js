/* Tenant card -> Leave: 1 confirm, 2 damages, 3 breakdown, 4 final amount */
(function(){
  var X=function(v){ return rfEsc(v==null?'':v); };
  var M=function(n){ try{ return money(n); }catch(e){ return 'KSh '+Math.round(n||0).toLocaleString(); } };
  var QK=['Window','Door','Paint','Cleaning','Keys','Plumbing','Electrical'];
  function find(a){ var L=DATA.landlords||[]; for(var i=0;i<L.length;i++){ var t=(L[i].tenants||[]).filter(function(x){ return String(x.acct)===String(a); })[0]; if(t) return {l:L[i],t:t}; } return null; }
  function by(){ return (session&&session.name)||(session&&session.role)||'Landlord'; }
  function save(){ try{ rfSaveData(); }catch(e){} try{ if(typeof rfSyncSoon==='function') rfSyncSoon(); }catch(e){} }
  function note(f,text){ try{ if(window.rfNotify) rfNotify({kind:'move_out',text:text,data:{acct:f.t.acct,landlordId:f.l.id,unit:f.t.unit}}); }catch(e){} }
  function calc(f){ var c=window.dpCalc&&dpCalc(f.t.acct); if(c) return c; var d=f.t.deposit||{},amt=+d.amount||0,ded=(d.deductions||[]).reduce(function(s,x){ return s+(+x.a||0); },0); return {amt:amt,ded:ded,ur:0,refund:Math.max(0,amt-ded),short:Math.max(0,ded-amt)}; }
  function fn(t){ return String(t.name||'The tenant').trim().split(/\s+/)[0]; }
  function card(){
    var o=document.getElementById('tenInfo');
    if(!o){ o=document.createElement('div'); o.id='tenInfo'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.innerHTML='<div class="ti-card"></div>'; document.body.appendChild(o);
      o.addEventListener('click',function(e){ if(e.target===o) lvClose(); }); requestAnimationFrame(function(){ o.classList.add('on'); }); }
    return o.querySelector('.ti-card');
  }
  function lvClose(){ var o=document.getElementById('tenInfo'); if(!o) return; o.classList.remove('on'); setTimeout(function(){ if(o.parentNode) o.parentNode.removeChild(o); },200); }
  function top(f,n){ var t=f.t, ini=(t.name||'?').trim().split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase();
    return '<div class="lv-top"><div class="lv-av">'+X(ini)+'</div><div><b>'+X(t.name)+'</b><small>House '+X(t.unit)+' · Move-out</small></div><div class="lv-dots">'+[1,2,3,4].map(function(i){ return '<i class="'+(i<=n?'on':'')+'"></i>'; }).join('')+'</div></div>'
      +'<button class="ti-x" type="button" aria-label="Close" onclick="rfLv.close()">✕</button>'; }
  function put(html){ var c=card(); c.style.position='relative'; c.innerHTML='<div class="lv-in">'+html+'</div>'; }
  var ICO={door:'<svg viewBox="0 0 24 24"><path d="M14 4h5v16h-5"/><path d="M4 12h10M10 8l4 4-4 4"/></svg>',tool:'<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',ok:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};

  function s1(a){ var f=find(a); if(!f) return; var t=f.t;
    put(top(f,1)+'<div class="lv-ico">'+ICO.door+'</div><h3 class="lv-h">Is '+X(fn(t))+' leaving?</h3><p class="lv-p">Are you sure <b>'+X(t.name)+'</b> is moving out of house '+X(t.unit)+'?</p>'
      +'<div class="lv-yn"><button type="button" class="lv-b" onclick="rfLv.close()">No</button><button type="button" class="lv-b pri" onclick="rfLv.yes(\''+X(a)+'\')">Yes, leaving</button></div>'); }
  function yes(a){ var f=find(a); if(!f) return; var t=f.t, d=t.deposit||(t.deposit={amount:0,deductions:[],arrears:true}); if(d.arrears==null) d.arrears=true; if(!d.deductions) d.deductions=[];
    if(!t.moveOut){ t.moveOut={date:new Date().toISOString().slice(0,10),status:'leaving',by:by(),byRole:session&&session.role,at:new Date().toISOString(),tenantOk:null,caretakerOk:null,officeOk:null,inspected:false,cOk:new Date().toISOString(),viaLeave:true}; save();
      note(f,t.name+' (unit '+t.unit+', '+f.l.name+') is leaving. Marked by '+by()+'.'); }
    s2(a); }

  function dmgInner(f){ var c=calc(f), ds=(f.t.deposit&&f.t.deposit.deductions)||[];
    return {sum:'<div><small>Deposit held</small><b>'+M(c.amt)+'</b></div><div class="r"><small>Damage so far</small><b>'+M(c.ded)+'</b></div>',
      list:ds.map(function(x,i){ return '<div class="lv-row"><span>'+X(x.r)+'</span><b class="neg">− '+M(x.a)+'</b><button type="button" class="lv-x" aria-label="Remove" onclick="rfLv.rm(\''+X(f.t.acct)+'\','+i+')">×</button></div>'; }).join('')}; }
  function s2(a){ var f=find(a); if(!f) return; var t=f.t, b=dmgInner(f);
    put(top(f,2)+'<h3 class="lv-h" style="text-align:left">Any damages?</h3><p class="lv-p" style="text-align:left;margin-left:0">Record each damage and what it might cost. It comes off the deposit.</p>'
      +'<div class="lv-sum" id="lvSum">'+b.sum+'</div><div class="lv-list" id="lvList">'+b.list+'</div>'
      +'<div class="lv-q">'+QK.map(function(k){ return '<button type="button" data-r="'+k+'" onclick="rfLv.q(\''+k+'\')">'+k+'</button>'; }).join('')+'</div>'
      +'<div class="lv-f"><label><span>What was damaged?</span><input id="lvR" placeholder="e.g. Broken window" autocomplete="off"></label><label><span>Cost (KSh)</span><input id="lvA" type="number" inputmode="numeric" min="1" placeholder="0"></label><button type="button" class="lv-b pri" onclick="rfLv.add(\''+X(a)+'\')">Add</button></div><div class="lv-err" id="lvE"></div>'
      +'<div class="lv-two"><button type="button" class="lv-b" onclick="rfLv.close()">Later</button><button type="button" class="lv-b pri" onclick="rfLv.s3(\''+X(a)+'\')">Proceed</button></div>'
      +'<button type="button" class="lv-link" onclick="rfLv.cancel(\''+X(a)+'\')">He or she is not leaving after all</button>'); }
  function repaint(a){ var f=find(a); if(!f) return; var b=dmgInner(f), s=document.getElementById('lvSum'), l=document.getElementById('lvList'); if(s) s.innerHTML=b.sum; if(l) l.innerHTML=b.list; }
  function add(a){ var f=find(a); if(!f) return; var r=document.getElementById('lvR').value.trim(), n=Math.round(Number(document.getElementById('lvA').value)||0), e=document.getElementById('lvE');
    if(!r||n<=0){ e.textContent='Add what was damaged and the cost.'; return; } e.textContent='';
    var d=f.t.deposit||(f.t.deposit={amount:0,deductions:[],arrears:true}); (d.deductions||(d.deductions=[])).push({r:r,a:n,lv:1}); save();
    note(f,by()+' recorded damage "'+r+'" ('+M(n)+') for '+f.t.name+' (unit '+f.t.unit+').');
    document.getElementById('lvR').value=''; document.getElementById('lvA').value=''; document.querySelectorAll('.lv-q button').forEach(function(x){ x.classList.remove('on'); }); repaint(a); document.getElementById('lvR').focus(); }
  function rm(a,i){ var f=find(a); if(!f||!f.t.deposit) return; f.t.deposit.deductions.splice(i,1); save(); repaint(a); }
  function q(r){ var i=document.getElementById('lvR'); if(!i) return; i.value=r; document.querySelectorAll('.lv-q button').forEach(function(x){ x.classList.toggle('on',x.dataset.r===r); }); var c=document.getElementById('lvA'); if(c) c.focus(); }
  function cancel(a){ var f=find(a); if(!f) return; var t=f.t; if(t.moveOut&&t.moveOut.status==='leaving'){ delete t.moveOut; if(t.deposit&&t.deposit.deductions) t.deposit.deductions=t.deposit.deductions.filter(function(x){ return !x.lv; }); save(); note(f,'False alarm: '+t.name+' (unit '+t.unit+') is not moving out.'); } lvClose(); redraw(); }

  function s3(a){ var f=find(a); if(!f) return; var t=f.t, c=calc(f), ds=(t.deposit&&t.deposit.deductions)||[];
    if(t.moveOut){ t.moveOut.inspected=true; save(); }
    put(top(f,3)+'<h3 class="lv-h" style="text-align:left">Settlement breakdown</h3><p class="lv-p" style="text-align:left;margin-left:0">What '+X(fn(t))+' has, and what is owed.</p>'
      +'<div class="lv-list"><div class="lv-row"><span>Deposit held</span><b>'+M(c.amt)+'</b></div>'
      +'<div class="lv-row"><span>Expenses (damages)'+(ds.length?'<small>'+ds.map(function(x){ return X(x.r)+' '+M(x.a); }).join(' · ')+'</small>':'<small>No damage recorded</small>')+'</span><b class="'+(c.ded?'neg':'')+'">'+(c.ded?'− ':'')+M(c.ded)+'</b></div>'
      +'<div class="lv-row"><span>Past debt (unpaid rent)'+(c.ur?'':'<small>Nothing owed</small>')+'</span><b class="'+(c.ur?'neg':'')+'">'+(c.ur?'− ':'')+M(c.ur)+'</b></div></div>'
      +'<div class="lv-two"><button type="button" class="lv-b" onclick="rfLv.s2(\''+X(a)+'\')">Back</button><button type="button" class="lv-b pri" onclick="rfLv.s4(\''+X(a)+'\')">Continue</button></div>'); }

  function s4(a){ var f=find(a); if(!f) return; var t=f.t, c=calc(f), short=c.short>0;
    put(top(f,4)+'<div class="lv-big '+(short?'bad':'')+'"><small>'+(short?X(fn(t))+' must pay the agency':'You give '+X(fn(t))+' back')+'</small><b>'+M(short?c.short:c.refund)+'</b><span>'+(short?'The deposit does not cover damages and unpaid rent.':c.ded||c.ur?'Deposit after damages and unpaid rent.':'Full deposit, nothing taken off.')+'</span></div>'
      +'<div class="lv-list"><div class="lv-row"><span>Deposit</span><b>'+M(c.amt)+'</b></div>'+(c.ded?'<div class="lv-row"><span>Expenses</span><b class="neg">− '+M(c.ded)+'</b></div>':'')+(c.ur?'<div class="lv-row"><span>Past debt</span><b class="neg">− '+M(c.ur)+'</b></div>':'')
      +'<div class="lv-row tot"><span>'+(short?'Balance owed':'To give back')+'</span><b>'+M(short?c.short:c.refund)+'</b></div></div>'
      +'<div class="lv-two"><button type="button" class="lv-b" onclick="rfLv.s3(\''+X(a)+'\')">Back</button><button type="button" class="lv-b '+(short?'red':'pri')+'" onclick="rfLv.fin(\''+X(a)+'\')">Confirm and sign out</button></div>'); }
  function fin(a){ var f=find(a); if(!f) return; var t=f.t, m=t.moveOut, c=calc(f); if(!m) return;
    m.inspected=true; m.status='evacuated'; m.evacAt=new Date().toISOString(); m.caretakerOk=m.caretakerOk||m.evacAt; m.owes=c.short; try{ if(window.rfArchive) rfArchive(f.l,t,c,'landlord'); }catch(e){} save();
    function line(){ return 'Deposit '+M(c.amt)+(c.ded?', damages '+M(c.ded):'')+(c.ur?', unpaid rent '+M(c.ur):'')+'.'; }
    note(f,t.name+' has been signed out of unit '+t.unit+' ('+f.l.name+'). '+line()+(c.refund>0?' Refund to pay: '+M(c.refund)+'.':c.short>0?' '+t.name+' owes '+M(c.short)+'.':' No refund due.'));
    if(c.short>0) note(f,'Dear '+t.name+', after damages and unpaid rent your deposit for unit '+t.unit+' falls short by '+M(c.short)+'. Please pay it to the agency.');
    done(a); }
  function done(a){ var f=find(a); if(!f) return; var t=f.t, c=calc(f), short=c.short>0, paid=t.moveOut&&t.moveOut.status==='refunded';
    put(top(f,4).replace(/<div class="lv-dots">.*?<\/div>/,'')+'<div class="lv-ico ok">'+ICO.ok+'</div><h3 class="lv-h">'+X(fn(t))+' is signed out</h3><p class="lv-p">'+(short?X(fn(t))+' owes <b>'+M(c.short)+'</b>. A message has been sent.':c.refund>0?(paid?'Refund of <b>'+M(c.refund)+'</b> marked as paid.':'Give <b>'+M(c.refund)+'</b> back to '+X(fn(t))+'.'):'No refund is due.')+'</p>'
      +'<div class="lv-yn" style="grid-template-columns:'+(c.refund>0&&!paid?'1fr 1fr':'1fr')+'">'+(c.refund>0&&!paid?'<button type="button" class="lv-b" onclick="rfLv.paid(\''+X(a)+'\')">Mark refund paid</button>':'')+'<button type="button" class="lv-b pri" onclick="rfLv.close();rfLv.redraw()">Done</button></div>'); }
  function paid(a){ var f=find(a); if(!f) return; try{ if(window.dpRefundPaid) dpRefundPaid(a); else { f.t.moveOut.status='refunded'; f.t.moveOut.paidOn=new Date().toISOString(); save(); } }catch(e){} done(a); }
  function redraw(){ try{ var n=document.querySelector('#navItems .nav-item.active'); if(n) n.click(); }catch(e){} }
  window.rfLv={open:function(a){ var f=find(a); if(!f) return; var m=f.t.moveOut; if(!m) s1(a); else if(m.status==='leaving') s2(a); else if(m.status==='evacuated') s4(a); },
    yes:yes,s2:s2,s3:s3,s4:s4,add:add,rm:rm,q:q,cancel:cancel,fin:fin,paid:paid,close:lvClose,redraw:redraw};
})();
