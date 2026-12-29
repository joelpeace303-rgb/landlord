/* Agent and finance: edit or delete recorded expenses from the Expenses page */
(function(){
  var role=function(){ return (typeof session!=='undefined'&&session&&session.role)||''; };
  var can=function(){ return role()==='agent'||role()==='finance'; };
  var esc=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var day=function(d){ var x=new Date(d); return isNaN(x)?'':x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2); };
  var save=function(){ try{ window.rfSaveData?rfSaveData():localStorage.setItem('rf_data',JSON.stringify(DATA.landlords)); }catch(e){} try{ window.rfSyncNow&&rfSyncNow(); }catch(e){} };
  var css=document.createElement('style');
  css.textContent='#rfXm{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:14px}'
    +'#rfXm .bx{background:#fff;color:#14181a;border:1px solid rgba(128,128,128,.25);border-radius:22px;width:min(560px,100%);max-height:86vh;display:flex;flex-direction:column;padding:18px}'
    +'#rfXm h3{margin:0;font-size:19px}#rfXm .hd{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px}#rfXm .ls{overflow:auto}'
    +'#rfXm .it{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 2px;border-top:1px solid rgba(128,128,128,.22)}#rfXm .tx{flex:1;min-width:150px}#rfXm small{display:block;opacity:.65}'
    +'#rfXm button,#rfXm input,#rfXm select,.rf-xm-btn{font:inherit;color:inherit;background:transparent;border:1px solid rgba(128,128,128,.4);border-radius:10px;padding:7px 11px}#rfXm button,.rf-xm-btn{cursor:pointer;font-weight:700}'
    +'#rfXm input{min-width:0;flex:1}html[data-theme="dark"] #rfXm .bx,body.dark #rfXm .bx{background:#17191b;color:#f2f4f5}#rfXm select option{color:#111;background:#fff}#rfXm .del{color:#d9453d}#rfXm .er{color:#d9453d;width:100%}';
  document.head.appendChild(css);
  function open(lid){
    if(!can()) return;
    var old=document.getElementById('rfXm'); if(old) old.remove();
    var o=document.createElement('div'); o.id='rfXm'; var month=day(new Date()).slice(0,7), editing=null, asking=null;
    var L=function(){ return DATA.landlords.filter(function(l){ return String(l.id)===String(lid); })[0]||DATA.landlords[0]; };
    var find=function(id){ return (L().expenses||[]).filter(function(e){ return String(e.id)===id; })[0]; };
    function changed(msg){ save(); try{ sToast(msg); }catch(e){} try{ window.rfExpAfterSave&&rfExpAfterSave(L()); }catch(e){} draw(); }
    function draw(){
      var l=L(), all=(l.expenses||[]); all.forEach(function(e,i){ if(!e.id) e.id='ex'+Date.now()+i; });
      var months=[day(new Date()).slice(0,7)]; all.forEach(function(e){ var m=day(e.date).slice(0,7); if(m&&months.indexOf(m)<0) months.push(m); }); months.sort().reverse();
      var list=all.filter(function(e){ var m=day(e.date).slice(0,7); return month==='all'||(m||day(new Date()).slice(0,7))===month; }).sort(function(a,b){ return new Date(b.date||0)-new Date(a.date||0); });
      o.innerHTML='<div class="bx" role="dialog" aria-modal="true" aria-label="Edit expenses"><div class="hd"><div><h3>Edit expenses</h3><small>'+esc(l.name)+'</small></div><button type="button" data-a="x" aria-label="Close">&times;</button></div>'
        +'<div class="hd"><select aria-label="Month">'+months.map(function(m){ return '<option value="'+m+'"'+(m===month?' selected':'')+'>'+new Date(m+'-15T12:00:00').toLocaleDateString('en-KE',{month:'long',year:'numeric'})+'</option>'; }).join('')+'<option value="all"'+(month==='all'?' selected':'')+'>All time</option></select></div><div class="ls">'
        +(list.length?list.map(function(e){ var id=esc(e.id);
          if(String(e.id)===editing) return '<div class="it" data-id="'+id+'"><input data-f="label" aria-label="Expense name" maxlength="40" value="'+esc(e.label)+'"><input data-f="amount" aria-label="Amount in KSh" type="number" min="1" value="'+esc(e.amount)+'"><input data-f="date" aria-label="Date" type="date" max="'+day(new Date())+'" value="'+day(e.date)+'"><button type="button" data-a="save">Save</button><button type="button" data-a="stop">Cancel</button><span class="er" aria-live="polite"></span></div>';
          return '<div class="it" data-id="'+id+'"><div class="tx"><b>'+esc(e.label)+' · KSh '+Number(e.amount||0).toLocaleString('en-KE')+'</b><small>'+esc([day(e.date),e.plot].filter(Boolean).join(' · '))+'</small></div><button type="button" data-a="edit">Edit</button><button type="button" class="del" data-a="del">'+(String(e.id)===asking?'Tap again to delete':'Delete')+'</button></div>'; }).join(''):'<p>No expenses in this period.</p>')
        +'</div></div>';
      o.querySelector('select').onchange=function(){ month=this.value; editing=asking=null; draw(); };
    }
    o.onclick=function(ev){
      var b=ev.target.closest('button'); if(ev.target===o||(b&&b.dataset.a==='x')){ o.remove(); return; } if(!b) return;
      var row=b.closest('.it'), id=row&&row.dataset.id, a=b.dataset.a, e=id&&find(id);
      if(a==='edit'){ editing=id; asking=null; draw(); }
      else if(a==='stop'){ editing=null; draw(); }
      else if(a==='del'){ if(asking!==id){ asking=id; draw(); return; } asking=null; if(e){ L().expenses.splice(L().expenses.indexOf(e),1); changed('Expense deleted'); } else draw(); }
      else if(a==='save'){ var v=function(f){ return row.querySelector('[data-f="'+f+'"]').value.trim(); }, amt=Math.round(Number(v('amount')));
        if(!v('label')||!(amt>0)){ row.querySelector('.er').textContent='Enter a name and an amount.'; return; }
        editing=null; if(e){ e.label=v('label'); e.amount=amt; if(v('date')&&v('date')!==day(e.date)) e.date=new Date(v('date')+'T12:00:00').toISOString(); changed('Expense updated'); } else draw(); }
    };
    var bg=getComputedStyle(document.body).backgroundColor.match(/[0-9.]+/g)||[255,255,255], dark=(bg.length<4||+bg[3]>0)&&(+bg[0]+ +bg[1]+ +bg[2])<380;
    draw(); document.body.appendChild(o);
    var st=document.createElement('style'); st.textContent=dark?'#rfXm .bx{background:#17191b;color:#f2f4f5}':'#rfXm .bx{background:#fff;color:#14181a}'; o.appendChild(st);
    var keep=draw; draw=function(){ keep(); o.appendChild(st); };
  }
  window.rfExpManage=open;
  new MutationObserver(function(){
    var add=document.getElementById('xpAddBtn'), mine=document.getElementById('rfXmBtn');
    if(!add||!can()){ if(mine&&!can()) mine.remove(); return; }
    if(mine) return;
    var b=document.createElement('button'); b.type='button'; b.id='rfXmBtn'; b.className='rf-xm-btn'; b.textContent='Edit expenses';
    b.onclick=function(){ var ll=document.querySelector('#main .ll-pick'); open(ll&&ll.dataset.id); };
    add.insertAdjacentElement('afterend',b);
  }).observe(document.body,{childList:true,subtree:true});
})();
