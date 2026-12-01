/* Day 4 only: workshop optimizer with III blueprints as a third hard resource constraint. */
'use strict';
(function(){
 const d4=document.getElementById('d4');if(!d4)return;
 const nf=x=>Math.max(0,Math.floor(Number(String(x??0).replace(/,/g,''))||0));
 const f=x=>nf(x).toLocaleString('ja-JP');
 const cap=100000000;
 if(state.blueprintIII===undefined)state.blueprintIII=0;
 if(state.d4current===undefined)state.d4current=0;
 if(state.d4cap===undefined)state.d4cap=cap;
 if(!state.d4optStatus)state.d4optStatus='キットと資材を確認し、「選択したキットで自動計算」を押してください。';
 d4.innerHTML=`<div class="page-label">DAY 04 · 乗り物強化</div><div class="d4-layout">
 <div class="card d4-input-panel">
  <section class="d4-section"><h2>◆ 現在の状況</h2><label>現在の獲得Pt<input id="d4Current" type="text" inputmode="numeric" autocomplete="off"></label><label>乗り物強化枠で獲得済みのPt（上限1億）<input id="d4Cap" type="text" inputmode="numeric" autocomplete="off"></label><div id="d4CapRemaining" class="tc-cap-result" aria-live="polite"></div><div id="d4CapError" class="validation hidden">獲得済みPtは0～100,000,000で入力してください。</div></section>
  <section class="d4-section"><h2>◆ 強化するキットと優先順位</h2><p class="muted">画像を見ながら対象にチェック。↑↓で優先順位を変更できます。未選択のキットは強化しません。</p><div id="kitOrder" class="d4-kit-list"></div></section>
  <section class="d4-section"><h2>◆ 保有資材の確認</h2><p class="muted">マイデータに登録した数値です。ここで変更した値もマイデータと共有されます。</p><div id="d4Budget" class="d4-resources"></div></section>
  <section class="d4-section"><h2>◆ おすすめ計算</h2><p class="muted">選択したキットと資材3種類を使い、ポイント枠への到達を優先。到達可能なら超過が小さい候補を提案します。</p><button id="day4Run" type="button" class="primary wide">選択したキットで自動計算</button><p id="d4status" class="d4-run-message"></p></section>
 </div><div class="card d4-output-panel"><h2>4日目｜強化手順と計算結果</h2><div id="d4result"></div><h3 class="d4-minor-title">◆ 強化後の状態</h3><div id="kitPlans"></div><div id="d4summary"></div><button id="day4Apply" class="primary wide" type="button">この計画を総合試算へ反映</button></div></div>`;
 const originalRender=renderKits;
 const resourceKeys=['metal','steel','blueprintIII'];
 const resourceLabels=['プレミアム金属','ハイカーボンスチール','III図面'];
 const imageNames=['kit_0.png','kit_1.png','kit_2.png','kit_3.png','kit_4.png','kit_5.png'];
 const stageText=(i,ix)=>{const row=(WORKSHOP_DATA[`${i+1}${state.kits[i].rank}`]||[])[ix];const display=gameWorkshopStage(row);return display?(display.max?`${state.kits[i].rank}・最大`:`${state.kits[i].rank}・Lv${display.lvl}・${display.step}/5`):'データなし';};
 const resources=()=>resourceKeys.map(k=>nf(state[k]));
 function candidates(i){const k=state.kits[i],data=WORKSHOP_DATA[`${i+1}${k.rank}`]||[],start=toStage({...k,i});if(!data.length)return [];
  const from=data[start];let metal=0,steel=0,blueprint=0;const limits=resources();const out=[{i,end:start,metal:0,steel:0,blueprint:0,pt:0,steps:0}];
  for(let end=start+1;end<data.length;end++){
   const row=data[end-1];metal+=nf(row[4]);steel+=nf(row[5]);blueprint+=nf(row[6]);
   if(metal>limits[0]||steel>limits[1]||blueprint>limits[2])break;
   out.push({i,end,metal,steel,blueprint,pt:Math.max(0,(nf(data[end][3])-nf(from[3]))*150),steps:end-start});
  }return out;
 }
 const rank=(a,b,target)=>{
  const aok=a.pt>=target,bok=b.pt>=target;
  if(aok!==bok)return aok?-1:1;
  if(aok){let d=(a.pt-b.pt);if(d)return d;}else{let d=b.pt-a.pt;if(d)return d;}
  // When total points tie, allocate as many points as possible to the first-priority kit,
  // then the second, etc. Only then use resource cost as a last-resort tie breaker.
  for(let i=0;i<Math.max(a.priorityPts?.length||0,b.priorityPts?.length||0);i++){
   const diff=(b.priorityPts?.[i]||0)-(a.priorityPts?.[i]||0);
   if(diff)return diff;
  }
  return (a.metal+a.steel+a.blueprint)-(b.metal+b.steel+b.blueprint);
 };
 function optimize(){const sel=state.selected.filter(i=>i>=0&&i<6),target=nf(state.d4cap);if(!sel.length){state.d4optStatus='強化するキットを1か所以上選んでください。';renderDay4();return;}
  if(target>cap){state.d4optStatus='残り獲得可能Ptは1億以下で入力してください。';renderDay4();return;}
  const budgets=resources();let beam=[{metal:0,steel:0,blueprint:0,pt:0,priorityPts:[],ends:{}}];let searchedExact=sel.length<=2;
  // Up to two kits: exhaustive comparison. 3+: bounded beam search.
  for(let ix=0;ix<sel.length;ix++){
   const i=sel[ix],opts=candidates(i),next=[];
   for(const base of beam)for(const c of opts){
    const metal=base.metal+c.metal,steel=base.steel+c.steel,blueprint=base.blueprint+c.blueprint;
    if(metal>budgets[0]||steel>budgets[1]||blueprint>budgets[2])continue;
    next.push({metal,steel,blueprint,pt:base.pt+c.pt,priorityPts:[...base.priorityPts,c.pt],ends:{...base.ends,[i]:c.end}});
   }
   if(!next.length)break;
   if(!searchedExact){
    next.sort((a,b)=>rank(a,b,target));
    const buckets=new Map(),reduced=[];
    for(const c of next){const bucket=Math.floor(c.pt/250000);const count=buckets.get(bucket)||0;if(count>=8)continue;buckets.set(bucket,count+1);reduced.push(c);if(reduced.length>=2600)break;}
    beam=reduced;
   }else beam=next;
  }
  beam.sort((a,b)=>rank(a,b,target));const best=beam[0];if(!best)return;
  for(const i of sel){state.plans[i]=best.ends[i]??toStage({...state.kits[i],i});}
  const reached=best.pt>=target;
  state.d4optStatus=(searchedExact?'選択した2か所以内の全組み合わせを比較':'複数キットの候補探索で算出（最適解は保証されません）')+'。'+(reached?`残り枠に到達。超過 ${f(best.pt-target)} Pt。`:`残り枠には未到達。獲得見込み ${f(best.pt)} Pt。`);
  persist();renderDay4();
 }
 function totals(){let metal=0,steel=0,blueprint=0,pt=0;const plans=[];
  for(const i of state.selected){const k=kitVal(i);metal+=k.metal;steel+=k.steel;blueprint+=k.blueprint;pt+=k.pt;plans.push({i,...k});}
  return {metal,steel,blueprint,pt,plans};
 }
 function renderDay4(){
  const selected=state.selected.filter(i=>i>=0&&i<6);const t=totals(),limits=resources(),remaining=nf(state.d4cap),current=nf(state.d4current),earned=Math.min(cap,remaining,t.pt);
  const missing=[t.metal-limits[0],t.steel-limits[1],t.blueprint-limits[2]];const bad=missing.some(n=>n>0)||remaining>cap;
  const cur=document.getElementById('d4Current'),lim=document.getElementById('d4Cap');if(cur!==document.activeElement)cur.value=f(current);if(lim!==document.activeElement)lim.value=f(cap-Math.min(cap,remaining));
  const capHost=document.getElementById('d4CapRemaining');if(capHost){const used=cap-Math.min(cap,remaining);capHost.innerHTML=`<div class="tc-cap-result-title">乗り物強化枠の残り獲得可能Pt（自動計算）</div><div class="tc-cap-result-value">${f(remaining)} Pt</div><div class="tc-cap-meter" role="progressbar" aria-label="乗り物強化枠の獲得済み割合" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(used/cap*100)}"><span style="width:${used/cap*100}%"></span></div><div class="tc-cap-result-foot"><span>使用済み ${Math.round(used/cap*1000)/10}%</span><span>上限 ${f(cap)} Pt</span></div>`;}
  document.getElementById('d4CapError').classList.toggle('hidden',remaining<=cap);
  document.getElementById('kitOrder').innerHTML=kitNames.map((name,i)=>{const priority=selected.indexOf(i);const st=state.kits[i];return `<article class="d4-kit-item"><label class="d4-kit-left"><input type="checkbox" data-day4-select="${i}" ${priority>=0?'checked':''}><img src="assets/${imageNames[i]}" alt="${name}"><span><strong>${name}</strong><small>${V2_KIT_EFFECTS[i]}｜${st.rank}・Lv${st.lvl}・${st.step}/5</small></span></label>${priority<0?'':`<div class="d4-kit-priority"><b>優先${priority+1}</b><button type="button" data-day4-move="${i}" data-dir="-1" ${priority===0?'disabled':''} aria-label="${name}の優先順位を上げる" title="優先順位を上げる">▲</button><button type="button" data-day4-move="${i}" data-dir="1" ${priority===selected.length-1?'disabled':''} aria-label="${name}の優先順位を下げる" title="優先順位を下げる">▼</button></div>`}</article>`;}).join('');
  const img=['material_metal.png','material_steel.png','material_blueprint_iii.png'];
  document.getElementById('d4Budget').innerHTML=resourceKeys.map((key,i)=>`<label class="d4-resource"><img src="assets/${img[i]}" alt="" onerror="this.style.opacity=.15"><span>${resourceLabels[i]}<input type="text" inputmode="numeric" data-day4-resource="${key}" value="${f(state[key])}"></span></label>`).join('')+'<small>※III図面も実際の保有数を上限として計算します。</small>';
  document.getElementById('d4status').textContent=state.d4optStatus;
  document.getElementById('d4result').innerHTML=`<div class="d4-total"><span>4日目の獲得予定Pt</span><strong>${f(current+earned)} Pt</strong></div><div class="breakdown">${line('現在の獲得Pt',f(current)+' Pt')}${line('乗り物強化による追加Pt','+'+f(earned)+' Pt')}${line('残り獲得可能Pt',f(remaining)+' Pt')}${line('枠まであと',f(Math.max(0,remaining-earned))+' Pt')}${line('上限超過（加算対象外）',f(Math.max(0,t.pt-earned))+' Pt')}</div>`;
  document.getElementById('kitPlans').innerHTML=t.plans.length?t.plans.map((k,index)=>{
   const endRow=k.data[k.end];
   const filled=gameWorkshopStage(endRow)?.step||1;
   const stageCount=Math.max(0,k.end-k.start);
   const stageBars=Array.from({length:5},(_,j)=>`<span class="${j<filled?'filled':''}"></span>`).join('');
   return `<article class="d4-plan-item">
    <header><span>STEP ${index+1}｜${kitNames[k.i]}</span><div class="d4-adjust"><button type="button" data-day4-adjust="${k.i}" data-add="-1" ${k.end<=k.start?'disabled':''} aria-label="${kitNames[k.i]}の強化段階を1つ減らす">－</button><button type="button" data-day4-adjust="${k.i}" data-add="1" ${k.end>=k.data.length-1?'disabled':''} aria-label="${kitNames[k.i]}の強化段階を1つ増やす">＋</button></div></header>
    <div class="d4-plan-main"><img class="d4-plan-image" src="assets/${imageNames[k.i]}" alt="${kitNames[k.i]}"><div class="d4-plan-state"><div class="d4-plan-from">現在：${stageText(k.i,k.start)}</div><div class="d4-plan-to"><span class="d4-plan-to-label">強化後：</span><strong>${stageText(k.i,k.end)}</strong><span class="d4-plan-steps">（${stageCount.toLocaleString('ja-JP')}段階強化）</span></div></div></div>
    <div class="d4-plan-progress" role="img" aria-label="強化後のLv内進行度 ${filled}/5">${stageBars}</div>
    <div class="d4-plan-points"><small>獲得予定ポイント</small><strong>+${f(k.pt)} Pt</strong></div>
    <div class="d4-plan-sub">必要資材：P金属 ${f(k.metal)} ／ HCスチール ${f(k.steel)} ／ III図面 ${f(k.blueprint)}</div>
   </article>`;
  }).join(''):'<div class="hint">強化対象を選んでから自動計算してください。</div>';
  document.getElementById('d4summary').innerHTML=`<h3>◆ 必要資材の合計</h3><div class="breakdown">${line('プレミアム金属',`${f(t.metal)} ／ 保有 ${f(limits[0])}`)}${line('ハイカーボンスチール',`${f(t.steel)} ／ 保有 ${f(limits[1])}`)}${line('III図面',`${f(t.blueprint)} ／ 保有 ${f(limits[2])}`)}</div>${bad?`<div class="validation">${remaining>cap?'残り枠は1億Pt以下で入力してください。 ':''}${missing.map((m,i)=>m>0?`${resourceLabels[i]}が${f(m)}不足。`:'' ).join(' ')}</div>`:'<div class="d4-valid">登録資材の範囲内の計画です。</div>'}`;
  document.getElementById('day4Apply').disabled=bad||!selected.length;
 }
 // Own only Day 4: existing other-day modules keep their functions and state keys.
 renderKits=renderDay4;v2Optimize=optimize;
 // Re-check reflected Day 4 plan with blueprint and current points, without touching other-day reflection.
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='day4Run'){e.preventDefault();e.stopImmediatePropagation();optimize();return;}
  if(b.id==='day4Apply'){e.preventDefault();e.stopImmediatePropagation();const t=totals(),r=resources();if(!state.selected.length||t.metal>r[0]||t.steel>r[1]||t.blueprint>r[2]||nf(state.d4cap)>cap){alert('選択キット・保有資材・ポイント枠を確認してください。');return;}
   state.dayPoints.d4={pt:nf(state.d4current)+Math.min(nf(state.d4cap),cap,t.pt),updated:new Date().toISOString()};persist();renderTop();renderDay4();alert('4日目の計画を総合試算へ反映しました。');return;}
  if(b.dataset.day4Move!==undefined){e.preventDefault();e.stopImmediatePropagation();const i=Number(b.dataset.day4Move),j=state.selected.indexOf(i),k=j+Number(b.dataset.dir);if(j>=0&&k>=0&&k<state.selected.length){[state.selected[j],state.selected[k]]=[state.selected[k],state.selected[j]];persist();renderDay4();}return;}
  if(b.dataset.day4Adjust!==undefined){e.preventDefault();e.stopImmediatePropagation();const i=Number(b.dataset.day4Adjust),k=kitVal(i);state.plans[i]=Math.max(k.start,Math.min(k.data.length-1,k.end+Number(b.dataset.add)));persist();renderDay4();return;}
 },true);
 document.addEventListener('change',e=>{const el=e.target;
  if(el.dataset.day4Select!==undefined){e.stopImmediatePropagation();const i=Number(el.dataset.day4Select);state.selected=el.checked?[...state.selected.filter(a=>a!==i),i]:state.selected.filter(a=>a!==i);delete state.plans[i];state.d4optStatus='選択・優先順位を変更しました。自動計算を実行してください。';persist();renderDay4();return;}
  if(el.dataset.day4Resource!==undefined){e.stopImmediatePropagation();const key=el.dataset.day4Resource;state[key]=nf(el.value);state.d4optStatus='保有資材が更新されました。自動計算を実行してください。';persist();renderAll();return;}
 },true);
 document.addEventListener('input',e=>{const el=e.target;if(el.id==='d4Current'||el.id==='d4Cap'||el.dataset.day4Resource!==undefined){e.stopImmediatePropagation();const k=el.id==='d4Current'?'d4current':el.id==='d4Cap'?'d4cap':el.dataset.day4Resource;const entered=nf(el.value);state[k]=el.id==='d4Cap'?cap-Math.min(cap,entered):entered;const start=el.selectionStart??el.value.length,before=el.value.slice(0,start).replace(/\D/g,'').length;el.value=f(entered);let pos=0,count=0;while(pos<el.value.length&&count<before){if(/\d/.test(el.value[pos]))count++;pos++;}try{el.setSelectionRange(pos,pos);}catch(_){}persist();if(el.dataset.day4Resource===undefined)renderDay4();}},true);
 renderDay4();
})();
