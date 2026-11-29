// Day 2 UI only. Reuse existing day2Fields / day2total / save / reflect.
(function(){
 'use strict';
 const rates=[['ラッキールーレット','d2spins',132000,'roulette.png','回'],['普通探索','d2search',1000,'search.png','回'],['高級探索','d2advanced',8000,'advanced.png','回'],['エネルギーコア','d2core',15000,'core.png','個'],['金のヒーロー欠片','d2shards',10000,'shards.png','個'],['精巧なヤスリ','d2file',10800,'fine_file.png','個']];
 const numeric=s=>Math.max(0,Math.floor(Number(String(s??'0').replace(/,/g,''))||0));
 const show=n=>numeric(n).toLocaleString('ja-JP');
 const money=n=>numeric(n).toLocaleString('ja-JP')+' Pt';
 const host=document.getElementById('d2Inputs'),current=document.getElementById('d2CurrentInput');
 function inputHtml(){return rates.map(([name,key,rate,img,unit])=>`<div class="d2-item"><div class="d2-item-info"><img src="assets/${img}" alt="${name}" width="55" height="55"><div><strong>${name}</strong><small>${rate.toLocaleString('ja-JP')} Pt／${unit}</small></div></div><div class="d2-controls"><input type="text" class="d2-number" inputmode="numeric" autocomplete="off" aria-label="${name}の使用予定数" data-d2-input="${key}" value="${show(state[key])}">${[5,10,50,100].map(a=>`<button type="button" data-d2-add="${key}" data-amount="${a}">＋${a}</button>`).join('')}<button type="button" data-d2-reset="${key}" aria-label="${name}の使用予定数を0にする">0</button></div><div class="d2-item-points">追加Pt<strong data-d2-points="${key}">0 Pt</strong></div></div>`).join('');}
 function paint(){
   document.getElementById('d2result').textContent=money(day2total());
   let rows=line('現在の獲得Pt',money(state.d2current));
   for(const [name,key,rate] of rates){let pts=numeric(state[key])*rate;rows+=line(name,`+${money(pts)}`);const target=host.querySelector(`[data-d2-points="${key}"]`);if(target)target.textContent='+'+money(pts);}
   const extra=rates.reduce((sum,[,key,rate])=>sum+numeric(state[key])*rate,0);
   rows+=`<div class="d2-total">${line('追加獲得Pt',`+${money(extra)}`)}${line('2日目TOTALポイント',money(day2total()))}</div>`;
   document.getElementById('d2Breakdown').innerHTML=rows;
 }
 function writeInput(el,key){let digits=el.value.replace(/\D/g,'');const pos=el.selectionStart??el.value.length;const before=el.value.slice(0,pos).replace(/\D/g,'').length;state[key]=digits?numeric(digits):0;el.value=digits?show(state[key]):'';let at=0,count=0;while(at<el.value.length&&count<before){if(/\d/.test(el.value[at]))count++;at++;}try{el.setSelectionRange(at,at);}catch{}persist();paint();}
 function initialize(){host.innerHTML=inputHtml();current.value=show(state.d2current);paint();}
 host.addEventListener('input',e=>{const el=e.target.closest('[data-d2-input]');if(!el)return;writeInput(el,el.dataset.d2Input);});
 current.addEventListener('input',()=>writeInput(current,'d2current'));
 host.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;let key=btn.dataset.d2Add??btn.dataset.d2Reset;if(!key)return;e.preventDefault();e.stopPropagation();state[key]=btn.dataset.d2Reset!==undefined?0:numeric(state[key])+numeric(btn.dataset.amount);persist();const el=host.querySelector(`[data-d2-input="${key}"]`);if(el)el.value=show(state[key]);paint();});
 host.addEventListener('focusout',e=>{const el=e.target.closest('[data-d2-input]');if(el)el.value=show(state[el.dataset.d2Input]);});
 current.addEventListener('blur',()=>{current.value=show(state.d2current);});
 // Other tabs can call renderAll while Day 2 stays mounted. Restore the Day 2 summary afterwards.
 const oldRender=renderAll;
 renderAll=function(){oldRender();paint();};
 // Preserve the existing day 2 DOM across unrelated re-renders.
 const oldInitialize=renderInitial;
 renderInitial=function(){oldInitialize();initialize();};
 initialize();
})();
