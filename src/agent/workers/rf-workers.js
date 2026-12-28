/* Workers tab: caretakers, finance staff and landlord logins.
   Agent sees everyone in the agency. A landlord sees only their own caretakers. */
(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function chain(){ var a=[window], w=window; try{ while(w.parent&&w.parent!==w){ w=w.parent; a.push(w); } }catch(e){} return a; }
  function up(name){ var ws=chain(); for(var i=0;i<ws.length;i++){ try{ if(ws[i][name]) return ws[i][name]; }catch(e){} } return null; }
  async function sbc(){ var ws=chain().reverse(); for(var i=0;i<ws.length;i++){ try{ if(typeof ws[i].rfSupabase==='function'){ var c=await ws[i].rfSupabase(); if(c) return c; } }catch(e){} } return null; }
  function ctx(){ var ws=chain(); for(var i=0;i<ws.length;i++){ try{ if(typeof ws[i].rfCtx==='function'){ var c=ws[i].rfCtx(); if(c) return c; } }catch(e){} } return null; }
  var ROLE={caretaker:'Caretaker',finance:'Finance',landlord:'Landlord'};
  var rows=[], err='', q='', flt='all', st='all';

  function css(){
    if(document.getElementById('wk-css')) return;
    var s=document.createElement('style'); s.id='wk-css';
    s.textContent='.wk-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}'
    +'.wk-h{display:flex;align-items:center;gap:10px}.wk-h h1{margin:0}.wk-tot{font-size:12px;font-weight:700;padding:4px 10px;border-radius:99px;background:var(--panel-2);color:var(--ink-soft)}'
    +'.wk-acts{display:flex;gap:10px;align-items:center;position:relative}'
    +'.wk-pri,.wk-out{height:42px;padding:0 16px;border-radius:12px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}'
    +'.wk-pri{background:var(--teal);color:#fff;border:0}.wk-out{background:var(--panel);color:var(--ink);border:1px solid var(--line)}'
    +'.wk-menu{position:absolute;right:0;top:48px;z-index:30;min-width:230px;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px -12px rgba(0,0,0,.3);padding:6px;display:none}'
    +'.wk-menu.on{display:block}.wk-menu button{display:block;width:100%;text-align:left;padding:11px 12px;border:0;background:transparent;color:var(--ink);font:inherit;font-weight:600;font-size:14px;border-radius:10px;cursor:pointer}.wk-menu button:hover{background:var(--panel-2)}'
    +'.wk-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,320px));gap:14px;margin-bottom:18px}'
    +'.wk-kpis .ov-kpi{background:linear-gradient(135deg,#1F5C55,#174741)!important;color:#fff!important;border:0!important}.wk-kpis .ov-kpi .l,.wk-kpis .ov-kpi .s{color:rgba(255,255,255,.78)!important}.wk-kpis .ov-kpi .n{color:#fff!important}.wk-kpis .ov-ic{background:rgba(255,255,255,.16)!important;color:#fff!important}'
    +'.wk-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}.wk-bar .search-input{flex:0 1 330px;margin:0}'
    +'.wk-chip{height:38px;padding:0 16px;border-radius:99px;border:0;background:var(--panel-2);color:var(--ink);font:inherit;font-weight:700;font-size:14px;cursor:pointer}.wk-chip.on{background:var(--teal);color:#fff}'
    +'.wk-card{background:var(--panel);border:1px solid var(--line);border-radius:18px;overflow:hidden}'
    +'.wk-th,.wk-tr{display:grid;grid-template-columns:2.2fr 1fr 1.5fr 1.6fr 1.1fr 1fr;gap:12px;align-items:center;padding:14px 18px}'
    +'.wk-th{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-faint);border-bottom:1px solid var(--line)}'
    +'.wk-tr{border-bottom:1px solid var(--line);font-size:14px}.wk-tr:last-child{border:0}'
    +'.wk-who{display:flex;align-items:center;gap:12px;min-width:0}.wk-av{width:38px;height:38px;border-radius:50%;background:var(--teal-dim);color:var(--teal-ink);display:grid;place-items:center;font-weight:800;flex:none}'
    +'.wk-who b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wk-who small{color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}'
    +'.wk-pill{display:inline-block;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:var(--teal-dim);color:var(--teal-ink)}.wk-pill.wait{background:var(--amber-dim,#fdf1dc);color:var(--amber-ink,#86592A)}'
    +'.wk-link{border:0;background:transparent;color:var(--teal-ink);font:inherit;font-weight:700;cursor:pointer;text-align:right}'
    +'.wk-empty{padding:46px 20px;text-align:center}.wk-empty h3{margin:14px 0 6px;font-size:18px}.wk-empty p{margin:0 auto 18px;max-width:460px;color:var(--ink-soft);font-size:14px}'
    +'.wk-empty .row{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap}'
    +'@media(max-width:900px){.wk-kpis{grid-template-columns:1fr}.wk-th{display:none}.wk-tr{grid-template-columns:1fr 1fr}}';
    document.head.appendChild(s);
  }
  function isLandlord(){ try{ return typeof session!=='undefined'&&session&&session.role==='landlord'; }catch(e){ return false; } }
  function myLandlordFull(){ var c=ctx(); try{ return c&&session.landlordId?(c.pre+session.landlordId):''; }catch(e){ return ''; } }

  async function load(){
    err=''; rows=[];
    try{
      var sb=await sbc(); if(!sb) throw new Error('Sign in with your cloud account to see your workers.');
      var r=await sb.from('profiles').select('id,name,email,role,landlord_id').in('role',['caretaker','finance','landlord']);
      if(r.error) throw r.error; rows=r.data||[];
      if(isLandlord()){ var me=myLandlordFull(); rows=rows.filter(function(p){ return p.role==='caretaker'&&(p.landlord_id===me||!p.landlord_id&&false); }); }
    }catch(e){ err=String((e&&e.message)||e); }
  }
  function llOf(p){ var c=ctx(); if(!p.landlord_id||!c) return null; var id=String(p.landlord_id).slice(c.pre.length); return (DATA.landlords||[]).filter(function(l){ return l.id===id; })[0]||null; }
  function plotsOf(p){ var out=[]; (DATA.landlords||[]).forEach(function(l){ (l.plots||[]).forEach(function(pl){ if(pl.caretaker===p.id) out.push(pl.name); }); }); return out; }
  function status(p){ return (p.role==='caretaker'||p.role==='landlord')&&!p.landlord_id?'wait':'active'; }
  function ini(n){ return String(n||'?').trim().split(/\s+/).slice(0,2).map(function(x){ return x[0]||''; }).join('').toUpperCase()||'?'; }
  function list(){
    var s=q.trim().toLowerCase();
    return rows.filter(function(p){ if(flt!=='all'&&p.role!==flt) return false; if(st!=='all'&&status(p)!==st) return false; if(!s) return true; var l=llOf(p); return ((p.name||'')+' '+(p.email||'')+' '+ROLE[p.role]+' '+(l?l.name:'')).toLowerCase().indexOf(s)>=0; });
  }
  function row(p){
    var l=llOf(p), plots=p.role==='caretaker'?plotsOf(p):(l&&p.role==='landlord'?(l.plots||[]).map(function(x){ return x.name; }):[]);
    var pl=plots.length?E(plots.slice(0,2).join(', '))+(plots.length>2?' +'+(plots.length-2):''):(p.role==='caretaker'&&l?'All plots':'\u2014');
    var wait=status(p)==='wait';
    var open=(p.role==='caretaker'||p.role==='landlord')&&l&&!isLandlord()?'<button class="wk-link" type="button" onclick="rfViewAs(\''+E(l.id)+'\',\''+p.role+'\')">Open portal \u203a</button>':'<span></span>';
    return '<div class="wk-tr"><div class="wk-who"><div class="wk-av">'+E(ini(p.name||p.email))+'</div><div style="min-width:0"><b>'+E(p.name||p.email)+'</b><small>'+E(p.email||'')+'</small></div></div>'
      +'<div>'+ROLE[p.role]+'</div><div>'+(l?E(l.name):'\u2014')+'</div><div>'+pl+'</div><div><span class="wk-pill'+(wait?' wait':'')+'">'+(wait?'Waiting for access':'Active')+'</span></div>'+open+'</div>';
  }
  var BIG='<svg width="170" height="130" viewBox="0 0 170 130" fill="none"><circle cx="85" cy="68" r="58" fill="var(--teal-dim)"/><rect x="52" y="22" width="62" height="84" rx="8" fill="var(--panel)" stroke="var(--teal)" stroke-width="3"/><rect x="72" y="16" width="22" height="12" rx="4" fill="var(--teal)"/><path d="M62 48l5 5 9-10" stroke="var(--teal)" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="82" y="46" width="22" height="4" rx="2" fill="var(--teal-dim)"/><rect x="62" y="66" width="10" height="7" rx="2" fill="var(--teal-dim)"/><rect x="82" y="68" width="22" height="4" rx="2" fill="var(--teal-dim)"/><rect x="62" y="82" width="10" height="7" rx="2" fill="var(--teal-dim)"/><rect x="82" y="84" width="22" height="4" rx="2" fill="var(--teal-dim)"/><circle cx="116" cy="92" r="15" fill="var(--panel)" stroke="var(--teal)" stroke-width="4"/><path d="M127 103l14 14" stroke="var(--teal)" stroke-width="6" stroke-linecap="round"/></svg>';
  function draw(){
    var box=document.getElementById('wkBody'); if(!box) return;
    var L=list(), land=isLandlord();
    document.querySelectorAll('#wkChips .wk-chip').forEach(function(c){ c.classList.toggle('on',c.dataset.f===flt); });
    if(err){ box.innerHTML='<div class="wk-card"><div class="wk-empty"><p>'+E(err)+'</p></div></div>'; return; }
    if(!L.length){
      box.innerHTML='<div class="wk-card"><div class="wk-empty">'+BIG+'<h3>'+(rows.length?'No one matches that':'No workers added yet')+'</h3><p>'+(rows.length?'Try a different search or filter.':(land?'Use the button above to add your caretaker, or send them an invitation link.':'Use the button above to add a caretaker or send an invitation link to staff and landlords.'))+'</p>'
        +(rows.length?'':'<div class="row"><button class="wk-pri" type="button" onclick="rfWk.add(\'caretaker\')">+ Add your first caretaker</button><button class="wk-link" type="button" onclick="rfWk.add(\'caretaker\')">Send invite link</button></div>')+'</div></div>'; return; }
    box.innerHTML='<div class="wk-card"><div class="wk-th"><div>Worker</div><div>Role</div><div>Landlord</div><div>Plots</div><div>Status</div><div></div></div>'+L.map(row).join('')+'</div>';
  }
  function csv(){
    var L=list(), out=[['Name','Email','Role','Landlord','Plots','Status']].concat(L.map(function(p){ var l=llOf(p); return [p.name||'',p.email||'',ROLE[p.role],l?l.name:'',plotsOf(p).join('; '),status(p)==='wait'?'Waiting for access':'Active']; }));
    var t=out.map(function(r){ return r.map(function(v){ return '"'+String(v).replace(/"/g,'""')+'"'; }).join(','); }).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'})); a.download='workers.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  window.rfWk={
    f:function(v){ flt=v; draw(); }, s:function(v){ q=v; draw(); }, st:function(v){ st=v; var b=document.getElementById('wkStBtn'); if(b) b.firstChild.nodeValue=({all:'Filter by status',active:'Active',wait:'Waiting for access'})[v]+' '; menu(null); draw(); },
    csv:csv,
    add:function(kind){ menu(null); var inv=up('rfInv'); if(!inv){ return; } if(kind==='finance') inv.invite('finance'); else if(kind==='landlord') inv.agencyLink(); else if(isLandlord()) inv.invite('caretaker'); else inv.pickLandlord('caretaker'); },
    menu:function(id){ menu(id); }
  };
  function menu(id){ ['wkInv','wkSt'].forEach(function(m){ var el=document.getElementById(m); if(el) el.classList.toggle('on',m===id&&!el.classList.contains('on')); }); }
  window.renderWorkers=async function(){
    css(); try{ setNavByLabel('Workers'); }catch(e){}
    q=''; flt='all'; st='all'; var land=isLandlord();
    var main=document.getElementById('main');
    main.innerHTML='<div class="page-fade"><div class="wk-top"><div><div class="wk-h"><h1>Workers</h1><span class="wk-tot" id="wkTot">\u2026</span></div><div class="ov-sub">'+(land?'The caretakers who work on your properties':'The caretakers, finance staff and landlord logins who work with your agency')+'</div></div>'
      +'<div class="wk-acts"><button class="wk-pri" type="button" onclick="rfWk.add(\'caretaker\')">+ Add caretaker</button>'
      +(land?'':'<button class="wk-out" type="button" onclick="rfWk.menu(\'wkInv\')">Invite team member \u2304</button><div class="wk-menu" id="wkInv"><button type="button" onclick="rfWk.add(\'caretaker\')">Caretaker link / QR</button><button type="button" onclick="rfWk.add(\'finance\')">Finance staff link / QR</button><button type="button" onclick="rfWk.add(\'landlord\')">Landlord link / QR</button></div>')+'</div></div>'
      +'<div class="wk-kpis" id="wkKpis"></div>'
      +'<div class="wk-bar"><input class="search-input" placeholder="Search name, email, role or landlord..." oninput="rfWk.s(this.value)"><div id="wkChips" style="display:contents"></div>'
      +'<div style="position:relative"><button class="wk-out" id="wkStBtn" type="button" onclick="rfWk.menu(\'wkSt\')">Filter by status </button><div class="wk-menu" id="wkSt" style="top:46px;right:auto;left:0"><button type="button" onclick="rfWk.st(\'all\')">All</button><button type="button" onclick="rfWk.st(\'active\')">Active</button><button type="button" onclick="rfWk.st(\'wait\')">Waiting for access</button></div></div>'
      +'<button class="wk-out" type="button" onclick="rfWk.csv()">Export</button></div>'
      +'<div id="wkBody"><div class="wk-card"><div class="wk-empty"><p>Loading\u2026</p></div></div></div></div>';
    await load();
    var n=function(r){ return rows.filter(function(p){ return p.role===r; }).length; };
    var k=document.getElementById('wkKpis'); if(!k) return;
    k.innerHTML=ovKpi('users','','Caretakers','<span>'+n('caretaker')+'</span>','One or more per landlord','teal')+(land?'':ovKpi('coins','','Finance staff','<span>'+n('finance')+'</span>','See payments and statements','teal')+ovKpi('home','','Landlord logins','<span>'+n('landlord')+'</span>','Own portal access','teal'));
    document.getElementById('wkTot').textContent=rows.length+' total';
    var chips=land?[['all','All ('+rows.length+')']]:[['all','All ('+rows.length+')'],['caretaker','Caretakers ('+n('caretaker')+')'],['finance','Finance ('+n('finance')+')'],['landlord','Landlords ('+n('landlord')+')']];
    document.getElementById('wkChips').innerHTML=chips.map(function(x){ return '<button type="button" class="wk-chip" data-f="'+x[0]+'" onclick="rfWk.f(\''+x[0]+'\')">'+x[1]+'</button>'; }).join('');
    draw();
  };
})();
