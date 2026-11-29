/* Materials tab only: use existing numeric state keys and JSON schema. */
'use strict';
(function(){
 const materialRows=[['ポリカーボネット','polycarbonate'],['弾倉','magazine'],['セラミック','ceramic'],['高分子','polymer']];
 const colors=[['グレー','#858991'],['緑','#42a363'],['青','#388bd0'],['紫','#a05bcb'],['橙','#de8942']];
 const single=[['プレミアム金属','metal','metal'],['ハイカーボンスチール','steel','steel'],['III図面','blueprintIII','blueprint_iii']];
 const others=[['防御用生地','防御用生地:0','fabric'],['カーボン','カーボン:0','carbon']];
 const raw=x=>String(x??'').replace(/[^0-9]/g,'');
 const parse=x=>{const s=raw(x);return s?Math.min(Number.MAX_SAFE_INTEGER,Number(s)||0):0;};
 const comma=x=>parse(x).toLocaleString('ja-JP');
 const canonical=x=>Math.max(0,Math.floor(Number(x)||0));
 function image(slug){return `<span class="material-square" data-image="${slug}"><img src="assets/material_${slug}.png" alt="" onerror="this.parentElement.classList.add('missing')"><span class="material-fallback">画像未登録</span></span>`;}
 function numberInput(key,value,kind,description){return `<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" data-material-value="${kind}" data-material-key="${key}" aria-label="${description}" value="${comma(value)}">`;}
 function singleCard([name,key,slug],kind){const value=kind==='state'?state[key]:state.matHold[key];return `<div class="single-material">${image(slug)}<div class="single-details"><label>${name}</label>${numberInput(key,value,kind,name+'の保有数')}</div></div>`;}
 function renderSpeed(){
   const mode=state.speedInputMode==='dhm'?'dhm':'minutes';
   const tiles=[['訓練専用スピードアップ','speedTraining'],['汎用スピードアップ','speedUniversal']].map(([label,key])=>{
     const total=canonical(state[key]);const d=Math.floor(total/1440),h=Math.floor(total%1440/60),m=total%60;
     const fields=mode==='minutes'?`<label>合計（分）${numberInput(key,total,'state',label+'（分）')}</label>`:`<div class="speed-dhm"><label>日${numberInput(key,d,'speed-day',label+'の日')}</label><label>時間${numberInput(key,h,'speed-hour',label+'の時間')}</label><label>分${numberInput(key,m,'speed-minute',label+'の分')}</label></div>`;
     return `<article class="speed-tile"><h3>${label}</h3>${fields}<div class="speed-result" data-speed-result="${key}"><strong>${comma(total)} 分</strong>（${d}日 ${h}時間 ${m}分）</div></article>`;
   }).join('');
   $('speedInputs').innerHTML=`<div class="speed-mode" role="group" aria-label="スピードアップの入力方法"><button type="button" data-speed-mode="minutes" class="${mode==='minutes'?'on':''}">分で入力</button><button type="button" data-speed-mode="dhm" class="${mode==='dhm'?'on':''}">日・時間・分で入力</button></div><div class="speed-entry-grid">${tiles}</div>`;
 }
 function renderMaterialCells(){
   const rows=materialRows.map(([name,slug])=>`<div class="equip-material-row"><div class="equip-material-label">${image(slug)}<span>${name}</span></div><div class="material-rarity-grid">${colors.map(([color,hex],idx)=>{const key=name+':'+idx;return `<label><span class="rarity-title"><i class="rarity-dot" style="background:${hex}"></i>${color}</span>${numberInput(key,state.matHold[key],'hold',name+' '+color+'の保有数')}</label>`}).join('')}</div></div>`).join('');
   $('materialHoldings').innerHTML=rows+`<h3 class="materials-subtitle">レアリティのない素材</h3><div class="single-materials">${others.map(o=>singleCard(o,'hold')).join('')}</div><p class="materials-help">画像はassets内の正方形PNGを差し替えできます。画像未登録でも数値は保存できます。</p>`;
 }
 function paint(){renderSpeed();$('carInputs').innerHTML=`<div class="single-materials">${single.map(o=>singleCard(o,'state')).join('')}</div>`;renderMaterialCells();}
 function updateSpeed(key){const total=canonical(state[key]),el=document.querySelector(`[data-speed-result="${key}"]`);if(!el)return;el.innerHTML=`<strong>${comma(total)} 分</strong>（${Math.floor(total/1440)}日 ${Math.floor(total%1440/60)}時間 ${total%60}分）`;}
 function onChange(el){
   const kind=el.dataset.materialValue,key=el.dataset.materialKey;
   if(!kind||!key)return;
   const value=parse(el.value);
   if(kind==='state'){state[key]=value;}
   else if(kind==='hold'){state.matHold[key]=value;}
   else{
      const tile=el.closest('.speed-tile');
      const day=parse(tile.querySelector('[data-material-value="speed-day"]').value);
      const hour=parse(tile.querySelector('[data-material-value="speed-hour"]').value);
      const minute=parse(tile.querySelector('[data-material-value="speed-minute"]').value);
      state[key]=Math.min(Number.MAX_SAFE_INTEGER,day*1440+hour*60+minute);
   }
   updateSpeed(key);persist();renderAll();
 }
 function formatInput(el){
   const cursor=el.selectionStart??el.value.length;
   const numberBefore=el.value.substring(0,cursor).replace(/\D/g,'').length;
   const digits=raw(el.value);
   const out=digits?comma(digits):'';
   el.value=out;
   let pos=0,c=0;if(numberBefore){while(pos<out.length&&c<numberBefore){if(/\d/.test(out[pos]))c++;pos++;}}
   try{el.setSelectionRange(pos,pos)}catch(_){}
 }
 document.addEventListener('click',e=>{const btn=e.target.closest('[data-speed-mode]');if(!btn)return;state.speedInputMode=btn.dataset.speedMode;persist();renderSpeed();e.stopImmediatePropagation();},true);
 document.addEventListener('input',e=>{const el=e.target;if(!(el instanceof HTMLInputElement)||!el.dataset.materialValue)return;formatInput(el);onChange(el);e.stopImmediatePropagation();},true);
 document.addEventListener('change',e=>{const el=e.target;if(!(el instanceof HTMLInputElement)||!el.dataset.materialValue)return;formatInput(el);onChange(el);e.stopImmediatePropagation();},true);
 const prev=renderInitial;
 renderInitial=function(){prev();paint();};
 paint();
})();
