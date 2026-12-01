'use strict';
/* Reset only the selected day's working plan. Reflected and confirmed total results stay untouched. */
(function(){
  const days={d1:'1日目',d2:'2日目',d3:'3日目',d4:'4日目',d5:'5日目',d67:'6～7日目'};
  const ownKeys={
    d1:['d1current','d1cap','d1Troops','d1PlanMode','d1PreTier','d1PreTierAuto','d1speed','d1SpeedEdited','d1SpeedInitialized','d1target','d1custom'],
    d2:['d2current','d2spins','d2search','d2advanced','d2core','d2shards','d2file'],
    d3:['d3current','d3target','d3max','d3finished','d3mode','d3reserve','d3TrainTier','d3TrainCountOverride','d3CandidateOverrides','d3TimeMode','d3MaxUserEdited','d3speed','d3SpeedEdited','d3SpeedInitialized'],
    d4:['d4current','d4cap','d4mode','d4optStatus','selected','plans'],
    d5:['d5current','d5items','d5priority','d5ends','d5message','d5tab','d5use'],
    d67:['d67current','d67target','d67remaining','d67magic','d67cards','d67arrows','d67speed','d67SpeedEdited','d67SpeedInitialized','d67PlansNew','d67NextRowId']
  };
  function resetPlan(day){
    for(const key of ownKeys[day])delete state[key];
    if(day==='d1'){
      state.d1current=0;state.d1cap=100000000;
      state.d1Troops=Array.from({length:3},()=>[Math.max(4,Math.min(6,Number(state.tier)||6)),22000]);
      state.d1PlanMode='cap';state.d1PreTier=Math.max(3,(Number(state.tier)||6)-1);
      state.d1PreTierAuto=true;state.d1speed=Number(state.speed)||0;state.d1SpeedInitialized=true;state.d1SpeedEdited=false;
    }
    if(day==='d2'){
      for(const key of ['d2current','d2spins','d2search','d2advanced','d2core','d2shards','d2file'])state[key]=0;
    }
    if(day==='d3'){
      state.d3current=0;state.d3target=30000000;state.d3mode='max';state.d3reserve=true;
      state.d3TrainCountOverride=null;state.d3CandidateOverrides={};state.d3TrainTier=Number(state.tier)||6;
      state.d3TimeMode='min';state.d3MaxUserEdited=false;state.d3speed=Number(state.speed)||0;
      state.d3SpeedEdited=false;state.d3SpeedInitialized=true;
    }
    if(day==='d4'){
      state.d4current=0;state.d4cap=100000000;state.d4mode='recommended';state.d4optStatus='';
      state.selected=[];state.plans={};
    }
    if(day==='d5'){
      state.d5current=0;state.d5items={};state.d5priority=[];state.d5ends={};state.d5message='';state.d5tab='equip';state.d5use={};
    }
    if(day==='d67'){
      state.d67current=0;state.d67target=0;state.d67remaining=100000000;
      state.d67magic=0;state.d67cards=0;state.d67arrows=0;
      state.d67speed=Number(state.speed)||0;state.d67SpeedEdited=false;state.d67SpeedInitialized=true;
      state.d67PlansNew=[];state.d67NextRowId=0;
    }
    // Intentionally do NOT modify state.dayPoints, state.dayActuals,
    // state.dayActualDrafts, state.bonuses, or any My Data values.
    persist();
    // A full page redraw reinitializes the per-day JS modules and their local controls.
    // The current day is restored from the existing #d1 / #d2 / ... hash.
    location.reload();
  }
  for(const [day,title] of Object.entries(days)){
    const page=document.getElementById(day);if(!page)continue;
    const header=page.querySelector('.page-label');if(!header)continue;
    const wrap=document.createElement('div');wrap.className='tc-day-reset-header';
    header.parentNode.insertBefore(wrap,header);wrap.appendChild(header);
    const button=document.createElement('button');button.type='button';button.className='tc-day-reset-button';
    button.textContent='計画をリセット';button.setAttribute('aria-label',`${title}の計画をリセット`);
    wrap.appendChild(button);
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      const ok=confirm(`${title}のシミュレーション入力をリセットしますか？\n\nこの日だけを初期状態に戻します。\n・総合ダッシュボードの反映済み計画Pt・確定実績は残ります。\n・マイデータと他の日程の計画も残ります。\n\nこの操作は元に戻せません。`);
      if(ok)resetPlan(day);
    });
  }
})();
