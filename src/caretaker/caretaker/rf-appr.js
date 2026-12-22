/* Caretaker expenses wait for the landlord's approval and stay out of every financial total until approved. */
(function(){
  function role(){ return (session&&session.role)||''; }
  function esc(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function money(n){ return 'KSh '+Math.round(+n||0).toLocaleString('en-KE'); }
  function save(){ try{ localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} }
  /* where a new expense goes: caretaker entries wait unless the landlord chose to count them automatically */
  window.rfExpDest=function(l,e){
    if(!l.expenses) l.expenses=[]; if(!l.pendingExp) l.pendingExp=[];
    if(e&&e.by==='caretaker'&&!l.ctAuto){ e.status='pending'; return l.pendingExp; }
    if(e&&e.by==='caretaker') e.status='approved';
    return l.expenses;
  };
  window.rfExpChip=function(e){ var s=e&&e.status; if(!s) return ''; return '<span class="xe-chip '+s+'">'+(s==='pending'?'Waiting for approval':s==='rejected'?'Not approved':'Approved')+'</span>'; };
  function myLs(){ return (DATA.landlords||[]).filter(function(l){ return role()!=='landlord'||!session.landlordId||l.id===session.landlordId||true; }); }
  function pendingAll(){ var r=[]; (DATA.landlords||[]).forEach(function(l){ (l.pendingExp||[]).forEach(function(e){ if(e.status==='pending') r.push({l:l,e:e}); }); }); return r; }
  window.rfApprove=function(lid,id,yes){
    var l=DATA.landlords.filter(function(x){ return x.id===lid; })[0]; if(!l) return; var i=(l.pendingExp||[]).findIndex(function(e){ return e.id===id; }); if(i<0) return;
    var e=l.pendingExp.splice(i,1)[0];
    if(yes){ e.status='approved'; e.approvedOn=new Date().toISOString(); (l.expenses=l.expenses||[]).push(e); }
    else { e.status='rejected'; l.pendingExp.push(e); }
    save(); if(window.sToast) sToast(yes?'Approved. It now counts in your finances':'Declined. It stays out of your finances'); refresh();
  };
  window.rfApproveAll=function(){ pendingAll().forEach(function(x){ var l=x.l,i=l.pendingExp.indexOf(x.e); if(i>=0){ l.pendingExp.splice(i,1); x.e.status='approved'; x.e.approvedOn=new Date().toISOString(); (l.expenses=l.expenses||[]).push(x.e); } }); save(); if(window.sToast) sToast('All approved'); refresh(); };
  window.rfCtAuto=function(on){ (DATA.landlords||[]).forEach(function(l){ l.ctAuto=!!on; }); if(on){ rfApproveAll(); } else save(); refresh(); };
  function when(d){ try{ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'}); }catch(e){ return ''; } }
  function panel(){
    var list=pendingAll(); var auto=(DATA.landlords||[]).some(function(l){ return l.ctAuto; });
    if(!list.length&&!auto) return '<div class="ap" style="padding:0"><div class="ap-f" style="border:0;padding:12px 16px"><label><input type="checkbox" onchange="rfCtAuto(this.checked)"> Count caretaker expenses in my finances automatically</label></div></div>';
    if(!list.length) return '<div class="ap" style="padding:0"><div class="ap-f" style="border:0;padding:12px 16px"><label><input type="checkbox" checked onchange="rfCtAuto(this.checked)"> Count caretaker expenses in my finances automatically</label></div></div>';
    return '<div class="ap"><div class="ap-h"><b>Waiting for your approval</b><span>'+list.length+'</span></div><div class="ap-sub">Your caretaker recorded these. They are not in your finances until you approve them.</div>'
      +list.sort(function(a,b){ return new Date(b.e.date||0)-new Date(a.e.date||0); }).map(function(x){ var e=x.e,l=x.l;
        return '<div class="ap-r"><button type="button" class="ap-th" '+(e.photo?'onclick="ctView(\''+esc(l.id)+'\',\''+esc(e.id)+'\')" aria-label="View photo"':'disabled')+'>'+(e.photo?'<img src="'+e.photo+'" alt="Evidence">':'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg>')+'</button>'
          +'<div class="ap-t"><b>'+esc(e.label)+'</b><small>'+esc(e.who||'Caretaker')+' · '+when(e.date)+(e.note?' · '+esc(e.note):'')+(e.photo?'':' · no photo')+'</small></div><div class="ap-a">'+money(e.amount)+'</div>'
          +'<div class="ap-b"><button type="button" class="no" onclick="rfApprove(\''+esc(l.id)+'\',\''+esc(e.id)+'\',false)">Decline</button><button type="button" class="yes" onclick="rfApprove(\''+esc(l.id)+'\',\''+esc(e.id)+'\',true)">Approve</button></div></div>'; }).join('')
      +'<div class="ap-f"><label><input type="checkbox" '+(auto?'checked':'')+' onchange="rfCtAuto(this.checked)"> Always count caretaker expenses</label>'+(list.length>1?'<button type="button" onclick="rfApproveAll()">Approve all</button>':'')+'</div></div>';
  }
  function place(){
    if(role()!=='landlord') return; var pf=document.querySelector('#main .page-fade'); if(!pf) return; var h=pf.querySelector('.topline h1'); if(!h||!/^Expenses$/i.test(h.textContent.trim())) return;
    var old=pf.querySelector('.ap'); if(old) old.remove(); var tl=pf.querySelector('.topline'); if(tl) tl.insertAdjacentHTML('afterend',panel()); }
  function badge(){
    var n=role()==='landlord'?pendingAll().length:0;
    [].forEach.call(document.querySelectorAll('#navItems .nav-item'),function(it){ var b=it.querySelector('.rf-nb'); if(!/^Expenses/.test(it.textContent.replace(/\d+$/,'').trim())){ return; }
      if(n){ if(!b){ b=document.createElement('span'); b.className='rf-nb'; it.appendChild(b); } if(b.textContent!==String(n)) b.textContent=n; } else if(b) b.remove(); }); }
  function refresh(){ place(); badge(); }
  window.rfApprRefresh=refresh;
  var mn=document.getElementById('main'); if(mn) new MutationObserver(function(){ setTimeout(refresh,0); }).observe(mn,{childList:true});
  var nv=document.getElementById('navItems'); if(nv) new MutationObserver(function(){ setTimeout(badge,0); }).observe(nv,{childList:true});
  setInterval(badge,4000); setTimeout(refresh,500);
})();
