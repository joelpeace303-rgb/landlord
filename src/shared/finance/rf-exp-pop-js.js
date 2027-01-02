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
  var XCSS=document.createElement('style');
  XCSS.textContent='#rfExpPop.xn{--xm-bg:#fff;--xm-ink:#14181a;--xm-mute:rgba(20,24,26,.55);--xm-line:rgba(20,24,26,.1);--xm-row:#f4f6f7;--xm-in:#fff;align-items:center!important;padding:14px!important}'
    +'#rfExpPop.xn.dk{--xm-bg:#17191b;--xm-ink:#f2f4f5;--xm-mute:rgba(242,244,245,.55);--xm-line:rgba(255,255,255,.09);--xm-row:#1e2123;--xm-in:#111314}'
    +'#rfExpPop.xn .xn-bx{background:var(--xm-bg);color:var(--xm-ink);border:1px solid var(--xm-line);border-radius:24px;width:min(600px,100%);max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px -20px rgba(0,0,0,.6);margin:auto}'
    +'#rfExpPop.xn .hd{display:flex;justify-content:space-between;align-items:flex-start;padding:24px 26px 16px;border-bottom:1px solid var(--xm-line)}#rfExpPop.xn h3{margin:0;font-size:24px;font-weight:800;letter-spacing:-.01em}'
    +'#rfExpPop.xn .sub{margin-top:6px;color:var(--xm-mute);font-size:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#rfExpPop.xn .sub select,#rfExpPop.xn .sub input{font:inherit;color:var(--xm-ink);background:transparent;border:0;padding:0;cursor:pointer;text-decoration:underline dotted;max-width:300px;color-scheme:dark light}#rfExpPop.xn .sub option{color:#111;background:#fff}'
    +'#rfExpPop.xn .cl{background:none;border:0;color:var(--xm-mute);font-size:30px;line-height:1;cursor:pointer;padding:0 2px}'
    +'#rfExpPop.xn .bd{overflow:auto;padding:14px 26px 6px}#rfExpPop.xn .cols{display:flex;justify-content:space-between;padding:0 64px 8px 26px;font-size:11px;letter-spacing:.12em;color:var(--xm-mute);font-weight:700}'
    +'#rfExpPop.xn .rw{display:flex;align-items:center;gap:12px;background:var(--xm-row);border:1px solid var(--xm-line);border-radius:14px;padding:10px 12px 10px 16px;margin-bottom:10px}'
    +'#rfExpPop.xn .dot{width:11px;height:11px;border-radius:50%;flex:none}#rfExpPop.xn .nm{flex:1;min-width:0;background:transparent;border:0;outline:0;color:inherit;font:inherit;font-weight:700;font-size:15px;padding:8px 0}'
    +'#rfExpPop.xn .am{display:flex;align-items:center;gap:8px;background:var(--xm-in);border:1px solid var(--xm-line);border-radius:12px;padding:0 12px;width:140px;flex:none}#rfExpPop.xn .am:focus-within,#rfExpPop.xn .rw:focus-within{border-color:#2dd4bf}'
    +'#rfExpPop.xn .am span{color:var(--xm-mute);font-size:13px;font-weight:600}#rfExpPop.xn .am input{width:100%;min-width:0;background:transparent;border:0;outline:0;color:inherit;font:inherit;font-weight:800;text-align:right;padding:11px 0;-moz-appearance:textfield}'
    +'#rfExpPop.xn .am input::-webkit-outer-spin-button,#rfExpPop.xn .am input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}'
    +'#rfExpPop.xn .tr{background:none;border:0;color:var(--xm-mute);cursor:pointer;padding:6px;border-radius:8px;display:flex}#rfExpPop.xn .tr:hover{color:#ef5b50}'
    +'#rfExpPop.xn .ad{width:100%;background:transparent;border:1.5px dashed var(--xm-line);color:inherit;border-radius:14px;padding:16px;font:inherit;font-weight:700;cursor:pointer;margin:2px 0 14px}#rfExpPop.xn .ad:hover{border-color:#2dd4bf}'
    +'#rfExpPop.xn .ep-sumcard{padding:0 26px;background:none;border:0}#rfExpPop.xn .ep-err{color:#ef5b50;font-size:13px;padding:0 0 8px;min-height:0}'
    +'#rfExpPop.xn .ft{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 26px 22px;border-top:1px solid var(--xm-line)}#rfExpPop.xn .ft small{display:block;font-size:11px;letter-spacing:.12em;color:var(--xm-mute);font-weight:700}#rfExpPop.xn .ft b{font-size:24px;font-weight:800}'
    +'#rfExpPop.xn .bt{display:flex;gap:10px}#rfExpPop.xn .bt button{font:inherit;font-weight:800;border-radius:13px;padding:13px 22px;cursor:pointer;border:1px solid var(--xm-line);background:var(--xm-row);color:inherit;width:auto;height:auto}#rfExpPop.xn .bt .ep-save{background:#2dd4bf!important;border-color:#2dd4bf;color:#053b34!important}#rfExpPop.xn .bt .ep-save:disabled{opacity:.5;cursor:default}'
    +'#rfExpPop.xn.inl{position:static!important;inset:auto!important;display:block!important;background:none!important;backdrop-filter:none!important;padding:0!important;opacity:1!important;overflow:visible!important}#rfExpPop.xn.inl .xn-bx{width:100%;max-height:none;margin:14px 0;box-shadow:none}'
    +'@media(max-width:520px){#rfExpPop.xn .hd,#rfExpPop.xn .bd,#rfExpPop.xn .ft,#rfExpPop.xn .ep-sumcard{padding-left:16px;padding-right:16px}#rfExpPop.xn .am{width:112px}#rfExpPop.xn .cols{display:none}#rfExpPop.xn .bt button{padding:12px 14px}}';
  document.head.appendChild(XCSS);
  var XPAL=['#f28b6e','#4de0d0','#b58cf2','#f2c14e','#6ea8f2','#f26e9c','#8fd46a','#e59b4e'];
  var xcol=function(t){ var h=0; String(t||'').toLowerCase().split('').forEach(function(c){ h=(h*31+c.charCodeAt(0))%997; }); return XPAL[h%XPAL.length]; };
  var XTRASH='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
  function expForm(pre,opt){
    var old=document.getElementById('rfExpPop'), bar0=opt&&opt.inline?document.querySelector('#main .xp-bar'):null;
    if(old&&bar0&&old.classList.contains('inl')&&old.__add){ old.__add(); return; }
    if(old) old.remove(); window.__epPhoto=null;
    var l0=(pre&&pre.l)||Ls()[0]; if(!l0) return; var ts=allT().filter(function(x){ return x.l===l0||!pre||!pre.l; });
    var PL=[]; Ls().forEach(function(l){ (l.plots||[]).forEach(function(pl){ PL.push({v:l.id+'|'+pl.id,l:l,pl:pl}); }); }); if(!PL.length) PL.push({v:l0.id+'|',l:l0,pl:{id:'',name:l0.name}});
    var multiL=Ls().length>1, tpl=pre&&pre.target&&pre.target.t?pre.target.t.plot:null;
    var same=function(a,b){ return String(a||'').toLowerCase().trim()===String(b||'').toLowerCase().trim(); };
    var tv=((pre&&pre.plot&&PL.filter(function(x){ return x.l===l0&&same(x.pl.name,pre.plot); })[0])||PL.filter(function(x){ return x.l===l0&&(!tpl||x.pl.id===tpl); })[0]||PL[0]).v;
    var o=document.createElement('div'); o.id='rfExpPop'; o.className='xn'+(bar0?' inl':'');
    var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
    var today=new Date().toISOString().slice(0,10), fm=function(n){ return 'KSh '+Number(n).toLocaleString('en-KE'); };
    var rows=[], seq=0, mk=function(l,a){ return {id:'r'+(++seq),label:l||'',amount:a==null?'':a}; };
    if(pre&&pre.label&&pre.amount) rows.push(mk(pre.label,Math.round(+pre.amount)||''));
    if(pre&&pre.items) pre.items.forEach(function(i){ rows.push(mk(i.label,i.amount)); });
    if(!rows.length) rows.push(mk());
    var q=function(c){ return o.querySelector(c); };
    var total=function(){ return rows.reduce(function(a,r){ return a+(Math.round(Number(r.amount))||0); },0); };
    var filled=function(){ return rows.filter(function(r){ return String(r.label).trim()||Number(r.amount)>0; }); };
    function draw(focusLast){
      o.innerHTML='<div class="xn-bx" role="dialog" aria-modal="true" aria-label="New expenses"><div class="hd"><div><h3>New expenses</h3><div class="sub"><select class="ep-tg" aria-label="Which plot">'+PL.map(function(x){ return '<option value="'+esc(x.v)+'"'+(x.v===tv?' selected':'')+'>'+esc(x.pl.name+(multiL?' · '+x.l.name:''))+'</option>'; }).join('')+'</select><span>&middot;</span><input class="ep-date" type="date" aria-label="Date" max="'+today+'" value="'+(o.__d||today)+'"></div></div><button type="button" class="cl" data-a="x" aria-label="Close">&times;</button></div>'
        +'<div class="bd"><div class="cols"><span>EXPENSE NAME</span><span>AMOUNT</span></div>'
        +rows.map(function(r){ return '<div class="rw" data-id="'+r.id+'"><span class="dot" style="background:'+xcol(r.label)+'"></span><input class="nm" data-f="label" list="xnNames" aria-label="Expense name" maxlength="40" placeholder="Expense name" value="'+esc(r.label)+'"><label class="am"><span>KSh</span><input data-f="amount" aria-label="Amount in KSh" type="number" min="0" inputmode="numeric" placeholder="0" value="'+esc(r.amount)+'"></label><button type="button" class="tr" data-a="del" aria-label="Delete">'+XTRASH+'</button></div>'; }).join('')
        +'<datalist id="xnNames">'+QUICK.filter(function(x){ return x!=='Other'; }).map(function(x){ return '<option value="'+x+'">'; }).join('')+'</datalist><button type="button" class="ad" data-a="add">+&nbsp; Add another expense</button></div>'
        +'<div class="ep-sumcard"><div class="ep-err" aria-live="polite"></div></div>'
        +'<div class="ft"><div><small>TOTAL</small><b id="xnTot">'+fm(total())+'</b></div><div class="bt"><button type="button" data-a="x">Cancel</button><button type="button" class="ep-save" data-a="save">Save expenses</button></div></div></div>';
      q('.ep-tg').onchange=function(){ tv=this.value; };
      q('.ep-date').onchange=function(){ o.__d=this.value; };
      epPhotoUI(o);
      if(focusLast){ var n=o.querySelectorAll('.rw .nm'); if(n.length) n[n.length-1].focus(); }
    }
    var close=function(){ document.removeEventListener('keydown',kd,true); o.classList.remove('on'); setTimeout(function(){ o.remove(); },200); };
    var kd=function(e){ if(!document.getElementById('rfExpPop')){ document.removeEventListener('keydown',kd,true); return; } if(e.key==='Escape') close(); };
    o.addEventListener('input',function(e){ var i=e.target, row=i.closest&&i.closest('.rw'); if(!row||!i.dataset.f) return; var r=rows.filter(function(x){ return x.id===row.dataset.id; })[0]; if(!r) return; r[i.dataset.f]=i.value; if(i.dataset.f==='label') row.querySelector('.dot').style.background=xcol(i.value); q('#xnTot').textContent=fm(total()); q('.ep-err').textContent=''; });
    o.addEventListener('click',function(e){
      var b=e.target.closest('button'); if((e.target===o&&!bar0)||(b&&b.dataset.a==='x')){ close(); return; } if(!b) return; var a=b.dataset.a, row=b.closest('.rw');
      if(a==='add'){ rows.push(mk()); draw(true); }
      else if(a==='del'){ rows=rows.filter(function(r){ return r.id!==row.dataset.id; }); if(!rows.length) rows.push(mk()); draw(); }
      else if(a==='save'){
        var er=q('.ep-err'), fl=filled();
        if(!fl.length){ er.textContent='Add at least one expense.'; return; }
        if(fl.some(function(r){ return !String(r.label).trim()||!(Math.round(Number(r.amount))>0); })){ er.textContent='Every expense needs a name and an amount above 0.'; return; }
        if(role()==='caretaker'&&epPolicy()==='required'&&!window.__epPhoto){ er.textContent='A photo of the receipt is required.'; return; }
        var c=PL.filter(function(y){ return y.v===q('.ep-tg').value; })[0]||PL[0], l=c.l, d=q('.ep-date').value, when=d?new Date(d+'T12:00:00').toISOString():new Date().toISOString(), base=Date.now();
        var items=fl.map(function(r){ return {label:String(r.label).trim(),amount:Math.round(Number(r.amount))}; });
        if(!l.expenses) l.expenses=[];
        items.forEach(function(i,k){ var ex={id:'ex'+(base+k),label:i.label,amount:i.amount,date:when,by:role(),who:myName(),target:'plot',plot:c.pl.name}; if(window.__epPhoto&&epPolicy()!=='off') ex.photo=window.__epPhoto; if(c.pl.id) ex.plotId=c.pl.id; l.expenses.push(ex); });
        saveAll(); var tot=items.reduce(function(s,i){ return s+i.amount; },0);
        tell('expense',(myName()||'The '+role())+' recorded '+(items.length>1?items.length+' expenses ('+items.map(function(i){ return i.label+' '+K(i.amount); }).join(', ')+', total '+K(tot)+')':'an expense: '+items[0].label+' '+K(tot))+' for '+c.pl.name+' ('+l.name+').',l,null);
        toast(items.length>1?items.length+' expenses saved':'Expense saved'); close();
        try{ if(window.rfExpAfterSave) window.rfExpAfterSave(l); }catch(z){}
      }
    });
    document.addEventListener('keydown',kd,true);
    if(pre&&/^\d{4}-\d{2}-\d{2}$/.test(pre.date||'')&&pre.date<=today) o.__d=pre.date;
    var bg=getComputedStyle(document.body).backgroundColor.match(/[0-9.]+/g)||[255,255,255], dark=(bg.length<4||+bg[3]>0)&&(+bg[0]+ +bg[1]+ +bg[2])<380;
    if(document.documentElement.getAttribute('data-theme')==='dark'||dark||document.body.classList.contains('dark')) o.classList.add('dk');
    draw();
    if(bar0){ bar0.insertAdjacentElement('afterend',o); o.classList.add('on'); o.__add=function(){ rows.push(mk()); draw(true); }; setTimeout(function(){ var n=o.querySelector('.rw .nm'); if(n&&!n.value) n.focus(); try{ o.scrollIntoView({behavior:'smooth',block:'nearest'}); }catch(e){} },30); }
    else { document.body.appendChild(o); requestAnimationFrame(function(){ o.classList.add('on'); }); }
  }

  var canRec=function(){ return ['caretaker','agent','finance'].indexOf(role())>-1; };
  var NOREC='Expenses are recorded by the caretaker. Ask your caretaker to add it from their portal.';
  window.rfExpFormFor=function(lid,doc){ if(!canRec()){ toast(NOREC); return; } var l=(Ls().filter(function(x){ return x.id===lid; })[0])||Ls()[0]; if(l) expForm({l:l,items:doc&&doc.items,date:doc&&doc.date,plot:doc&&doc.plot},{overlay:true,inline:!!document.querySelector('#main .xp-bar')&&!doc}); };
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
