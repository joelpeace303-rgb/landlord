/* Agent "Workers" tab: the caretakers, finance staff and landlord logins that work under this agency */
(function(){
  function E(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var ROLE={caretaker:'Caretaker',finance:'Finance',landlord:'Landlord'};
  var rows=[], err='', q='', flt='all';

  async function load(){
    err=''; rows=[];
    try{
      var sb=await rfSupabase(), c=window.rfCtx?rfCtx():null; if(!sb||!c) throw new Error('Sign in with your cloud account to see your workers.');
      var r=await sb.from('profiles').select('id,name,email,role,landlord_id').in('role',['caretaker','finance','landlord']);
      if(r.error) throw r.error; rows=r.data||[];
    }catch(e){ err=String((e&&e.message)||e); }
  }
  function llOf(p){ var c=window.rfCtx?rfCtx():null; if(!p.landlord_id||!c) return null; var id=String(p.landlord_id).slice(c.pre.length); return DATA.landlords.filter(function(l){ return l.id===id; })[0]||null; }
  function plotsOf(p){ var out=[]; DATA.landlords.forEach(function(l){ (l.plots||[]).forEach(function(pl){ if(pl.caretaker===p.id) out.push(pl.name); }); }); return out; }
  function card(p,i){
    var l=llOf(p), plots=p.role==='caretaker'?plotsOf(p):(l?(l.plots||[]).map(function(x){ return x.name; }):[]);
    var meta=p.role==='finance'?'Sees payments and statements':(l?E(l.name):'Not linked to a landlord yet');
    var open=(p.role==='caretaker'||p.role==='landlord')&&l?'<span class="ll-open" onclick="event.stopPropagation();rfViewAs(\''+E(l.id)+'\',\''+p.role+'\')">Open portal <i>›</i></span>':'<span></span>';
    return '<div class="ll-card" style="animation-delay:'+Math.min(i,8)*40+'ms;cursor:default"><div class="ll-top"><div class="avatar">'+E(initials(p.name||p.email||'?'))+'</div>'
      +'<div class="ll-id"><div class="ll-name">'+E(p.name||p.email)+'</div><div class="ll-meta">'+E(p.email||'')+'</div></div><span class="rk-badge low">'+ROLE[p.role]+'</span></div>'
      +'<div class="ll-meta" style="margin:10px 0 6px">'+(p.role==='caretaker'?'Works for ':p.role==='landlord'?'Landlord record: ':'')+meta+'</div>'
      +'<div class="ll-plots">'+(plots.length?plots.map(function(n){ return '<span class="plot-pill">'+E(n)+'</span>'; }).join(''):(p.role==='finance'?'':'<span class="ll-meta">'+(p.role==='caretaker'?'No plot assigned (sees all of the landlord\u2019s plots)':'No plots yet')+'</span>'))+'</div>'
      +'<div class="ll-foot"><span></span>'+open+'</div></div>';
  }
  function draw(){
    var g=document.getElementById('wkGrid'); if(!g) return;
    var s=q.trim().toLowerCase();
    var list=rows.filter(function(p){ if(flt!=='all'&&p.role!==flt) return false; if(!s) return true; var l=llOf(p); return ((p.name||'')+' '+(p.email||'')+' '+(l?l.name:'')).toLowerCase().indexOf(s)>=0; });
    g.innerHTML=err?'<div class="empty-note">'+E(err)+'</div>':list.length?list.map(card).join(''):'<div class="empty-note">'+(rows.length?'No one matches that search.':'No workers yet. Use the buttons above to send someone a link.')+'</div>';
    document.querySelectorAll('#wkChips .filter-chip').forEach(function(c){ c.classList.toggle('active',c.dataset.f===flt); });
  }
  window.rfWkFilter=function(f){ flt=f; draw(); };
  window.rfWkSearch=function(v){ q=v; draw(); };
  window.renderWorkers=async function(){
    setNavByLabel('Workers'); q=''; flt='all';
    var main=document.getElementById('main');
    main.innerHTML='<div class="page-fade"><div class="topline"><div><h1>Workers</h1><div class="ov-sub">The caretakers, finance staff and landlord logins who work with your agency</div></div>'
      +'<div class="ll-actions"><button type="button" class="rfa-add" onclick="rfInv.pickLandlord(\'caretaker\')">+ Add caretaker</button><button type="button" class="rfa-add ghost" onclick="rfInv.invite(\'finance\')">+ Add finance</button><button type="button" class="rfa-add ghost" onclick="rfInv.agencyLink()">+ Landlord link</button></div></div>'
      +'<div class="ov-kpis" id="wkKpis"></div>'
      +'<div class="toolbar"><input class="search-input" placeholder="Search name, email or landlord" oninput="rfWkSearch(this.value)"><div id="wkChips" style="display:contents"></div></div>'
      +'<div class="ll-grid" id="wkGrid"><div class="empty-note">Loading\u2026</div></div></div>';
    await load();
    var n=function(r){ return rows.filter(function(p){ return p.role===r; }).length; };
    var k=document.getElementById('wkKpis'); if(!k) return;
    k.innerHTML=ovKpi('users','','Caretakers','<span>'+n('caretaker')+'</span>','one or more per landlord','teal')+ovKpi('coins','amber','Finance staff','<span>'+n('finance')+'</span>','see payments and statements','amber')+ovKpi('home','','Landlord logins','<span>'+n('landlord')+'</span>','own portal access');
    document.getElementById('wkChips').innerHTML=[['all','All ('+rows.length+')'],['caretaker','Caretakers ('+n('caretaker')+')'],['finance','Finance ('+n('finance')+')'],['landlord','Landlords ('+n('landlord')+')']].map(function(x){ return '<div class="filter-chip" data-f="'+x[0]+'" onclick="rfWkFilter(\''+x[0]+'\')">'+x[1]+'</div>'; }).join('');
    draw();
  };
})();
