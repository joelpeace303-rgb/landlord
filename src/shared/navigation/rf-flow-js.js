(function(){
  const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  window.rfFlowHTML=function(v,big){
    let k=0;
    const node=it=>`<div class="fl-n${it.end?' end':''}" style="--c:${it.c||'var(--teal)'};--i:${k++}"><small>${E(it.l)}</small><b>${E(it.v)}</b>${it.s?`<span>${E(it.s)}</span>`:''}${it.p!=null?`<em class="fl-bar"><u style="--p:${Math.max(3,Math.min(100,+it.p||0))}%"></u></em>`:''}</div>`;
    let h='';
    (v.levels||[]).forEach((lv,i)=>{
      if(i) h+=`<div class="fl-con" style="--i:${k}"></div>`;
      if(lv.t==='split'){ const base=k; k=base; const inner=lv.items.map(node).join(''); h+=`<div class="fl-sp" style="--n:${lv.items.length};--i:${base}">${inner}</div>`; }
      else h+=node(lv.item);
    });
    return `<div class="fl">${v.title?`<div class="fl-ttl">Briefing · ${E(v.title)}</div>`:''}${h}</div>`;
  };
})();
