/* Day 5 only. Uses the user's validated workbook data, without changing other days. */
'use strict';
(function(){
 const D=DAY5_DATA,ids=['helmet','gun','armor','backpack','knife','pants','boots'];
 const gearNames=['ヘルメット','銃','上半身','バッグ','ナイフ','ズボン','ブーツ'];
 const gearDisplayNames=['ヘルメット','銃','アーマー','バックパック','ナイフ','パンツ','ブーツ'];
 const displayNameMap=Object.fromEntries(gearNames.map((name,i)=>[name,gearDisplayNames[i]]));
 const qualities=['ベーシック','コモン','プレミアム','エリート','レジェンド','スプリーム'];
 const offsets=[0,2,5,9,13,17];
 const itemDefs=[
  ['兵装追跡装置',55000,'d5_tracking_device.png'],
  ['精製チップ',38000,'d5_refine_chip.png'],
  ['精製部品',1500,'d5_refine_parts.png'],
  ['マジックチケット',12700,'d5_magic_ticket.png'],
  ['武器庫カード',12000,'d5_armory_card.png']
 ];
 const rarityLabels=['グレー','緑','青','紫','橙'];
 const f=v=>Math.floor(Math.max(0,Number(v)||0)).toLocaleString('ja-JP');
 const p=v=>Math.floor(Math.max(0,Number(String(v||'').replace(/,/g,''))||0));
 const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const keys=Object.keys(D.materialRates).flatMap(name=>D.materialRates[name].map((_,i)=>`${name}:${i}`));
 const rate=Object.fromEntries(keys.map(key=>{const [name,index]=key.split(':');return [key,D.materialRates[name][Number(index)]]}));
 const allParts=Object.entries(D.parts);
 const records=()=>state.equipmentV6||{};
 const indexOfGear=(e)=>Math.max(0,Math.min(17,offsets[Math.max(0,Math.min(5,Number(e?.q)||0))]+Math.max(0,Number(e?.star)||0)));
 const gearImage=(id,e)=>`equipment/assets/${id}_${String(indexOfGear(e)).padStart(2,'0')}.png`;
 const displayGearName=(id)=>gearDisplayNames[ids.indexOf(id)]||id;
 const displayText=(text)=>displayNameMap[text]||String(text||'').replace('スチール製トゥガード','スチール製トゥーガード');
 const gearLabel=(id,e)=>{const i=indexOfGear(e),d=D.gear[gearNames[ids.indexOf(id)]]?.[i];return d?`${d.quality}${d.star?` ${d.star}★`:''}`:'状態未確認'};
 const partColor=(i)=>D.colorOrder[Math.min(7,Math.max(0,Number(i)||0))];
 const rarityClass=color=>({"無色":"none","グレー":"gray","緑":"green","青":"blue","紫":"purple","橙":"orange","赤":"red","白":"white"})[color]||"none";
 const listParts=()=>{const result=[];for(const [id,posName] of ids.map((id,i)=>[id,gearNames[i]])){
  for(let k=0;k<3;k++){
   const found=allParts.find(([pid,v])=>v.gear===posName&&v.position===`パーツ${k+1}`);
   if(found)result.push({key:`${id}:p${k}`,gear:id,slot:k,partId:found[0],data:found[1]});
  }
 }return result;};
 const partDefs=listParts();
 const defaults=()=>{state.d5current=state.d5current??0;state.d5items=state.d5items||{};state.d5priority=Array.isArray(state.d5priority)?state.d5priority.filter(x=>typeof x==='string'):[];state.d5ends=state.d5ends||{};state.d5message=state.d5message||'';};defaults();
 const isEligible=t=>t && t.start < t.max;
 const allTargets=()=>{const out=[];for(let i=0;i<7;i++){
  const id=ids[i],e=records()[id]||{};
  out.push({key:`${id}:body`,type:'body',id,name:`${displayGearName(id)}・装備本体`,img:gearImage(id,e),start:indexOfGear(e),max:17,gearInternalName:gearNames[i]});
  for(const x of partDefs.filter(x=>x.gear===id)){
   const pp=e.parts?.[x.slot];out.push({key:x.key,type:'part',id,name:displayText(x.data.name),partId:x.partId,data:x.data,start:Math.max(0,Math.min(7,Number(pp?.color)||0)),max:7,img:gearImage(id,e),slot:x.slot,gearInternalName:gearNames[i]});
  }
 }return out;};
 const targetMap=()=>Object.fromEntries(allTargets().map(t=>[t.key,t]));
 const path=(target,end)=>{const max=target.max,start=target.start,endIdx=Math.min(max,Math.max(start,Number(end)||start));let cost={},pt=0;
  const add=(data)=>{for(const [key,v] of Object.entries(data||{})){cost[key]=(cost[key]||0)+v;pt+=v*(rate[key]||0)}};
  if(target.type==='body'){
   for(let i=start+1;i<=endIdx;i++){
    if(i===1)continue;add(D.gearCosts[String(i)]);
   }
  }else{
   for(let i=start+1;i<=endIdx;i++)add(D.partCosts[target.partId]?.[String(i)]);
  }
  return {end:endIdx,cost,pt,steps:endIdx-start-(target.type==='body'&&start===0&&endIdx>=2?1:0)};
 };
 function available(){return Object.fromEntries(keys.map(key=>[key,Math.max(0,Number(state.matHold?.[key])||0)]));}
 const itemPoints=()=>itemDefs.reduce((sum,[name,value])=>sum+p(state.d5items[name])*value,0);
 function selected(){const t=targetMap();return state.d5priority.filter(k=>t[k]&&isEligible(t[k]));}
 function usage(ends){let cost={},pt=0,steps=[];const map=targetMap();for(const key of selected()){
   const t=map[key],c=path(t,ends[key]??t.start);pt+=c.pt;for(const [k,v] of Object.entries(c.cost))cost[k]=(cost[k]||0)+v;
   steps.push({target:t,...c});
  }return {cost,pt,steps};}
 // In-game material fusion AND decomposition are free and reversible (3 lower <-> 1 higher).
 // Calculate each material family as integer grey-equivalent units, independently of other families.
 const gradeValue=i=>3**i;
 function materialBalances(cost,holdings=available()){
  return Object.entries(D.materialRates).map(([name,values])=>{
   const family=values.length;
   const need=values.reduce((sum,_,i)=>sum+(Math.max(0,Number(cost[`${name}:${i}`])||0)*gradeValue(i)),0);
   const have=values.reduce((sum,_,i)=>sum+(Math.max(0,Number(holdings[`${name}:${i}`])||0)*gradeValue(i)),0);
   return {name,need,have,deficit:Math.max(0,need-have),single:family===1};
  });
 }
 function allocateMaterials(cost,holdings=available()){
  const balances=materialBalances(cost,holdings);
  const shortages=balances.filter(x=>x.deficit>0).map(x=>[`${x.name}:0`,x.deficit]);
  // Remaining is expressed as grey-equivalent units. The exact game-side conversions are automatic.
  const remaining=Object.fromEntries(balances.map(x=>[x.name,x.have-x.need]));
  return {ok:shortages.length===0,shortages,balances,remaining};
 }
 function shortages(cost){return allocateMaterials(cost).shortages;}
 function fmtKey(key){const [name,ix]=key.split(':');return D.materialRates[name]?.length===1?name:`${name}・${rarityLabels[Number(ix)]}`;}
 function stageLabel(target,i){if(target.type==='body'){
  const label=D.gear[target.gearInternalName][i];return `${label.quality}${label.star?` ${label.star}★`:''}`;
 }return partColor(i);}
 function bannerHtml(target){
  if(target.type==='body') return '<div class="d5-body-badge">装備本体</div>';
  const colors=currentPartColors(target.id);
  return `<div class="d5-part-banners">${colors.map((color,slot)=>`<span class="d5-part-banner rarity-${rarityClass(color)} ${slot===target.slot?'active':''}" title="パーツ${slot+1}：${color}"></span>`).join('')}</div>`;
 }
 // Canonical detailed decomposition: purple, blue, green, grey. One purple=27 grey units.
 // The headline rounds UP to the number of purple units that would be sufficient.
 function deficitDetails(cost,holdings=available()){
  return materialBalances(cost,holdings).filter(x=>x.deficit>0).map(x=>{
   if(x.single)return {...x,display:`${x.name}：あと${f(x.deficit)}個`,details:[`${x.name} ${f(x.deficit)}個`]};
   let rem=x.deficit;
   const parts=[];
   for(const grade of [3,2,1,0]){
    const count=Math.floor(rem/gradeValue(grade));rem%=gradeValue(grade);
    if(count>0)parts.push(`${rarityLabels[grade]}${f(count)}個`);
   }
   return {...x,display:`${x.name}：紫 約${f(Math.ceil(x.deficit/27))}個相当`,details:parts};
  });
 }
 // Used by the Apply button: validate the whole planned consumption, not unplanned upgrades.
 const shortageSummary=cost=>deficitDetails(cost).map(x=>x.display);
 function deficitRows(items){
  return items.map(x=>`<div class="d5-shortage-entry"><strong>${safe(x.display)}</strong>${x.single?'':`<details class="d5-shortage-detail"><summary>正確な不足内訳を見る</summary><div>${safe(x.details.join(' ＋ '))}</div></details>`}</div>`).join('');
 }
 function nextStage(target,idx){
  const next=idx+1+(target.type==='body'&&idx===0?1:0);
  return next<=target.max?next:null;
 }
 function currentPartColors(id){
  const rec=records()[id]||{};
  return [0,1,2].map(slot=>partColor(Number(rec.parts?.[slot]?.color)||0));
 }
 function drawInputs(){
  document.getElementById('d5Current').value=f(state.d5current);
  document.getElementById('d5items').innerHTML=itemDefs.map(([name,unit,image])=>`<div class="d5-item"><div class="d5-item-name"><img class="d5-item-img" src="assets/${image}" alt=""><div><strong>${name}</strong><small>${f(unit)} Pt／${name==='マジックチケット'||name==='武器庫カード'?'枚':'個'}</small></div></div><div class="d5-item-actions"><input class="d5-number" inputmode="numeric" data-d5-item="${name}" value="${f(state.d5items[name])}" aria-label="${name}の使用予定数">${[5,10,50,100].map(n=>`<button type="button" data-d5-item-add="${name}" data-amount="${n}">+${n}</button>`).join('')}<button type="button" data-d5-item-add="${name}" data-amount="reset">0</button></div><div class="d5-item-pt"><small>追加Pt</small><strong>+${f(p(state.d5items[name])*unit)} Pt</strong></div></div>`).join('');
 }
 function drawTargets(){const current=targetMap(),chosen=selected();document.getElementById('d5gears').innerHTML=`<div class="d5-gear-layout">${ids.map((id,i)=>{
   const r=records()[id]||{},body=current[`${id}:body`];
   const rows=[body,...Array.from({length:3},(_,j)=>current[`${id}:p${j}`])].filter(Boolean);
   const colors=currentPartColors(id);
   return `<article class="d5-gear-card d5-pos-${id}"><div class="d5-gear-title"><img src="${gearImage(id,r)}" alt="${displayGearName(id)}"><div><strong>${displayGearName(id)}</strong><small>${gearLabel(id,r)}</small><div class="d5-current-partbars">${colors.map((c,idx)=>`<span class="d5-current-partbar rarity-${rarityClass(c)}" title="パーツ${idx+1}：${c}"></span>`).join('')}</div></div></div>${rows.map(t=>{
    const pos=chosen.indexOf(t.key),isMax=!isEligible(t),label=t.type==='body'?'装備本体':`${displayText(t.data.name)}（${partColor(t.start)}）`;
    return `<div class="d5-select-row ${isMax?'maxed':''}">${t.type==='part'?`<span class="d5-row-slot slot-${t.slot+1}" title="パーツ${t.slot+1}"></span>`:'<span class="d5-row-slot body">本</span>'}${isMax?`<div class="d5-select-static"><span>${safe(label)}</span><small class="d5-max-label">MAX到達済み</small></div>`:`<label class="d5-select-label"><input type="checkbox" data-d5-select="${t.key}" ${pos>=0?'checked':''}><span>${safe(label)}</span></label>${pos<0?'':`<div class="d5-priority"><b>優先${pos+1}</b><button type="button" data-d5-move="${t.key}" data-dir="-1" ${pos===0?'disabled':''} aria-label="上へ">▲</button><button type="button" data-d5-move="${t.key}" data-dir="1" ${pos===chosen.length-1?'disabled':''} aria-label="下へ">▼</button></div>`}`}</div>`;
   }).join('')}</article>`;}).join('')}</div>`;
 }
 function drawHoldings(){
  const a=available();
  const families=Object.keys(D.materialRates).filter(name=>D.materialRates[name].length>1);
  document.getElementById('d5holdings').innerHTML=`<p class="muted">マイデータの保有資材を参照します（自動計算では保有数を超えません）。</p><div class="d5-hold-table-wrap"><table class="d5-hold-table"><thead><tr><th>素材</th>${rarityLabels.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${families.map(name=>`<tr><th>${name}</th>${rarityLabels.map((_,i)=>`<td>${f(a[`${name}:${i}`]||0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 }
 function drawResults(){
  const u=usage(state.d5ends),items=itemPoints(),total=items+u.pt;
  const amount=p(state.d5current)+total;
  const plannedShortages=deficitDetails(u.cost),noChoice=selected().length===0;
  document.getElementById('d5summary').innerHTML=`<div class="d5-result-main"><small>5日目の獲得予定Pt</small><strong>${f(amount)} Pt</strong></div><div class="d5-summary-line"><span>現在の獲得Pt</span><b>${f(state.d5current)} Pt</b></div><div class="d5-summary-line"><span>アイテム5種類からの追加Pt</span><b>+${f(items)} Pt</b></div><div class="d5-summary-line"><span>装備・パーツ強化からの追加Pt</span><b>+${f(u.pt)} Pt</b></div><div class="d5-summary-line"><span>追加獲得Pt合計</span><b class="d5-orange">+${f(total)} Pt</b></div>`;
  // Keep ALL selected targets in priority order even if none can be upgraded.
  // Shortages are intentionally shown only under the shared material summary, not per STEP.
  document.getElementById('d5steps').innerHTML=u.steps.length?u.steps.map((x,i)=>{
   const next=nextStage(x.target,x.end);
   return `<article class="d5-step"><header><b>STEP ${i+1}｜${safe(displayText(x.target.name))}</b><div class="d5-adjust"><button data-d5-adjust="${x.target.key}" data-add="-1" ${x.steps===0?'disabled':''}>－</button><button data-d5-adjust="${x.target.key}" data-add="1" ${next===null?'disabled':''}>＋</button></div></header><div class="d5-step-main"><div class="d5-step-visual"><img src="${x.target.img}" alt="">${bannerHtml(x.target)}</div><div class="d5-step-meta"><small>現在：${safe(stageLabel(x.target,x.target.start))}</small><strong>強化後： ${safe(stageLabel(x.target,x.end))} <span class="d5-enhance">（${x.steps}段階強化${x.steps?'':'・未強化'}）</span></strong></div></div><div class="d5-step-ptbox"><span>獲得予定ポイント</span><div class="d5-step-pt">+${f(x.pt)} Pt</div></div>${x.steps?`<div class="d5-step-cost">必要資材：${Object.entries(x.cost).filter(([,v])=>v>0).map(([key,n])=>`${safe(fmtKey(key))} ${f(n)}`).join(' ／ ')||'なし'}</div>`:''}</article>`;
  }).join(''):'<p class="muted">強化予定はありません。対象を選び「自動計算」を実行してください。</p>';
  document.getElementById('d5costs').innerHTML=Object.keys(u.cost).filter(k=>u.cost[k]>0).length?`<div class="d5-cost-grid">${Object.keys(u.cost).filter(k=>u.cost[k]>0).map(k=>`<div><span>${safe(fmtKey(k))}</span><strong>${f(u.cost[k])} ／ 保有 ${f(available()[k])}</strong></div>`).join('')}</div>`:'<p class="muted">素材使用なし</p>';
  // Show warnings only for resources actually required by the current plan.
  // Do not suggest or evaluate a hypothetical extra upgrade for each STEP.
  const warnings=[];
  if(plannedShortages.length)warnings.push(`<div class="d5-error"><b>現在の強化計画で不足する資材</b>${deficitRows(plannedShortages)}</div>`);
  document.getElementById('d5warning').innerHTML=warnings.join('')|| (state.d5message?`<div class="d5-success">${safe(state.d5message)}</div>`:'');
  document.getElementById('d5Apply').disabled=plannedShortages.length>0||(noChoice&&items===0);
 }
 function draw(){if(!document.getElementById('d5gears'))return;drawTargets();drawHoldings();drawResults();document.getElementById('d5status').textContent=state.d5message||'対象選択後に自動計算を実行してください。';}
 function rank(a,b){if(a.pt!==b.pt)return b.pt-a.pt;
  for(let k=0;k<a.priorityPts.length;k++){const d=b.priorityPts[k]-a.priorityPts[k];if(d)return d;}
  return a.costTotal-b.costTotal;
 }
 function optimize(){const chosen=selected(),map=targetMap(),stock=available();
  if(!chosen.length){state.d5ends={};state.d5message='強化対象の選択はありません。アイテム分のPtのみ計算しています。';persist();draw();return;}
  let beam=[{cost:{},pt:0,priorityPts:[],ends:{},costTotal:0}];
  // Up to three selected targets: compare all feasible combinations without pruning.
  // More targets: preserve priority-1 choices during bounded exploration.
  const exact=chosen.length<=3;
  for(let priority=0;priority<chosen.length;priority++){
   const target=map[chosen[priority]],choices=[];for(let i=target.start;i<=target.max;i++){
    if(target.type==='body'&&target.start===0&&i===1)continue;const c=path(target,i);if(!allocateMaterials(c.cost,stock).ok)break;choices.push(c);
   }
   const next=[];
   for(const base of beam)for(const option of choices){const merged={...base.cost};let inc=0;
    for(const [k,v] of Object.entries(option.cost)){merged[k]=(merged[k]||0)+v;inc+=v;}
    if(!allocateMaterials(merged,stock).ok)continue;
    next.push({cost:merged,pt:base.pt+option.pt,priorityPts:[...base.priorityPts,option.pt],ends:{...base.ends,[target.key]:option.end},costTotal:base.costTotal+inc});
   }
   if(!next.length)break;
   if(exact){beam=next;continue;}
   next.sort((a,b)=>rank(a,b));
   // A total-Pt-only bucket can discard a better priority-1 plan too early.
   // Keep diverse first-priority endpoints and spread across Pt buckets.
   const bucketCount=new Map(),picked=[];
   for(const c of next){
    const first=chosen.length?c.ends[chosen[0]]??map[chosen[0]].start:0;
    const bucket=Math.floor(c.pt/250000);
    const tag=`${first}:${bucket}`;
    const count=bucketCount.get(tag)||0;
    if(count>=5)continue;
    bucketCount.set(tag,count+1);picked.push(c);
    if(picked.length>=3500)break;
   }
   beam=picked;
  }
  beam.sort((a,b)=>rank(a,b));const best=beam[0];if(!best)return;
  state.d5ends=best.ends;state.d5message=(exact?'選択対象の全候補を比較しました。':'候補探索による近似結果です（最適解の保証はありません）。')+' 保有資材内で獲得Ptが最大となる候補を選択しました。';
  persist();draw();
 }
 function updateNum(el,value){let raw=String(el.value),before=raw.slice(0,el.selectionStart||raw.length).replace(/\D/g,'').length;el.value=f(value);let pos=0,c=0;while(pos<el.value.length&&c<before){if(/\d/.test(el.value[pos]))c++;pos++;}try{el.setSelectionRange(pos,pos)}catch(_){}}
 document.addEventListener('input',e=>{const el=e.target;if(!el.closest('#d5'))return;
  let changed=false;
  if(el.id==='d5Current'){state.d5current=p(el.value);updateNum(el,state.d5current);changed=true;}
  if(el.dataset.d5Item!==undefined){state.d5items[el.dataset.d5Item]=p(el.value);updateNum(el,state.d5items[el.dataset.d5Item]);el.closest('.d5-item').querySelector('.d5-item-pt strong').textContent='+'+f(p(el.value)*itemDefs.find(x=>x[0]===el.dataset.d5Item)[1])+' Pt';changed=true;}
  if(changed){state.d5message='入力を変更しました。強化候補を更新するには「自動計算」を実行してください。';persist();drawResults();e.stopImmediatePropagation();}
 },true);
 document.addEventListener('change',e=>{const el=e.target;if(el.dataset.d5Select===undefined)return;e.stopImmediatePropagation();const k=el.dataset.d5Select;state.d5priority=el.checked?[...selected().filter(x=>x!==k),k]:selected().filter(x=>x!==k);delete state.d5ends[k];state.d5message='選択内容を変更しました。自動計算を実行してください。';persist();draw();},true);
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.d5ItemAdd!==undefined){
   e.stopImmediatePropagation();
   const name=b.dataset.d5ItemAdd,delta=b.dataset.amount;
   if(!itemDefs.some(x=>x[0]===name))return;
   state.d5items[name]=delta==='reset'?0:p(state.d5items[name])+Number(delta);
   state.d5message='使用予定数を変更しました。強化候補の更新には「自動計算」を実行してください。';
   persist();drawInputs();drawResults();return;
  }
  if(b.id==='d5Optimize'){e.stopImmediatePropagation();optimize();return;}
  if(b.id==='d5GoMaterials'){e.stopImmediatePropagation();showPage('my');switchMy('materials');return;}
  if(b.dataset.d5Move!==undefined){e.stopImmediatePropagation();const i=state.d5priority.indexOf(b.dataset.d5Move),j=i+Number(b.dataset.dir);if(i>=0&&j>=0&&j<state.d5priority.length){[state.d5priority[i],state.d5priority[j]]=[state.d5priority[j],state.d5priority[i]];state.d5message='優先順位を変更しました。再計算してください。';persist();draw();}return;}
  if(b.dataset.d5Adjust!==undefined){e.stopImmediatePropagation();const t=targetMap()[b.dataset.d5Adjust];const prev=state.d5ends[t.key]??t.start;let proposed=Math.max(t.start,Math.min(t.max,prev+Number(b.dataset.add)));if(t.type==='body'&&t.start===0&&proposed===1)proposed=Number(b.dataset.add)>0?2:0;state.d5ends[t.key]=proposed;state.d5message='手動で強化段階を調整しました。資材不足がないか確認してください。';persist();draw();return;}
  if(b.id==='d5Apply'){e.stopImmediatePropagation();const u=usage(state.d5ends),miss=shortageSummary(u.cost);if(miss.length){alert('合成を考慮しても必要素材が不足しています。');return;}
   state.dayPoints.d5={pt:p(state.d5current)+itemPoints()+u.pt,updated:new Date().toISOString(),breakdown:{items:itemPoints(),upgrade:u.pt}};persist();renderTop();draw();alert('5日目の計画を総合試算へ反映しました。');return;}
 },true);
 renderD5Result=function(){draw();};
 drawInputs();draw();
})();
