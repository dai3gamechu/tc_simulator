
'use strict';
// Game screen shows earned speedup-cap points; calculators retain their original REMAINING point keys.
(function(){
 const MAX=100000000;
 const parse=v=>Math.min(MAX,Math.max(0,Math.floor(Number(String(v).replace(/[^0-9]/g,''))||0)));
 const fmt=n=>Math.floor(n).toLocaleString('ja-JP');
 const bind=[['d1CapUsed','d1CapRemaining','d1cap','d1'],['d67CapUsed','d67CapRemaining','d67remaining','d67']];
 function draw(){for(const [id,display,key] of bind){const el=document.getElementById(id),label=document.getElementById(display);if(!el||!label)continue;const remaining=Math.max(0,Math.min(MAX,Number(state[key])||0));if(el!==document.activeElement)el.value=fmt(MAX-remaining);label.textContent='残り獲得可能Pt：'+fmt(remaining)+' Pt（自動計算）';}}
 for(const [id,display,key,day] of bind){
  const el=document.getElementById(id);if(!el)continue;
  const update=()=>{const used=parse(el.value);state[key]=MAX-used;el.value=fmt(used);persist();draw();
   if(day==='d1'){document.dispatchEvent(new Event('tc-cap-updated'));renderAll();}
   else {const legacy=document.getElementById('d67CapNew');legacy?.dispatchEvent(new Event('input',{bubbles:true}));}

  };
  el.addEventListener('input',update);el.addEventListener('change',()=>{el.blur();draw();});
 }
 draw();
 // Repaint after navigation and JSON restore without replacing original page renderers.
 document.addEventListener('click',()=>queueMicrotask(draw));
})();
