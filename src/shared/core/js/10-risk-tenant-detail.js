/* ---------- Risk analysis: tenant detail ---------- */
function closeRiskModal(){ const m=document.getElementById('riskModal'); if(m) m.classList.remove('show'); }
function openRiskModal(acct){
  if(window.event && window.event.stopPropagation) window.event.stopPropagation();
  const f = rkFind(acct); if(!f) return;
  const r = tenantRisk(f.t, f.l), t = f.t, h = t.history || [];
  let m = document.getElementById('riskModal');
  if(!m){
    m = document.createElement('div'); m.className='modal-overlay'; m.id='riskModal';
    m.onclick = e=>{ if(e.target===m) closeRiskModal(); };
    m.innerHTML = '<div class="modal-card" id="riskModalCard"></div>';
    document.body.appendChild(m);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeRiskModal(); });
  }
  const MI = ['J','F','M','A','M','J','J','A','S','O','N','D'], MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const last12 = h.slice(0,12).reverse();
  const fs = [...r.factors].sort((a,b)=>b.pts-a.pts);
  document.getElementById('riskModalCard').innerHTML = `
    <div class="modal-head">
      <div class="avatar rk-av ${r.level.k}">${initials(t.name)}</div>
      <div class="info"><div class="name">${t.name}</div><div class="meta">${f.l.name}${plotName(f.l,t)?' · '+plotName(f.l,t):''} · Unit ${t.unit} · <span class="acct-code">${t.acct}</span></div></div>
      <div class="modal-close" onclick="closeRiskModal()">✕</div>
    </div>
    <div class="modal-body">
      <div class="rk-m-top">${riskGaugeHTML(r.score, r.level, 'risk score')}<div class="rk-m-lv">${rkBadge(r.level,' risk')} ${rkTrend(r.trend)}</div></div>
      <div class="rk-reco ${r.level.k}"><b>Suggested action</b>${r.recommend}</div>
      <div class="rk-stats">
        <div class="rk-stat"><div class="n">${money(r.arrears12)}</div><div class="l">Unpaid, last 12 mo</div></div>
        <div class="rk-stat"><div class="n">${r.onTime12}%</div><div class="l">Paid in full, 12 mo</div></div>
        <div class="rk-stat"><div class="n">${r.avgLate>=1?Math.round(r.avgLate):0}</div><div class="l">Avg. days late</div></div>
      </div>
      <div class="modal-subhead">What's driving the score</div>
      ${fs.map(x=>`<div class="rk-f">
        <div class="rk-f-top"><span>${x.label}</span><span class="rk-pts ${x.pts>0?'up':x.pts<0?'down':''}">${x.pts>0?'+':''}${x.pts}</span></div>
        <div class="rk-f-d">${x.detail}</div>
        <div class="rk-f-bar"><i class="${x.pts<0?'down':''}" style="width:0" data-w="${Math.min(100,Math.abs(x.pts)/x.max*100)}"></i></div>
      </div>`).join('')}
      ${last12.length ? `<div class="modal-subhead">Last ${last12.length} months</div>
      <div class="rk-months">${last12.map(x=>{ const mm = MN.indexOf(x.month.split(' ')[0]); return `<div class="rk-mo ${x.status}" title="${x.month}: ${money(x.paid)} of ${money(x.due)}">${MI[mm]}</div>`; }).join('')}</div>
      <div class="rk-cap"><span>Older</span><span>Latest</span></div>` : ''}
      <button class="pf-sec rk-open" type="button" onclick="closeRiskModal();showTenantHistory('${t.acct}')">Open full payment history</button>
    </div>`;
  m.classList.add('show');
  riskAnimate(m);
}

