/* change the rows: fade the old ones out, swap, then ease the table height and fade the new rows in.
   Going from 49 rows to 5 used to snap the rows away and collapse the table in a blink; now it is one calm motion. */
function rfSmoothRows(tb,change){
  var box=tb.closest('.table-wrap')||tb;
  if(!box.animate||matchMedia('(prefers-reduced-motion:reduce)').matches){ change(); return; }
  var tok=(box.__rfTok=(box.__rfTok||0)+1), from=box.offsetHeight;
  if(box.__rfA) box.__rfA.forEach(function(a){ try{ a.cancel(); }catch(e){} });
  var out=tb.animate([{opacity:1},{opacity:0}],{duration:130,easing:'ease-out',fill:'forwards'});
  box.__rfA=[out];
  setTimeout(function(){
    if(tok!==box.__rfTok) return;            /* a newer click took over */
    change(); out.cancel();
    var to=box.offsetHeight, dist=Math.abs(from-to), dur=Math.round(Math.min(640,Math.max(320,300+dist*.1)));
    var a=[];
    if(from!==to) a.push(box.animate([{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],{duration:dur,easing:'cubic-bezier(.4,0,.2,1)'}));
    a.push(tb.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:Math.min(dur,380),easing:'cubic-bezier(.22,1,.36,1)'}));
    box.__rfA=a;
  },130);
}
