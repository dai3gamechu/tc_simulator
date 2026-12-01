'use strict';
const KEY='dls-tc-full-ui-prototype-v1';
const kitNames=['エンジン改造キット','小型装甲キット','小型火器管制','小型武器キット','小型防御','パワー改造テック'];
const kinds=['騎兵','射撃兵','歩兵'];
const defaultState={speed:94.4,tier:6,soldiers:[0,0,0,0],speedTraining:0,speedUniversal:0,speedBuild:0,speedResearch:0,speedHealing:0,metal:0,steel:0,heroCore:0,heroShard:0,
 kits:[{rank:'III',lvl:1,step:1},{rank:'III',lvl:1,step:1},{rank:'III',lvl:1,step:1},{rank:'III',lvl:20,step:3},{rank:'III',lvl:1,step:1},{rank:'III',lvl:19,step:1}], selected:[3,5],plans:{}, dayPoints:{},
 d1speed:94.4,d1target:30000000,d1cap:100000000,d1Troops:[[6,22000],[6,22000],[6,22000]],d1custom:false,
 d2spins:0,d2search:0,d2advanced:0,d2core:0,d2shards:0,d2file:0,d2current:0,
 d3current:0,d3target:30000000,d3max:0,d3finished:false,d67remaining:100000000,d67magic:0,d67cards:0,d67arrows:0,d5use:{},d5tab:'equip',myTab:'stats',d4mode:'recommended',theme:'dark',equipQuality:Array(8).fill('無色'),matHold:{}};
function deepCopy(x){return JSON.parse(JSON.stringify(x));}
let state=deepCopy(defaultState);
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')state={...state,...s,kits:s.kits?.length===6?s.kits:state.kits,d5use:s.d5use||{},matHold:s.matHold||{},dayPoints:s.dayPoints||{}};}catch(e){}
// T4 is the minimum selectable unlock tier; preserve other saved fields.
state.tier=Math.max(4,Math.min(6,Math.floor(Number(state.tier)||6)));
// One-time compatibility correction: internal progress is 0..4; game-visible progress is 1..5.
// Existing saved rank/level/progress are treated as the values the player entered, NOT shifted.
// Saved planned row indexes are unchanged; they already point to the correct internal state.
if(!state.workshopStageMappingV2){
 for(const k of state.kits||[]){k.lvl=Math.max(1,Math.floor(Number(k.lvl)||1));k.step=Math.max(1,Math.min(5,Math.floor(Number(k.step)||1)));}
 state.workshopStageMappingV2=true;
 try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){/* local storage unavailable */}
}
const n=v=>Math.max(0,Number(v)||0),fmt=v=>Math.round(v).toLocaleString('ja-JP'),escapeHTML=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const $=x=>document.getElementById(x);
const changeState=(key,val)=>{state[key]=val;persist();};
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function inputField(label,key,description='',max){return `<label class="field">${label}${description?`<small class="note-small">　${description}</small>`:''}<input type="number" min="0" ${max?`max="${max}"`:''} data-state="${key}" value="${escapeHTML(state[key]??0)}"></label>`;}
function line(a,b){return `<div class="line"><span>${a}</span><strong>${b}</strong></div>`;}
const d2Fields=[['ラッキールーレット','d2spins',132000],['普通探索','d2search',1000],['高級探索','d2advanced',8000],['エネルギーコア','d2core',15000],['金のヒーロー欠片','d2shards',10000],['精巧なヤスリ','d2file',10800]];
const d67Fields=[['マジックチケット','d67magic',12700],['武器庫カード','d67cards',12000],['矢','d67arrows',15000]];
function inputGrouped(arr){return arr.map(([name,key,rate])=>`<div class="kitrow"><div><strong>${name}</strong><div class="note-small">${fmt(rate)} Pt／個</div></div><input style="width:110px;background:var(--panel);color:var(--ink);border:1px solid var(--edge);border-radius:7px;padding:10px" type="number" min="0" data-state="${key}" value="${escapeHTML(state[key]??0)}"></div>`).join('');}
function renderInitial(){
 $('d2Inputs').innerHTML=inputGrouped(d2Fields); $('d67Inputs').innerHTML=inputGrouped(d67Fields);
 $('d1troops').innerHTML=kinds.map((k,i)=>`<div class="status-kit"><h3>${k}</h3><small>最終仕込みTier</small><select data-troop-tier="${i}">${[3,4,5,6].map(t=>`<option value="${t}" ${state.d1Troops[i][0]===t?'selected':''}>T${t}</option>`).join('')}</select><small>兵士数</small><input type="number" min="0" data-troop-count="${i}" value="${state.d1Troops[i][1]}"></div>`).join('');
 $('soldierInputs').innerHTML=`<div class="matgrid">${[3,4,5,6].map((t,i)=>`<label>T${t} 所持兵士数<input type="number" data-soldier="${i}" min="0" value="${n(state.soldiers[i])}"></label>`).join('')}</div>`;
 $('speedInputs').innerHTML=inputField('訓練専用（分）','speedTraining')+inputField('汎用（分）','speedUniversal')+`<div class="hint">建築・研究・治療の残量は計算対象外です。実際に使えるかどうかは事前にゲーム内で判断してください。</div>`;
 $('carInputs').innerHTML=inputField('プレミアム金属','metal')+inputField('ハイカーボンスチール','steel');
 $('heroInputs').innerHTML=inputField('エネルギーコア','heroCore')+inputField('金のヒーロー欠片','heroShard');
 $('kitStatus').innerHTML=kitNames.map((name,i)=>`<div class="status-kit"><h3>${name}</h3><div class="row"><div><small>ランク</small><select data-kit-rank="${i}">${['I','II','III'].map(x=>`<option ${state.kits[i].rank===x?'selected':''}>${x}</option>`).join('')}</select></div><div><small>現在Lv</small><input type="number" min="1" data-kit-level="${i}" value="${state.kits[i].lvl}"></div></div><small>現在の段階：${state.kits[i].step}/5</small><div class="counter">${['解放','2','3','4','5'].map((x,j)=>`<button data-kit-step="${i}" data-step="${j+1}" class="${j<state.kits[i].step?'on':''}">${x}</button>`).join('')}</div></div>`).join('');
 // 装備フォームは iframe 統合版を維持するため再生成しない。
 renderMaterials();renderAll();
}
const rarities=['ベーシック','ジェネラル','プレミアム','エリート','レジェンド'];
const materialRates=[['高分子',[3750,11250,33750,101250,303750]],['セラミック',[750,2250,6750,20250,60750]],['ポリカーボネット',[750,2250,6750,20250,60750]],['弾倉',[750,2250,6750,20250,60750]],['防御用生地',[200]],['カーボン',[2000]]];
function mats(){let out=[];for(const [name,rates] of materialRates)for(let i=0;i<rates.length;i++){let key=`${name}:${i}`;out.push({key,label:rates.length===1?name:`${name}・${rarities[i]}`,rate:rates[i]});}return out;}
function renderMaterials(){const fields=mats();$('d5Material').innerHTML=`<div class="matgrid">${fields.map(({key,label,rate})=>`<label>${label}<div class="note-small">${fmt(rate)} Pt／個</div><input type="number" min="0" data-d5use="${key}" value="${n(state.d5use[key])||0}"></label>`).join('')}</div>`;$('materialHoldings').innerHTML=`<div class="matgrid">${fields.map(({key,label})=>`<label>${label}<input type="number" min="0" data-mathold="${key}" value="${n(state.matHold[key])||0}"></label>`).join('')}</div>`;}
function day2total(){return n(state.d2current)+d2Fields.reduce((a,[,k,r])=>a+n(state[k])*r,0);}
function day67calc(){const need=Math.min(100000000,n(state.d67remaining));const req=Math.ceil(need/200);const remaining=Math.max(0,n(state.speedTraining)+n(state.speedUniversal));const available=Math.min(req,remaining);const speedpt=Math.min(need,available*200);const extras=d67Fields.reduce((a,[,k,r])=>a+n(state[k])*r,0);return {need,req,remaining,available,speedpt,extras,total:speedpt+extras};}
function renderAll(){
 $('d2result').textContent=fmt(day2total())+' Pt';$('d2Breakdown').innerHTML=d2Fields.map(([name,key,rate])=>line(name,fmt(n(state[key])*rate)+' Pt')).join('');
 const c=day67calc();$('d67speed').innerHTML=`<div class="breakdown">${line('残り枠を満たす必要時間',fmt(c.req)+' 分')}${line('登録済み訓練＋汎用',fmt(c.remaining)+' 分')}${line('試算で使用する時間',fmt(c.available)+' 分')}${line('スピードアップ獲得Pt',fmt(c.speedpt)+' Pt')}</div>${c.remaining<c.req?'<div class="pending">保有スピードアップが不足しています（登録値に基づく判定）。</div>':''}`;
 $('d67total').textContent=fmt(c.total)+' Pt';$('d67breakdown').innerHTML=line('訓練・汎用スピードアップ',fmt(c.speedpt)+' Pt')+d67Fields.map(([name,key,r])=>line(name,fmt(n(state[key])*r)+' Pt')).join('');
 $('d3overview').innerHTML=line('水曜日の現在獲得Pt',fmt(n(state.d3current))+' Pt')+line('仕込み予定Pt',state.dayPoints.d1?fmt(n(state.dayPoints.d1.prep||0))+' Pt':'未登録（0 Pt）')+line('仕込みの今後加算分',state.d3finished?'0 Pt':(state.dayPoints.d1?fmt(n(state.dayPoints.d1.prep||0))+' Pt':'0 Pt'))+line('目標までの不足Pt（仕込みを控除）',fmt(Math.max(0,n(state.d3target)-n(state.d3current)-(state.d3finished?0:n(state.dayPoints.d1?.prep))))+' Pt');
 renderTop();renderKits();renderD5Result();
}
function renderTop(){const d=[['d1','1日目','スピードアップ','仕込み3キュー＋事前訓練'],['d2','2日目','ヒーロー','ルーレット・探索・コア・欠片・ヤスリ'],['d3','3日目','兵士訓練','仕込み完了・昇格・新規訓練'],['d4','4日目','乗り物強化','6か所の中から強化対象を選択'],['d5','5日目','装備・パーツ','装備8か所・パーツ24か所'],['d67','6～7日目','オールスター','残りのスピードアップ枠＋その他']];let total=0,count=0;for(const x of Object.values(state.dayPoints)){if(x&&Number.isFinite(x.pt)){total+=x.pt;count++;}}$('allTotal').textContent=fmt(total)+' Pt';$('plannedCount').textContent=count+' / 6';$('speedRemain').textContent=fmt(Math.max(0,n(state.speedTraining)+n(state.speedUniversal)-n(state.dayPoints.d1?.usedMinutes)-n(state.dayPoints.d3?.usedMinutes)))+' 分';$('dayCards').innerHTML=d.map(([key,day,name,desc])=>`<div class="day-card"><div class="date">${day} · ${state.dayPoints[key]?'反映済み':'未反映'}</div><strong>${name}</strong><div class="points">${state.dayPoints[key]?fmt(state.dayPoints[key].pt)+' Pt':'— Pt'}</div><p>${desc}</p><button data-go="${key}">${state.dayPoints[key]?'計画を見る・修正する':'計算画面を開く'}　→</button></div>`).join('');}
function toStage(s){const data=WORKSHOP_DATA[`${s.i+1}${s.rank}`]||[];if(data.length<=1)return 0;const lv=Math.max(1,Math.floor(Number(s.lvl)||1));const step=Math.max(1,Math.min(5,Math.floor(Number(s.step)||1)));if(s.maxed&&s.rank==='III'&&data.length===127)return 126;return Math.max(1,Math.min(data.length-1,(lv-1)*5+step));}
function stageFmt(item,idx){const d=WORKSHOP_DATA[`${idx+1}${item.rank}`];const row=d?.[idx>=0?0:0];return `${item.rank}・Lv${item.lvl}・${item.step}/5`;}
function kitVal(i){const s=state.kits[i],data=WORKSHOP_DATA[`${i+1}${s.rank}`]||[];const start=toStage({...s,i});const end=Math.min(data.length-1,Math.max(start,state.plans[i]??start));const from=data[start],to=data[end];let metal=0,steel=0,blueprint=0;for(let z=start;z<end;z++){metal+=n(data[z][4]);steel+=n(data[z][5]);blueprint+=n(data[z][6]);}return {s,data,start,end,from,to,metal,steel,blueprint,pt:Math.max(0,(n(to?.[3])-n(from?.[3]))*150)};}
function gameWorkshopStage(row){if(!row||Number(row[0])<1)return null;const ix=Number(row[0]);if(ix===126)return {lvl:25,step:5,max:true};return {lvl:Math.ceil(ix/5),step:((ix-1)%5)+1,max:false};}
function stageState(i,idx){let data=WORKSHOP_DATA[`${i+1}${state.kits[i].rank}`]||[];let row=data[idx];const display=gameWorkshopStage(row);return display?`${state.kits[i].rank}・Lv${display.lvl}・${display.step}/5`:'データなし';}
function renderKits(){const sorted=state.selected.filter(x=>x>=0&&x<6);$('kitOrder').innerHTML=kitNames.map((name,i)=>{const pos=sorted.indexOf(i);return `<div class="kitrow"><div class="rank"><input type="checkbox" data-kitselect="${i}" ${pos>=0?'checked':''}><div><strong>${name}</strong><div class="note-small">${state.kits[i].rank}・Lv${state.kits[i].lvl}・${state.kits[i].step}/5</div></div></div><div class="control">${pos>=0?`<span class="pill">優先${pos+1}</span><button class="sqbtn" data-kitmove="${i}" data-dir="-1" ${pos===0?'disabled':''}>↑</button><button class="sqbtn" data-kitmove="${i}" data-dir="1" ${pos===sorted.length-1?'disabled':''}>↓</button>`:''}</div></div>`;}).join('');
 let metal=0,steel=0,blueprint=0,pt=0;let html='';for(const i of sorted){const k=kitVal(i);metal+=k.metal;steel+=k.steel;blueprint+=k.blueprint;pt+=k.pt;html+=`<article class="planrow"><header><strong>${kitNames[i]}</strong><div class="ctrls"><button class="sqbtn" data-kitstep="${i}" data-add="-1" ${k.end===k.start?'disabled':''}>－</button><span class="note-small">微調整</span><button class="sqbtn" data-kitstep="${i}" data-add="1" ${k.end>=k.data.length-1?'disabled':''}>＋</button></div></header><div class="diff"><span>現在：${stageState(i,k.start)}</span><b>→</b><span>予定：${stageState(i,k.end)}</span></div><div class="mini-stat"><div><small>必要資材（2種）</small>金属 ${fmt(k.metal)} ／ 鋼 ${fmt(k.steel)}</div><div><small>獲得予定Pt</small><strong>+${fmt(k.pt)} Pt</strong></div></div>${k.blueprint?`<div class="note-small">Excel参考：III図面 ${fmt(k.blueprint)}（仕様未確認）</div>`:''}</article>`;}
 $('kitPlans').innerHTML=html||'<div class="hint">強化対象を選択してください。</div>';
 $('d4Budget').innerHTML=`<div class="breakdown">${line('プレミアム金属（保有）',fmt(n(state.metal)))}${line('ハイカーボンスチール（保有）',fmt(n(state.steel)))}</div><button class="subtle wide" data-go="my">保有資材を編集する →</button>`;
 $('d4summary').innerHTML=`<div class="breakdown">${line('必要プレミアム金属',fmt(metal))}${line('必要ハイカーボンスチール',fmt(steel))}${line('必要III図面（参考）',fmt(blueprint))}${line('増加戦力からの理論Pt',fmt(pt)+' Pt')}${line('TC獲得Pt（1億上限）',fmt(Math.min(pt,100000000))+' Pt')}${line('上限超過分',fmt(Math.max(0,pt-100000000))+' Pt')}</div>${metal>n(state.metal)||steel>n(state.steel)?'<div class="pending">資材が不足しています。</div>':''}`;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('sel',b.dataset.mode===state.d4mode));
}
function renderD5Result(){let sum=0;for(const m of mats())sum+=n(state.d5use[m.key])*m.rate;$('d5result').textContent=fmt(sum)+' Pt';const content={equip:`<h2>装備の強化（8種類）</h2><p class="muted">無色から段階的に強化。装備の品質・現在状態から目標状態への計算は必要資材データを照合して実装します。</p><div class="equipment-grid">${['🪖','🥽','🦺','🧤','🛡️','🥾','🎒','⚔️'].map((x,i)=>`<div class="equipment-slot"><div class="ico">${x}</div>装備 ${i+1}<div class="note-small">${state.equipQuality[i]}</div></div>`).join('')}</div><div class="pending">装備強化の必要素材数：未接続</div>`,parts:`<h2>パーツの強化（24か所）</h2><p class="muted">8装備 × 3パーツ。ロープ・コンパス・水筒は必要素材が多いグループ。パーツ名および素材消費テーブルは実装前に照合します。</p><div class="kit-status-grid">${Array.from({length:8},(_,i)=>`<div class="status-kit"><h3>装備 ${i+1}</h3><div class="counter" style="grid-template-columns:repeat(3,1fr)"><button>パーツ1</button><button>パーツ2</button><button>パーツ3</button></div></div>`).join('')}</div><div class="pending">パーツ強化の必要素材数：未接続</div>`,refine:`<h2>精製</h2><div class="pending" style="font-size:18px;text-align:center;padding:35px">Coming soon</div><p>精製の強化素材データが未収集のため、初期リリースの計算対象には含めません。</p>`};$('d5tabcontent').innerHTML=content[state.d5tab];document.querySelectorAll('[data-d5tab]').forEach(b=>b.classList.toggle('sel',b.dataset.d5tab===state.d5tab));}
function showPage(page, navigation = 'push'){if(!$(page))return;document.querySelectorAll('.page').forEach(e=>e.classList.toggle('active',e.id===page));document.querySelectorAll('[data-page]').forEach(e=>e.classList.toggle('active',e.dataset.page===page));const labels={top:['TC総合ダッシュボード','7日間の計画を一か所で確認。各日の計算結果を反映して、総合獲得Ptを試算します。'],d1:['1日目｜スピードアップ','事前の訓練でPtを獲得し、3日目のために訓練キューを仕込みます。'],d2:['2日目｜ヒーロー','6種類の使用予定数と現在の獲得Ptから、2日目の合計を計算します。'],d3:['3日目｜兵士訓練','1日目の仕込み完了、兵士昇格、新規訓練を計画します。'],d4:['4日目｜乗り物強化','強化するキットを選び、資材と獲得Ptを確認します。'],d5:['5日目｜装備・パーツ','装備とパーツの強化を計画。精製はComing soonです。'],d67:['6～7日目｜オールスター','残りのスピードアップ枠を訓練用・汎用で獲得する計画です。'],my:['マイデータ','入力しなくても各日を試算できます。登録値は複数日に共有されます。']};$('heading').textContent=labels[page][0];$('subtitle').textContent=labels[page][1];$('crumb').textContent='TC EVENT / '+page.toUpperCase();// URLは履歴APIで更新し、同名idへの自動アンカースクロールを防ぐ。
const targetUrl = page === 'top' ? location.pathname + location.search : '#' + page;
if (navigation === 'replace') history.replaceState(null, '', targetUrl);
else if (navigation !== 'history' && (location.hash !== '#' + page || page === 'top')) history.pushState(null, '', targetUrl);
window.scrollTo(0, 0);
requestAnimationFrame(() => window.scrollTo(0, 0));}
function renderThemes(){document.body.classList.toggle('light',state.theme==='light');}
function switchMy(tab){state.myTab=tab;$('myStats').classList.toggle('hidden',tab!=='stats');$('myMaterials').classList.toggle('hidden',tab!=='materials');document.querySelectorAll('[data-mytab]').forEach(b=>b.classList.toggle('sel',b.dataset.mytab===tab));persist();}
function advanceKit(i,d){let k=kitVal(i);state.plans[i]=Math.max(k.start,Math.min(k.data.length-1,k.end+d));persist();renderKits();}
function reflect(day){const totals={d2:day2total(),d67:day67calc().total,d5:mats().reduce((a,m)=>a+n(state.d5use[m.key])*m.rate,0)};state.dayPoints[day]={pt:totals[day],updated:new Date().toISOString()};persist();renderTop();alert('今回の試算を総合ダッシュボードに反映しました。');}
function exportJSON(){const b=new Blob([JSON.stringify({format:'DLS_TC_UI_PROTOTYPE',version:1,state},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tc_prototype_backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('popstate',()=>{showPage(location.hash.slice(1)||'top','history');});
window.addEventListener('hashchange',()=>{showPage(location.hash.slice(1)||'top','history');});
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-go]');if(!b)return;if(b.dataset.page)showPage(b.dataset.page);if(b.dataset.go)showPage(b.dataset.go);if(b.dataset.reflect)reflect(b.dataset.reflect);
 if(b.dataset.kitmove){let i=+b.dataset.kitmove,j=state.selected.indexOf(i),t=j+(+b.dataset.dir);if(t>=0&&t<state.selected.length){[state.selected[j],state.selected[t]]=[state.selected[t],state.selected[j]];persist();renderKits();}}
 if(b.dataset.kitstep)advanceKit(+b.dataset.kitstep,+b.dataset.add);
 if(b.dataset.kitStep!==undefined){const i=+b.dataset.kitStep;state.kits[i].step=+b.dataset.step;state.kits[i].maxed=false;delete state.plans[i];persist();renderInitial();}
 if(b.dataset.mode){state.d4mode=b.dataset.mode;persist();renderKits();}
 if(b.dataset.d5tab){state.d5tab=b.dataset.d5tab;persist();renderD5Result();}
 if(b.dataset.mytab)switchMy(b.dataset.mytab);
 if(b.id==='d3maxBtn'){const desired=Math.min(100000000,n(state.d67remaining));const reserve=Math.ceil(desired/200);const currently=Math.max(0,n(state.speedTraining)+n(state.speedUniversal)-n(state.dayPoints.d1?.usedMinutes));state.d3max=Math.max(0,currently-reserve);persist();document.querySelector('[data-state="d3max"]').value=state.d3max;renderAll();}
 if(b.id==='themeBtn'){state.theme=state.theme==='light'?'dark':'light';persist();renderThemes();}
 if(b.id==='saveBtn')exportJSON();
});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.state){const key=el.dataset.state;state[key]=key==='tier'?Number(el.value):el.value;persist();renderAll();}if(el.dataset.check){state[el.dataset.check]=el.checked;persist();renderAll();}
 if(el.dataset.kitselect!==undefined){const i=+el.dataset.kitselect;state.selected=el.checked?[...state.selected,i]:state.selected.filter(x=>x!==i);persist();renderKits();}
 if(el.dataset.kitRank!==undefined||el.dataset.kitLevel!==undefined){const i=+(el.dataset.kitRank??el.dataset.kitLevel);if(el.dataset.kitRank!==undefined){state.kits[i].rank=el.value;state.kits[i].lvl=1;state.kits[i].step=1;state.kits[i].maxed=false;}else{state.kits[i].lvl=Math.max(1,Math.floor(n(el.value)));state.kits[i].step=1;state.kits[i].maxed=false;}delete state.plans[i];persist();renderInitial();}
 if(el.dataset.troopTier!==undefined)state.d1Troops[+el.dataset.troopTier][0]=+el.value;
 if(el.dataset.troopCount!==undefined)state.d1Troops[+el.dataset.troopCount][1]=n(el.value);
 if(el.dataset.soldier!==undefined)state.soldiers[+el.dataset.soldier]=n(el.value);
 if(el.dataset.equipQuality!==undefined)state.equipQuality[+el.dataset.equipQuality]=el.value;
 if(el.dataset.d5use!==undefined){state.d5use[el.dataset.d5use]=n(el.value);renderD5Result();}
 if(el.dataset.mathold!==undefined)state.matHold[el.dataset.mathold]=n(el.value);
 persist();});
$('importFile').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{const j=JSON.parse(await f.text());if(j.format!=='DLS_TC_UI_PROTOTYPE'||!j.state)throw Error('対応していないバックアップ形式です');state={...deepCopy(defaultState),...j.state};persist();location.reload();}catch(err){alert('読み込めませんでした：'+err.message);}finally{e.target.value='';}});
renderInitial();renderThemes();switchMy(state.myTab);showPage(location.hash.slice(1)||'top','replace');
