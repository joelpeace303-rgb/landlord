/* Caretaker is optional: the landlord can manage alone, or connect a caretaker by link / QR code */
(function(){
  function role(){ return (typeof session!=='undefined'&&session&&session.role)||''; }
  function myL(){ return (DATA.landlords||[]).filter(function(l){ return l.id===session.landlordId; })[0]||DATA.landlords[0]; }
  function save(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  /* solo = no caretaker commission is taken off the payout; connecting one brings the saved rate back */
  function apply(){ try{ (DATA.landlords||[]).forEach(function(l){ if(l.solo===true){ if(+l.caretakerRate) l._ctRate=l.caretakerRate; l.caretakerRate=0; } else if(l.solo===false&&!(+l.caretakerRate)&&l._ctRate){ l.caretakerRate=l._ctRate; } }); }catch(e){} }
  apply(); window.rfCareApply=apply;
  ['renderLandlordOverview','renderLandlordExpenses','renderLandlordCollections','renderCollections','renderRisk','renderLandlordDetail'].forEach(function(n){ var o=window[n]; if(typeof o!=='function') return; window[n]=function(){ apply(); return o.apply(this,arguments); }; });
  function E(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function close(){ var o=document.getElementById('rf-care'); if(o) o.remove(); }
  function paint(){
//#if app
    var l=myL(), solo=l&&l.solo===true, conn=l&&l.solo===false, acc=(l&&l.ctAccess)||'full', o=document.getElementById('rf-care'); if(!o){ o=document.createElement('div'); o.id='rf-care'; document.body.appendChild(o); }
//#else
    var l=myL(), solo=l&&l.solo===true, conn=l&&l.solo===false, acc=(l&&l.ctAccess)||'expenses', o=document.getElementById('rf-care'); if(!o){ o=document.createElement('div'); o.id='rf-care'; document.body.appendChild(o); }
//#endif
    o.innerHTML='<div class="imp-card" style="max-width:560px"><div class="imp-top"><div><b>Who looks after your property?</b><span>You can change this any time.</span></div><button type="button" class="imp-x" onclick="rfCare.close()" aria-label="Close">×</button></div>'
      +'<button type="button" class="cc-opt'+(solo?' on':'')+'" onclick="rfCare.set(true)"><i class="cc-r"></i><div><b>I will manage it myself</b><span>No caretaker needed. You record expenses, deposits and move-outs yourself, and keep the full payout.</span></div></button>'
      +'<button type="button" class="cc-opt'+(conn?' on':'')+'" onclick="rfCare.set(false)"><i class="cc-r"></i><div><b>Connect a caretaker</b><span>Send a link or show a QR code. They get their own login for units, tenants and expenses, and their commission is counted in your payout.</span></div></button>'
//#if app
      +(conn?'<div class="cc-acc"><div class="cc-h">What can your caretaker do?</div><button type="button" class="cc-opt sm'+(acc==='full'?' on':'')+'" onclick="rfCare.access(\'full\')"><i class="cc-r"></i><div><b>Full access</b><span>Sees units and tenants, handles inspections, move-outs and deposits, and records expenses.</span></div></button><button type="button" class="cc-opt sm'+(acc==='expenses'?' on':'')+'" onclick="rfCare.access(\'expenses\')"><i class="cc-r"></i><div><b>Expenses only</b><span>Only records expenses, with photos. Cannot see tenants, deposits or move-outs.</span></div></button><small class="cc-sm">You can change this any time. It applies to every caretaker connected to this property.</small></div><div class="imp-acts" style="justify-content:flex-start"><button type="button" class="imp-b pri" onclick="rfCare.invite()">Get link / QR code</button></div>':'')
//#else
      +(conn?'<div class="cc-acc"><div class="cc-h">What can your caretaker do?</div><small class="cc-sm" style="margin:0 0 4px">Switch each job on or off. You can change it any time.</small>'+(window.rfPermRows?rfPermRows(l):'')+'<small class="cc-sm">It applies to every caretaker connected to this property.</small></div><div class="imp-acts" style="justify-content:flex-start"><button type="button" class="imp-b pri" onclick="rfCare.invite()">Get link / QR code</button></div>':'')
//#endif
      +'<div class="imp-acts"><button type="button" class="imp-b" onclick="rfCare.close()">Done</button></div></div>'; }
  window.rfCare={
    open:function(){ paint(); }, close:close,
    set:function(solo){ var l=myL(); if(!l) return; l.solo=!!solo; apply(); save(); paint(); if(window.sToast) sToast(solo?'You are managing it yourself':'Caretaker option on'); try{ if(role()==='landlord'&&document.querySelector('#main .ov-hero')) renderLandlordOverview(l.id); }catch(e){} },
//#if portal
    perm:function(k){ if(window.rfSetPerm) rfSetPerm(k); paint(); },
//#endif
    access:function(a,quiet){ var l=myL(); if(!l) return; l.ctAccess=(a==='expenses'?'expenses':'full'); save(); if(!quiet){ paint(); if(window.sToast) sToast(a==='expenses'?'Caretaker: expenses only':'Caretaker: full access'); } },
//#if portal
    rent:function(){ var l=myL(); if(!l) return; l.ctRent=!l.ctRent; save(); paint(); if(window.sToast) sToast(l.ctRent?'Caretaker can see rent amounts':'Rent amounts hidden from caretaker'); },
//#endif
    quiet:function(solo){ var l=myL(); if(!l) return; l.solo=!!solo; apply(); save(); },
    invite:function(){ close(); try{ rfInv.pickLandlord('caretaker'); }catch(e){ if(window.sToast) sToast('Link sharing needs the online version'); } } };
  /* first-time question on the overview, until the landlord has answered once */
  var o=window.renderLandlordOverview;
  window.renderLandlordOverview=function(id){ var r=o.apply(this,arguments);
    return r; };
})();

