/* Salaries: the landlord keeps the list of paid staff (security, cleaner, gardener...).
   Every active person is written into the current month's expenses ("Salary · Security"), so the amount shows in
   Expenses and is taken off the landlord's payout (Payout breakdown / earnings) with no extra maths anywhere else. */
(function(){
  if(window.rfSal) return;
  var ROLES=['Security','Cleaner','Gardener','Caretaker','Plumber','Electrician','Driver','Other'];
  var PAL=['#f28b6e','#4de0d0','#b58cf2','#f2c14e','#6ea8f2','#f26e9c','#8fd46a','#e59b4e'];
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var mkey=function(d){ d=d||new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2); };
  var col=function(t){ var h=0; String(t||'').toLowerCase().split('').forEach(function(c){ h=(h*31+c.charCodeAt(0))%997; }); return PAL[h%PAL.length]; };
  var sid=function(s,m){ return 'sal-'+s.id+'-'+m; };
  var myL=function(id){ return (typeof DATA!=='undefined'&&DATA.landlords||[]).filter(function(l){ return String(l.id)===String(id); })[0]; };
  function syncL(l,skipSave){
    if(!l) return false; var m=mkey(), ch=false; l.expenses=l.expenses||[];
    (l.staff||[]).forEach(function(s){
      var id=sid(s,m), ex=l.expenses.filter(function(e){ return e.id===id; })[0], amt=Math.round(Number(s.amount)||0), label='Salary \u00b7 '+s.role;
      if(s.active===false||!(amt>0)){ if(ex&&!ex.paid){ l.expenses.splice(l.expenses.indexOf(ex),1); ch=true; } return; }
      if(!ex){ l.expenses.push({id:id,label:label,amount:amt,date:m+'-01T12:00:00.000Z',by:'system',who:s.name,note:s.name,salary:true,staffId:s.id,target:'agency'}); ch=true; }
      else if(ex.amount!==amt||ex.label!==label||ex.note!==s.name){ ex.amount=amt; ex.label=label; ex.note=s.name; ex.who=s.name; ch=true; }
    });
    /* staff that were removed: drop only this month's auto entry */
    l.expenses=l.expenses.filter(function(e){ if(!e.salary||String(e.id).indexOf('-'+m)<0) return true; var ok=(l.staff||[]).some(function(s){ return s.id===e.staffId; }); if(!ok) ch=true; return ok; });
    if(ch&&!skipSave){ try{ if(typeof save==='function') save(); }catch(e){} }
    return ch;
  }
  function syncAll(){ try{ (DATA.landlords||[]).forEach(function(l){ if(l.staff&&l.staff.length) syncL(l); }); }catch(e){} }
  var css=document.createElement('style');
  css.textContent='.sal-hero{display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#2E6B62;color:#fff;border-radius:20px;padding:22px 26px;margin-bottom:16px}.sal-hero small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.8;font-weight:700}.sal-hero b{font-size:32px;font-weight:800;display:block;margin-top:4px}.sal-hero .m{font-size:13px;opacity:.85;margin-top:4px}'
   +'.sal-hero button{background:#2dd4bf;color:#053b34;border:0;border-radius:13px;padding:13px 20px;font:inherit;font-weight:800;cursor:pointer;display:inline-flex;gap:8px;align-items:center}'
   +'.sal-row{display:flex;align-items:center;gap:14px;background:var(--panel-2,rgba(128,128,128,.08));border:1px solid var(--line,rgba(128,128,128,.2));border-radius:16px;padding:14px 16px;margin-bottom:10px}'
   +'.sal-av{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;flex:none}.sal-nm{font-weight:800;font-size:15px}.sal-sb{color:var(--ink-soft,#888);font-size:13px;margin-top:2px}.sal-tag{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11px;font-weight:800;background:rgba(45,212,191,.15);color:#1aa391;margin-right:6px}'
   +'.sal-am{margin-left:auto;text-align:right;font-weight:800;font-size:16px;white-space:nowrap}.sal-am small{display:block;font-weight:600;color:var(--ink-soft,#888);font-size:11px}.sal-ac{display:flex;gap:6px}.sal-ac button{background:none;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:10px;width:36px;height:36px;color:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center}.sal-ac button:hover{border-color:#2dd4bf}.sal-ac .dl:hover{color:#ef5b50;border-color:#ef5b50}'
   +'.sal-off{opacity:.55}.sal-note{color:var(--ink-soft,#888);font-size:13px;margin:14px 2px}.sal-empty{text-align:center;padding:34px 10px;color:var(--ink-soft,#888)}'
   +'#rfSalPop{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px}#rfSalPop .bx{background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,rgba(128,128,128,.25));border-radius:24px;width:min(520px,100%);max-height:92vh;overflow:auto;padding:24px 26px}'
   +'#rfSalPop h3{margin:0 0 16px;font-size:22px;font-weight:800}#rfSalPop label{display:block;font-size:12px;font-weight:700;color:var(--ink-soft,#888);margin:12px 0 6px}#rfSalPop input,#rfSalPop select{width:100%;box-sizing:border-box;background:var(--panel-2,rgba(128,128,128,.08));border:1px solid var(--line,rgba(128,128,128,.3));border-radius:12px;padding:12px 14px;font:inherit;color:inherit}#rfSalPop input:focus,#rfSalPop select:focus{outline:0;border-color:#2dd4bf}'
   +'#rfSalPop .g{display:grid;grid-template-columns:1fr 1fr;gap:12px}#rfSalPop .er{color:#ef5b50;font-size:13px;min-height:18px;margin-top:10px}#rfSalPop .bt{display:flex;gap:10px;justify-content:flex-end;margin-top:8px}#rfSalPop .bt button{font:inherit;font-weight:800;border-radius:13px;padding:13px 22px;cursor:pointer;border:1px solid var(--line,rgba(128,128,128,.3));background:transparent;color:inherit}#rfSalPop .bt .sv{background:#2dd4bf;border-color:#2dd4bf;color:#053b34}'
   +'@media(max-width:560px){.sal-row{flex-wrap:wrap}.sal-am{margin-left:0;text-align:left;width:100%}#rfSalPop .g{grid-template-columns:1fr}}';
  document.head.appendChild(css);
  var PLUS='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var PEN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var BIN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  function page(id){
    var l=myL(id||(typeof session!=='undefined'&&session&&session.landlordId))||(DATA.landlords||[])[0], main=document.getElementById('main'); if(!main) return;
    try{ setActiveNav(window.event&&event.currentTarget&&event.currentTarget.classList&&event.currentTarget.classList.contains('nav-item')?event.currentTarget:document.querySelector('#navItems [data-sal]')); }catch(e){}
    if(!l){ main.innerHTML='<div class="panel empty-note">Add a landlord first.</div>'; return; }
    l.staff=l.staff||[]; syncL(l,true);
    var act=l.staff.filter(function(s){ return s.active!==false; }), tot=act.reduce(function(a,s){ return a+(Number(s.amount)||0); },0);
    main.innerHTML='<div class="page-fade"><div class="topline"><h1>Salaries</h1></div>'
      +'<div class="sal-hero"><div><small>Monthly salaries \u2014 '+E(l.name)+'</small><b>'+K(tot)+'</b><div class="m">'+act.length+' '+(act.length===1?'person':'people')+' on salary</div></div><button type="button" onclick="rfSal.edit(\''+E(l.id)+'\')">'+PLUS+' Add staff</button></div>'
      +(l.staff.length?l.staff.map(function(s){ var off=s.active===false, pl=(l.plots||[]).filter(function(p){ return String(p.id)===String(s.plot); })[0];
          return '<div class="sal-row'+(off?' sal-off':'')+'"><div class="sal-av" style="background:'+col(s.role)+'">'+E((s.name||'?').trim().charAt(0).toUpperCase())+'</div><div><div class="sal-nm">'+E(s.name)+'</div><div class="sal-sb"><span class="sal-tag">'+E(s.role)+'</span>'+(pl?E(pl.name)+' \u00b7 ':'')+(s.phone?E(s.phone):'')+(off?' \u00b7 Paused':'')+'</div></div>'
            +'<div class="sal-am">'+K(s.amount)+'<small>per month</small></div><div class="sal-ac"><button type="button" aria-label="Edit" onclick="rfSal.edit(\''+E(l.id)+'\',\''+E(s.id)+'\')">'+PEN+'</button><button type="button" class="dl" aria-label="Remove" onclick="rfSal.del(\''+E(l.id)+'\',\''+E(s.id)+'\')">'+BIN+'</button></div></div>'; }).join('')
        :'<div class="panel sal-empty">No one on salary yet. Press <b>Add staff</b> to add a security guard, cleaner or anyone you pay monthly.</div>')
      +'<div class="sal-note">Each salary is added to this month\u2019s <b>Expenses</b> and taken off the landlord\u2019s payout, so it shows in both. It is added again at the start of every month.</div></div>';
  }
  function edit(lid,sidv){
    var l=myL(lid); if(!l) return; l.staff=l.staff||[]; var s=sidv?l.staff.filter(function(x){ return x.id===sidv; })[0]:null;
    var old=document.getElementById('rfSalPop'); if(old) old.remove();
    var o=document.createElement('div'); o.id='rfSalPop';
    o.innerHTML='<div class="bx" role="dialog" aria-modal="true"><h3>'+(s?'Edit staff':'Add staff')+'</h3>'
      +'<label>Name</label><input id="salN" maxlength="40" placeholder="e.g. Juma Otieno" value="'+E(s&&s.name)+'">'
      +'<div class="g"><div><label>Role</label><input id="salR" list="salRs" maxlength="30" placeholder="Security" value="'+E(s?s.role:'Security')+'"><datalist id="salRs">'+ROLES.map(function(r){ return '<option value="'+r+'">'; }).join('')+'</datalist></div>'
      +'<div><label>Monthly salary (KSh)</label><input id="salA" type="number" min="0" inputmode="numeric" placeholder="0" value="'+E(s&&s.amount)+'"></div></div>'
      +'<div class="g"><div><label>Plot (optional)</label><select id="salP"><option value="">All plots</option>'+(l.plots||[]).map(function(p){ return '<option value="'+E(p.id)+'"'+(s&&String(s.plot)===String(p.id)?' selected':'')+'>'+E(p.name)+'</option>'; }).join('')+'</select></div>'
      +'<div><label>Phone (optional)</label><input id="salT" type="tel" maxlength="20" placeholder="07\u2026" value="'+E(s&&s.phone)+'"></div></div>'
      +(s?'<label style="display:flex;gap:10px;align-items:center;margin-top:16px"><input id="salOn" type="checkbox" style="width:auto" '+(s.active===false?'':'checked')+'> Currently on salary (untick to pause)</label>':'')
      +'<div class="er" id="salE" aria-live="polite"></div><div class="bt"><button type="button" data-x>Cancel</button><button type="button" class="sv" data-s>Save</button></div></div>';
    o.onclick=function(e){ if(e.target===o||e.target.hasAttribute('data-x')){ o.remove(); return; }
      if(e.target.hasAttribute('data-s')){
        var n=o.querySelector('#salN').value.trim(), r=o.querySelector('#salR').value.trim(), a=Math.round(Number(o.querySelector('#salA').value)), er=o.querySelector('#salE');
        if(!n){ er.textContent='Enter the person\u2019s name.'; return; } if(!r){ er.textContent='Enter their role, for example Security.'; return; } if(!(a>0)){ er.textContent='Enter a monthly salary above 0.'; return; }
        var rec=s||{id:'st'+Date.now().toString(36)+Math.floor(Math.random()*99)}; rec.name=n; rec.role=r; rec.amount=a; rec.plot=o.querySelector('#salP').value; rec.phone=o.querySelector('#salT').value.trim();
        var on=o.querySelector('#salOn'); rec.active=on?on.checked:true; if(!s) l.staff.push(rec);
        syncL(l,true); try{ if(typeof save==='function') save(); }catch(x){} try{ sToast&&sToast(s?'Saved':'Added to salaries and expenses'); }catch(x){} o.remove(); page(l.id);
      } };
    document.body.appendChild(o); setTimeout(function(){ var i=o.querySelector('#salN'); if(i&&!i.value) i.focus(); },30);
  }
  function del(lid,sidv){
    var l=myL(lid); if(!l) return; var s=(l.staff||[]).filter(function(x){ return x.id===sidv; })[0]; if(!s) return;
    if(!confirm('Remove '+s.name+' from salaries? This month\u2019s salary expense for them is removed too. Past months stay.')) return;
    l.staff=l.staff.filter(function(x){ return x.id!==sidv; }); syncL(l,true); try{ if(typeof save==='function') save(); }catch(x){} page(l.id);
  }
  window.rfSal={page:page,edit:edit,del:del,sync:syncAll};
  window.renderLandlordSalaries=page;
  /* keep this month's salary lines in the books whenever a finance page opens, and at the start of a new month */
  ['renderLandlordOverview','renderLandlordExpenses','renderLandlordBreakdown','renderAgentOverview','renderAgentExpenses','renderAgentEarnings','renderAgentFinance','renderAgentCollections'].forEach(function(n){
    var f=window[n]; if(typeof f!=='function'||f.__sal) return; var w=function(){ syncAll(); return f.apply(this,arguments); }; w.__sal=1; window[n]=w; });
  var t=setInterval(function(){ if(typeof DATA!=='undefined'&&typeof session!=='undefined'&&session){ clearInterval(t); setTimeout(syncAll,1500); } },1500);
})();
