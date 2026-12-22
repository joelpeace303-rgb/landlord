/* change the rows, then ease the table height and fade the new rows in */
function rfSmoothRows(tb,change){
  var box=tb.closest('.table-wrap')||tb, from=box.offsetHeight; change();
  if(!box.animate||matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var to=box.offsetHeight, opt={duration:380,easing:'cubic-bezier(.22,1,.36,1)'};
  if(from!==to) box.animate([{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],opt);
  tb.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],opt);
}
