 'use strict';
// Day 1 reverse calculation. Everything in this file is scoped to Day 1.
(function(){
const POINTS={3:20,4:40,5:80,6:150};
const fmt=x=>Math.round(Number(x)||0).toLocaleString('ja-JP');
const num=x=>Math.max(0,Number(String(x??0).replaceAll(',',''))||0);
const integer=x=>Math.floor(num(x));
const round1=x=>Math.round((x+Number.EPSILON)*10)/10;
const time=m=>{const t=Math.max(0,Math.floor(m));return `${Math.floor(t/1440)}日 ${Math.floor(t%1440/60)}時間 ${t%60}分`;};
const speedEl=document.getElementById('d1speedInput');
const troopHost=document.getElementById('d1troops');
const tierEl=document.getElementById('d1PreTier');
const names=['騎兵','射撃兵','歩兵'];
const capMax=100000000;
if(!Array.isArray(state.d1Troops)||state.d1Troops.length!==3)state.d1Troops=[[6,22000],[6,22000],[6,22000]];
if(!state.d1SpeedInitialized){state.d1speed=round1(num(state.speed));state.d1SpeedInitialized=true;state.d1SpeedEdited=false;persist();}
if(state.d1PlanMode!=='cap'&&state.d1PlanMode!=='budget')state.d1PlanMode='cap';
if(state.d1PreTier===undefined){state.d1PreTier=Math.max(3,integer(state.tier)-1);state.d1PreTierAuto=true;}else if(state.d1PreTierAuto===undefined){state.d1PreTierAuto=integer(state.d1PreTier)===Math.max(3,integer(state.tier)-1);}
function maxTier(){return Math.max(3,Math.min(6,integer(state.tier)||6));}
function ensureTroopLayout(){
 if(troopHost.querySelector('.d1-troop-row'))return;
 troopHost.innerHTML=names.map((name,i)=>`<div class="d1-troop-row"><strong class="d1-troop-name">${name}</strong><label class="d1-tier-field">Tier<select data-troop-tier="${i}" aria-label="${name}の仕込みTier">${[3,4,5,6].map(t=>`<option value="${t}">T${t}</option>`).join('')}</select></label><label class="d1-count-field">兵士数<input type="text" inputmode="numeric" autocomplete="off" data-troop-count="${i}" aria-label="${name}の仕込み人数"></label><div class="d1-count-actions"><button type="button" data-d1-zero-count="${i}" aria-label="${name}の仕込みを0人にする">0</button><button type="button" data-d1-add-count="${i}" data-increment="2000">＋2,000</button><button type="button" data-d1-add-count="${i}" data-increment="10000">＋10,000</button></div></div>`).join('');
}
function refreshTroops(){ensureTroopLayout();troopHost.querySelectorAll('[data-troop-count]').forEach((el,i)=>{if(el!==document.activeElement)el.value=fmt(state.d1Troops[i][1]);});troopHost.querySelectorAll('[data-troop-tier]').forEach((el,i)=>{const t=Math.max(3,Math.min(maxTier(),integer(state.d1Troops[i][0])||maxTier()));el.value=String(t);for(const opt of el.options)opt.disabled=Number(opt.value)>maxTier();});}
function refreshPreTier(){let value=Math.min(maxTier(),Math.max(3,integer(state.d1PreTier)||Math.max(3,maxTier()-1)));state.d1PreTier=value;tierEl.innerHTML=Array.from({length:maxTier()-2},(_,i)=>`<option value="${i+3}" ${value===i+3?'selected':''}>T${i+3}</option>`).join('');}
function calculate(){
 const speed=num(state.d1speed),factor=1+speed/100,remaining=num(state.d1cap),limit=Math.floor(Math.min(capMax,remaining)/250),preTier=Math.min(maxTier(),Math.max(3,integer(state.d1PreTier)||Math.max(3,maxTier()-1)));
 const budgetMode=state.d1PlanMode==='budget';
 const queues=state.d1Troops.map(([tier,count],i)=>{
  const t=Math.max(3,Math.min(maxTier(),integer(tier))),c=integer(count),trainSeconds=20*t*c/factor;
  const minutes=c===0?0:Math.max(0,Math.ceil((trainSeconds-172800)/60-1e-9));
  return {name:names[i],tier:t,count:c,trainSeconds,minutes,finishPt:c*POINTS[t],valid:c===0||trainSeconds>=172800};
 });
 const parked=queues.reduce((a,q)=>a+q.minutes,0),preMinutesPerSoldier=(20*preTier/factor)/60;
 const ownedTraining=integer(state.speedTraining),ownedUniversal=integer(state.speedUniversal),available=ownedTraining+ownedUniversal;
 // In inventory mode, the available resource and the remaining point cap are both hard limits.
 // Preserve all user-specified Day-3 queues before spending on advance training.
 const usableMinutes=Math.min(limit,budgetMode?available:Number.MAX_SAFE_INTEGER);
 let preCount=0,preMinutes=0;
 if(parked<=usableMinutes && preMinutesPerSoldier>0){
  const headroom=usableMinutes-parked;
  if(budgetMode){
   let lo=0,hi=Math.max(0,Math.floor(headroom/preMinutesPerSoldier)+1);
   while(lo<hi){const mid=Math.ceil((lo+hi)/2);const cost=Math.ceil(mid*preMinutesPerSoldier-1e-9);if(cost<=headroom)lo=mid;else hi=mid-1;}
   preCount=lo;preMinutes=Math.ceil(preCount*preMinutesPerSoldier-1e-9);
  }else{
   preCount=headroom>0?Math.ceil(headroom/preMinutesPerSoldier-1e-10):0;
   preMinutes=Math.ceil(preCount*preMinutesPerSoldier-1e-9);
  }
 }
 // The cap-priority mode can use a few more natural minutes on the final queue to
 // offset a whole-soldier rounded training session; never change the queue's Tier/count.
 let extraNatural=budgetMode?0:Math.max(0,parked+preMinutes-limit);
 if(!budgetMode){
  while(extraNatural>parked && preCount>0){preCount--;preMinutes=Math.ceil(preCount*preMinutesPerSoldier-1e-9);extraNatural=Math.max(0,parked+preMinutes-limit);}
 }
 const queueMinutes=parked-Math.min(extraNatural,parked),total=preMinutes+queueMinutes,rawPt=total*250;
 const earned=Math.min(remaining,capMax,rawPt),trainingUsed=Math.min(ownedTraining,total),universalUsed=Math.min(ownedUniversal,Math.max(0,total-trainingUsed)),shortfall=Math.max(0,total-available);
 const issues=[],advisories=[];
 if(remaining>capMax)issues.push('スピードアップ残り枠は100,000,000 Pt以下で入力してください。');
 queues.forEach(q=>{if(!q.valid)issues.push(`${q.name}：残り2日の仕込みが成立しません。Tier・兵士数を調整してください。`);});
 if(parked>limit)issues.push('指定した仕込みキューを残り2日にするだけで、スピードアップのポイント枠を超えます。仕込みのTier・兵士数を調整してください。');
 if(budgetMode && parked>available){issues.push(`3日目用の仕込みだけで${time(parked)}必要ですが、保有量は${time(available)}です。不足：${time(parked-available)}。設定した仕込みは変更していません。`);}
 if(rawPt>remaining || rawPt>capMax)issues.push('短縮ポイントが残り獲得可能枠を超えています。');
 if(shortfall && !(budgetMode&&parked>available))issues.push(`保有スピードアップが${time(shortfall)}不足しています。`);
 if(preTier===maxTier()&&maxTier()>3)advisories.push('事前訓練Tierが最大Tierと同じです。通常は一段低いTierを推奨します。');
 if(budgetMode && parked<=available && total<available && total<limit)advisories.push('端数の関係で使用しきれないスピードアップが残る場合があります。');
 const queueBreakdown=queues.map(q=>({...q,extraNatural:0,shortUsed:q.minutes}));
 let rest=extraNatural;for(let i=queueBreakdown.length-1;i>=0&&rest>0;i--){let d=Math.min(rest,queueBreakdown[i].minutes);queueBreakdown[i].extraNatural=d;queueBreakdown[i].shortUsed-=d;rest-=d;}
 return {budgetMode,speed,queues,queueBreakdown,preTier,preCount,preMinutes,prePt:preMinutes*250,queueMinutes,parked,queuePt:queueMinutes*250,total,rawPt,earned,remaining,extraNatural,available,trainingUsed,universalUsed,shortfall,issues,advisories,feasible:issues.length===0,prepPt:queues.reduce((a,q)=>a+q.finishPt,0),current:num(state.d1current),totalTroops:queues.reduce((a,q)=>a+q.count,0),fullQueueMinutes:parked+queues.filter(q=>q.count>0).length*2880};
}
let last;
function draw(){
 if(!state.d1SpeedEdited)state.d1speed=round1(num(state.speed));
 refreshPreTier();refreshTroops();
 if(speedEl!==document.activeElement)speedEl.value=String(round1(num(state.d1speed)));
 const x=last=calculate(),host=document.getElementById('d1overview2');if(!host)return;
 document.querySelectorAll('[data-d1-plan-mode]').forEach(b=>{b.classList.toggle('sel',b.dataset.d1PlanMode===state.d1PlanMode);b.setAttribute('aria-pressed',String(b.dataset.d1PlanMode===state.d1PlanMode));});
 document.getElementById('d1ModeHint').textContent=x.budgetMode?'登録済みのスピードアップの範囲で、仕込みキューを優先して事前訓練人数を調整します。':'獲得可能Ptの枠を使い切る人数を逆算します。保有量を超える場合は不足時間を表示します。';
 document.getElementById('d1BudgetPreview').innerHTML=`<span>訓練専用＋汎用の保有量</span><strong>${time(x.available)}</strong><small>仕込み3キューの基本短縮：${time(x.parked)}</small>`;

 const queueList=x.queues.map(q=>`${q.name}：T${q.tier} × ${fmt(q.count)}人`).join('／');
 const extraLabel=x.extraNatural?`<div class="d1-tip">${x.extraNatural}分を余分に残して、スピードアップ枠の超過を防ぎます。${x.queueBreakdown.filter(q=>q.extraNatural).map(q=>`${q.name}は残り2日${q.extraNatural}分`).join('、')}に調整してください。</div>`:'';
 const row=(a,b)=>`<div class="line"><span>${a}</span><strong>${b}</strong></div>`;
 host.innerHTML=`<section class="d1-step-section"><h3>やること</h3>
 <div class="d1-step"><span class="d1-step-mark">1</span><div class="d1-step-content"><strong>STEP 1｜事前訓練</strong>
 <div class="d1-step-main">T${x.preTier} を <span>${fmt(x.preCount)}人</span> 訓練</div>
 <p>スピードアップを使用して、訓練をすべて完了させます。</p></div></div>
 <div class="d1-step"><span class="d1-step-mark">2</span><div class="d1-step-content"><strong>STEP 2｜3日目用の仕込み</strong>
 <div class="d1-step-main">仕込み訓練を開始</div>
 <div class="d1-step-queues">${x.queues.filter(q=>q.count>0).map(q=>`<div><b>${q.name}</b><span>T${q.tier} × ${fmt(q.count)}人</span></div>`).join('')||'<div>仕込み対象なし（0人）</div>'}</div>
 ${x.totalTroops>0?'<div class="d1-step-remain">各キューを<strong>残り2日程度</strong>に調整</div>':'<div class="d1-step-remain">仕込みは行いません</div>'}
 <p>${x.totalTroops>0?'短縮後は3日目に自然完了させます。':'事前訓練だけでポイントを獲得します。'}</p>
 ${extraLabel}<small>※3日目までの自然経過分はスピードアップで短縮しません。</small></div></div></section>
 <section class="d1-approval" aria-label="計画の反映"><h3>計画を総合試算へ反映</h3><div id="d1CalculationWarnings" aria-live="polite"></div><div class="d1-extra">${row('訓練専用スピードアップ使用予定',time(x.trainingUsed))}${row('汎用スピードアップ使用予定',time(x.universalUsed))}</div><button type="button" id="d1ReflectFinal" class="primary wide">この計画を総合試算へ反映</button></section>`+
 `<section class="d1-result-section"><h3>シミュレーション詳細</h3>`+
 row(`STEP 1で行うT${x.preTier}訓練`,`${fmt(x.preCount)}人`)+row('STEP 1で要する訓練時間',time(x.preMinutes))+row('STEP 2で行う仕込み訓練',`${fmt(x.totalTroops)}人`)+row('STEP 2で要する訓練時間',time(x.fullQueueMinutes))+`<div class="d1-highlight">${row('1日目に利用するスピードアップ合計',time(x.total))}</div>`+
 `<details class="d1-details"><summary>▶ 内訳をみる</summary>`+row('STEP 1：事前訓練',`＋${time(x.preMinutes)}`)+row('STEP 2：仕込み訓練',`＋${time(x.fullQueueMinutes)}`)+row('STEP 2：3日目までの自然経過',`－${time(8640+x.extraNatural)}`)+`<small>※3キュー合計で6日分を自然経過させます。上限調整が必要なときは分単位で追加して残します。</small></details>`+
 `<details class="d1-details"><summary>▶ 仕込み3キューの短縮内訳</summary>${x.queueBreakdown.map(q=>row(`${q.name} T${q.tier} × ${fmt(q.count)}人`,`${time(q.shortUsed)}短縮・残り2日${q.extraNatural?` ${q.extraNatural}分`:''}`)).join('')}</details></section>`+
 `<section class="d1-result-section"><h3>ポイント数</h3>`+row('現在の獲得Pt',`${fmt(x.current)} Pt`)+row('スピードアップ残り枠を最大限利用',`${fmt(x.earned)} Pt`)+`<details class="d1-details"><summary>▶ ポイント内訳をみる</summary>`+row('STEP 1で獲得できるポイント',`${fmt(x.prePt)} Pt`)+row('STEP 2で獲得できるポイント',`${fmt(x.queuePt)} Pt`)+row('STEP 1＋2 合計（枠適用前）',`${fmt(x.rawPt)} Pt`)+`</details><div class="d1-highlight">${row('1日目TOTALポイント',`${fmt(x.current+x.earned)} Pt`)}</div></section>`+
 `<div class="d1-extra">${row('3日目獲得予定のポイント',`${fmt(x.prepPt)} Pt`)}</div>`;
 document.getElementById('d1CalculationWarnings').innerHTML=x.issues.map(issue=>`<div class="validation">${issue}</div>`).join('')+x.advisories.map(issue=>`<div class="d1-advice">${issue}</div>`).join('')+(x.feasible?`<div class="d1-ok">保有資材で実行可能な計画です。使用予定：${time(x.total)}／保有：${time(x.available)}</div>`:'<div class="d1-advice">不足を解消するまで総合試算には反映できません。</div>');
 const ref=document.getElementById('d1ReflectFinal');if(ref)ref.disabled=!x.feasible;
}
function redraw(){queueMicrotask(draw);}
window.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.d1PlanMode!==undefined){e.preventDefault();e.stopImmediatePropagation();state.d1PlanMode=b.dataset.d1PlanMode;persist();draw();return;}
 if(b.dataset.d1SpeedAdd!==undefined){e.preventDefault();e.stopImmediatePropagation();state.d1speed=round1(Math.max(0,num(speedEl.value)+Number(b.dataset.d1SpeedAdd)));state.d1SpeedEdited=true;speedEl.value=String(state.d1speed);persist();draw();return;}
 if(b.id==='d1SpeedReset'){e.preventDefault();e.stopImmediatePropagation();state.d1speed=round1(num(state.speed));state.d1SpeedEdited=false;speedEl.value=String(state.d1speed);persist();draw();return;}
 if(b.dataset.d1ZeroCount!==undefined){e.preventDefault();e.stopImmediatePropagation();const i=Number(b.dataset.d1ZeroCount);state.d1Troops[i][1]=0;persist();draw();return;}
 if(b.dataset.d1AddCount!==undefined){e.preventDefault();e.stopImmediatePropagation();const i=Number(b.dataset.d1AddCount);state.d1Troops[i][1]=integer(state.d1Troops[i][1])+Number(b.dataset.increment);persist();draw();return;}
 if(b.id==='d1ReflectFinal'){e.preventDefault();e.stopImmediatePropagation();const x=calculate();if(!x.feasible)return;state.dayPoints.d1={pt:x.current+x.earned,prep:x.prepPt,usedMinutes:x.total,queueMinutes:x.queueMinutes,preMinutes:x.preMinutes,preCount:x.preCount,preTier:x.preTier,updated:new Date().toISOString()};persist();renderTop();draw();alert('1日目の計画を総合試算へ反映しました。');}
},true);
document.addEventListener('input',e=>{
 const el=e.target;if(el.dataset.troopCount===undefined)return;
 e.stopImmediatePropagation();const i=Number(el.dataset.troopCount);state.d1Troops[i][1]=integer(el.value);persist();draw();
},true);
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.troopCount!==undefined){e.stopImmediatePropagation();el.value=fmt(state.d1Troops[Number(el.dataset.troopCount)][1]);draw();return;}
 if(el.dataset.troopTier!==undefined){e.stopImmediatePropagation();state.d1Troops[Number(el.dataset.troopTier)][0]=Number(el.value);persist();draw();return;}
 if(el.dataset.state==='tier'){queueMicrotask(()=>{if(state.d1PreTierAuto){state.d1PreTier=Math.max(3,maxTier()-1);persist();}refreshPreTier();draw();});}else if(el.dataset.state==='speed'||el.dataset.state==='d1cap'||el.dataset.state==='d1current')redraw();
},true);
speedEl.addEventListener('input',()=>{const v=Number(speedEl.value);if(speedEl.value!==''&&Number.isFinite(v)&&v>=0){state.d1speed=round1(v);state.d1SpeedEdited=true;persist();draw();}});
document.addEventListener('tc-cap-updated',()=>draw());
tierEl.addEventListener('change',e=>{state.d1PreTier=Number(e.target.value);state.d1PreTierAuto=false;persist();draw();});
v2day1calc=function(){const x=calculate();return {queues:x.queues,prep:x.prepPt,usedMinutes:x.total,fromTraining:x.earned,need:x.shortfall};};
v2Day1render=function(){draw();};
refreshPreTier();draw();
})();
