var XC = { month: xcKey(new Date()).slice(0, 7), day: null, open: false };
function xcKey(d) { const x = d ? new Date(d) : new Date(); const t = isNaN(x) ? new Date() : x; return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
function xcTitle() { return XC.day ? new Date(XC.day + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date(XC.month + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
function xcDefaultDate() { const t = xcKey(new Date()), f = document.getElementById('batch-item-date'); if (!f) return; f.max = t; f.value = XC.day || (XC.month === t.slice(0, 7) ? t : XC.month + '-01'); }
function xcShow(day) { XC.month = day.slice(0, 7); if (XC.day) XC.day = day; }
function xcDraw() {
  const box = document.getElementById('xc'); if (!box) return;
  const today = xcKey(new Date()), y = +XC.month.slice(0, 4), m = +XC.month.slice(5) - 1;
  const has = new Set(xcAll().map(i => xcKey(i.date)));
  let cells = ['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => '<span>' + d + '</span>').join('') + '<span></span>'.repeat((new Date(y, m, 1).getDay() + 6) % 7);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) { const k = XC.month + '-' + String(d).padStart(2, '0'); cells += '<button type="button" data-day="' + k + '" class="' + (has.has(k) ? 'has ' : '') + (XC.day === k ? 'on' : '') + '"' + (k > today ? ' disabled' : '') + '>' + d + '</button>'; }
  box.innerHTML = '<button type="button" class="xc-btn bg-white text-ink border border-black/[0.08] shadow-sm" data-open="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2E6B62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg><span>' + xcTitle() + '</span> ▾</button>' +
    (XC.open ? '<div class="xc-pop bg-white text-ink border border-black/[0.08]"><div class="xc-head"><button type="button" data-step="-1" aria-label="Previous month">‹</button><span>' + new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</span><button type="button" data-step="1" aria-label="Next month"' + (XC.month >= today.slice(0, 7) ? ' disabled' : '') + '>›</button></div><div class="xc-grid">' + cells + '</div><button type="button" class="xc-all" data-whole="1">Show whole month</button></div>' : '');
}
document.addEventListener('click', e => {
  const box = document.getElementById('xc'); if (!box) return;
  if (!box.contains(e.target)) { if (XC.open && e.target.isConnected) { XC.open = false; xcDraw(); } return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  e.stopPropagation();
  if (b.dataset.open) XC.open = !XC.open;
  else if (b.dataset.step) { const d = new Date(+XC.month.slice(0, 4), +XC.month.slice(5) - 1 + +b.dataset.step, 1); XC.month = xcKey(d).slice(0, 7); XC.day = null; }
  else if (b.dataset.day) { XC.day = b.dataset.day; XC.open = false; }
  else if (b.dataset.whole) { XC.day = null; XC.open = false; }
  xcDefaultDate(); renderStagedExpenses();
}, true);
