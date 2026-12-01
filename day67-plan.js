'use strict';
/* 6–7日目専用。ほかの日程や既存保存キーを変更しない。 */
(function(){
const $=id=>document.getElementById(id);
const int=v=>Math.max(0,Math.floor(Number(String(v??0).replaceAll(',',''))||0));
const format=v=>Math.max(0,Math.round(Number(v)||0)).toLocaleString('ja-JP');
const time=v=>{const m=Math.max(0,Math.ceil(Number(v)||0));return `${format(Math.floor(m/1440))}日 ${Math.floor(m%1440/60)}時間 ${m%60}分`;};
const tiers=[3,4,5,6],ptPerMinute=200,ptPerZombie=6000;
const itemDefs=[['マジックチケット','d67magic',12700,'assets/d5_magic_ticket.png','枚'],['武器庫カード','d67cards',12000,'assets/d5_armory_card.png','枚'],['矢','d67arrows',15000,'','個']];
const maxTier=()=>Math.min(6,Math.max(3,int(state.tier)||6));
const rawSpeed=()=>Math.max(0,int(state.speedTraining)+int(state.speedUniversal)-int(state.dayPoints?.d1?.usedMinutes)-int(state.dayPoints?.d3?.usedMinutes));
const speedAvailable=()=>Math.max(0,rawSpeed());
const speedFactor=()=>1+Math.max(0,Number(state.d67speed??state.speed)||0)/100;
const speedRound=v=>Math.round(Math.max(0,Number(v)||0)*10)/10;
// Use day-3's existing approximation (20 seconds per tier unit at 0% speed).
const trainingSeconds=(plan)=>20*(plan.type==='up'?plan.to-plan.from:plan.to)/speedFactor();
const rates=()=>itemDefs.map(([name,key,unit,img,u])=>({name,key,unit,img,u,count:int(state[key])}));
const newRow=()=>({id:++state.d67NextRowId,type:'new',from:Math.max(3,maxTier()-1),to:maxTier(),count:0});
if(!Array.isArray(state.d67PlansNew))state.d67PlansNew=[];
state.d67NextRowId=Math.max(int(state.d67NextRowId),...state.d67PlansNew.map(x=>int(x.id)),0);
if(!state.d67PlansNew.length)state.d67PlansNew=[newRow()];
if(state.d67remaining===undefined)state.d67remaining=100000000;
if(state.d67target===undefined)state.d67target=100000000;
if(state.d67current===undefined)state.d67current=0;
if(!state.d67SpeedInitialized){state.d67speed=speedRound(state.speed);state.d67SpeedEdited=false;state.d67SpeedInitialized=true;}
function syncSpeed(){if(!state.d67SpeedEdited)state.d67speed=speedRound(state.speed);if($('d67SpeedInput')&&$('d67SpeedInput')!==document.activeElement)$('d67SpeedInput').value=String(speedRound(state.d67speed));}
const baseOwned=()=>{
 const stock=Object.fromEntries(tiers.map(t=>[t,int(state.soldiers?.[t-3])]));
 if(state.dayPoints?.d1){
  const d1=state.dayPoints.d1,pre=int(d1.preTier),count=int(d1.preCount);
  if(stock[pre]!==undefined)stock[pre]+=count;
  // The parked queues naturally complete on day 3. They are not immediately completed on day 1.
  if(state.d1Troops?.length)for(const [t,c] of state.d1Troops)if(stock[t]!==undefined)stock[t]+=int(c);
 }
 if(state.dayPoints?.d3){
  // The day-3 calculator remains the source for predicted upgrades and new training.
  // Snapshot details are not stored by its current reflection format; report this limitation.
  const c=typeof v2CalcDay3==='function'?v2CalcDay3():null;
  for(const detail of c?.detail||[]){
   const m=detail.match(/T([3-6])→T([3-6])：([\d,]+)人/);
   if(m){const from=Number(m[1]),to=Number(m[2]),count=int(m[3]);stock[from]=Math.max(0,(stock[from]||0)-count);stock[to]=(stock[to]||0)+count;}
  }
  if(c?.trainCount){const to=Math.max(3,Math.min(maxTier(),int(state.d3TrainTier)||maxTier()));stock[to]+=int(c.trainCount);}
 }
 return stock;
};
const itemsPoints=()=>rates().reduce((s,x)=>s+x.count*x.unit,0);
function normalize(row){row.type=row.type==='up'?'up':'new';row.to=Math.max(3,Math.min(maxTier(),int(row.to)||maxTier()));row.from=Math.max(3,Math.min(maxTier()-1,int(row.from)||3));if(row.type==='up'&&row.from>=row.to)row.from=Math.max(3,row.to-1);row.count=int(row.count);return row;}
function calculate(){
 const rows=state.d67PlansNew.map(x=>normalize({...x}));
 const available=speedAvailable(),stock=baseOwned(),speedCap=Math.min(100000000,int(state.d67remaining));
 let consumedSec=0;const outcomes=[],issues=[];
 for(const [i,r] of rows.entries()){
  const beforeSec=consumedSec;const secPer=trainingSeconds(r);
  // Current soldier counts can be stale after day 3. Show an upper bound from
  // remaining speedups and the 100M-point speedup cap, not stored troop counts.
  const effectiveBudgetMinutes=Math.min(available,Math.floor(speedCap/ptPerMinute));
  const maxBySpeed=Math.max(0,Math.floor((effectiveBudgetMinutes*60-beforeSec+1e-7)/secPer));
  const maxByTroops=Infinity; // Troop inventory is advisory only for days 6–7.
  const maxAllowed=maxBySpeed;
  const exceeds=r.count>maxAllowed;
  const validTier=r.type!=='up'||r.from<r.to;
  if(exceeds)issues.push(`計画${i+1}：利用可能なスピードアップ時間または残りPt枠を超えています。`);
  if(!validTier)issues.push(`計画${i+1}：元Tierより上のTierを選んでください。`);
  const plannedSec=r.count*secPer;
  consumedSec+=plannedSec;
  if(r.type==='up'){
   stock[r.from]=Math.max(0,(stock[r.from]||0)-r.count);
   stock[r.to]=(stock[r.to]||0)+r.count;
  }else{stock[r.to]=(stock[r.to]||0)+r.count;}
  outcomes.push({...r,secPer,minutes:Math.ceil(plannedSec/60-1e-9),maxAllowed,maxBySpeed,maxByTroops,exceeds});
 }
 // All rows are aggregated before rounding to avoid wasting fractional minutes per row.
 const neededMinutes=Math.ceil(consumedSec/60-1e-9);
 const withinBudget=neededMinutes<=available;
 const capTime=Math.floor(speedCap/ptPerMinute);
 const usedMinutes=Math.min(neededMinutes,available,capTime);
 const speedPts=usedMinutes*ptPerMinute;
 const excludedMinutes=Math.max(0,neededMinutes-usedMinutes);
 const items=itemsPoints(),current=int(state.d67current),total=current+items+speedPts;
 const target=int(state.d67target),shortage=Math.max(0,target-total);
 const usedTrain=Math.min(Math.max(0,int(state.speedTraining)-Math.min(int(state.speedTraining),int(state.dayPoints?.d1?.usedMinutes)+int(state.dayPoints?.d3?.usedMinutes))),usedMinutes);
 const usedUniversal=usedMinutes-usedTrain;
 const capExceeded=neededMinutes>capTime;
 return {rows,outcomes,available,stock,neededMinutes,usedMinutes,usedTrain,usedUniversal,capTime,speedCap,speedPts,excludedMinutes,capExceeded,withinBudget,items,current,total,target,shortage,issues,valid:issues.length===0&&withinBudget&&!capExceeded};
}
function inputHTML(id,label,value){return `<label class="d67-field">${label}<input class="d67-num" id="${id}" inputmode="numeric" value="${format(value)}"></label>`;}
function renderBase(){
 syncSpeed();
 for(const [id,key] of [['d67CurrentNew','d67current'],['d67CapNew','d67remaining'],['d67TargetNew','d67target']])if($(id)!==document.activeElement)$(id).value=format(int(state[key]));
 $('d67ItemsNew').innerHTML=rates().map(x=>`<div class="d67-item">${x.img?`<img src="${x.img}" alt="">`:`<span class="d67-arrow-icon" aria-hidden="true">🏹</span>`}<div class="d67-item-desc"><b>${x.name}</b><small>${format(x.unit)} Pt／${x.u}</small></div><div class="d67-item-input"><input inputmode="numeric" class="d67-num" data-d67-item="${x.key}" value="${format(x.count)}"></div><div class="d67-item-buttons">${[5,10,50,100,0].map(step=>`<button type="button" data-d67-add="${step}" data-d67-for="${x.key}">${step?'+'+step:'0'}</button>`).join('')}</div><div class="d67-item-pts"><small>追加Pt</small><b>+${format(x.count*x.unit)} Pt</b></div></div>`).join('');
 renderPlans();
}
function renderPlans(){
 const max=maxTier();
 $('d67PlansNew').innerHTML=state.d67PlansNew.map((raw,i)=>{const r=normalize({...raw}),up=r.type==='up',fromList=tiers.filter(t=>t<r.to),toList=tiers.filter(t=>t<=max&&(!up||t>r.from));
  return `<article class="d67-plan"><div class="d67-plan-head"><b>計画 ${i+1}</b><button type="button" data-d67-delete="${r.id}" ${state.d67PlansNew.length===1?'disabled':''} aria-label="計画を削除">削除</button></div><div class="d67-plan-switch"><button type="button" data-d67-type="new" data-d67-id="${r.id}" class="${!up?'active':''}">新規訓練</button><button type="button" data-d67-type="up" data-d67-id="${r.id}" ${max===3?'disabled title="T3のみ解放中はアップグレードできません"':''} class="${up?'active':''}">アップグレード</button></div><div class="d67-plan-fields ${up?'up':''}">${up?`<label>元のTier<select data-d67-field="from" data-d67-id="${r.id}">${fromList.map(t=>`<option value="${t}" ${r.from===t?'selected':''}>T${t}</option>`).join('')}</select></label>`:''}<label>${up?'強化先Tier':'訓練Tier'}<select data-d67-field="to" data-d67-id="${r.id}">${toList.map(t=>`<option value="${t}" ${r.to===t?'selected':''}>T${t}</option>`).join('')}</select></label><label>兵士数<input class="d67-num" data-d67-field="count" data-d67-id="${r.id}" inputmode="numeric" value="${format(r.count)}"></label></div><div class="d67-max" id="d67Max${r.id}"></div></article>`;
 }).join('');
 renderMaximums();
}
function renderMaximums(){const x=calculate();for(const row of x.outcomes){const el=$('d67Max'+row.id);if(!el)continue;el.innerHTML=`この行の最大人数（スピードアップ基準）：<b>${format(row.maxAllowed)}人</b> ／ 必要短縮時間 ${time(row.minutes)}${row.exceeds?' <strong class="d67-err">（スピードアップ上限超過）</strong>':''}${row.type==='up'?'<div class="d67-troop-note">※元Tierの兵士数は制限に含めていません。ゲーム内で確認してください。</div>':''}`;}
 $('d67AvailabilityNew').innerHTML=`訓練速度：${speedRound(state.d67speed)}%（6～7日目の一時設定） ／ 訓練専用＋汎用の利用可能時間：<b>${time(x.available)}</b><br>スピードアップPt枠で利用できる時間：<b>${time(x.capTime)}</b>`;
}
function rowHtml(label,val){return `<div class="d67-result-row"><span>${label}</span><strong>${val}</strong></div>`;}
function renderResults(){const x=calculate();
 const zombies=Math.ceil(x.shortage/ptPerZombie);
 const details=x.outcomes.map((r,i)=>rowHtml(`計画${i+1}｜${r.type==='up'?`T${r.from}→T${r.to}`:`T${r.to} 新規訓練`} × ${format(r.count)}人`,time(r.minutes))).join('');
 const itemsList=rates().map(r=>rowHtml(r.name,`+${format(r.count*r.unit)} Pt`)).join('');
 $('d67OutputNew').innerHTML=`
 <section class="d67-summary-top">
  <div class="d67-result-total"><small>6～7日目 TOTAL獲得予定Pt</small><strong>${format(x.total)} Pt</strong></div>
  <div class="d67-zombie-top"><small>目標ポイント到達のために必要なゾンビ狩りの数</small><strong>${format(zombies)} 体</strong></div>
 </section>
 <h2 class="d67-detail-title">◆ シミュレーション詳細</h2>
 <section class="d67-detail-section"><h3>◆ 使用アイテムによる獲得ポイント</h3>
 ${itemsList}${rowHtml('アイテム合計',`<span class="d67-highlight">+${format(x.items)} Pt</span>`)}</section>
 <section class="d67-detail-section"><h3>◆ 訓練による獲得ポイント</h3>
 ${details||'<p class="muted">訓練計画はありません。</p>'}
 ${rowHtml('訓練専用スピードアップ使用予定',time(x.usedTrain))}
 ${rowHtml('汎用スピードアップ使用予定',time(x.usedUniversal))}
 ${rowHtml('スピードアップによる獲得Pt',`<span class="d67-highlight">+${format(x.speedPts)} Pt</span>`)}
 <div class="d67-note">スピードアップ使用：200 Pt／分、獲得可能な残り枠に従って計算。訓練完了自体の別途加点は未確認のため含めません。</div>
 <div class="d67-note">※アップグレード元の兵士数は自動上限判定に使っていません。ゲーム内の保有兵士数を確認してください。</div>
 </section>
 <section class="d67-detail-section"><h3>◆ 目標ポイントとの差・ゾンビ狩り目安</h3>
 ${rowHtml('目標Ptまであと',`<span class="d67-highlight">${format(x.shortage)} Pt</span>`)}
 <details class="d67-breakdown"><summary>▶ 内訳をみる</summary>
 ${rowHtml('目標ポイント',format(x.target)+' Pt')}
 ${rowHtml('－ 現在の獲得ポイント','－ '+format(x.current)+' Pt')}
 ${rowHtml('－ アイテム使用による獲得ポイント','－ '+format(x.items)+' Pt')}
 ${rowHtml('－ スピードアップによる獲得ポイント','－ '+format(x.speedPts)+' Pt')}
 ${rowHtml('＝ 目標Ptまでの不足',`<span class="d67-highlight">${format(x.shortage)} Pt</span>`)}
 </details>
 <div class="d67-zombie-calc"><strong>ゾンビ狩り目安</strong><div>${format(x.shortage)} Pt ÷ 平均 ${format(ptPerZombie)} Pt／体 ≒ <b>${format(zombies)} 体</b></div><small>1体平均6,000Ptの仮計算です。ゲーム内の実際の獲得Ptで変わります。端数は切り上げます。</small></div>
 </section>
 ${x.issues.length||x.capExceeded?`<div class="d67-alert">${[...x.issues,...(x.capExceeded?['スピードアップPt枠を超える訓練計画です。']:[])].map(s=>`<div>${s}</div>`).join('')}</div>`:''}`;
 $('d67ReflectNew').disabled=!x.valid;
}
function render(){renderBase();renderResults();}
function editNumber(el,key){const digits=el.value.replace(/[^0-9]/g,'');state[key]=int(digits);el.value=format(state[key]);persist();renderMaximums();}
for(const [id,key] of [['d67CurrentNew','d67current'],['d67TargetNew','d67target']])$(id).addEventListener('input',e=>{editNumber(e.target,key);});
$('d67CapNew').addEventListener('input',()=>{renderMaximums();renderResults();});
$('d67ItemsNew').addEventListener('input',e=>{const key=e.target.dataset.d67Item;if(!key)return;editNumber(e.target,key);const r=rates().find(x=>x.key===key);e.target.closest('.d67-item').querySelector('.d67-item-pts b').textContent='+'+format(r.count*r.unit)+' Pt';});
$('d67ItemsNew').addEventListener('click',e=>{const b=e.target.closest('[data-d67-add]');if(!b)return;const key=b.dataset.d67For,n=int(b.dataset.d67Add);state[key]=n?int(state[key])+n:0;persist();renderBase();});
$('d67SpeedInput').addEventListener('input',e=>{if(e.target.value==='')return;const value=Number(e.target.value);if(!Number.isFinite(value)||value<0)return;state.d67speed=speedRound(value);state.d67SpeedEdited=true;persist();renderMaximums();renderResults();});
$('d67SpeedReset').addEventListener('click',()=>{state.d67speed=speedRound(state.speed);state.d67SpeedEdited=false;persist();syncSpeed();renderMaximums();renderResults();});
document.querySelectorAll('#d67 [data-d67-speed-add]').forEach(b=>b.addEventListener('click',()=>{state.d67speed=speedRound(speedRound(state.d67speed)+Number(b.dataset.d67SpeedAdd));state.d67SpeedEdited=true;persist();$('d67SpeedInput').value=String(state.d67speed);renderMaximums();renderResults();}));
$('d67Add').addEventListener('click',()=>{state.d67PlansNew.push(newRow());persist();renderPlans();});
$('d67PlansNew').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=int(b.dataset.d67Id||b.dataset.d67Delete);if(b.dataset.d67Delete){if(state.d67PlansNew.length>1)state.d67PlansNew=state.d67PlansNew.filter(r=>r.id!==id);}else if(b.dataset.d67Type){const r=state.d67PlansNew.find(r=>r.id===id);if(r&&!(b.dataset.d67Type==='up'&&maxTier()===3)){r.type=b.dataset.d67Type;r.to=Math.max(3,maxTier());r.from=Math.max(3,r.to-1);}}persist();renderPlans();});
$('d67PlansNew').addEventListener('input',e=>{const el=e.target,key=el.dataset.d67Field,id=int(el.dataset.d67Id);if(key!=='count')return;const r=state.d67PlansNew.find(x=>x.id===id);if(!r)return;r.count=int(el.value);el.value=format(r.count);persist();renderMaximums();});
$('d67PlansNew').addEventListener('change',e=>{const el=e.target,key=el.dataset.d67Field,id=int(el.dataset.d67Id);if(!key)return;const r=state.d67PlansNew.find(x=>x.id===id);if(!r)return;r[key]=int(el.value);if(r.type==='up'&&r.to<=r.from)r.to=Math.min(maxTier(),r.from+1);persist();renderPlans();});
$('d67CalculateNew').addEventListener('click',()=>{renderResults();$('d67OutputNew').scrollIntoView({behavior:'smooth',block:'start'});});
$('d67ReflectNew').addEventListener('click',()=>{const x=calculate();if(!x.valid){renderResults();return;}state.dayPoints.d67={pt:Math.max(x.total,x.target),usedMinutes:x.usedMinutes,updated:new Date().toISOString(),breakdown:{current:x.current,items:x.items,speedPt:x.speedPts,zombiePlannedPt:x.shortage,zombieEstimate:Math.ceil(x.shortage/ptPerZombie),train:x.outcomes.map(r=>({type:r.type,from:r.from,to:r.to,count:r.count}))}};persist();renderTop();alert('6～7日目の計画を総合試算へ反映しました。');});
// The legacy calculator still renders into hidden compatibility nodes. This page uses its own result UI.
const showPageOriginal=showPage;showPage=function(page){showPageOriginal(page);if(page==='d67')render();};
// Unrelated changes to shared inventory/previous days should refresh visible max amounts.
const renderAllOriginal=renderAll;renderAll=function(){renderAllOriginal();if($('d67AvailabilityNew'))renderMaximums();};
render();
})();
