/* Agent and finance: edit or delete recorded expenses from the Expenses page */
(function(){
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var can=function(){ return role()==='agent'||role()==='finance'; };
  var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var day=function(d){ var x=new Date(d); return isNaN(x)?'':x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2); };
  var save=function(){ try{ window.rfSaveData?rfSaveData():localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ window.rfSyncNow&&rfSyncNow(); }catch(e){} };
  var css=document.createElement('style');
  css.textContent='#rfXm{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;--xm-bg:#fff;--xm-ink:#14181a;--xm-mute:rgba(20,24,26,.55);--xm-line:rgba(20,24,26,.1);--xm-row:#f4f6f7;--xm-in:#fff}'
    +'#rfXm.dk{--xm-bg:#17191b;--xm-ink:#f2f4f5;--xm-mute:rgba(242,244,245,.55);--xm-line:rgba(255,255,255,.09);--xm-row:#1e2123;--xm-in:#111314}'
    +'#rfXm .bx{background:var(--xm-bg);color:var(--xm-ink);border:1px solid var(--xm-line);border-radius:24px;width:min(600px,100%);max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px -20px rgba(0,0,0,.6)}'
    +'#rfXm .hd{display:flex;justify-content:space-between;align-items:flex-start;padding:24px 26px 16px;border-bottom:1px solid var(--xm-line)}#rfXm h3{margin:0;font-size:24px;font-weight:800;letter-spacing:-.01em}'
    +'#rfXm .sub{margin-top:6px;color:var(--xm-mute);font-size:14px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}#rfXm .sub select{font:inherit;color:inherit;background:transparent;border:0;padding:0;cursor:pointer;text-decoration:underline dotted}#rfXm .sub option{color:#111;background:#fff}'
    +'#rfXm .cl{background:none;border:0;color:var(--xm-mute);font-size:30px;line-height:1;cursor:pointer;padding:0 2px}'
    +'#rfXm .bd{overflow:auto;padding:14px 26px 6px}#rfXm .cols{display:flex;justify-content:space-between;padding:0 64px 8px 26px;font-size:11px;letter-spacing:.12em;color:var(--xm-mute);font-weight:700}'
    +'#rfXm .rw{display:flex;align-items:center;gap:12px;background:var(--xm-row);border:1px solid var(--xm-line);border-radius:14px;padding:10px 12px 10px 16px;margin-bottom:10px}'
    +'#rfXm .dot{width:11px;height:11px;border-radius:50%;flex:none}#rfXm .nm{flex:1;min-width:0;background:transparent;border:0;outline:0;color:inherit;font:inherit;font-weight:700;font-size:15px;padding:8px 0}'
    +'#rfXm .am{display:flex;align-items:center;gap:8px;background:var(--xm-in);border:1px solid var(--xm-line);border-radius:12px;padding:0 12px;width:140px;flex:none}#rfXm .am:focus-within,#rfXm .rw:focus-within{border-color:#2dd4bf}'
    +'#rfXm .am span{color:var(--xm-mute);font-size:13px;font-weight:600}#rfXm .am input{width:100%;min-width:0;background:transparent;border:0;outline:0;color:inherit;font:inherit;font-weight:800;text-align:right;padding:11px 0;-moz-appearance:textfield}'
    +'#rfXm .am input::-webkit-outer-spin-button,#rfXm .am input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}'
    +'#rfXm .tr{background:none;border:0;color:var(--xm-mute);cursor:pointer;padding:6px;border-radius:8px;display:flex}#rfXm .tr:hover{color:#ef5b50}'
    +'#rfXm .ad{width:100%;background:transparent;border:1.5px dashed var(--xm-line);color:inherit;border-radius:14px;padding:16px;font:inherit;font-weight:700;cursor:pointer;margin:2px 0 14px}#rfXm .ad:hover{border-color:#2dd4bf}'
    +'#rfXm .em{text-align:center;color:var(--xm-mute);padding:18px 0 12px}'
    +'#rfXm .ft{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 26px 22px;border-top:1px solid var(--xm-line)}#rfXm .ft small{display:block;font-size:11px;letter-spacing:.12em;color:var(--xm-mute);font-weight:700}#rfXm .ft b{font-size:24px;font-weight:800}'
    +'#rfXm .bt{display:flex;gap:10px}#rfXm .bt button{font:inherit;font-weight:800;border-radius:13px;padding:13px 22px;cursor:pointer;border:1px solid var(--xm-line);background:var(--xm-row);color:inherit}#rfXm .bt .sv{background:#2dd4bf;border-color:#2dd4bf;color:#053b34}#rfXm .bt .sv:disabled{opacity:.5;cursor:default}'
    +'#rfXm .er{color:#ef5b50;font-size:13px;padding:0 26px 8px}'
    +'.rf-xm-btn{display:inline-flex;align-items:center;gap:8px;font:inherit;color:inherit;background:transparent;border:1px solid rgba(128,128,128,.4);border-radius:10px;padding:7px 11px;cursor:pointer;font-weight:700}'
    +'@media(max-width:520px){#rfXm .hd,#rfXm .bd,#rfXm .ft{padding-left:16px;padding-right:16px}#rfXm .am{width:112px}#rfXm .cols{display:none}#rfXm .bt button{padding:12px 14px}}';
  document.head.appendChild(css);
  var PAL=['#f28b6e','#4de0d0','#b58cf2','#f2c14e','#6ea8f2','#f26e9c','#8fd46a','#e59b4e'];
  var colorOf=function(t){ var h=0; String(t||'').toLowerCase().split('').forEach(function(c){ h=(h*31+c.charCodeAt(0))%997; }); return PAL[h%PAL.length]; };
  var TRASH='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
  function open(lid){
    if(!can()) return;
    var old=document.getElementById('rfXm'); if(old) old.remove();
    var o=document.createElement('div'); o.id='rfXm'; var month=day(new Date()).slice(0,7);
    var edits={}, gone={}, adds=[], seq=0;
    var L=function(){ return DATA.landlords.filter(function(l){ return String(l.id)===String(lid); })[0]||DATA.landlords[0]; };
    var thisM=day(new Date()).slice(0,7);
    var inMonth=function(e){ var m=day(e.date).slice(0,7)||thisM; return month==='all'||m===month; };
    function rows(){
      var l=L(), out=[]; (l.expenses||[]).forEach(function(e,i){ if(!e.id) e.id='ex'+Date.now()+i; });
      (l.expenses||[]).filter(inMonth).sort(function(a,b){ return new Date(b.date||0)-new Date(a.date||0); }).forEach(function(e){ if(gone[e.id]) return; var d=edits[e.id]||{}; out.push({id:e.id,label:d.label!=null?d.label:e.label,amount:d.amount!=null?d.amount:e.amount}); });
      adds.forEach(function(a){ if(month==='all'||a.month===month) out.push({id:a.id,label:a.label,amount:a.amount,isNew:true}); });
      return out;
    }
    function total(){ return rows().reduce(function(s,r){ return s+(Number(r.amount)||0); },0); }
    function draw(keepFocus){
      var l=L(), all=l.expenses||[];
      var months=[thisM]; all.forEach(function(e){ var m=day(e.date).slice(0,7); if(m&&months.indexOf(m)<0) months.push(m); }); months.sort().reverse();
      var mlab=function(m){ return m===thisM?'This month':new Date(m+'-15T12:00:00').toLocaleDateString('en-KE',{month:'long',year:'numeric'}); };
      var rs=rows();
      o.innerHTML='<div class="bx" role="dialog" aria-modal="true" aria-label="Edit expenses"><div class="hd"><div><h3>Edit expenses</h3><div class="sub">'+esc(l.name)+' &middot; <select aria-label="Month">'+months.map(function(m){ return '<option value="'+m+'"'+(m===month?' selected':'')+'>'+mlab(m)+'</option>'; }).join('')+'<option value="all"'+(month==='all'?' selected':'')+'>All time</option></select></div></div><button type="button" class="cl" data-a="x" aria-label="Close">&times;</button></div>'
        +'<div class="bd"><div class="cols"><span>EXPENSE NAME</span><span>AMOUNT</span></div>'
        +(rs.length?rs.map(function(r){ return '<div class="rw" data-id="'+esc(r.id)+'"><span class="dot" style="background:'+colorOf(r.label)+'"></span><input class="nm" data-f="label" aria-label="Expense name" maxlength="40" placeholder="Expense name" value="'+esc(r.label)+'"><label class="am"><span>KSh</span><input data-f="amount" aria-label="Amount in KSh" type="number" min="0" inputmode="numeric" placeholder="0" value="'+esc(r.amount===''||r.amount==null?'':r.amount)+'"></label><button type="button" class="tr" data-a="del" aria-label="Delete">'+TRASH+'</button></div>'; }).join(''):'<div class="em">No expenses in this period.</div>')
        +'<button type="button" class="ad" data-a="add">+&nbsp; Add another expense</button></div><div class="er" id="xmEr" aria-live="polite"></div>'
        +'<div class="ft"><div><small>UPDATED TOTAL</small><b id="xmTot">KSh '+total().toLocaleString('en-KE')+'</b></div><div class="bt"><button type="button" data-a="x">Cancel</button><button type="button" class="sv" data-a="save">Save changes</button></div></div></div>';
      o.querySelector('select').onchange=function(){ month=this.value; draw(); };
      if(keepFocus){ var last=o.querySelectorAll('.rw .nm'); if(last.length) last[last.length-1].focus(); }
    }
    o.oninput=function(ev){ var i=ev.target, row=i.closest&&i.closest('.rw'); if(!row||!i.dataset.f) return; var id=row.dataset.id, f=i.dataset.f, v=i.value;
      var a=adds.filter(function(x){ return x.id===id; })[0];
      if(a) a[f]=f==='amount'?v:v; else { edits[id]=edits[id]||{}; edits[id][f]=v; }
      if(f==='label') row.querySelector('.dot').style.background=colorOf(v);
      o.querySelector('#xmTot').textContent='KSh '+total().toLocaleString('en-KE'); };
    o.onclick=function(ev){
      var b=ev.target.closest('button'); if(ev.target===o||(b&&b.dataset.a==='x')){ o.remove(); return; } if(!b) return;
      var a=b.dataset.a, row=b.closest('.rw'), id=row&&row.dataset.id;
      if(a==='add'){ adds.push({id:'new'+(++seq),label:'',amount:'',month:month==='all'?thisM:month}); draw(true); }
      else if(a==='del'){ var ix=adds.findIndex(function(x){ return x.id===id; }); if(ix>=0) adds.splice(ix,1); else gone[id]=1; draw(); }
      else if(a==='save'){
        var rs=rows(), er=o.querySelector('#xmEr'), bad=rs.filter(function(r){ return !String(r.label||'').trim()||!(Math.round(Number(r.amount))>0); });
        if(bad.length){ er.textContent='Every expense needs a name and an amount above 0.'; return; }
        var l=L(), n=0;
        Object.keys(gone).forEach(function(k){ var ex=(l.expenses||[]).filter(function(e){ return String(e.id)===k; })[0]; if(ex){ l.expenses.splice(l.expenses.indexOf(ex),1); n++; } });
        Object.keys(edits).forEach(function(k){ if(gone[k]) return; var ex=(l.expenses||[]).filter(function(e){ return String(e.id)===k; })[0]; if(!ex) return; var d=edits[k]; if(d.label!=null&&String(d.label).trim()!==ex.label){ ex.label=String(d.label).trim(); n++; } if(d.amount!=null&&Math.round(Number(d.amount))!==Number(ex.amount)){ ex.amount=Math.round(Number(d.amount)); n++; } });
        adds.forEach(function(x){ var when=x.month===thisM?new Date().toISOString():new Date(x.month+'-15T12:00:00').toISOString(); l.expenses=l.expenses||[]; l.expenses.push({id:'ex'+Date.now()+x.id,label:String(x.label).trim(),amount:Math.round(Number(x.amount)),date:when,by:role(),who:(session&&session.name)||'',target:'agency'}); n++; });
        save(); try{ sToast(n?'Expenses saved':'No changes'); }catch(e){} try{ window.rfExpAfterSave&&rfExpAfterSave(l); }catch(e){} o.remove();
      }
    };
    var bg=getComputedStyle(document.body).backgroundColor.match(/[0-9.]+/g)||[255,255,255], dark=(bg.length<4||+bg[3]>0)&&(+bg[0]+ +bg[1]+ +bg[2])<380;
    var th=document.documentElement.getAttribute('data-theme'); if(th==='dark'||dark||document.body.classList.contains('dark')) o.classList.add('dk');
    draw(); document.body.appendChild(o);
  }
  window.rfExpManage=open;
  new MutationObserver(function(){
    var add=document.getElementById('xpAddBtn'), mine=document.getElementById('rfXmBtn');
    if(!add||!can()){ if(mine&&!can()) mine.remove(); return; }
    if(mine) return;
    var b=document.createElement('button'); b.type='button'; b.id='rfXmBtn'; b.className='rf-xm-btn'; b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>Edit expenses</span>';
    b.onclick=function(){ var ll=document.querySelector('#main .ll-pick'); open(ll&&ll.dataset.id); };
    add.insertAdjacentElement('afterend',b);
  }).observe(document.body,{childList:true,subtree:true});
})();
