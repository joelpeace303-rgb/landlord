/* Finance: landlord picker as a drop-down, same look as Expenses */
(function(){
  let dd=null;
  const coll=l=>l.tenants.reduce((a,t)=>a+t.paid,0);
  function pickHTML(){
    return `<button type="button" class="exp-pick" id="finPickBtn" aria-haspopup="listbox" aria-expanded="false" onclick="finDDToggle()">
      <span class="exp-pick-av" id="finPickAv"></span>
      <span class="exp-pick-tx"><small>Press to see your landlords</small><b id="finPickName"></b></span>
      <span class="exp-pick-amt" id="finPickAmt"></span>
      <svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
    </button>`;
  }
  function sync(){
    if(!document.getElementById('finPickBtn')) return;
    const cur=financeLandlordId?DATA.landlords.find(x=>x.id===financeLandlordId):null;
    const set=(id,v)=>{const e=document.getElementById(id); if(e) e.textContent=v;};
    set('finPickAv',cur?initials(cur.name):'All');
    set('finPickName',cur?cur.name:'All landlords');
    set('finPickAmt',money(cur?coll(cur):DATA.landlords.reduce((a,l)=>a+coll(l),0)));
  }
  window.finDDClose=function(){
    if(!dd) return; const {back,menu}=dd; dd=null;
    back.classList.remove('on'); menu.classList.remove('on');
    const b=document.getElementById('finPickBtn'); if(b) b.setAttribute('aria-expanded','false');
    document.removeEventListener('keydown',key,true);
    setTimeout(()=>{back.remove();menu.remove();},320);
  };
  window.finDDToggle=function(){ dd?finDDClose():open(); };
  function open(){
    const btn=document.getElementById('finPickBtn'); if(!btn) return;
    const back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',finDDClose);
    const menu=document.createElement('div'); menu.className='exp-dd-menu'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Your landlords');
    menu.innerHTML=`<div class="exp-dd-grab"></div>
      <div class="exp-dd-head"><b>Your landlords</b><button type="button" aria-label="Close" onclick="finDDClose()">✕</button></div>
      ${DATA.landlords.length>6?`<div class="exp-dd-search"><input id="finDDQ" type="search" placeholder="Search landlords" autocomplete="off" oninput="finDDRender()"></div>`:''}
      <div class="exp-dd-list" id="finDDList" role="listbox"></div>`;
    document.body.append(back,menu); dd={back,menu};
    if(innerWidth>600){
      const r=btn.getBoundingClientRect();
      menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,320),460)+'px';
      menu.style.maxHeight=Math.max(220,Math.min(440,innerHeight-r.bottom-24))+'px';
    }
    window.finDDRender();
    btn.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>{back.classList.add('on');menu.classList.add('on');});
    document.addEventListener('keydown',key,true);
    if(innerWidth>600){const q=document.getElementById('finDDQ'); if(q) setTimeout(()=>q.focus(),60);}
  }
  window.finDDRender=function(){
    const list=document.getElementById('finDDList'); if(!list) return;
    const qEl=document.getElementById('finDDQ'), q=qEl?qEl.value.trim().toLowerCase():'';
    const all=DATA.landlords.reduce((a,l)=>a+coll(l),0), maxT=Math.max(1,...DATA.landlords.map(coll));
    let html='';
    if(!q){
      html+=`<div class="exp-dd-item${!financeLandlordId?' on':''}" role="option" aria-selected="${!financeLandlordId}" tabindex="0" style="--c:#5ED3A8" onclick="finDDPick('all')">
        <span class="exp-dd-av">All</span>
        <span class="exp-dd-mid"><span class="exp-dd-name">All landlords</span><span class="exp-dd-meta">${DATA.landlords.length} landlord${DATA.landlords.length===1?'':'s'} combined</span></span>
        <span class="exp-dd-amt">${money(all)}</span>
        <svg class="exp-dd-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>`;
    }
    const rows=DATA.landlords.map((l,i)=>({l,i,t:coll(l)})).filter(x=>!q||x.l.name.toLowerCase().includes(q));
    html+=rows.map(({l,i,t})=>{
      const c=EXP_DD_COLORS[i%EXP_DD_COLORS.length], sel=l.id===financeLandlordId;
      return `<div class="exp-dd-item${sel?' on':''}" role="option" aria-selected="${sel}" tabindex="0" style="--c:${c}" onclick="finDDPick('${l.id}')">
        <span class="exp-dd-av">${initials(l.name)}</span>
        <span class="exp-dd-mid"><span class="exp-dd-name">${l.name}</span>
          <span class="exp-dd-meta">${l.tenants.length} tenant${l.tenants.length===1?'':'s'} · ${Math.round(all?t/all*100:0)}% of collected</span>
          <span class="exp-dd-bar"><i style="width:${t/maxT*100}%"></i></span></span>
        <span class="exp-dd-amt">${money(t)}</span>
        <svg class="exp-dd-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>`;}).join('');
    if(!rows.length&&q) html=`<div class="exp-dd-empty">No landlord matches “${SE(q)}”</div>`;
    list.innerHTML=html;
  };
  window.finDDPick=function(id){ finDDClose(); selectFinanceLandlord(id); };
  function key(e){
    if(!dd) return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finDDClose();const b=document.getElementById('finPickBtn'); if(b) b.focus();return;}
    const items=[...dd.menu.querySelectorAll('.exp-dd-item')], q=document.getElementById('finDDQ');
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault(); if(!items.length) return;
      const cur=items.indexOf(document.activeElement);
      const next=e.key==='ArrowDown'?(cur<0?0:Math.min(items.length-1,cur+1)):(cur<=0?(q?-1:0):cur-1);
      if(next<0&&q) q.focus(); else items[next].focus();
    } else if((e.key==='Enter'||e.key===' ')&&document.activeElement&&document.activeElement.classList.contains('exp-dd-item')){
      e.preventDefault(); document.activeElement.click();
    } else if(e.key==='Enter'&&q&&document.activeElement===q&&items[0]){e.preventDefault();items[0].click();}
  }
  const rf=window.renderAgentFinance;
  window.renderAgentFinance=function(){
    const r=rf.apply(this,arguments);
    const box=document.getElementById('finLandlordChips');
    if(box){ box.innerHTML=pickHTML(); sync(); }
    return r;
  };
  const sf=window.selectFinanceLandlord;
  window.selectFinanceLandlord=function(){ const r=sf.apply(this,arguments); sync(); return r; };
})();
