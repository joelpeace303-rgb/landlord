/* Risk analysis: landlord picker as a drop-down, same look as Finance */
(function(){
  let dd=null;
  const risk=ls=>portfolioRisk(ls);
  const col=P=>RISK_LEVELS[P.level.k].color;
  function pickHTML(){
    return `<button type="button" class="exp-pick" id="rkPickBtn" aria-haspopup="listbox" aria-expanded="false" onclick="rkDDToggle()">
      <span class="exp-pick-av" id="rkPickAv"></span>
      <span class="exp-pick-tx"><small>Press to see your landlords</small><b id="rkPickName"></b></span>
      <span class="exp-pick-amt" id="rkPickAmt"></span>
      <svg class="exp-pick-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
    </button>`;
  }
  function sync(){
    if(!document.getElementById('rkPickBtn')) return;
    const cur=riskLandlordId?DATA.landlords.find(x=>x.id===riskLandlordId):null;
    const P=risk(cur?[cur]:DATA.landlords);
    const set=(id,v)=>{const e=document.getElementById(id); if(e) e.textContent=v;};
    set('rkPickAv',cur?initials(cur.name):'All');
    set('rkPickName',cur?cur.name:'All landlords');
    set('rkPickAmt','Risk '+P.score);
    const a=document.getElementById('rkPickAmt'); if(a) a.style.color=col(P);
  }
  window.rkDDClose=function(){
    if(!dd) return; const {back,menu}=dd; dd=null;
    back.classList.remove('on'); menu.classList.remove('on');
    const b=document.getElementById('rkPickBtn'); if(b) b.setAttribute('aria-expanded','false');
    document.removeEventListener('keydown',key,true);
    setTimeout(()=>{back.remove();menu.remove();},320);
  };
  window.rkDDToggle=function(){ dd?rkDDClose():open(); };
  function open(){
    const btn=document.getElementById('rkPickBtn'); if(!btn) return;
    const back=document.createElement('div'); back.className='exp-dd-back'; back.addEventListener('click',rkDDClose);
    const menu=document.createElement('div'); menu.className='exp-dd-menu'; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Your landlords');
    menu.innerHTML=`<div class="exp-dd-grab"></div>
      <div class="exp-dd-head"><b>Your landlords</b><button type="button" aria-label="Close" onclick="rkDDClose()">✕</button></div>
      ${DATA.landlords.length>6?`<div class="exp-dd-search"><input id="rkDDQ" type="search" placeholder="Search landlords" autocomplete="off" oninput="rkDDRender()"></div>`:''}
      <div class="exp-dd-list" id="rkDDList" role="listbox"></div>`;
    document.body.append(back,menu); dd={back,menu};
    if(innerWidth>600){
      const r=btn.getBoundingClientRect();
      menu.style.left=r.left+'px'; menu.style.top=(r.bottom+8)+'px'; menu.style.width=Math.min(Math.max(r.width,320),460)+'px';
      menu.style.maxHeight=Math.max(220,Math.min(440,innerHeight-r.bottom-24))+'px';
    }
    window.rkDDRender();
    btn.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>{back.classList.add('on');menu.classList.add('on');});
    document.addEventListener('keydown',key,true);
    if(innerWidth>600){const q=document.getElementById('rkDDQ'); if(q) setTimeout(()=>q.focus(),60);}
  }
  const CHK='<svg class="exp-dd-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  window.rkDDRender=function(){
    const list=document.getElementById('rkDDList'); if(!list) return;
    const qEl=document.getElementById('rkDDQ'), q=qEl?qEl.value.trim().toLowerCase():'';
    const PA=risk(DATA.landlords);
    const rows=DATA.landlords.map(l=>({l,P:risk([l])}));
    const maxR=Math.max(1,...rows.map(x=>x.P.atRisk));
    let html='';
    if(!q){
      html+=`<div class="exp-dd-item${!riskLandlordId?' on':''}" role="option" aria-selected="${!riskLandlordId}" tabindex="0" style="--c:${col(PA)}" onclick="rkDDPick('all')">
        <span class="exp-dd-av">All</span>
        <span class="exp-dd-mid"><span class="exp-dd-name">All landlords</span><span class="exp-dd-meta">${DATA.landlords.length} landlord${DATA.landlords.length===1?'':'s'} combined · ${money(PA.atRisk)} at risk</span></span>
        <span class="exp-dd-amt">Risk ${PA.score}</span>${CHK}</div>`;
    }
    const shown=rows.filter(x=>!q||x.l.name.toLowerCase().includes(q));
    html+=shown.map(({l,P})=>{
      const sel=l.id===riskLandlordId;
      return `<div class="exp-dd-item${sel?' on':''}" role="option" aria-selected="${sel}" tabindex="0" style="--c:${col(P)}" onclick="rkDDPick('${l.id}')">
        <span class="exp-dd-av">${initials(l.name)}</span>
        <span class="exp-dd-mid"><span class="exp-dd-name">${l.name}</span>
          <span class="exp-dd-meta">${l.tenants.length} tenant${l.tenants.length===1?'':'s'} · ${money(P.atRisk)} at risk</span>
          <span class="exp-dd-bar"><i style="width:${P.atRisk/maxR*100}%"></i></span></span>
        <span class="exp-dd-amt">Risk ${P.score}</span>${CHK}</div>`;}).join('');
    if(!shown.length&&q) html=`<div class="exp-dd-empty">No landlord matches “${SE(q)}”</div>`;
    list.innerHTML=html;
  };
  window.rkDDPick=function(id){ rkDDClose(); selectRiskLandlord(id); };
  function key(e){
    if(!dd) return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();rkDDClose();const b=document.getElementById('rkPickBtn'); if(b) b.focus();return;}
    const items=[...dd.menu.querySelectorAll('.exp-dd-item')], q=document.getElementById('rkDDQ');
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault(); if(!items.length) return;
      const cur=items.indexOf(document.activeElement);
      const next=e.key==='ArrowDown'?(cur<0?0:Math.min(items.length-1,cur+1)):(cur<=0?(q?-1:0):cur-1);
      if(next<0&&q) q.focus(); else items[next].focus();
    } else if((e.key==='Enter'||e.key===' ')&&document.activeElement&&document.activeElement.classList.contains('exp-dd-item')){
      e.preventDefault(); document.activeElement.click();
    } else if(e.key==='Enter'&&q&&document.activeElement===q&&items[0]){e.preventDefault();items[0].click();}
  }
  const rr=window.renderRisk;
  window.renderRisk=function(){
    const r=rr.apply(this,arguments);
    const box=document.getElementById('riskChips');
    if(box){ box.className='rk-pickwrap'; box.innerHTML=pickHTML(); sync(); }
    return r;
  };
  const sr=window.selectRiskLandlord;
  window.selectRiskLandlord=function(){ const r=sr.apply(this,arguments); sync(); return r; };
})();
