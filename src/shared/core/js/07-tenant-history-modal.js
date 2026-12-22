function badge(status){
  const label = status==='paid' ? 'Paid' : status==='partial' ? 'Partial' : 'Overdue';
  return `<span class="badge ${status}">${label}</span>`;
}
function initials(name){ return name.split(' ').map(p=>p[0]).slice(0,2).join('').toUpperCase(); }
function ordinalSuffix(day){
  return (day===1||day===21||day===31) ? 'st' : (day===2||day===22) ? 'nd' : (day===3||day===23) ? 'rd' : 'th';
}
function dueLabel(day){
  if(!day) return '<span style="color:var(--ink-soft)">— not set</span>';
  return `${day}${ordinalSuffix(day)} of month`;
}

function closeTenantModal(){
  document.getElementById('tenantModal').classList.remove('show');
}
function updateTenantDueDate(acct, value){
  const day = Number(value) || null;
  let tenant=null;
  DATA.landlords.forEach(l=>{ l.tenants.forEach(t=>{ if(t.acct===acct) tenant=t; }); });
  if(!tenant) return;
  tenant.due = day;
  document.querySelectorAll('tr[data-acct="'+acct+'"] td[data-label="Due date"]').forEach(td=>{ td.innerHTML = dueLabel(day); });
  const flash = document.getElementById('dueSavedFlash');
  if(flash){
    flash.classList.remove('show');
    void flash.offsetWidth;
    flash.classList.add('show');
    setTimeout(()=>flash.classList.remove('show'), 1400);
  }
}
const barColor = s => s==='paid' ? 'var(--teal)' : s==='partial' ? 'var(--amber)' : 'var(--red)';
let tenantModalAcct = null;

function renderPerfSection(hist, landlordHouses, year){
  const yearHist = hist.filter(h=>h.month.endsWith(String(year)));
  if(yearHist.length===0){
    return '<div class="empty-note" style="padding:0 0 4px">No records for '+year+'.</div>';
  }
  const onTimeCount = yearHist.filter(h=>h.status==='paid').length;
  const onTimePct = Math.round(onTimeCount/yearHist.length*100);
  const avgPaid = Math.round(yearHist.reduce((a,h)=>a+h.paid,0)/yearHist.length);
  const chartHist = [...yearHist].reverse(); // oldest -> newest
  const totalPaid = yearHist.reduce((a,h)=>a+h.paid,0);
  const short = chartHist.filter(h=>h.status!=='paid');
  const shortTxt = short.length ? short.map(h=>`<span class="pf-chip ${h.status}">${h.month.slice(0,3)} · ${fmtK(h.paid)} of ${fmtK(h.due)}</span>`).join('') : '<span class="pf-chip ok">Every month paid in full</span>';
  return `
    <div class="perf-stats">
      <div class="perf-stat"><div class="n" style="color:var(--teal-ink)">${tmNum(onTimePct,'pct')}</div><div class="l">Paid in full</div></div>
      <div class="perf-stat"><div class="n">${tmNum(onTimeCount,'int')}<small>/${yearHist.length}</small></div><div class="l">Months paid</div></div>
      <div class="perf-stat"><div class="n">${tmNum(avgPaid,'k')}</div><div class="l">Avg. per month</div></div>
      <div class="perf-stat"><div class="n" style="color:var(--amber-ink)">${tmNum(totalPaid,'k')}</div><div class="l">Total paid</div></div>
    </div>
    <div class="perf-chart tm-chart">
      ${chartHist.map(h=>{
        const ratio = h.due ? Math.min(100, Math.round(h.paid/h.due*100)) : 0, hh = h.status==='overdue' ? 5 : ratio;
        return `<div class="perf-bar-col" title="${h.month}: ${money(h.paid)} of ${money(h.due)}">
          <div class="perf-bar-value ${h.status}">${h.status==='paid' ? '' : tmNum(h.paid,'k')}</div>
          <div class="perf-bar-track"><div class="perf-bar-fill ${h.status}" data-h="${hh}" style="height:0%"></div></div>
          <div class="perf-bar-label">${h.month.slice(0,3)}</div>
        </div>`;
      }).join('')}
    </div>
    <div class="perf-legend">
      <span class="pl-item"><i style="background:var(--teal)"></i>Paid</span>
      <span class="pl-item"><i style="background:var(--amber)"></i>Partial</span>
      <span class="pl-item"><i style="background:var(--red)"></i>Overdue</span>
      <span class="pl-item pl-note">Full bar = rent ${fmtK(chartHist[chartHist.length-1].due)}</span>
    </div>
    <div class="pf-short"><div class="pf-short-h">${short.length?'Months to look at':'This year'}</div><div class="pf-chips">${shortTxt}</div></div>`;
}

function drawTenantChart(){
  tmRunCounts(document.getElementById('perfSection'));
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      document.querySelectorAll('#perfSection .perf-bar-fill').forEach(el=>{ el.style.height = el.dataset.h + '%'; });
    });
  });
}

function tenureLabel(n){ const y=Math.floor(n/12), m=n%12; return (y?y+' yr'+(y>1?'s':''):'')+(y&&m?' ':'')+(m?m+' mo':''); }
function histRowsHTML(hist, year){
  const rows = hist.filter(h=>h.month.endsWith(String(year)));
  if(!hist.length) return '<div class="empty-note" style="padding:8px 0">No past records yet.</div>';
  if(!rows.length) return '<div class="empty-note" style="padding:8px 0">No records for '+year+'.</div>';
  return rows.map(h=>`<div class="hist-row">
          <div class="tm-hl"><i class="tm-dot ${h.status}"></i><div><div class="m">${h.month}</div><div class="d">${h.status==='paid' ? 'Paid in full' : h.status==='partial' ? 'Paid partially' : 'Not paid'}${h.date ? ' · ' + h.date : ''}</div></div></div>
          <div class="r"><div class="amt2">${money(h.paid)}</div><div class="d">of ${money(h.due)}</div></div>
        </div>`).join('');
}
function histSummary(hist, year){
  const r=hist.filter(h=>h.month.endsWith(String(year))); if(!r.length) return 'No records';
  const p=r.filter(h=>h.status==='paid').length, pa=r.filter(h=>h.status==='partial').length, m=r.length-p-pa;
  return [p+' paid', pa?pa+' partial':'', m?m+' missed':''].filter(Boolean).join(' · ');
}
function toggleTrend(){
  const b=document.getElementById('trendHead'), w=document.getElementById('trendWrap'); if(!b||!w) return;
  const host=b.parentElement, open=!host.classList.contains('tm-trendfull');
  host.classList.toggle('tm-trendfull',open); w.classList.toggle('open',open); b.setAttribute('aria-expanded',open);
  const sc=b.closest('.modal,.tm-card,.sheet-body')||host; try{ (host.closest('#tenantModal .modal, #tenantModal')||host).scrollTo?.({top:0}); sc.scrollTop=0; host.scrollTop=0; }catch(e){}
  if(open) setTimeout(()=>{ try{ drawTenantChart(); }catch(e){} },60);
}
function toggleHist(){
  const b=document.getElementById('histHead'), w=document.getElementById('histWrap'); if(!b||!w) return;
  const host=b.parentElement, open=!host.classList.contains('tm-histfull');
  host.classList.toggle('tm-histfull',open); w.classList.toggle('open',open); b.setAttribute('aria-expanded',open);
  try{ const sc=b.closest('.modal,.tm-card,.sheet-body')||host; sc.scrollTop=0; host.scrollTop=0; }catch(e){}
}
function switchTenantYear(year){
  let tenant=null, landlordHouses=0;
  DATA.landlords.forEach(l=>{ l.tenants.forEach(t=>{ if(t.acct===tenantModalAcct){ tenant=t; landlordHouses=l.houses; } }); });
  if(!tenant) return;
  document.querySelectorAll('#yearTabs .year-tab').forEach(b=>{ b.classList.toggle('active', Number(b.dataset.year)===year); });
  document.getElementById('perfSection').innerHTML = renderPerfSection(tenant.history||[], landlordHouses, year);
  const hl=document.getElementById('histList'); if(hl) hl.innerHTML = histRowsHTML(tenant.history||[], year);
  const hh=document.getElementById('histHeadT'); if(hh) hh.textContent = 'Payment history · '+year;
  const hs=document.getElementById('histSum'); if(hs) hs.textContent = histSummary(tenant.history||[], year);
  drawTenantChart();
}

/* count-up numbers inside the tenant popup: start at 0, run to the real value */
function tmFmt(v,f){ return f==='money' ? money(v) : f==='pct' ? v+'%' : f==='k' ? fmtK(v) : f==='tenure' ? (v ? tenureLabel(v) : '0 mo') : String(v); }
function tmNum(v,f){ return `<span class="tm-num" data-target="${v}" data-fmt="${f}">${tmFmt(0,f)}</span>`; }
function tmRunCounts(scope){
  if(!scope) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  scope.querySelectorAll('.tm-num').forEach((el,i)=>{
    const target = parseFloat(el.dataset.target||'0'), f = el.dataset.fmt;
    if(reduce || !target){ el.textContent = tmFmt(target,f); return; }
    setTimeout(()=>{
      const t0 = performance.now(), dur = 950;
      (function tick(now){
        const p = Math.min((now-t0)/dur,1), e = 1-Math.pow(1-p,3);
        el.textContent = tmFmt(p<1 ? Math.round(target*e) : target, f);
        if(p<1) requestAnimationFrame(tick);
      })(t0);
    }, 140 + i*55);
  });
}
function showTenantHistory(acct){
  if(event) event.stopPropagation();
  tenantModalAcct = acct;
  let tenant=null, landlordName='', landlordHouses=0, plotNm='';
  DATA.landlords.forEach(l=>{ l.tenants.forEach(t=>{ if(t.acct===acct){ tenant=t; landlordName=l.name; landlordHouses=l.houses; plotNm=plotName(l,t); } }); });
  if(!tenant) return;
  const hist = tenant.history || [];
  const years = [...new Set(hist.map(h=>Number(h.month.split(' ')[1])))].sort((a,b)=>b-a);
  const defaultYear = years[0];
  const card = document.getElementById('tenantModalCard');
  const bal = Math.max(0, tenant.rent - tenant.paid);
  const paidPct = tenant.rent ? Math.min(100, Math.round(tenant.paid/tenant.rent*100)) : 0;
  const stLabel = tenant.status==='paid' ? 'Paid' : tenant.status==='partial' ? 'Partial' : 'Overdue';
  const riskTile = hist.length ? (()=>{ const f=rkFind(tenant.acct), r=f?tenantRisk(f.t,f.l):null; return r ? `<div class="tm-tile click" role="button" tabindex="0" onclick="openRiskModal('${tenant.acct}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openRiskModal('${tenant.acct}')}"><div class="l">Risk level</div><div class="v">${rkBadge(r.level,' · '+r.score)}<span class="chev">›</span></div></div>` : ''; })() : '';
  const paidAll = hist.length ? Math.round(hist.filter(x=>x.status==='paid').length/hist.length*100) : 0;
  card.innerHTML = `
    <div class="modal-head">
      <div class="avatar tm-av ${tenant.status}">${initials(tenant.name)}</div>
      <div class="info">
        <div class="name">${tenant.name}</div>
        <div class="meta">${landlordName}${plotNm?' · '+plotNm:''}</div>
        <div class="tm-tags"><span class="tm-tag">Unit ${tenant.unit}</span><span class="acct-code">${tenant.acct}</span></div>
        ${(()=>{ const pb=(DATA.landlords.find(x=>x.name===landlordName)||{}).paybill; return pb?`<div class="pay-line">Pay to Paybill <b>${pb}</b> · Account <b>${tenant.acct}</b></div>`:''; })()}
      </div>
      <div class="modal-close" onclick="closeTenantModal()">✕</div>
    </div>
    <div class="modal-body">
      <div class="tm-hero ${tenant.status}">
        <div class="tm-hero-top">
          <div><div class="tm-hero-l">${bal ? 'Balance due this month' : 'Balance this month'}</div><div class="tm-hero-v">${tmNum(bal,'money')}</div></div>
          <span class="tm-hero-badge">${stLabel}</span>
        </div>
        <div class="tm-prog"><i style="width:${paidPct}%"></i></div>
        <div class="tm-hero-sub"><span>Paid <b>${tmNum(tenant.paid,'money')}</b></span><span>Rent <b>${tmNum(tenant.rent,'money')}</b></span></div>
      </div>
      <div class="tm-facts">
        ${riskTile}
        ${hist.length ? `<div class="tm-tile"><div class="l">Lived here</div><div class="v">${tmNum(hist.length,'tenure')}</div><div class="s">since ${tenant.since||hist[hist.length-1].month}</div></div>
        <div class="tm-tile"><div class="l">Paid in full, all time</div><div class="v">${tmNum(paidAll,'pct')}</div><div class="s">of ${hist.length} months</div></div>` : ''}
        <div class="tm-tile due">
          <div class="l">Rent due date</div>
          <select id="dueDateSelect" onchange="updateTenantDueDate('${tenant.acct}', this.value)">
            <option value="0" ${!tenant.due ? 'selected' : ''}>Not set</option>
            ${Array.from({length:31},(_,i)=>i+1).map(d=>`<option value="${d}" ${tenant.due===d ? 'selected' : ''}>${d}${ordinalSuffix(d)} of month</option>`).join('')}
          </select>
          <span class="due-saved" id="dueSavedFlash">Saved</span>
        </div>
      </div>
      <button type="button" class="hist-toggle" id="trendHead" aria-expanded="false" aria-controls="trendWrap" onclick="toggleTrend()"><span class="ht-l"><b>Payment trend</b><small id="trendSum">${hist.length?(hist.filter(h=>h.status==='paid').length+' of '+hist.length+' months paid in full'):'Not enough history yet'}</small></span><span class="ht-chev" aria-hidden="true">›</span></button>
      <div class="hist-wrap" id="trendWrap"><div id="trendBody">
      <div class="modal-subhead-row" style="margin-top:12px">
        ${years.length>1 ? `<div class="year-tabs" id="yearTabs">${years.map(y=>`<button class="year-tab ${y===defaultYear?'active':''}" data-year="${y}" onclick="switchTenantYear(${y})">${y}</button>`).join('')}</div>` : ''}
      </div>
      <div id="perfSection">${hist.length===0 ? '<div class="empty-note" style="padding:0 0 4px">Not enough history yet to show a trend.</div>' : renderPerfSection(hist, landlordHouses, defaultYear)}</div>
      </div></div>
      <button type="button" class="hist-toggle" id="histHead" aria-expanded="false" aria-controls="histWrap" onclick="toggleHist()"><span class="ht-l"><b id="histHeadT">Payment history${years.length>1?' · '+defaultYear:''}</b><small id="histSum">${histSummary(hist, defaultYear)}</small></span><span class="ht-chev" aria-hidden="true">›</span></button>
      <div class="hist-wrap" id="histWrap"><div id="histList">${histRowsHTML(hist, defaultYear)}</div></div>
    </div>
  `;
  document.getElementById('tenantModal').classList.add('show');
  tmRunCounts(card.querySelector('.tm-hero'));
  tmRunCounts(card.querySelector('.tm-facts'));
  drawTenantChart();
}

