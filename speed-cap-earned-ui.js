'use strict';
// UI uses game-screen EARNED points. Old remaining-point state keys and formulas remain intact.
(function(){
 const MAX=100000000;
 const parse=v=>Math.min(MAX,Math.max(0,Math.floor(Number(String(v).replace(/[^0-9]/g,''))||0)));
 const fmt=n=>Math.floor(n).toLocaleString('ja-JP');
 const bind=[['d1CapUsed','d1CapRemaining','d1cap','d1'],['d67CapUsed','d67CapRemaining','d67remaining','d67']];
 function draw(){
  for(const [id,display,key] of bind){
   const el=document.getElementById(id),host=document.getElementById(display);if(!el||!host)continue;
   const remaining=Math.max(0,Math.min(MAX,Number(state[key])||0)),used=MAX-remaining;
   if(el!==document.activeElement)el.value=fmt(used);
   host.className='tc-cap-result';
   host.innerHTML=`<div class="tc-cap-result-title">スピードアップ枠の残り獲得可能Pt（自動計算）</div><div class="tc-cap-result-value">${fmt(remaining)} Pt</div><div class="tc-cap-meter" role="progressbar" aria-label="スピードアップ枠の獲得済み割合" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(used/MAX*100)}"><span style="width:${used/MAX*100}%"></span></div><div class="tc-cap-result-foot"><span>使用済み ${Math.round(used/MAX*1000)/10}%</span><span>上限 ${fmt(MAX)} Pt</span></div>`;
  }
 }
 for(const [id,,key,day] of bind){
  const el=document.getElementById(id);if(!el)continue;
  const update=()=>{
   const used=parse(el.value);state[key]=MAX-used;el.value=fmt(used);persist();draw();
   if(day==='d1'){document.dispatchEvent(new Event('tc-cap-updated'));renderAll();}
   else document.getElementById('d67CapNew')?.dispatchEvent(new Event('input',{bubbles:true}));
  };
  el.addEventListener('input',update);
  el.addEventListener('change',()=>{el.blur();draw();});
 }
 draw();
 document.addEventListener('click',()=>queueMicrotask(draw));
})();
