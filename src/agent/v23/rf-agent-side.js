/* Agency sidebar: "Share Tenant Link" and "Switch to Tenant View", like the caretaker has */
(function(){
  var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var LINK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  var SW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>';
  var css=document.createElement('style');
  css.textContent='.rf-ag-tools{padding:10px 12px 4px;display:flex;flex-direction:column;gap:6px}'
    +'.rf-ag-tools button{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;font:inherit;font-weight:700;font-size:14px;border-radius:14px;cursor:pointer;height:46px}.rf-ag-tools svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}'
    +'.rf-ag-tools .sh{background:#2E6B62;color:#fff;border:1px solid rgba(255,255,255,.14)}.rf-ag-tools .sh:hover{background:#357a6f}'
    +'.rf-ag-tools .sw{background:transparent;border:0;color:rgba(255,255,255,.62);height:38px;font-weight:600}.rf-ag-tools .sw:hover{color:#fff}'
    +'#rfAgPick{position:fixed;inset:0;z-index:100006;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px}#rfAgPick .c{background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,rgba(128,128,128,.25));border-radius:22px;width:min(420px,100%);max-height:80vh;overflow:auto;padding:22px}#rfAgPick h3{margin:0 0 4px;font-size:20px}#rfAgPick p{margin:0 0 14px;color:var(--ink-soft,#888);font-size:13px}#rfAgPick button.i{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;font:inherit;font-weight:700;color:inherit;background:var(--panel-2,rgba(128,128,128,.1));border:1px solid var(--line,rgba(128,128,128,.25));border-radius:14px;padding:13px 16px;margin-bottom:8px;cursor:pointer}#rfAgPick button.i:hover{border-color:#2dd4bf}#rfAgPick button.i small{color:var(--ink-soft,#888);font-weight:600}';
  document.head.appendChild(css);
  function pick(title,fn){
    var L=(DATA.landlords||[]); if(!L.length){ try{ sToast('Add a landlord first'); }catch(e){} return; } if(L.length===1){ fn(L[0].id); return; }
    var o=document.createElement('div'); o.id='rfAgPick';
    o.innerHTML='<div class="c"><h3>'+E(title)+'</h3><p>Choose the landlord.</p>'+L.map(function(l){ return '<button type="button" class="i" data-id="'+E(l.id)+'">'+E(l.name)+'<small>'+(l.plots||[]).length+' plots</small></button>'; }).join('')+'<button type="button" class="i" data-x style="justify-content:center">Cancel</button></div>';
    o.onclick=function(e){ var b=e.target.closest('button'); if(e.target===o||(b&&b.hasAttribute('data-x'))){ o.remove(); return; } if(b&&b.dataset.id){ o.remove(); fn(b.dataset.id); } };
    document.body.appendChild(o);
  }
  function inject(){
    var sb=document.querySelector('.sidebar'), foot=sb&&sb.querySelector('.sidebar-foot'); if(!sb||!foot) return;
    var has=sb.querySelector('.rf-ag-tools'), ok=typeof session!=='undefined'&&session&&session.role==='agent'&&!session.viewAs;
    if(!ok){ if(has) has.remove(); return; } if(has) return;
    var d=document.createElement('div'); d.className='rf-ag-tools';
    d.innerHTML='<button type="button" class="sh">'+LINK+'<span>Share Tenant Link</span></button><button type="button" class="sw">'+SW+'<span>Switch to Tenant View</span></button>';
    d.querySelector('.sh').onclick=function(){ try{ closeSidebar(); }catch(e){} if(window.rfTL) rfTL.open('plots'); };
    d.querySelector('.sw').onclick=function(){ try{ closeSidebar(); }catch(e){} pick('Tenant view',function(id){ if(window.rfTenantView) rfTenantView(id); }); };
    sb.insertBefore(d,foot);
  }
  var ob=window.buildNav; if(typeof ob==='function') window.buildNav=function(){ var r=ob.apply(this,arguments); try{ inject(); }catch(e){} return r; };
  setInterval(function(){ try{ inject(); }catch(e){} },2000);
})();
