(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function cx(){ return window.rfCtx?rfCtx():null; }
  function role(){ var c=cx(); return (c&&c.role)||(typeof session!=='undefined'&&session&&session.role)||''; }
  async function rpc(n,a){ var sb=await rfSupabase(); var r=await sb.rpc(n,a||{}); if(r.error) throw r.error; return r.data; }
  function msgEl(from){ var c=from&&from.closest?from.closest('.jn-card'):null; return (c&&c.querySelector('.jn-msg'))||document.querySelector('.jn-msg'); }
  function say(from,t,k){ var e=msgEl(from); if(e){ e.textContent=t||''; e.className='jn-msg'+(k?' '+k:''); } }
  function errText(e){ var m=(e&&e.message)||String(e); return /function .* does not exist|schema cache|could not find the function/i.test(m)?'Run rentflow_step12_data_transfer.sql in Supabase first.':m; }
  var lls=function(){ return (typeof DATA!=='undefined'&&DATA.landlords)||[]; };
  var clone=function(o){ return JSON.parse(JSON.stringify(o)); };
  var akey=function(a){ return window.rfAcctKey?rfAcctKey(a):String(a||'').toUpperCase().replace(/[^A-Z0-9]/g,''); };

  /* ---------- merge a landlord's data into the agency's data (uses the app's own shapes) ---------- */
  function merge(src,targetId){
    var P={},X={},T={};
    lls().forEach(function(L){ (L.plots||[]).forEach(function(p){ P[p.id]=1; }); (L.expenses||[]).forEach(function(e){ X[e.id]=1; });
      (L.tenants||[]).forEach(function(t){ if(t.acct) T[akey(t.acct)]=1; }); (L.units||[]).forEach(function(u){ if(u.acct) T[akey(u.acct)]=1; }); });
    var tgt=targetId?lls().find(function(l){ return l.id===targetId; }):null, created=false;
    if(!tgt){ tgt={id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:src.name,plots:[],tenants:[],expenses:[],commissionRate:src.commissionRate,caretakerRate:src.caretakerRate}; DATA.landlords.push(tgt); created=true; }
    if(!tgt.plots) tgt.plots=[]; if(!tgt.tenants) tgt.tenants=[]; if(!tgt.expenses) tgt.expenses=[]; if(!tgt.units) tgt.units=[];
    var skip={id:1,name:1,plots:1,tenants:1,expenses:1,units:1,commissionRate:1,caretakerRate:1};
    Object.keys(src).forEach(function(k){ if(skip[k]) return; var v=tgt[k]; if(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length)) tgt[k]=clone(src[k]); });
    var uniq=function(id,used){ var n=id,i=1; while(used[n]){ i++; n=id+'x'+i; } used[n]=1; return n; };
    var pm={}, am={}, renamed=0;
    var acct=function(a){ if(!a) return a; if(am[a]) return am[a]; var n=a,i=1; while(T[akey(n)]){ i++; n=a+'-'+i; } if(n!==a){ am[a]=n; renamed++; } T[akey(n)]=1; return n; };
    (src.plots||[]).forEach(function(p){ var np=clone(p); np.id=uniq(p.id,P); pm[p.id]=np.id; tgt.plots.push(np); });
    (src.tenants||[]).forEach(function(t){ var nt=clone(t); if(nt.plot!=null) nt.plot=pm[nt.plot]||nt.plot; if(nt.acct) nt.acct=acct(nt.acct); tgt.tenants.push(nt); });
    (src.units||[]).forEach(function(u){ var nu=clone(u); if(nu.plot!=null) nu.plot=pm[nu.plot]||nu.plot; if(nu.acct) nu.acct=acct(nu.acct); tgt.units.push(nu); });
    (src.expenses||[]).forEach(function(e){ var ne=clone(e); ne.id=uniq(e.id||('e'+Date.now()),X); tgt.expenses.push(ne); });
    return {id:tgt.id,created:created,plots:(src.plots||[]).length,tenants:(src.tenants||[]).length,expenses:(src.expenses||[]).length,renamed:renamed};
  }
  function sim(a,b){ var f=function(s){ return String(s||'').toLowerCase().split(/[^a-z0-9]+/).filter(function(w){ return w.length>1; }); };
    var x=f(a),y=f(b); if(!x.length||!y.length) return 0; var n=x.filter(function(w){ return y.indexOf(w)>=0; }).length; return n/Math.min(x.length,y.length); }

  /* ---------- the landlord's side ---------- */
  async function landlordHTML(){
    var ags=[], st=null; try{ ags=(await rpc('list_agencies'))||[]; }catch(e){ if(/step12/.test(errText(e))) return '<p>'+E(errText(e))+'</p>'; }
    try{ st=await rpc('my_join_status'); }catch(e){}
    var ct=role()==='caretaker', h='';
    if(ct) h='<p><b>Link to your landlord</b><br>Pick the agency your landlord uses, or type the code your agent or landlord gave you. They approve, then the units you look after appear here.</p>';
    else h='<p><b>Do you work with an agency?</b><br>You can use RentFlow on your own. If an agency will manage your properties, choose it below and confirm. When the agency approves, <b>all your data is transferred</b> to them (plots, units, tenants, payments, expenses) and they monitor it for you.</p>';
    if(st&&st.status==='pending') h+='<p><b>Request sent to '+E(st.agency||'the agency')+'.</b> '+(ct?'Waiting for them to approve.':'Keep working as normal while they approve.')+'</p>';
    else if(st&&st.status==='approved') h+='<p><b>'+E(st.agency||'The agency')+' approved you.</b> '+(ct?'Your units are ready.':'Your data was transferred.')+'</p><button type="button" class="jn-b pri" onclick="location.reload()">Reload to continue</button>';
    else if(st&&st.status==='declined') h+='<p>Your last request was declined.</p>';
    h+='<div class="jn-row"><select class="jn-ag"><option value="">'+(ags.length?'Choose an agency':'No agencies listed yet')+'</option>'+ags.map(function(a){ return '<option value="'+E(a.id)+'">'+E(a.name)+'</option>'; }).join('')+'</select></div>'
      +'<div class="jn-row"><input class="jn-code" maxlength="8" placeholder="Or type an agency or landlord code" autocapitalize="characters"></div>'
      +'<div class="jn-row"><button type="button" class="jn-b pri" onclick="rfJoin.ask(this)">'+(ct?'Link to this landlord':'Use this agency')+'</button></div><div class="jn-msg"></div>';
    if(role()==='landlord'){ try{ var mc=null; try{ mc=await rpc('my_caretaker_code'); }catch(e1){ mc=await rpc('my_join_code'); } if(mc) h+='<p style="margin-top:10px"><b>Appoint a caretaker</b><br>Give this private code to your caretaker. He registers as Caretaker, enters it on his Units screen, and you approve him. This works even when you are under an agency.</p><div class="jn-code"><b>'+E(mc)+'</b><button type="button" class="jn-b" onclick="rfJoin.copy(\''+E(mc)+'\',this)">Copy</button></div>'; }catch(e){} }
    return h;
  }

  /* ---------- the agent's side ---------- */
  async function agentHTML(){
    var code='', reqs=[], listed=false;
    try{ code=await rpc('my_join_code'); }catch(e){ return '<p>'+E(errText(e))+'</p>'; }
    try{ reqs=(await rpc('list_join_requests'))||[]; }catch(e){}
    try{ listed=!!(await rpc('get_listed')); }catch(e){}
    var h='<p><b>Your agency code</b><br>Landlords can enter this code, or pick your agency from their list. You approve each one.</p>'
      +'<div class="jn-code"><b>'+E(code||'------')+'</b><button type="button" class="jn-b" onclick="rfJoin.copy(\''+E(code)+'\',this)">Copy</button></div>'
      +'<label class="jn-tog"><input type="checkbox" '+(listed?'checked ':'')+'onchange="rfJoin.listed(this)"> Let landlords find my agency in their list</label>';
    if(reqs.length){
      h+='<p style="margin-top:6px"><b>Join requests</b></p>';
      reqs.forEach(function(r){
        var best=null,bs=0; lls().forEach(function(l){ var sc=Math.max(sim(l.name,r.user_name),sim(l.name,(r.user_email||'').split('@')[0])); if(sc>bs){ bs=sc; best=l; } });
        if(r.from_role==='caretaker'){ h+='<div class="jn-req" data-id="'+E(r.id)+'"><div><b>'+E(r.user_name||'Caretaker')+'</b> <small>(caretaker)</small><br><small>'+E(r.user_email||'')+'</small></div><div class="jn-row"><button type="button" class="jn-b pri" onclick="rfJoin.wizard()">Choose landlord</button><button type="button" class="jn-b" onclick="rfJoin.decline(this)">Decline</button></div><div class="jn-rmsg"></div></div>'; return; }
        h+='<div class="jn-req" data-id="'+E(r.id)+'"><div><b>'+E(r.user_name||'Landlord')+'</b><br><small>'+E(r.user_email||'')+'</small></div>'
          +'<p>Which landlord record is this person? Their data will be merged into it. Choose "Create new" if they are not on your list.</p>'
          +'<div class="jn-row"><select><option value="">Create a new landlord record</option>'+lls().map(function(l){ return '<option value="'+E(l.id)+'"'+(best&&bs>=0.5&&l===best?' selected':'')+'>'+E(l.name)+'</option>'; }).join('')+'</select></div>'
          +'<div class="jn-row"><button type="button" class="jn-b pri" onclick="rfJoin.approve(this)">Approve and transfer data</button><button type="button" class="jn-b" onclick="rfJoin.decline(this)">Decline</button></div><div class="jn-rmsg"></div></div>';
      });
    } else h+='<p>No join requests right now.</p>';
    return h+'<div class="jn-msg"></div>';
  }
  async function build(){
    var c=cx(); if(!c) return '';
    if(c.role==='agent'||c.role==='finance') return ''; /* agency code and send-access boxes removed from the agent's settings */
    if(c.role==='landlord') return (window.rfInv?rfInv.cardHTML('landlord'):''); var inner=''; if(c.role==='agent') inner=await agentHTML(); else return '';
    return '<div class="sg-t">'+(c.role==='agent'?'Agency membership':'Agency')+'</div><div class="sg"><div class="jn-card">'+inner+'</div></div>'+(window.rfInv?rfInv.cardHTML(c.role):'');
  }
  async function mount(){
    var all=document.querySelectorAll('.sg-t'), ws=null, pref=null;
    all.forEach(function(e){ if(/^\s*Workspace\s*$/i.test(e.textContent)) ws=e; if(/^\s*Preferences\s*$/i.test(e.textContent)) pref=e; });
    if((!ws&&!pref)||document.getElementById('jn-card-mount')) return;
    var html=await build(); if(!html||document.getElementById('jn-card-mount')) return;
    var d=document.createElement('div'); d.id='jn-card-mount'; d.innerHTML=html;
    if(ws) (ws.nextElementSibling||ws).insertAdjacentElement('afterend',d); else pref.insertAdjacentElement('beforebegin',d);
  }
  function modal(inner){
    var old=document.getElementById('jn-modal'); if(old) old.remove();
    var m=document.createElement('div'); m.id='jn-modal'; m.innerHTML='<div class="jn-sheet"><div class="jn-card">'+inner+'</div><button type="button" class="jn-b" id="jn-x" style="margin-top:10px;width:100%">Close</button></div>';
    document.body.appendChild(m); m.addEventListener('click',function(e){ if(e.target===m||e.target.id==='jn-x') m.remove(); });
  }
  function box(btn){ return btn.closest('.jn-req'); }
  function prog(b,t,k){ var e=b.querySelector('.jn-rmsg'); if(e){ e.textContent=t; e.className='jn-rmsg'+(k?' '+k:''); } }

  window.rfJoin={
    _merge:merge,
    copy:function(c,btn){ try{ navigator.clipboard.writeText(c); say(btn,'Code copied.','ok'); }catch(e){ say(btn,'Code: '+c); } },
    listed:async function(cb){ try{ var v=await rpc('set_listed',{p:cb.checked}); cb.checked=!!v; say(cb,v?'Landlords can now find your agency in their list.':'Your agency is hidden from the list.','ok'); }catch(e){ cb.checked=!cb.checked; say(cb,errText(e),'err'); } },
    ask:function(btn){
      var card=btn.closest('.jn-card'), sel=card.querySelector('.jn-ag'), cd=card.querySelector('.jn-code');
      var id=sel&&sel.value, code=cd&&cd.value.trim(), nm=id?sel.options[sel.selectedIndex].text:code.toUpperCase();
      if(!id&&!code) return say(btn,'Choose an agency or type its code.','err');
      var go=async function(){ btn.disabled=true; say(btn,'Sending…');
        try{ var r=await rpc('request_agency',{p_agency:id||null,p_code:id?null:code}); if(/^ok:/.test(r)) say(btn,'Request sent to '+r.slice(3)+'. You can keep working while they approve.','ok'); else say(btn,r,'err'); }catch(e){ say(btn,errText(e),'err'); } btn.disabled=false; };
      var ctm=role()==='caretaker'; var msg=ctm?'This asks '+nm+' to link you as the caretaker. When they approve, you will see their units.':'This asks '+nm+' to manage your properties. If they approve, ALL your data (plots, units, tenants, payments, expenses) is transferred to them and they monitor it for you. Until then nothing changes.';
      if(window.dpAsk) dpAsk({title:(ctm?'Link to ':'Use ')+nm+'?',msg:msg,yes:'Send request',no:'Cancel'},go); else if(confirm(msg)) go();
    },
    decline:async function(btn){ var b=box(btn); try{ var r=await rpc('decide_join',{p_req:b.dataset.id,p_approve:false}); if(r==='declined'){ b.remove(); } else prog(b,r,'err'); }catch(e){ prog(b,errText(e),'err'); } },
    approve:async function(btn){
      var b=box(btn), id=b.dataset.id, target=b.querySelector('select').value||null; btn.disabled=true; b.querySelectorAll('button').forEach(function(x){ x.disabled=true; });
      try{
        prog(b,'Reading the landlord’s data…');
        var rows=await rpc('transfer_rows',{p_req:id}); if(!rows) throw new Error('Request not found');
        var src=(rows.empty||!rows.landlord)?{name:rows.name||'Landlord',plots:[],tenants:[],expenses:[]}:window.rfFromRows(rows.pre,[rows.landlord],rows.plots||[],rows.tenants||[],rows.expenses||[])[0];
        prog(b,'Merging '+(src.tenants||[]).length+' tenants…');
        var res=merge(src,target); b.dataset.lid=res.id; b.dataset.exp=res.tenants;
        prog(b,'Saving to your agency…');
        var ok=await window.rfSyncNow(); if(!ok) throw new Error('Could not save yet. Check your connection, then press Retry.');
        prog(b,'Finishing…');
        var f=await rpc('finish_transfer',{p_req:id,p_landlord:cx().pre+res.id,p_expected:res.tenants}); if(f!=='approved') throw new Error(f);
        b.innerHTML='<div><b>Transferred.</b> '+res.plots+' plots, '+res.tenants+' tenants, '+res.expenses+' expenses'+(res.renamed?' ('+res.renamed+' account number'+(res.renamed>1?'s':'')+' made unique)':'')+'. They now sign in under your agency and you monitor for them.</div>';
      }catch(e){
        var retry=b.dataset.lid; prog(b,errText(e)+(retry?' The data is already copied, so press Retry. Do not approve again.':''),'err');
        b.querySelectorAll('button').forEach(function(x){ x.disabled=false; });
        if(retry){ var rb=document.createElement('button'); rb.type='button'; rb.className='jn-b pri'; rb.textContent='Retry final step'; rb.onclick=async function(){ try{ var ok=await window.rfSyncNow(); if(!ok) throw new Error('Could not save yet'); var f=await rpc('finish_transfer',{p_req:id,p_landlord:cx().pre+b.dataset.lid,p_expected:+b.dataset.exp||0}); if(f!=='approved') throw new Error(f); b.innerHTML='<div><b>Transferred.</b></div>'; }catch(e2){ prog(b,errText(e2),'err'); } }; b.appendChild(rb); }
      }
    },
    ctcode:async function(){ modal('<p>Loading…</p>'); try{ var mc=null; try{ mc=await rpc('my_caretaker_code'); }catch(e1){ mc=await rpc('my_join_code'); }
        modal('<p><b>Appoint a caretaker</b><br>Give this private code to your caretaker. He registers as Caretaker, enters it on his Units screen, and you approve him. This works even when you are under an agency.</p><div class="jn-code"><b>'+E(mc||'------')+'</b><button type="button" class="jn-b" onclick="rfJoin.copy(\''+E(mc||'')+'\',this)">Copy</button></div><div class="jn-msg"></div>'); }catch(e){ modal('<p>'+E(errText(e))+'</p>'); } },
    wizard:async function(){
      modal('<p>Checking requests…</p>');
      var reqs=[]; try{ reqs=(await rpc('list_join_requests'))||[]; }catch(e){ return modal('<p>'+E(errText(e))+'</p>'); }
      if(!reqs.length) return modal('<p><b>No landlords are waiting.</b><br>When a landlord asks to join your agency, I will ask you here which landlord record to transfer his data into.</p>');
      var r=reqs[0], best=null,bs=0; lls().forEach(function(l){ var sc=Math.max(sim(l.name,r.user_name),sim(l.name,(r.user_email||'').split('@')[0])); if(sc>bs){ bs=sc; best=l; } });
      if(r.from_role==='caretaker'){
        var me=role(), hh='<p><b>'+E(r.user_name||'A caretaker')+'</b> ('+E(r.user_email||'')+') wants to be linked as a <b>caretaker</b>'+(reqs.length>1?' <small>(+'+(reqs.length-1)+' more waiting)</small>':'')+'.</p><div class="jn-req" data-id="'+E(r.id)+'">';
        if(me==='landlord') hh+='<p>He will see your units and tenants, record deposits and expenses, and sign tenants off when they leave.</p><div class="jn-row"><button type="button" class="jn-b pri" data-t="" onclick="rfJoin.pickCt(this)">Approve caretaker</button><button type="button" class="jn-b" onclick="rfJoin.decline(this)">Decline</button></div>';
        else { hh+='<p><b>Which landlord does this caretaker work for?</b></p>'; lls().forEach(function(l){ hh+='<div class="jn-row"><button type="button" class="jn-b" style="width:100%;text-align:left" data-t="'+E(l.id)+'" onclick="rfJoin.pickCt(this)">'+E(l.name)+'</button></div>'; }); hh+='<div class="jn-row"><button type="button" class="jn-b" onclick="rfJoin.decline(this)">Decline this request</button></div>'; }
        return modal(hh+'<div class="jn-rmsg"></div></div>');
      }
      var h='<p><b>'+E(r.user_name||'A landlord')+'</b> ('+E(r.user_email||'')+') wants to join your agency'+(reqs.length>1?' <small>(+'+(reqs.length-1)+' more waiting)</small>':'')+'.</p>'
        +'<p><b>Which landlord\u2019s data do you want me to do the transfer with?</b><br><small>Pick the landlord record this person is. I will merge everything he has into it.</small></p>'
        +'<div class="jn-req" data-id="'+E(r.id)+'">';
      lls().forEach(function(l){ h+='<div class="jn-row"><button type="button" class="jn-b'+(l===best&&bs>=0.5?' pri':'')+'" style="width:100%;text-align:left" data-t="'+E(l.id)+'" onclick="rfJoin.pickT(this)">'+E(l.name)+(l===best&&bs>=0.5?' \u2014 best match':'')+'</button></div>'; });
      h+='<div class="jn-row"><button type="button" class="jn-b" style="width:100%;text-align:left" data-t="" onclick="rfJoin.pickT(this)">None of these \u2014 create a new landlord</button></div><div class="jn-rmsg"></div><div class="jn-row"><button type="button" class="jn-b" onclick="rfJoin.decline(this)">Decline this request</button></div></div>';
      modal(h);
    },
    pickCt:function(btn){
      var b=box(btn), t=btn.dataset.t||null, nm=(btn.textContent||'').trim();
      var go=async function(){ b.querySelectorAll('button').forEach(function(x){ x.disabled=true; });
        try{ var lid=t?cx().pre+t:null; var r=await rpc('decide_join',{p_req:b.dataset.id,p_approve:true,p_landlord:lid}); if(r==='approved'){ b.innerHTML='<div><b>Caretaker linked.</b> He sees the units after he reloads.</div>'; } else { prog(b,r,'err'); b.querySelectorAll('button').forEach(function(x){ x.disabled=false; }); } }catch(e){ prog(b,errText(e),'err'); b.querySelectorAll('button').forEach(function(x){ x.disabled=false; }); } };
      var msg=t?'Link this caretaker to '+nm+'? He will see that landlord\u2019s units and tenants.':'Approve this caretaker for your property?';
      if(window.dpAsk) dpAsk({title:'Approve caretaker?',msg:msg,yes:'Approve',no:'Cancel',tone:'info'},go); else if(confirm(msg)) go();
    },
    pickT:function(btn){
      var b=box(btn), t=btn.dataset.t, nm=btn.textContent.replace(/ \u2014 best match$/,'');
      var go=function(){ var sel=document.createElement('select'); sel.innerHTML='<option value="'+E(t)+'" selected></option>'; sel.style.display='none'; b.appendChild(sel); var fake=document.createElement('button'); b.appendChild(fake); fake.style.display='none'; rfJoin.approve(fake); };
      var msg=t?'Transfer all of this landlord\u2019s data into "'+nm+'"?':'Create a new landlord record and transfer all of his data into it?';
      if(window.dpAsk) dpAsk({title:'Do the data transfer?',msg:msg,yes:'Transfer',no:'Cancel'},go); else if(confirm(msg)) go();
    },
    pick:async function(){ modal('<p>Loading…</p>'); try{ var h=await landlordHTML(); modal(h); }catch(e){ modal('<p>'+E(errText(e))+'</p>'); } },
    requests:async function(){ modal('<p>Loading…</p>'); try{ var h=await agentHTML(); modal(h); }catch(e){ modal('<p>'+E(errText(e))+'</p>'); } }
  };

  /* ---------- chat ---------- */
  var oChat=window.rfChat;
  window.rfChat=function(raw,q,name){
    try{
      var low=String(raw||'').toLowerCase(), r=role();
      if(r==='caretaker'&&(/\b(link|join|connect|landlord|agenc(y|ies)|agent|code|approve)\b/.test(low)))
        return {title:'Link to your landlord',text:'Pick the agency or type the code your landlord or agent gave you. They approve and your units appear.',actions:[{label:'Link to a landlord',fn:function(){ rfJoin.pick(); }}]};
      if(r==='landlord'&&/\bcaretaker\b/.test(low)&&/\b(request|approve|join|link|connect|code|waiting)\b/.test(low))
        return {title:'Caretaker requests',text:'I can open caretakers waiting for your approval, or show your code to give a new caretaker.',actions:[{label:'Open requests',fn:function(){ rfJoin.wizard(); }},{label:'Show my code',fn:function(){ rfJoin.pick(); }}]};
      if(r==='landlord'&&(/\bagenc(y|ies)\b/.test(low)||/\bdata transfer\b|\bmy agent\b/.test(low)))
        return {title:'Connect to an agency',text:'I can do that. Choose your agency and confirm. When they approve, all your data is transferred to them and they monitor it for you.',actions:[{label:'Choose an agency',fn:function(){ rfJoin.pick(); }}]};
      if(r==='agent'&&(/\bdata transfer\b|\b(join|joining|transfer)\b|\brequests?\b|\bnotifications?\b|\blandlords?\b.*\b(wants?|asking|asked|waiting)\b/.test(low)))
        return {title:'Join requests',text:'Tell me which landlord\u2019s data to do the transfer with. I will show who is waiting, you pick the landlord record, and I move his data over.',actions:[{label:'Start data transfer',fn:function(){ rfJoin.wizard(); }}]};
    }catch(e){ console.warn('join chat',e); }
    return oChat?oChat.apply(this,arguments):null;
  };

  /* ---------- the agent gets a notification when a landlord asks to join ---------- */
  var dismissed={};
  async function checkReqs(){
    try{
      var n=document.getElementById('jn-note');
      if(role()!=='agent'&&role()!=='landlord'){ if(n) n.remove(); return; }
      var reqs=(await rpc('list_join_requests'))||[]; reqs=reqs.filter(function(r){ return !dismissed[r.id]; });
      if(!reqs.length){ if(n) n.remove(); return; }
      window.__jnPending=reqs.length;
      var r=reqs[0], ctq=r.from_role==='caretaker', txt='<b>'+E(r.user_name||(ctq?'A caretaker':'A landlord'))+'</b> '+(ctq?'wants to be linked as your caretaker':'wants to join your agency')+(reqs.length>1?' (+'+(reqs.length-1)+' more)':'')+'.';
      if(!n){ n=document.createElement('div'); n.id='jn-note'; document.body.appendChild(n); }
      var sig=reqs.map(function(x){ return x.id; }).join(',');
      if(n.dataset.sig===sig) return; n.dataset.sig=sig;
      n.innerHTML='<div class="jn-nt">'+txt+'</div><div class="jn-na"><button type="button" class="jn-b pri" id="jn-ngo">'+(ctq?'Review request':'Start data transfer')+'</button><button type="button" class="jn-b" id="jn-nx">Later</button></div>';
      document.getElementById('jn-ngo').onclick=function(){ n.remove(); rfJoin.wizard(); };
      document.getElementById('jn-nx').onclick=function(){ reqs.forEach(function(x){ dismissed[x.id]=1; }); n.remove(); };
    }catch(e){}
  }
  setTimeout(checkReqs,2500); setInterval(checkReqs,20000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) checkReqs(); });

  var oSet=window.renderSettings;
  if(typeof oSet==='function') window.renderSettings=function(){ var r=oSet.apply(this,arguments); if(arguments.length===0||arguments[0]==null){ setTimeout(mount,80); setTimeout(mount,800); } return r; };
})();
