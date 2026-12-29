/* "New expenses" pop-up (copied from the landlord build): opens from + Add expense on the Expenses page */
(function(){
  var K=function(n){ return 'KSh '+Math.round(Number(n)||0).toLocaleString('en-KE'); };
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var myName=function(){ return (typeof session!=='undefined'&&session&&session.name)||''; };
  var Ls=function(){ var r=role(); if(typeof DATA==='undefined') return []; return (r==='caretaker'||r==='landlord')?DATA.landlords.filter(function(l){ return l.id===session.landlordId; }):DATA.landlords; };
  var allT=function(){ var o=[]; Ls().forEach(function(l){ (l.tenants||[]).forEach(function(t){ o.push({l:l,t:t}); }); }); return o; };
  var QUICK=['Water','Garbage','Electricity','Security','Cleaning','Plumbing','Repairs','Other'];
  var saveAll=function(){ try{ if(window.rfSaveData) window.rfSaveData(); else localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ if(window.rfSyncNow) window.rfSyncNow(); }catch(e){} };
  var tell=function(kind,text,l,t){ try{ if(window.rfNotify) rfNotify({kind:kind,text:text,data:{landlordId:l.id,acct:t&&t.acct,unit:t&&t.unit}}); }catch(e){} };
  var toast=function(t){ try{ if(typeof sToast==='function') sToast(t); }catch(e){} };
  var epPolicy=function(){ try{ return (SET&&SET.agency&&SET.agency.evidence)||'optional'; }catch(e){ return 'optional'; } };
  function epResize(file,cb){ var rd=new FileReader(); rd.onload=function(){ var im=new Image(); im.onload=function(){ var r=Math.min(1,900/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*r); c.height=Math.round(im.height*r); c.getContext('2d').drawImage(im,0,0,c.width,c.height); cb(c.toDataURL('image/jpeg',.72)); }; im.onerror=function(){ cb(null); }; im.src=rd.result; }; rd.onerror=function(){ cb(null); }; rd.readAsDataURL(file); }
  /* the caretaker can attach a photo of the receipt (the agency setting decides if it is optional, required or off) */
  function epPhotoUI(o){
    if(role()!=='caretaker'||epPolicy()==='off') return;
    var host=o.querySelector('.ep-sumcard'), sv=o.querySelector('.ep-save'); if(!host||!sv) return;
    var d=document.createElement('div'); d.className='ep-photo';
    d.innerHTML='<input type="file" accept="image/*" capture="environment" hidden><button type="button" class="ep-photob"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/></svg><span>Photo of the receipt '+(epPolicy()==='required'?'(required)':'(optional)')+'</span></button><div class="ep-pprev"></div>';
    host.insertBefore(d,o.querySelector('.ep-err')||sv);
    var f=d.querySelector('input'), b=d.querySelector('.ep-photob'), pv=d.querySelector('.ep-pprev');
    b.onclick=function(){ f.click(); };
    f.onchange=function(){ var fl=f.files&&f.files[0]; if(!fl) return; epResize(fl,function(u){ if(!u){ o.querySelector('.ep-err').textContent='I could not read that photo. Try another one.'; return; } window.__epPhoto=u; o.querySelector('.ep-err').textContent=''; pv.innerHTML='<img src="'+u+'" alt="Receipt"><button type="button">Remove</button>'; pv.querySelector('button').onclick=function(){ window.__epPhoto=null; pv.innerHTML=''; }; }); f.value=''; };
  }
  var EPI={"Water": "<path d=\"M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z\"/>", "Garbage": "<path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/>", "Electricity": "<path d=\"M13 3L5 14h6l-1 7 8-11h-6z\"/>", "Security": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>", "Cleaning": "<path d=\"M12 3l1.8 4.7L19 9.5l-5.2 1.8L12 16l-1.8-4.7L5 9.5l5.2-1.8zM18 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z\"/>", "Plumbing": "<path d=\"M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z\"/>", "Repairs": "<path d=\"M14 4l6 6-3 1-8 8H5v-4l8-8z\"/>", "Other": "<path d=\"M12 5v14M5 12h14\"/>"}, EPC={"Water": "#3b82c4", "Garbage": "#d9534f", "Electricity": "#e0a21b", "Security": "#64748b", "Cleaning": "#2e9e8a", "Plumbing": "#6366c9", "Repairs": "#e07a2f", "Other": "#7a8794"};
  function expForm(pre,opt){
    var old=document.getElementById('rfExpPop'); if(old) old.remove(); window.__epPhoto=null;
    var l0=(pre&&pre.l)||Ls()[0]; if(!l0) return; var ts=allT().filter(function(x){ return x.l===l0||!pre||!pre.l; });
    var PL=[]; Ls().forEach(function(l){ (l.plots||[]).forEach(function(pl){ PL.push({v:l.id+'|'+pl.id,l:l,pl:pl,n:(l.tenants||[]).filter(function(t){ return t.plot===pl.id; }).length}); }); }); if(!PL.length) PL.push({v:l0.id+'|',l:l0,pl:{id:'',name:l0.name},n:(l0.tenants||[]).length});
    var multiL=Ls().length>1, tpl=pre&&pre.target&&pre.target.t?pre.target.t.plot:null;
    var same=function(a,b){ return String(a||'').toLowerCase().trim()===String(b||'').toLowerCase().trim(); };
    var tv=((pre&&pre.plot&&PL.filter(function(x){ return x.l===l0&&same(x.pl.name,pre.plot); })[0])||PL.filter(function(x){ return x.l===l0&&(!tpl||x.pl.id===tpl); })[0]||PL[0]).v;
    var o=document.createElement('div'); o.id='rfExpPop';
    var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
    var svg=function(k,n){ return '<svg viewBox="0 0 24 24" width="'+(n||20)+'" height="'+(n||20)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+k+'</svg>'; };
    var fm=function(n){ return 'KSh '+Number(n).toLocaleString('en-KE'); };
    var chev=svg('<path d="M6 9l6 6 6-6"/>',16);
    var items=[], editId=null, popCat=null;
    o.innerHTML='<div class="ep-card" role="dialog" aria-modal="true" aria-label="New expenses">'
    +'<div class="ep-main"><div class="ep-head"><h3>New expenses</h3><button class="ep-x" type="button" aria-label="Close">&times;</button></div>'
    +'<div class="ep-tools"><div class="ep-dd"><select class="ep-tg" aria-label="Which plot" hidden>'+PL.map(function(x){ return '<option value="'+esc(x.v)+'"'+(x.v===tv?' selected':'')+'>'+esc(x.pl.name)+'</option>'; }).join('')+'</select><button class="ep-ddb" type="button" aria-haspopup="listbox" aria-expanded="false"><i class="ep-ddi"></i><span class="ep-ddt"></span>'+chev+'</button><div class="ep-ddm" role="listbox" hidden></div></div>'
    +'<label class="ep-sel"><input class="ep-date" type="date" aria-label="Date" max="'+new Date().toISOString().slice(0,10)+'" value="'+new Date().toISOString().slice(0,10)+'"></label>'
    +'<button class="ep-add" type="button" aria-haspopup="true" aria-expanded="false">'+svg('<path d="M12 5v14M5 12h14"/>',18)+'<span>Add expense</span>'+chev+'</button>'
    +'<div class="ep-menu" role="menu" hidden>'+QUICK.map(function(x){ return '<button type="button" role="menuitem" data-c="'+x+'"><i style="--c:'+EPC[x]+'">'+svg(EPI[x],18)+'</i><span>'+(x==='Other'?'Other…':x)+'</span></button>'; }).join('')+'</div>'
    +'<div class="ep-pop" hidden><div class="ep-ph"><i class="ep-pi"></i><div><b class="ep-pn"></b><small>Enter expense amount</small></div><button class="ep-px" type="button" aria-label="Cancel">&times;</button></div><input class="ep-pname" type="text" maxlength="40" placeholder="What was it for?" hidden><div class="ep-money"><span>KSh</span><input class="ep-pamt" type="number" inputmode="numeric" min="1" placeholder="0"></div><div class="ep-perr" aria-live="polite"></div><button class="ep-pgo" type="button">Add expense &rarr;</button></div></div>'
    +'<div class="ep-list" aria-live="polite"></div></div>'
    +'<aside class="ep-side"><h4>Summary</h4><div class="ep-sumcard"><div class="ep-cnt">0 items</div><div class="ep-lines"></div><div class="ep-tot"><span>Total:</span><b>KSh 0</b></div><div class="ep-err" aria-live="polite"></div><button class="ep-save" type="button" disabled>Save expenses</button></div></aside></div>';
    var page=!!window.rfs&&!(opt&&opt.overlay);
    if(page){ rfs.reset('Record an expense','Add each expense, check the summary, then save them together.'); o.classList.add('ep-page','on'); document.getElementById('rfs-c').appendChild(o); document.getElementById('rfs').classList.add('on'); document.body.classList.add('rfs-on'); try{ var ax=document.getElementById('ai-x'); if(innerWidth<700&&ax&&document.getElementById('ai-panel')&&document.getElementById('ai-panel').classList.contains('on')) ax.click(); }catch(z){} }
    else { document.body.appendChild(o); requestAnimationFrame(function(){ o.classList.add('on'); }); }
    var q=function(c){ return o.querySelector(c); }, qa=function(c){ return [].slice.call(o.querySelectorAll(c)); };
    var close=function(){ document.removeEventListener('keydown',kd,true); if(page){ rfs.close(); o.remove(); } else { o.classList.remove('on'); setTimeout(function(){ o.remove(); },200); } };
    var tgName=function(){ var c=PL.filter(function(x){ return x.v===q('.ep-tg').value; })[0]||PL[0]; return c.pl.name+(multiL?' · '+c.l.name:''); };
    var draw=function(){
      var tot=items.reduce(function(a,i){ return a+i.amount; },0), n=items.length;
      q('.ep-list').innerHTML='<div class="ep-lg">'+svg('<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>',20)+'<span>'+esc(tgName())+'</span></div>'
        +(n?items.map(function(i){ return '<div class="ep-it" data-id="'+i.id+'"><i style="--c:'+EPC[i.cat]+'">'+svg(EPI[i.cat],20)+'</i><span class="ep-il">'+esc(i.label)+' <em>&bull;</em> '+fm(i.amount)+'</span><button class="ep-ic ep-ed" type="button" aria-label="Edit '+esc(i.label)+'">'+svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>',17)+'</button><button class="ep-ic ep-rm" type="button" aria-label="Remove '+esc(i.label)+'">'+svg('<path d="M6 6l12 12M18 6L6 18"/>',17)+'</button></div>'; }).join(''):'<div class="ep-empty">No expenses yet.<br>Tap <b>Add expense</b> to start.</div>');
      q('.ep-cnt').textContent=n+(n===1?' item':' items');
      q('.ep-lines').innerHTML=items.map(function(i){ return '<div><span>'+esc(i.label)+'</span><b>'+fm(i.amount)+'</b></div>'; }).join('');
      q('.ep-tot b').textContent=fm(tot);
      var sv=q('.ep-save'); sv.disabled=!n; sv.textContent=n?'Save '+n+(n===1?' expense':' expenses')+' • '+fm(tot):'Save expenses';
    };
    var menu=q('.ep-menu'), pop=q('.ep-pop'), addb=q('.ep-add');
    var openMenu=function(v){ menu.hidden=!v; addb.setAttribute('aria-expanded',!!v); addb.classList.toggle('open',!!v); };
    var openPop=function(cat,it){ popCat=cat; editId=it?it.id:null; openMenu(false); var ic=q('.ep-pi'); ic.style.setProperty('--c',EPC[cat]); ic.innerHTML=svg(EPI[cat],20);
      var nm=q('.ep-pname'); nm.hidden=cat!=='Other'; nm.value=it&&cat==='Other'?it.label:''; q('.ep-pn').textContent=cat==='Other'?'Other expense':cat;
      q('.ep-pamt').value=it?it.amount:lastAmt(cat); q('.ep-perr').textContent=''; q('.ep-pgo').innerHTML=it?'Update expense &rarr;':'Add expense &rarr;'; pop.hidden=false; setTimeout(function(){ (cat==='Other'&&!nm.value?nm:q('.ep-pamt')).focus(); },30); };
    var lastAmt=function(cat){ if(cat==='Other') return ''; var c=PL.filter(function(x){ return x.v===q('.ep-tg').value; })[0]||PL[0];
      var m=(c.l.expenses||[]).filter(function(e){ return e.label===cat&&e.status!=='rejected'&&(c.pl.id&&e.plotId?e.plotId===c.pl.id:!e.plot||e.plot===c.pl.name); }).sort(function(a,b){ return new Date(b.date||0)-new Date(a.date||0); })[0];
      return m?m.amount:''; };
    var closePop=function(){ pop.hidden=true; editId=null; };
    addb.onclick=function(){ pop.hidden=true; openMenu(menu.hidden); };
    qa('.ep-menu button').forEach(function(b){ b.onclick=function(){ openPop(b.getAttribute('data-c')); }; });
    q('.ep-px').onclick=closePop;
    var commit=function(){ var amt=Math.round(parseFloat(q('.ep-pamt').value)||0), lab=popCat==='Other'?q('.ep-pname').value.trim():popCat, er=q('.ep-perr');
      if(!lab){ er.textContent='Type what it was for.'; q('.ep-pname').focus(); return; } if(!(amt>0)){ er.textContent='Enter the amount.'; q('.ep-pamt').focus(); return; }
      if(editId){ items.forEach(function(i){ if(i.id===editId){ i.label=lab; i.amount=amt; i.cat=popCat; } }); } else items.push({id:'i'+Date.now()+Math.random().toString(36).slice(2,5),cat:popCat,label:lab,amount:amt});
      q('.ep-err').textContent=''; closePop(); draw(); };
    q('.ep-pgo').onclick=commit;
    o.addEventListener('keydown',function(e){ if(e.key==='Enter'&&pop.contains(e.target)){ e.preventDefault(); commit(); } });
    o.addEventListener('click',function(e){ var it=e.target.closest&&e.target.closest('.ep-it'); if(it){ var id=it.getAttribute('data-id'); if(e.target.closest('.ep-rm')){ items=items.filter(function(i){ return i.id!==id; }); draw(); } else if(e.target.closest('.ep-ed')){ var f=items.filter(function(i){ return i.id===id; })[0]; if(f) openPop(f.cat,f); } }
      if(!e.target.closest('.ep-menu,.ep-add')) openMenu(false); if(!page&&e.target===o) close(); });
    var kd=function(e){ if(!document.getElementById('rfExpPop')){ document.removeEventListener('keydown',kd,true); return; } if(e.key==='Escape'){ if(!pop.hidden){ closePop(); e.stopPropagation(); } else if(!menu.hidden){ openMenu(false); e.stopPropagation(); } } };
    document.addEventListener('keydown',kd,true);
    var dd=q('.ep-dd'), ddb=q('.ep-ddb'), ddm=q('.ep-ddm'), tgs=q('.ep-tg');
    var HOUSE='<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>', DOOR='<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="15" cy="12" r="1"/>', CHK='<path d="M5 12l5 5 9-10"/>';
    var ddOpts=PL.map(function(x){ return {v:x.v,t:x.pl.name,sub:(multiL?x.l.name+' · ':'')+x.n+' unit'+(x.n===1?'':'s'),ic:HOUSE}; });
    var ddPaint=function(){ var cur=ddOpts.filter(function(d){ return d.v===tgs.value; })[0]||ddOpts[0]; q('.ep-ddt').textContent=cur.t; q('.ep-ddi').innerHTML=svg(cur.ic,18);
      ddm.innerHTML=ddOpts.map(function(d){ var on=d.v===cur.v; return '<button type="button" role="option" aria-selected="'+on+'" data-v="'+esc(d.v)+'" class="'+(on?'on':'')+'"><i>'+svg(d.ic,18)+'</i><span><b>'+esc(d.t)+'</b><small>'+esc(d.sub)+'</small></span><em>'+(on?svg(CHK,18):'')+'</em></button>'; }).join(''); };
    var ddOpen=function(v){ ddm.hidden=!v; ddb.setAttribute('aria-expanded',!!v); ddb.classList.toggle('open',!!v); };
    ddb.onclick=function(e){ e.stopPropagation(); if(typeof openMenu==='function') openMenu(false); ddOpen(ddm.hidden); };
    ddm.addEventListener('click',function(e){ var b=e.target.closest('button[data-v]'); if(!b) return; e.stopPropagation(); tgs.value=b.getAttribute('data-v'); tgs.dispatchEvent(new Event('change')); ddPaint(); ddOpen(false); ddb.focus(); });
    document.addEventListener('click',function(e){ if(!dd.contains(e.target)) ddOpen(false); });
    dd.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!ddm.hidden){ ddOpen(false); ddb.focus(); e.stopPropagation(); } });
    ddPaint();
    q('.ep-x').onclick=close; q('.ep-tg').addEventListener('change',draw);
    q('.ep-save').onclick=function(){
      if(!items.length){ q('.ep-err').textContent='Add at least one expense.'; return; }
      if(role()==='caretaker'&&epPolicy()==='required'&&!window.__epPhoto){ q('.ep-err').textContent='A photo of the receipt is required.'; return; }
      var tg=q('.ep-tg').value, c=PL.filter(function(y){ return y.v===tg; })[0]||PL[0], l=c.l, d=q('.ep-date').value, when=d?new Date(d+'T12:00:00').toISOString():new Date().toISOString(), base=Date.now();
      if(!l.expenses) l.expenses=[];
      items.forEach(function(i,k){ var e={id:'ex'+(base+k),label:i.label,amount:i.amount,date:when,by:role(),who:myName(),target:'plot',plot:c.pl.name}; if(window.__epPhoto&&epPolicy()!=='off') e.photo=window.__epPhoto; if(c.pl.id) e.plotId=c.pl.id; l.expenses.push(e); });
      saveAll(); var tot=items.reduce(function(a,i){ return a+i.amount; },0);
      tell('expense',(myName()||'The '+role())+' recorded '+(items.length>1?items.length+' expenses ('+items.map(function(i){ return i.label+' '+K(i.amount); }).join(', ')+', total '+K(tot)+')':'an expense: '+items[0].label+' '+K(tot))+' for '+c.pl.name+' ('+l.name+').',l,null);
      toast(items.length>1?items.length+' expenses saved':'Expense saved'); close();
      try{ if(window.rfExpAfterSave) window.rfExpAfterSave(l); }catch(z){}
    };
    if(pre&&pre.label&&pre.amount){ var pc=QUICK.indexOf(pre.label)>-1?pre.label:'Other'; items.push({id:'i0',cat:pc,label:pre.label,amount:Math.round(+pre.amount)||0}); }
    if(pre&&pre.items) pre.items.forEach(function(i,k){ items.push({id:'d'+k,cat:QUICK.indexOf(i.label)>-1?i.label:'Other',label:i.label,amount:i.amount}); });
    if(pre&&/^\d{4}-\d{2}-\d{2}$/.test(pre.date||'')&&pre.date<=q('.ep-date').max) q('.ep-date').value=pre.date;
    draw(); epPhotoUI(o);
  }

  var canRec=function(){ return ['caretaker','agent','finance'].indexOf(role())>-1; };
  var NOREC='Expenses are recorded by the caretaker. Ask your caretaker to add it from their portal.';
  window.rfExpFormFor=function(lid,doc){ if(!canRec()){ toast(NOREC); return; } var l=(Ls().filter(function(x){ return x.id===lid; })[0])||Ls()[0]; if(l) expForm({l:l,items:doc&&doc.items,date:doc&&doc.date,plot:doc&&doc.plot},{overlay:true}); };
  window.rfExpForm=function(){ if(!canRec()){ toast(NOREC); return; } expForm(null,{overlay:true}); };
  window.rfExpAfterSave=function(l){
    if(role()==='caretaker'){ try{ if(window.renderCaretaker) window.renderCaretaker(); }catch(e){} return; }
    if(!document.getElementById('xpAddBtn')) return;
    var ag=role()==='agent'||role()==='finance';
    try{ if(ag){ var cur=document.querySelector('#main .ll-pick'); (window.rfXpPickLL||window.renderLandlordExpenses)(cur&&cur.dataset.id&&cur.dataset.id!=='all'?cur.dataset.id:l.id); } else window.renderLandlordExpenses(); }catch(e){ console.warn(e); }
  };
  /* the + Add expense button on the Expenses page opens the pop-up instead of the small inline form */
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('#xpAddBtn'); if(!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var ll=document.querySelector('#main .ll-pick'), id=(ll&&ll.dataset.id&&ll.dataset.id!=='all')?ll.dataset.id:(session&&session.landlordId);
    window.rfExpFormFor(id);
  },true);
})();
