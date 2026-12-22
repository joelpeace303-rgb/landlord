/* One-time question for a brand-new account: agency or self-managed landlord */
(function(){
  var shown=false, tries=0;
  function cx(){ return window.rfCtx?rfCtx():null; }
  async function rpc(n){ var sb=await rfSupabase(); var r=await sb.rpc(n); if(r.error) throw r.error; return r.data; }
  function key(c){ return 'rf_asked_'+c.uid; }
  function done(c){ try{ localStorage.setItem(key(c),'1'); }catch(e){} }
  function asked(c){ try{ return localStorage.getItem(key(c))==='1'; }catch(e){ return false; } }
  function ui(c){
    var d=document.createElement('div'); d.id='fr-back';
    d.innerHTML='<div id="fr-card" role="dialog" aria-modal="true"><h3>How will you use RentFlow?</h3><p>Choose once. You can still link a landlord to an agency later.</p>'
      +'<button type="button" class="fr-opt" id="fr-ag"><b>Agency or property manager</b><span>I manage properties for landlords. I will add landlords, tenants and caretakers.</span></button>'
      +'<button type="button" class="fr-opt" id="fr-ll"><b>Landlord</b><span>I own the properties. I add my own units and tenants, and I can choose to work with an agency later.</span></button><div id="fr-msg"></div></div>';
    document.body.appendChild(d);
    document.getElementById('fr-ag').onclick=function(){ done(c); d.remove(); };
    document.getElementById('fr-ll').onclick=async function(){
      var b1=document.getElementById('fr-ag'), b2=this, m=document.getElementById('fr-msg'); b1.disabled=b2.disabled=true; m.textContent='';
      try{ var r=await rpc('become_landlord'); if(r!=='ok') throw new Error(r); done(c);
        try{ localStorage.removeItem('rf_data'); }catch(e){} location.reload();
      }catch(e){ var t=(e&&e.message)||String(e); m.textContent=/does not exist|schema cache/i.test(t)?'Run rentflow_step11_first_choice.sql in Supabase first.':t; b1.disabled=b2.disabled=false; }
    };
  }
  async function check(){
    var c=cx(); if(!c||shown||c.role!=='agent') return;
    if(asked(c)){ shown=true; return; }
    shown=true;
    try{ var ok=await rpc('can_become_landlord'); if(ok) ui(c); else done(c); }catch(e){ shown=false; }
  }
  var t=setInterval(function(){ tries++; if(shown||tries>200){ clearInterval(t); return; } check(); },400);
})();
