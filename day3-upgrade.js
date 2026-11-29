'use strict';
// Day 3 self-contained UI & calculation integration. Existing saved state keys remain intact.
(function(){
const p={3:20,4:40,5:80,6:150};
const integer=x=>Math.max(0,Math.floor(Number(String(x??0).replaceAll(',',''))||0));
const f=x=>Math.round(Number(x)||0).toLocaleString('ja-JP');
const time=m=>{let n=integer(m);return `${Math.floor(n/1440)}日 ${Math.floor(n%1440/60)}時間 ${n%60}分`;};
const $3=id=>document.getElementById(id);
const maxTier=()=>Math.min(6,Math.max(3,integer(state.tier)||6));
const maxReserve=()=>state.d3reserve?Math.ceil(Math.min(100000000,integer(state.d67remaining))/200):0;
const totalOwned=()=>integer(state.speedTraining)+integer(state.speedUniversal);
const spentDay1=()=>integer(state.dayPoints?.d1?.usedMinutes);
const available=()=>Math.max(0,totalOwned()-spentDay1());
const allocatable=()=>Math.max(0,available()-maxReserve());
if(state.d3mode!=='target'&&state.d3mode!=='max')state.d3mode='max';
if(state.d3reserve===undefined)state.d3reserve=true;
if(state.d3TrainTier===undefined)state.d3TrainTier=maxTier();
if(state.d3TimeMode!=='dhm'&&state.d3TimeMode!=='min')state.d3TimeMode='min';
if(state.d3TrainCountOverride===undefined)state.d3TrainCountOverride=null;
if(!state.d3CandidateOverrides || typeof state.d3CandidateOverrides!=='object' || Array.isArray(state.d3CandidateOverrides))state.d3CandidateOverrides={};
// Day 3 speed is local to this calculator; never write back to My Data.
const speedRound=v=>Math.round(Math.max(0,Number(v)||0)*10)/10;
if(!state.d3SpeedInitialized){state.d3speed=speedRound(state.speed);state.d3SpeedEdited=false;state.d3SpeedInitialized=true;}
function syncSpeed(){if(!state.d3SpeedEdited)state.d3speed=speedRound(state.speed);const input=$3('d3SpeedInput');if(input&&input!==document.activeElement)input.value=String(speedRound(state.d3speed));}

// Existing data may have a stale zero maximum from the old unfinished page.
if(!state.d3MaxUserEdited){state.d3max=allocatable();}
function upgradeCandidates(){const counts={};for(let t=3;t<maxTier();t++)counts[t]=integer(state.soldiers?.[t-3]);
 const one=state.dayPoints?.d1;
 const preTier=integer(one?.preTier),preCount=integer(one?.preCount);
 if(preTier>=3&&preTier<maxTier()&&preCount>0)counts[preTier]=(counts[preTier]||0)+preCount;
 for(let t=3;t<maxTier();t++)if(Object.prototype.hasOwnProperty.call(state.d3CandidateOverrides,String(t)))counts[t]=integer(state.d3CandidateOverrides[t]);
 return counts;}
// Spending is rounded to whole speedup minutes, and results never use more than the budget.
function countWithin(maxCount,secPerSoldier,minutes){let lo=0,hi=Math.max(0,integer(maxCount));while(lo<hi){const mid=Math.floor((lo+hi+1)/2);if(Math.ceil(mid*secPerSoldier/60-1e-9)<=minutes)lo=mid;else hi=mid-1;}return lo;}
function calculate(){
 const goalMode=state.d3mode==='target',tier=maxTier(),speed=Number(state.d3SpeedEdited?state.d3speed:state.speed)||0, factor=1+Math.max(0,speed)/100;
 const effectiveNewTier=Math.max(3,Math.min(tier,integer(state.d3TrainTier)||tier));
 const owned=available(),reserved=maxReserve(),automatic=Math.max(0,owned-reserved);
 const cap=Math.min(automatic,integer(state.d3max));
 const current=integer(state.d3current);
 const day1=state.dayPoints?.d1;
 const pendingPrep=day1&&!state.d3finished?integer(day1.prep):0;
 const preSource=day1?`T${integer(day1.preTier)} × ${f(integer(day1.preCount))}人`:null;
 const need=goalMode?Math.max(0,integer(state.d3target)-current-pendingPrep):Infinity;
 const counts=upgradeCandidates();
 const tasks=Object.keys(counts).map(t=>{const from=Number(t),sec=20*(tier-from)/factor,pt=p[tier]-p[from];return {from,to:tier,available:counts[t],perSecond:sec,pt,eff:pt/sec};}).sort((a,b)=>b.eff-a.eff);
 let left=cap,pts=0,usedUpgrade=0;
 for(const row of tasks){const byGoal=Number.isFinite(need)?Math.ceil(Math.max(0,need-pts)/row.pt):row.available;
  const maxN=Math.min(row.available,byGoal);
  const cnt=countWithin(maxN,row.perSecond,left);
  row.count=cnt;row.used=cnt?Math.ceil(cnt*row.perSecond/60-1e-9):0;row.gained=cnt*row.pt;
  left-=row.used;pts+=row.gained;usedUpgrade+=row.used;
 }
 const newSec=20*effectiveNewTier/factor;
 const wanted=Number.isFinite(need)?Math.ceil(Math.max(0,need-pts)/p[effectiveNewTier]):Math.floor(left*60/newSec)+1;
 const trainMax=countWithin(wanted,newSec,left);
 const trainCount=state.d3TrainCountOverride===null?trainMax:Math.min(trainMax,integer(state.d3TrainCountOverride));
 const trainUsed=trainCount?Math.ceil(trainCount*newSec/60-1e-9):0;
 const trainPts=trainCount*p[effectiveNewTier];
 const used=usedUpgrade+trainUsed;
 const points=current+pendingPrep+pts+trainPts;
 const trainOwned=Math.max(0,integer(state.speedTraining)-Math.min(integer(state.speedTraining),spentDay1()));
 const usedTraining=Math.min(trainOwned,used),usedUniversal=used-usedTraining;
 return {tier,effectiveNewTier,goalMode,current,pendingPrep,preSource,day1,counts,tasks,trainCount,trainMax,trainPts,trainUsed,pts,usedUpgrade,used,points,owned,reserved,automatic,cap,usedTraining,usedUniversal,goal:integer(state.d3target),shortfall:goalMode?Math.max(0,integer(state.d3target)-points):0,finished:!!state.d3finished};
}
v2CalcDay3=function(){const x=calculate();return {prep:x.pendingPrep,upgraded:x.tasks.reduce((s,t)=>s+t.count,0),upgradePts:x.pts,trainCount:x.trainCount,trainPts:x.trainPts,used:x.used,usable:x.cap,points:x.points,detail:x.tasks.filter(t=>t.count).map(t=>`T${t.from}→T${t.to}：${f(t.count)}人`)};};
function row(a,b){return `<div class="d3-line"><span>${a}</span><strong>${b}</strong></div>`;}
function draw(){syncSpeed();const x=calculate();
 $3('d3CurrentInput').value=document.activeElement===$3('d3CurrentInput')?$3('d3CurrentInput').value:f(x.current);
 if(document.activeElement!==$3('d3TargetInput'))$3('d3TargetInput').value=f(x.goal);
 if(document.activeElement!==$3('d3MaxInput'))$3('d3MaxInput').value=f(integer(state.d3max));
 $3('d3FinishedInput').checked=!!state.d3finished;
 $3('d3ReserveInput').checked=!!state.d3reserve;
 $3('d3TargetSettings').hidden=!x.goalMode;
 document.querySelectorAll('[data-d3-newmode]').forEach(b=>{b.classList.toggle('on',b.dataset.d3Newmode===state.d3mode);b.setAttribute('aria-pressed',String(b.dataset.d3Newmode===state.d3mode));});
 const status=x.day1?`1日目の仕込み：<b>${f(integer(x.day1.prep))} Pt</b>（${x.finished?'現在の獲得Ptに含まれているものとして扱います':'自然完了後に追加予定'}）`:'1日目の計画が未反映のため、仕込みPtは0として計算します。';
 $3('d3PrepStatus').innerHTML=status;
 $3('d3AvailabilityInfo').textContent=`保有残量（1日目の計画消費控除後）：${time(x.owned)} ／ 6～7日目の温存：${time(x.reserved)} ／ 利用できる最大時間：${time(x.automatic)} ／ 今回の使用上限：${time(x.cap)}`;
 document.querySelectorAll('[data-d3-time-mode]').forEach(b=>{const on=b.dataset.d3TimeMode===state.d3TimeMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
 $3('d3MinutesWrap').hidden=state.d3TimeMode!=='min';$3('d3DhmWrap').hidden=state.d3TimeMode!=='dhm';
 const maxM=integer(state.d3max);const dhm=[Math.floor(maxM/1440),Math.floor(maxM%1440/60),maxM%60];
 ['d3MaxDays','d3MaxHours','d3MaxMins'].forEach((id,i)=>{const el=$3(id);if(el!==document.activeElement)el.value=dhm[i];});
 const sel=$3('d3TrainTier');const possible=Array.from({length:x.tier-2},(_,i)=>i+3);if(sel.options.length!==possible.length){sel.innerHTML=possible.map(t=>`<option value="${t}">T${t}</option>`).join('');}sel.value=String(x.effectiveNewTier);
 // Keep focused input mounted while the user edits it, so caret position does not jump.
 const candidateHost=$3('d3UpgradeCandidates');
 const candidateTiers=x.tasks.map(t=>t.from).sort((a,b)=>a-b);
 const oldTiers=Array.from(candidateHost.querySelectorAll('[data-d3-candidate-tier]')).map(el=>Number(el.dataset.d3CandidateTier));
 if(candidateTiers.join(',')!==oldTiers.join(','))candidateHost.innerHTML=x.tasks.sort((a,b)=>a.from-b.from).map(t=>`<div class="d3-upgrade-row"><strong>T${t.from} → T${t.to}</strong><label>対象人数<input type="text" inputmode="numeric" class="d3-candidate-input" data-d3-candidate-tier="${t.from}" aria-label="T${t.from}からT${t.to}へのアップグレード対象人数"></label><b class="d3-plan-count" data-d3-plan-tier="${t.from}"></b></div>`).join('')||'最高解放TierがT3のため、昇格候補はありません。';
 x.tasks.forEach(t=>{const input=candidateHost.querySelector(`[data-d3-candidate-tier="${t.from}"]`);if(input&&input!==document.activeElement)input.value=f(t.available);const plan=candidateHost.querySelector(`[data-d3-plan-tier="${t.from}"]`);if(plan)plan.textContent=`計画 ${f(t.count)}人`;});
 $3('d3NewTrainCount').textContent=f(x.trainMax)+' 人';
 const trainInput=$3('d3TrainCountInput');
 if(trainInput!==document.activeElement)trainInput.value=f(x.trainCount);
 trainInput.setAttribute('aria-valuemin','0');trainInput.setAttribute('aria-valuemax',String(x.trainMax));
 $3('d3TrainMaxReset').disabled=state.d3TrainCountOverride===null;
 $3('d3Steps').innerHTML=`<section class="d3-steps"><h3>やること</h3><div class="d3-step"><span class="d3-step-num">1</span><div><b>STEP 1｜仕込み訓練の完了</b><div class="d3-step-important">${x.day1?f(integer(x.day1.prep))+' Pt':'仕込み計画なし'}</div><p>${x.day1?(x.finished?'すでに獲得済みとして計算します。':'1日目の仕込みキューを自然完了させてポイントを獲得します。'):'1日目の計画が未登録でも、3日目の単独試算が可能です。'}</p></div></div><div class="d3-step"><span class="d3-step-num">2</span><div><b>STEP 2｜兵士のアップグレード</b>${x.tasks.filter(t=>t.count).map(t=>`<div class="d3-step-important">T${t.from} → T${t.to}：${f(t.count)}人</div>`).join('')||'<div class="d3-step-important">アップグレードなし</div>'}<p>使用するスピードアップ：${time(x.usedUpgrade)}</p></div></div><div class="d3-step"><span class="d3-step-num">3</span><div><b>STEP 3｜追加訓練</b><div class="d3-step-important">T${x.effectiveNewTier}を${f(x.trainCount)}人訓練</div><p>使用するスピードアップ：${time(x.trainUsed)}</p>${x.trainCount===0?'<p>アップグレードまたは使用上限によって訓練可能な時間が残っていないため、追加訓練はありません。</p>':''}</div></div></section>`;
 const warnings=[];
 if(x.owned===0)warnings.push('利用できるスピードアップが0分です。マイデータを登録するか、1日目の計画消費を確認してください。');
 if(x.reserved>x.owned && state.d3reserve)warnings.push('6～7日目の温存予定が現在の保有量を上回っています。3日目に使用できる時間は0分です。');
 if(x.goalMode&&x.shortfall&&state.d3TrainCountOverride===null)warnings.push(`目標まで${f(x.shortfall)} Pt不足します。保有数・使用時間上限ではこれ以上獲得できません。`);
 $3('d3Warnings').innerHTML=warnings.map(w=>`<div class="d3-warning">${w}</div>`).join('')+(warnings.length===0?'<div class="d3-ok">保有スピードアップの範囲内の計画です。</div>':'');
 $3('d3SpeedBreakdown').innerHTML=row('訓練専用スピードアップ使用予定',time(x.usedTraining))+row('汎用スピードアップ使用予定',time(x.usedUniversal));
 $3('d3ReflectButton').disabled=x.goalMode&&x.shortfall>0&&state.d3TrainCountOverride===null; // Manual new-training adjustment is intentional: allow a below-target plan to be reflected.
 $3('d3Details').innerHTML=x.tasks.map(t=>row(`T${t.from}→T${t.to} アップグレード`,`${f(t.count)}人 ／ ${time(t.used)}`)).join('')+row(`T${x.effectiveNewTier} 新規訓練`,`${f(x.trainCount)}人 ／ ${time(x.trainUsed)}`)+row('3日目に使用するスピードアップ合計',time(x.used))+`<div class="d3-remaining-highlight">${row('6～7日目に利用できる訓練スピードアップ合計',time(Math.max(0,x.owned-x.used)))}</div>`;
 $3('d3Points').innerHTML=row('現在の獲得Pt',f(x.current)+' Pt')+row('仕込み自然完了で追加',f(x.pendingPrep)+' Pt')+row('アップグレード',`+${f(x.pts)} Pt`)+row('追加訓練',`+${f(x.trainPts)} Pt`)+`<div class="d3-total">${row('3日目TOTALポイント',f(x.points)+' Pt')}</div>`;
}
function update(key,value){state[key]=value;persist();draw();}
function numericInput(el,key){const t=String(el.value).replace(/\D/g,'');update(key,t?Number(t):0);if(el===document.activeElement)el.value=t?Number(t).toLocaleString('ja-JP'):'';}
// Capture before legacy page handlers; do not affect other days.
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.d3Newmode){e.preventDefault();e.stopImmediatePropagation();state.d3mode=b.dataset.d3Newmode;persist();draw();return;}
 if(b.dataset.d3TimeMode){e.preventDefault();e.stopImmediatePropagation();state.d3TimeMode=b.dataset.d3TimeMode;persist();draw();return;}
 if(b.id==='d3TrainMaxReset'){e.preventDefault();e.stopImmediatePropagation();state.d3TrainCountOverride=null;persist();draw();return;}
 if(b.id==='d3ResetCandidates'){e.preventDefault();e.stopImmediatePropagation();state.d3CandidateOverrides={};persist();draw();return;}
 if(b.id==='d3ReflectButton'){e.preventDefault();e.stopImmediatePropagation();const x=calculate();if(x.goalMode&&x.shortfall&&state.d3TrainCountOverride===null)return;state.dayPoints.d3={pt:x.points,usedMinutes:x.used,updated:new Date().toISOString()};persist();renderTop();alert('3日目の計画を総合試算へ反映しました。');}
},true);
for(const [id,k] of [['d3CurrentInput','d3current'],['d3TargetInput','d3target'],['d3MaxInput','d3max']]){$3(id).addEventListener('input',e=>{if(k==='d3max')state.d3MaxUserEdited=true;numericInput(e.target,k);});}
function setDhmMax(){const d=integer($3('d3MaxDays').value),h=Math.min(23,integer($3('d3MaxHours').value)),m=Math.min(59,integer($3('d3MaxMins').value));state.d3max=d*1440+h*60+m;state.d3MaxUserEdited=true;persist();draw();}
for(const id of ['d3MaxDays','d3MaxHours','d3MaxMins'])$3(id).addEventListener('input',setDhmMax);
$3('d3UpgradeCandidates').addEventListener('input',e=>{const el=e.target;if(!el.matches('[data-d3-candidate-tier]'))return;const tier=el.dataset.d3CandidateTier;const raw=el.value.replace(/\D/g,'');state.d3CandidateOverrides[tier]=raw?integer(raw):0;persist();draw();});
$3('d3UpgradeCandidates').addEventListener('change',e=>{const el=e.target;if(el.matches('[data-d3-candidate-tier]'))el.value=f(integer(el.value));});
$3('d3SpeedInput').addEventListener('input',e=>{if(e.target.value==='')return;const value=Number(e.target.value);if(!Number.isFinite(value)||value<0)return;state.d3speed=speedRound(value);state.d3SpeedEdited=true;persist();draw();});
$3('d3SpeedReset').addEventListener('click',()=>{state.d3speed=speedRound(state.speed);state.d3SpeedEdited=false;persist();syncSpeed();draw();});
document.querySelectorAll('#d3 [data-d3-speed-add]').forEach(b=>b.addEventListener('click',()=>{const speed=state.d3SpeedEdited?state.d3speed:state.speed;state.d3speed=speedRound(speedRound(speed)+Number(b.dataset.d3SpeedAdd));state.d3SpeedEdited=true;persist();syncSpeed();draw();}));
$3('d3FinishedInput').addEventListener('change',e=>update('d3finished',e.target.checked));
$3('d3ReserveInput').addEventListener('change',e=>{state.d3reserve=e.target.checked;state.d3max=allocatable();state.d3MaxUserEdited=false;persist();draw();});
$3('d3TrainTier').addEventListener('change',e=>{state.d3TrainCountOverride=null;update('d3TrainTier',Number(e.target.value));});
// The maximum comes from the existing upgrade-first calculation. The override
// controls only additional new training, never the available upgrade candidates.
$3('d3TrainCountInput').addEventListener('input',e=>{
 const el=e.target, max=calculate().trainMax, raw=el.value.replace(/\D/g,'');
 const asked=raw?integer(raw):0;
 state.d3TrainCountOverride=Math.min(max,asked);
 persist();draw();
 el.value=f(state.d3TrainCountOverride);
 const message=$3('d3TrainCountMessage');
 if(message)message.textContent=asked>max?`最大${f(max)}人まで入力できます。超過分は反映していません。`:'';
});
$3('d3TrainCountInput').addEventListener('blur',e=>{e.target.value=f(calculate().trainCount);});
// Reflect other pages' edits into day 3 when opening the page, without changing other page DOM.
const priorShowPage=showPage;showPage=function(page){priorShowPage(page);if(page==='d3')draw();};
const priorRenderAll=renderAll;renderAll=function(){priorRenderAll();draw();};
// Existing generic day-3 button is removed; legacy event sources cannot trigger it.
draw();
})();
