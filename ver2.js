'use strict';
// Ver.2 incremental extension; original prototype state key and backup structure are retained.
const v2Previous={renderInitial,renderMaterials,renderAll,renderTop,renderKits,renderD5Result,day67calc,reflect};
const ITEM_IMAGES={d2spins:'roulette',d2search:'search',d2advanced:'advanced',d2core:'core',d2shards:'shards'};
const V2_BONUS=[['0','圏外：0 Pt'],['5000000','1位：+5,000,000 Pt'],['2600000','2位：+2,600,000 Pt'],['1600000','3位：+1,600,000 Pt'],['800000','4～5位：+800,000 Pt'],['500000','6～10位：+500,000 Pt']];
const V2_QUALITIES=['無色','緑','青','紫','橙','赤'];
const V2_MAT_ORDER=['ポリカーボネット','弾倉','セラミック','高分子'];
const V2_MAT_COLORS=['#63543b','#246b38','#2d5789','#67348f','#a46529'];
const V2_KIT_EFFECTS=['歩兵攻撃力','歩兵防御力','射撃攻撃力','騎兵攻撃力','射撃防御力','騎兵防御力'];
// All-star speedups cannot spend minutes already allocated to day 1 or day 3.
day67calc=function(){const need=Math.min(100000000,v2num(state.d67remaining));const req=Math.ceil(need/200);const totalSpeed=Math.max(0,v2num(state.speedTraining)+v2num(state.speedUniversal)-v2num(state.dayPoints?.d1?.usedMinutes)-v2num(state.dayPoints?.d3?.usedMinutes));const available=Math.min(req,totalSpeed);const speedpt=Math.min(need,available*200);const extras=d67Fields.reduce((a,[,key,rate])=>a+v2num(state[key])*rate,0);return {need,req,remaining:totalSpeed,available,speedpt,extras,total:speedpt+extras};};
function v2num(value){return Math.max(0,Number(String(value??0).replaceAll(',',''))||0);}
function v2display(value){return Math.round(v2num(value)).toLocaleString('ja-JP');}
function v2time(m){const x=Math.max(0,Math.ceil(m));return `${Math.floor(x/1440)}日 ${Math.floor(x%1440/60)}時間 ${x%60}分`;}
function v2initState(){
 const defaults={d1current:0,d67current:0,d67target:0,d3mode:'max',d3reserve:true,bonuses:{},equipmentStars:Array(8).fill(0),partStates:Array.from({length:24},()=>({quality:'緑',star:0})),d4optStatus:'',d5parts:{},equipSelected:0,d5mode:'recommended',speedInputMode:'minutes'};
 for(const [k,v] of Object.entries(defaults))if(state[k]===undefined)state[k]=deepCopy(v);
 state.equipQuality=(state.equipQuality||[]).map(q=>q==='白'?'赤':q);
 state.equipmentStars=Array.from({length:8},(_,i)=>v2num(state.equipmentStars?.[i]));
 state.partStates=Array.from({length:24},(_,i)=>state.partStates?.[i]||{quality:'緑',star:0});
 state.dayPoints=state.dayPoints||{};
}
function v2NumberInput(k,label){return `<label class="field">${label}<input class="comma-input" inputmode="numeric" data-state="${k}" value="${v2display(state[k]||0)}"></label>`;}
function v2ChangeUi(){
 const tierSelect=document.querySelector('select[data-state="tier"]');if(tierSelect)tierSelect.value=String(Math.max(4,Math.min(6,Number(state.tier)||6)));
 for(const k of ['d1current','d1cap','d3current','d3target','d67current','d67target','d67remaining']){const el=document.querySelector(`[data-state="${k}"]`);if(el){el.value=v2display(state[k]||0);el.classList.add('comma-input');}}
 for(const k of ['d1speed','speed']){const el=document.querySelector(`[data-state="${k}"]`);if(el){el.step='0.1';el.value=state[k];}}
 const wrap=$('d3targetWrap');wrap.classList.toggle('hidden',state.d3mode!=='target');
 document.querySelectorAll('[data-d3mode]').forEach(x=>x.classList.toggle('sel',x.dataset.d3mode===state.d3mode));
 const reserve=document.querySelector('[data-check="d3reserve"]');if(reserve)reserve.checked=state.d3reserve;
 const d1bad=v2num(state.d1cap)>100000000,d67bad=v2num(state.d67remaining)>100000000;
 $('d1capError').classList.toggle('hidden',!d1bad);$('d67capError').classList.toggle('hidden',!d67bad);
 document.querySelectorAll('.reflect').forEach(b=>{if(['d67','d4'].includes(b.dataset.reflect)){b.disabled=(b.dataset.reflect==='d67'?d67bad:(v2kitTotals().metal>v2num(state.metal)||v2kitTotals().steel>v2num(state.steel)));}});
}
function v2D2inputs(){return d2Fields.map(([name,key,rate])=>`<div class="kitrow"><div class="item-group"><img class="item-image" src="assets/${ITEM_IMAGES[key]}.png" alt="${name}"><div><strong>${name}</strong><div class="note-small">${fmt(rate)} Pt／${key==='d2spins'?'回':'個'}</div></div></div><input aria-label="${name}の使用予定数" type="number" min="0" step="1" data-state="${key}" value="${v2num(state[key])}"></div>`).join('');}
function v2RankCard(i,obj,mode='status'){
 const k=obj,idx=mode==='plan'?v2getPlanIndex(i):toStage({...k,i});
 const data=WORKSHOP_DATA[`${i+1}${k.rank}`]||[],info=data[Math.max(0,Math.min(data.length-1,idx))];
 const display=gameWorkshopStage(info);const lv=mode==='plan'?(display?.lvl??k.lvl):Math.max(1,k.lvl),step=mode==='plan'?(display?.step??k.step):Math.max(1,Math.min(5,k.step));
 // Local game screenshots supplied by the user, linked to the six workshop slots.
 const kitImages=['kit_0.png','kit_1.png','kit_2.png','kit_3.png','kit_4.png','kit_5.png'];
 const kitEffects=V2_KIT_EFFECTS;
 const profile=mode==='status'
   ?`<div class="kit-profile"><img src="assets/${kitImages[i]}" width="96" height="96" alt="${kitNames[i]}" loading="lazy"><div class="kit-profile-body"><header><strong>${kitNames[i]}</strong><span class="note-small">${k.rank}・Lv${lv}・${step}/5</span></header><div class="effect">強化効果：<b>${kitEffects[i]}</b></div></div></div>`
   :`<header><strong>${kitNames[i]}</strong><span class="note-small">${k.rank}・Lv${lv}</span></header><div class="effect">強化効果：${V2_KIT_EFFECTS[i]}</div>`;
 return `<div class="game-kit">${profile}<div class="game-rank">${['I','II','III'].map(rank=>`<button type="button" data-gkit-rank="${i}" ${mode==='plan'?'disabled':''} data-rank="${rank}" class="${k.rank===rank?'on':''}">${rank}</button>`).join('')}</div><div class="level-controls"><button type="button" data-gkit-advance="${i}" data-gkit-mode="${mode}" data-gkit-offset="-5">−5</button><button type="button" data-gkit-advance="${i}" data-gkit-mode="${mode}" data-gkit-offset="-1">−1</button><strong>Lv ${lv}</strong><button type="button" data-gkit-advance="${i}" data-gkit-mode="${mode}" data-gkit-offset="1">+1</button><button type="button" data-gkit-advance="${i}" data-gkit-mode="${mode}" data-gkit-offset="5">+5</button></div><div class="game-progress" aria-label="進行状況 ${step}／5">${[1,2,3,4,5].map(s=>`<span class="${s<=step?'done':''}"></span>`).join('')}</div></div>`;
}
function v2getPlanIndex(i){const k=kitVal(i);return k.end;}
function v2equipmentRows(){
 const icons=['🪖','🥽','🦺','🧤','🛡️','🥾','🎒','⚔️'];
 return icons.map((icon,i)=>`<article class="equip-card"><h3>${icon} 装備 ${i+1}</h3><div class="note-small">装備本体の強化状態</div><div class="part-row"><label>品質<select data-equip-quality="${i}">${V2_QUALITIES.map(q=>`<option ${state.equipQuality[i]===q?'selected':''}>${q}</option>`).join('')}</select></label><label>★ 段階<select data-equip-star="${i}">${[0,1,2,3].map(s=>`<option value="${s}" ${state.equipmentStars[i]===s?'selected':''}>★${s}</option>`).join('')}</select></label></div><div class="divider"></div><div class="note-small">パーツ3か所（現在の状態）</div>${[0,1,2].map(p=>{const j=i*3+p,o=state.partStates[j];return `<div class="part-row"><span>パーツ${p+1}</span><div><select aria-label="装備${i+1}パーツ${p+1}の色" data-part-quality="${j}">${V2_QUALITIES.map(q=>`<option ${o.quality===q?'selected':''}>${q}</option>`).join('')}</select><select aria-label="装備${i+1}パーツ${p+1}の星" data-part-star="${j}">${[0,1,2,3].map(s=>`<option value="${s}" ${o.star===s?'selected':''}>★${s}</option>`).join('')}</select></div></div>`;}).join('')}</article>`).join('');
}
function v2RenderSoldiers(){
 const max=Math.max(4,Math.min(6,Number(state.tier)||6));
 $('soldierInputs').innerHTML=`<div class="matgrid">${[3,4,5].filter(t=>t<max).map(t=>`<label>T${t} 所持兵士数<input type="text" inputmode="numeric" autocomplete="off" data-soldier="${t-3}" value="${Math.max(0,Math.floor(v2num(state.soldiers[t-3]))).toLocaleString('ja-JP')}"></label>`).join('')}</div>`;
}
function v2RenderInitial(){
 v2Previous.renderInitial();
 // Soldier holdings: display localized grouping but retain numeric state in JSON.
 v2RenderSoldiers();
 $('d2Inputs').innerHTML=v2D2inputs();
 /* Keep the hidden legacy container: original renderer still targets it during kit re-renders. */
 if($('heroInputs')) $('heroInputs').hidden=true;
 $('kitStatus').innerHTML=kitNames.map((_,i)=>v2RankCard(i,state.kits[i])).join('');
 /* 装備・パーツ登録は別コンポーネント。既存 iframe と入力状態を維持する。 */
 $('speedInputs').innerHTML=`<div class="matgrid">${['speedTraining','speedUniversal'].map((k,i)=>`<label>${i?'汎用':'訓練専用'}スピードアップ（分）<input type="number" min="0" data-state="${k}" value="${v2num(state[k])}"></label>`).join('')}</div><p class="muted">日・時間・分で確認したい場合は、入力後の必要時間表示で換算されます。建築・研究・治療は計算対象外です。</p>`;
 v2ChangeUi();renderAll();
}
// Correct the day 1 temporary training estimate using the formula from the preserved original calculator.
function v2day1calc(){const speed=v2num(state.d1speed),maxTier=v2num(state.tier)||6,lim=Math.min(100000000,v2num(state.d1cap));let queues=[],prep=0,seconds=0;for(const [tier,count] of state.d1Troops){const t=Math.min(maxTier,Math.max(3,Number(tier)||6)),c=v2num(count);const sec=20*t*c/(1+speed/100);const minutes=Math.ceil(Math.max(0,sec-172800)/60);seconds+=minutes;prep+=({3:20,4:40,5:80,6:150}[t]||0)*c;queues.push({tier:t,count:c,minutes});}const fromTraining=Math.min(lim,seconds*250),need=Math.max(0,Math.ceil(seconds-n(state.speedTraining)-n(state.speedUniversal)));return {queues,prep,usedMinutes:seconds,fromTraining,need};}
function v2Day1render(){const x=v2day1calc();const el=$('d1overview2');if(!el)return;el.innerHTML=line('仕込み3キュー：獲得予定Pt',fmt(x.prep)+' Pt')+line('残り2日までの短縮時間（概算）',v2time(x.usedMinutes))+line('短縮による獲得Pt（残り枠内）',fmt(x.fromTraining)+' Pt')+line('現在獲得Pt',fmt(v2num(state.d1current))+' Pt')+line('計画合計（途中の事前訓練は未計上）',fmt(v2num(state.d1current)+x.fromTraining)+' Pt')+(x.need?`<div class="validation">登録スピードアップでは約${v2time(x.need)}不足します。</div>`:'');}
function v2CalcDay3(){const speed=v2num(state.d1speed||state.speed),maxTier=v2num(state.tier)||6;const prep=state.dayPoints?.d1&& !state.d3finished?v2num(state.dayPoints.d1.prep):0;const available=Math.max(0,v2num(state.speedTraining)+v2num(state.speedUniversal)-v2num(state.dayPoints?.d1?.usedMinutes));const reserve=state.d3reserve?Math.ceil(Math.min(100000000,v2num(state.d67remaining))/200):0;const usable=Math.max(0,Math.min(v2num(state.d3max),available,Math.max(0,available-reserve)));const efficiency=[];const points={3:20,4:40,5:80,6:150};for(let tier=3;tier<maxTier;tier++){const cnt=v2num(state.soldiers[tier-3]);const perSec=20*(maxTier-tier)/(1+speed/100);const cost=perSec/60,pt=points[maxTier]-points[tier];efficiency.push({tier,cnt,cost,pt,ratio:pt/cost});}efficiency.sort((a,b)=>b.ratio-a.ratio);let left=usable,upgraded=0,upgradePts=0,detail=[];const remainingGoal=state.d3mode==='target'?Math.max(0,v2num(state.d3target)-v2num(state.d3current)-prep):Infinity;for(const e of efficiency){if(left<=0||upgradePts>=remainingGoal)break;const maxGoal=Math.ceil(Math.max(0,remainingGoal-upgradePts)/e.pt);const count=Math.min(e.cnt,Math.floor(left/e.cost),maxGoal);if(count>0){left-=count*e.cost;upgraded+=count;upgradePts+=count*e.pt;detail.push(`T${e.tier}→T${maxTier}：${fmt(count)}人`);}}
 const trainSec=20*maxTier/(1+speed/100)/60;const trainCount=Math.max(0,Math.min(Math.floor(left/trainSec),Number.isFinite(remainingGoal)?Math.ceil(Math.max(0,remainingGoal-upgradePts)/points[maxTier]):Infinity));const trainPts=trainCount*points[maxTier],used=usable-left+trainCount*trainSec;return {prep,upgraded,upgradePts,trainCount,trainPts,used,usable,points:v2num(state.d3current)+prep+upgradePts+trainPts,detail};}
function v2RenderAll(){v2Previous.renderAll();const day3=v2CalcDay3();$('d3overview').innerHTML=line('水曜日の現在獲得Pt',fmt(v2num(state.d3current))+' Pt')+line('未完了の仕込みで獲得予定',fmt(day3.prep)+' Pt')+line('昇格による獲得Pt（概算）',fmt(day3.upgradePts)+' Pt')+line('新規訓練で獲得Pt（概算）',fmt(day3.trainPts)+' Pt')+line('追加使用する短縮時間（概算）',v2time(day3.used))+line('合計見込み',fmt(day3.points)+' Pt');
 if($('d1overview2'))v2Day1render();
 const c=day67calc();const current=v2num(state.d67current),target=v2num(state.d67target),total=current+c.total,shortage=Math.max(0,target-total);$('d67total').textContent=fmt(total)+' Pt';$('d67breakdown').innerHTML=line('現在の獲得Pt',fmt(current)+' Pt')+line('スピードアップで追加',fmt(c.speedpt)+' Pt')+d67Fields.map(([name,key,rate])=>line(name,fmt(v2num(state[key])*rate)+' Pt')).join('')+line('追加獲得見込みの合計',fmt(c.total)+' Pt');$('d67zombies').innerHTML=`<span>目標までの不足：${fmt(shortage)} Pt</span><strong>ゾンビ約 ${fmt(Math.ceil(shortage/6000))} 体</strong><span class="muted">1体平均6,000 Ptで概算。必要な討伐数は実際の得点で変動します。</span>`;
 const errors=v2num(state.d1cap)>100000000||v2num(state.d67remaining)>100000000;const d67button=document.querySelector('[data-reflect="d67"]');if(d67button)d67button.disabled=errors;
 v2ChangeUi();
}
function v2kitTotals(){let metal=0,steel=0,blueprint=0,pt=0;for(const i of state.selected){const k=kitVal(i);metal+=k.metal;steel+=k.steel;blueprint+=k.blueprint;pt+=k.pt;}return {metal,steel,blueprint,pt};}
function v2RenderKits(){
 const sorted=state.selected.filter(x=>x>=0&&x<6);
 $('kitOrder').innerHTML=kitNames.map((name,i)=>{const pos=sorted.indexOf(i);return `<div class="kitrow"><div class="rank"><input type="checkbox" data-kitselect="${i}" ${pos>=0?'checked':''}><div><strong>${name}</strong><div class="note-small">${V2_KIT_EFFECTS[i]} ｜ ${state.kits[i].rank}・Lv${state.kits[i].lvl}・${state.kits[i].step}/5</div></div></div><div class="control">${pos>=0?`<span class="pill">${pos+1}位</span><button title="優先順位を上げる" class="sqbtn" data-kitmove="${i}" data-dir="-1" ${pos===0?'disabled':''}>↑</button><button title="優先順位を下げる" class="sqbtn" data-kitmove="${i}" data-dir="1" ${pos===sorted.length-1?'disabled':''}>↓</button>`:''}</div></div>`}).join('');
 $('kitPlans').innerHTML=sorted.map(i=>{const k=kitVal(i);return `<article class="planrow">${v2RankCard(i,state.kits[i],'plan')}<div class="diff"><span>現在：${stageState(i,k.start)}</span><b>→</b><span>予定：${stageState(i,k.end)}</span></div><div class="mini-stat"><div><small>必要資材（常時表示）</small><strong>金属 ${fmt(k.metal)} ／ 鋼 ${fmt(k.steel)}</strong></div><div><small>戦力増加によるPt</small><strong>+${fmt(k.pt)} Pt</strong></div></div>${k.blueprint?`<p class="note-small">参考：図面 ${fmt(k.blueprint)}（2種類の資材制約には含めていません）</p>`:''}</article>`}).join('')||'<div class="hint">強化対象を選んでください。</div>';
 const t=v2kitTotals();$('d4Budget').innerHTML=`<div class="matgrid"><label>プレミアム金属（保有）<input type="number" min="0" data-state="metal" value="${v2num(state.metal)}"></label><label>ハイカーボンスチール（保有）<input type="number" min="0" data-state="steel" value="${v2num(state.steel)}"></label></div><div class="note-small">入力値はマイデータと共通保存されます。変更するとおすすめ計算を更新します。</div>`;
 $('d4summary').innerHTML=`<div class="breakdown">${line('必要プレミアム金属',fmt(t.metal))}${line('必要ハイカーボンスチール',fmt(t.steel))}${line('必要図面（参考）',fmt(t.blueprint))}${line('強化による理論Pt',fmt(t.pt)+' Pt')}${line('TC獲得Pt（1億上限）',fmt(Math.min(t.pt,100000000))+' Pt')}${line('上限超過分',fmt(Math.max(0,t.pt-100000000))+' Pt')}</div>${t.metal>v2num(state.metal)||t.steel>v2num(state.steel)?'<div class="validation">保有資材が不足しています。計画を減らしてください。</div>':''}`;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('sel',b.dataset.mode===state.d4mode));
}
function v2KitCandidates(i){const k=state.kits[i],data=WORKSHOP_DATA[`${i+1}${k.rank}`]||[],start=toStage({...k,i});const res=[{i,end:start,metal:0,steel:0,pt:0}];let m=0,s=0;for(let end=start+1;end<data.length;end++){m+=v2num(data[end-1]?.[4]);s+=v2num(data[end-1]?.[5]);const pt=Math.max(0,(v2num(data[end]?.[3])-v2num(data[start]?.[3]))*150);if(m<=v2num(state.metal)&&s<=v2num(state.steel))res.push({i,end,metal:m,steel:s,pt});else break;}return res;}
function v2Optimize(){
 if(!state.selected.length){$('d4status').textContent='強化するキットを選択してください。';return;}
 const budgetM=v2num(state.metal),budgetS=v2num(state.steel),target=100000000;
 let beam=[{metal:0,steel:0,pt:0,ends:{},priority:0}], step=0;
 if(state.selected.length<=2){const collections=state.selected.map(v2KitCandidates);const all=[];const evaluate=(at,cur)=>{if(at===collections.length){all.push(cur);return;}for(const c of collections[at]){if(cur.metal+c.metal>budgetM||cur.steel+c.steel>budgetS)continue;evaluate(at+1,{metal:cur.metal+c.metal,steel:cur.steel+c.steel,pt:cur.pt+c.pt,ends:{...cur.ends,[c.i]:c.end},priority:cur.priority+c.end/(at+1)})}};evaluate(0,beam[0]);beam=all;} else {
 for(const i of state.selected){const choices=v2KitCandidates(i),next=[];for(const b of beam)for(const c of choices){const metal=b.metal+c.metal,steel=b.steel+c.steel;if(metal>budgetM||steel>budgetS)continue;next.push({metal,steel,pt:b.pt+c.pt,ends:{...b.ends,[i]:c.end},priority:b.priority+c.end/(step+1)});}if(!next.length)break;
 // Keep a diverse frontier near and below the target, rather than trimming solely by score.
 next.sort((a,b)=>{const score=x=>x.pt>=target?target-Math.min(20000000,x.pt-target):x.pt;return score(b)-score(a)||a.metal-b.metal||a.steel-b.steel;});
 const buckets=new Map(),chosen=[];for(const x of next){const bucket=Math.floor(x.pt/250000);const existing=buckets.get(bucket)||0;if(existing>=5)continue;buckets.set(bucket,existing+1);chosen.push(x);if(chosen.length>=2200)break;}beam=chosen;step++;
 }
 }
 beam.sort((a,b)=>{const ah=a.pt>=target,bh=b.pt>=target;if(ah!==bh)return ah?-1:1;if(ah)return (a.pt-b.pt)||(a.metal+a.steel-b.metal-b.steel)||(b.priority-a.priority);return (b.pt-a.pt)||(a.metal+a.steel-b.metal-b.steel)||(b.priority-a.priority);});
 const best=beam[0];if(!best)return;state.plans={...state.plans,...best.ends};state.d4optStatus=`${state.selected.length<=2?'選択した2か所以内の全組み合わせから算出':'多数候補を比較して算出'}：理論 ${fmt(best.pt)} Pt ／ 超過 ${fmt(Math.max(0,best.pt-target))} Pt。${state.selected.length<=2?'資材2種類の範囲内で比較しました。':'3か所以上は探索候補による提案で最適解の保証はありません。'}`;
 persist();renderKits();$('d4status').textContent=state.d4optStatus;
}
function v2Bonus(){return ['d1','d2','d3','d4','d5','d67'].reduce((s,k)=>s+v2num(state.bonuses[k]),0);}
function v2RenderTop(){const days=[['d1','1日目','スピードアップ'],['d2','2日目','ヒーロー'],['d3','3日目','兵士訓練'],['d4','4日目','乗り物強化'],['d5','5日目','装備・パーツ'],['d67','6～7日目','オールスター（合算）']];let sum=0,count=0;for(const key of days.map(d=>d[0])){if(state.dayPoints[key]){sum+=v2num(state.dayPoints[key].pt);count++;}}const bonus=v2Bonus();$('allTotal').textContent=fmt(sum+bonus)+' Pt';$('bonusTotal').textContent='+'+fmt(bonus)+' Pt';$('plannedCount').textContent=count+' / 6';$('speedRemain').textContent=fmt(Math.max(0,v2num(state.speedTraining)+v2num(state.speedUniversal)-v2num(state.dayPoints.d1?.usedMinutes)-v2num(state.dayPoints.d3?.usedMinutes)))+' 分';$('dayCards').innerHTML=days.map(([key,label,title])=>`<article class="day-card"><div class="date">${label} ・${state.dayPoints[key]?'計画反映済み':'未反映'}</div><strong>${title}</strong><div class="points">${state.dayPoints[key]?fmt(state.dayPoints[key].pt)+' Pt':'— Pt'}</div><label>予想順位<select class="rank-select" data-bonus="${key}">${V2_BONUS.map(([n,t])=>`<option value="${n}" ${String(state.bonuses[key]||0)===n?'selected':''}>${t}</option>`).join('')}</select></label><div class="note-small">順位ボーナス：+${fmt(state.bonuses[key]||0)} Pt</div><button data-go="${key}">計算画面を開く →</button></article>`).join('');}
function v2RenderD5Result(){
 const gears=[['helmet','ヘルメット'],['gun','銃'],['armor','上半身'],['backpack','バッグ'],['knife','ナイフ'],['pants','ズボン'],['boots','ブーツ']];
 const qualities=[['ベーシック',1],['コモン',2],['プレミアム',3],['エリート',3],['レジェンド',3],['スプリーム',0]];
 const colors=['無色','グレー','緑','青','紫','橙','赤','白'];
 const saved=state.equipmentV6||{};
 const choice=gears.map(([id,name])=>{const e=saved[id]||{q:0,star:0,parts:[{color:0},{color:0},{color:0}]};return {id,name,q:Math.min(5,Math.max(0,Number(e.q)||0)),star:Math.max(0,Number(e.star)||0),parts:e.parts||[]}});
 const main=`<h2>装備本体の強化（7か所）</h2><p class="muted">現在の強化状態はマイデータの登録内容と連動しています。装備強化の必要素材データが未接続のため、自動強化は未対応です。</p><div class="equipment-grid">${choice.map(e=>`<div class="equipment-slot"><strong>${e.name}</strong><img src="equipment/assets/${e.id}_${String([0,2,5,9,13,17][e.q]+Math.min(e.star,qualities[e.q][1])).padStart(2,'0')}.png" alt="${e.name}" style="display:block;width:80px;height:80px;object-fit:cover;border-radius:50%;margin:8px auto"><div class="note-small">${qualities[e.q][0]} ${e.star?e.star+'★':''}</div></div>`).join('')}</div><button class="subtle wide" data-go="my" data-eq-go="1">マイデータで装備・パーツを編集 →</button><div class="pending">必要素材が未確認のため、装備本体の獲得Ptは未計算</div>`;
 const parts=`<h2>パーツの強化（21か所）</h2><p class="muted">装備7か所×3パーツ。パーツは無色・グレー・緑・青・紫・橙・赤・白の8段階、★なしです。</p><div class="kit-status-grid">${choice.map(e=>`<div class="status-kit"><h3>${e.name}</h3>${e.parts.map((p,i)=>`<div class="line"><span>パーツ${i+1}</span><strong>${colors[Math.min(7,Math.max(0,Number(p.color)||0))]}</strong></div>`).join('')}</div>`).join('')}</div><button class="subtle wide" data-go="my" data-eq-go="1">マイデータでパーツを編集 →</button><div class="pending">パーツの必要素材と獲得Ptの自動計算は未接続</div>`;
 $('d5tabcontent').innerHTML=state.d5tab==='equip'?main:state.d5tab==='parts'?parts:'<h2>精製</h2><div class="pending" style="padding:28px;text-align:center;font-size:22px">Coming soon</div>';
 document.querySelectorAll('[data-d5tab]').forEach(b=>b.classList.toggle('sel',b.dataset.d5tab===state.d5tab));
 let pt=0;for(const item of mats())pt+=v2num(state.d5use[item.key])*item.rate;
 $('d5result').textContent=fmt(pt)+' Pt（手動素材試算）';
}

function v2Reflect(day){if(v2num(state.d1cap)>100000000||v2num(state.d67remaining)>100000000){alert('1億Ptを超える残り枠が入力されています。');return;}const calc3=v2CalcDay3(),t=v2kitTotals();if(day==='d4'&&(t.metal>v2num(state.metal)||t.steel>v2num(state.steel))){alert('乗り物の必要素材が保有数を超えています。');return;}if(day==='d5'){alert('装備・パーツ強化の必要素材データが不足しているため、手動素材使用試算は総合計画に反映しません。');return;}
 const points={d1:v2num(state.d1current)+v2day1calc().fromTraining,d2:day2total(),d3:calc3.points,d4:Math.min(100000000,t.pt),d67:v2num(state.d67current)+day67calc().total};
 const extra=day==='d1'?{prep:v2day1calc().prep,usedMinutes:v2day1calc().usedMinutes}:day==='d3'?{usedMinutes:calc3.used}:{};
 state.dayPoints[day]={pt:points[day],...extra,updated:new Date().toISOString()};persist();renderTop();alert('総合ダッシュボードに反映しました。');}
// Install overrides after preserving original function references.
renderInitial=v2RenderInitial;
renderAll=v2RenderAll;
renderTop=v2RenderTop;
renderKits=v2RenderKits;
renderD5Result=v2RenderD5Result;
reflect=v2Reflect;
// Initialize additional UI elements after the original script has run.
v2initState();
// Day 1 owns its reverse-calculation summary and reflect button; no legacy approximate button.
renderInitial();
// For elements generated in V2, intercept clicks before original event handlers.
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='d4optimize'){v2Optimize();return;}
 if(b.id==='d3maxBtn'){const reserve=state.d3reserve?Math.ceil(Math.min(100000000,v2num(state.d67remaining))/200):0;const available=Math.max(0,v2num(state.speedTraining)+v2num(state.speedUniversal)-v2num(state.dayPoints?.d1?.usedMinutes));state.d3max=Math.max(0,available-reserve);persist();document.querySelector('[data-state="d3max"]').value=state.d3max;renderAll();e.stopImmediatePropagation();return;}
 if(b.dataset.kitmove!==undefined){const i=Number(b.dataset.kitmove),j=state.selected.indexOf(i),target=j+Number(b.dataset.dir);if(j>=0&&target>=0&&target<state.selected.length){[state.selected[j],state.selected[target]]=[state.selected[target],state.selected[j]];persist();v2Optimize();}e.stopImmediatePropagation();return;}
 if(b.dataset.d3mode){state.d3mode=b.dataset.d3mode;if(state.d3mode==='max'){const reserve=state.d3reserve?Math.ceil(Math.min(100000000,v2num(state.d67remaining))/200):0;state.d3max=Math.max(0,v2num(state.speedTraining)+v2num(state.speedUniversal)-v2num(state.dayPoints?.d1?.usedMinutes)-reserve);const field=document.querySelector('[data-state="d3max"]');if(field)field.value=state.d3max;}persist();v2ChangeUi();renderAll();return;}
 if(b.dataset.gkitAdvance!==undefined){const i=Number(b.dataset.gkitAdvance),delta=Number(b.dataset.gkitOffset);if(b.dataset.gkitMode==='status'){const k=state.kits[i],data=WORKSHOP_DATA[`${i+1}${k.rank}`]||[];const first=1,idx=Math.max(first,Math.min(data.length-1,toStage({...k,i})+delta));if(data[idx]){const display=gameWorkshopStage(data[idx]);k.lvl=display.lvl;k.step=display.step;k.maxed=!!display.max;delete state.plans[i];}}else{const k=kitVal(i);state.plans[i]=Math.max(k.start,Math.min(k.data.length-1,k.end+delta));}persist();if(b.dataset.gkitMode==='status')renderInitial();else renderKits();return;}
 if(b.dataset.gkitRank!==undefined){const i=Number(b.dataset.gkitRank),rank=b.dataset.rank;if(state.kits[i].rank!==rank){state.kits[i]={rank,lvl:1,step:1};delete state.plans[i];persist();renderInitial();}return;}
 if(b.dataset.equipSelect!==undefined){state.equipSelected=Number(b.dataset.equipSelect);persist();renderD5Result();return;}
},true);
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.kitselect!==undefined){const i=Number(el.dataset.kitselect);state.selected=el.checked?[...state.selected.filter(x=>x!==i),i]:state.selected.filter(x=>x!==i);persist();v2Optimize();e.stopImmediatePropagation();return;}
 if(el.dataset.state==='metal'||el.dataset.state==='steel'){state[el.dataset.state]=v2num(el.value);persist();v2Optimize();return;}
 if(el.dataset.equipStar!==undefined){state.equipmentStars[Number(el.dataset.equipStar)]=Number(el.value);persist();renderD5Result();return;}
 if(el.dataset.partQuality!==undefined){state.partStates[Number(el.dataset.partQuality)].quality=el.value;persist();renderD5Result();return;}
 if(el.dataset.partStar!==undefined){state.partStates[Number(el.dataset.partStar)].star=Number(el.value);persist();renderD5Result();return;}
 if(el.dataset.bonus!==undefined){state.bonuses[el.dataset.bonus]=Number(el.value);persist();renderTop();return;}
 if(el.dataset.state&&el.classList.contains('comma-input')){state[el.dataset.state]=v2num(el.value);el.value=v2display(state[el.dataset.state]);persist();renderAll();return;}
},true);
// During editing show comma separators without waiting for blur.
document.addEventListener('input',e=>{const el=e.target;if(!el.matches('input.comma-input'))return;const cursor=el.selectionStart,digitsBefore=el.value.slice(0,cursor).replace(/\D/g,'').length;const digits=el.value.replace(/\D/g,'');el.value=digits?Number(digits).toLocaleString('ja-JP'):'';let i=0,pos=0;for(;pos<el.value.length;pos++){if(/\d/.test(el.value[pos]))i++;if(i===digitsBefore){pos++;break;}}try{el.setSelectionRange(pos,pos)}catch{};if(['d1cap','d67remaining'].includes(el.dataset.state)){const err=$(el.dataset.state==='d1cap'?'d1capError':'d67capError');err.classList.toggle('hidden',v2num(el.value)<=100000000);}},false);
// d3 MAX button follows the reserve policy, unchanged in concept.
const d3reserveCheckbox=document.querySelector('[data-check="d3reserve"]');if(d3reserveCheckbox)d3reserveCheckbox.checked=state.d3reserve;
const myUpdated=$('myStats');
if(myUpdated){const note=document.createElement('div');note.className='hint';note.textContent='ゲームと同じ5分割ゲージでランク・レベル・進行度を登録できます。装備7か所・パーツ21か所もこの画面で保存します。';$('kitStatus').before(note);}
renderAll();

// Handle unlocked Tier BEFORE later day-specific capture listeners read the state.
// Delaying the update to a microtask let those listeners render the PREVIOUS Tier
// (sometimes a full selection behind). Keep the same saved key for compatibility.
document.addEventListener('change',event=>{
 const el=event.target;
 if(!el.matches?.('select[data-state="tier"]'))return;
 const tier=Math.max(4,Math.min(6,Number(el.value)||6));
 state.tier=tier;
 // The day-1 field follows the unlocked Tier only until manually overridden.
 if(state.d1PreTierAuto===true)state.d1PreTier=tier-1;
 persist();
 v2RenderSoldiers();
},true);
