/* Overall dashboard: planned points and confirmed actual results.
   Additive state only; does not modify the daily simulation engines. */
'use strict';
(function () {
  const DAYS = [
    ['d1','1日目','スピードアップ'],
    ['d2','2日目','ヒーロー'],
    ['d3','3日目','兵士訓練'],
    ['d4','4日目','乗り物強化'],
    ['d5','5日目','装備・パーツ'],
    ['d67','6～7日目','オールスター（合算）']
  ];
  const format = n => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('ja-JP');
  const number = value => Math.max(0, Math.floor(Number(String(value ?? '').replace(/,/g,'')) || 0));
  const valid = text => /^\d+$/.test(String(text ?? '').replace(/,/g,'').trim());
  const rankOptions = typeof V2_BONUS === 'undefined' ? [] : V2_BONUS;
  function ensureState() {
    if (!state.dayActuals || typeof state.dayActuals !== 'object' || Array.isArray(state.dayActuals)) state.dayActuals = {};
    if (!state.dayActualDrafts || typeof state.dayActualDrafts !== 'object' || Array.isArray(state.dayActualDrafts)) state.dayActualDrafts = {};
    if (!state.bonuses || typeof state.bonuses !== 'object') state.bonuses = {};
    if (!state.dayPoints || typeof state.dayPoints !== 'object') state.dayPoints = {};
  }
  function confirmed(key) {
    const record = state.dayActuals[key];
    return !!record && record.confirmed === true && Number.isFinite(Number(record.pt)) && Number(record.pt)>=0;
  }
  function plan(key) {
    const value = state.dayPoints[key]?.pt;
    return value !== undefined && value !== null && Number.isFinite(Number(value)) && Number(value)>=0 ? number(value) : null;
  }
  function effective(key) { return confirmed(key) ? number(state.dayActuals[key].pt) : plan(key); }
  function draft(key) {
    if (Object.prototype.hasOwnProperty.call(state.dayActualDrafts,key)) return state.dayActualDrafts[key];
    return confirmed(key) ? String(number(state.dayActuals[key].pt)) : '';
  }
  function status(key) {
    if (confirmed(key)) return ['確定','confirmed'];
    if (plan(key) !== null) return ['計画反映済み','planned'];
    return ['未入力','empty'];
  }
  function render() {
    ensureState();
    let sum = 0, count = 0;
    for (const [key] of DAYS) {
      const pt = effective(key);
      if (pt !== null) { sum += pt; count++; }
    }
    const bonus = DAYS.reduce((s,[key])=>s+(key === 'd67' ? 0 : number(state.bonuses[key])),0);
    $('allTotal').textContent = format(sum + bonus) + ' Pt';
    $('bonusTotal').textContent = '+' + format(bonus) + ' Pt';
    $('plannedCount').textContent = count + ' / 6';
    $('speedRemain').textContent = format(Math.max(0,number(state.speedTraining) + number(state.speedUniversal) - number(state.dayPoints.d1?.usedMinutes) - number(state.dayPoints.d3?.usedMinutes))) + ' 分';
    $('dayCards').innerHTML = DAYS.map(([key,day,title])=>{
      const [label,cls] = status(key), planned = plan(key), pt = effective(key), actual = confirmed(key);
      const d = draft(key);
      const clean = String(d).replace(/,/g,'');
      const input = valid(clean) ? format(number(clean)) : '';
      return `<article class="day-card overall-day-card">
        <div class="date">${day} <span class="overall-status ${cls}">${label}</span></div>
        <strong>${title}</strong>
        <div class="points">${pt !== null ? format(pt) + ' Pt' : '— Pt'}</div>
        ${actual ? `<div class="overall-plan-note">計画Pt：${planned !== null ? format(planned)+' Pt' : '未反映'} ／ 実績を集計中</div>` : `<div class="overall-plan-note">${planned !== null ? '計画Pt：'+format(planned)+' Pt' : '計画を使わず実績だけ入力できます'}</div>`}
        <div class="overall-actual-area">
          <label for="actual-${key}">実際の獲得Pt</label>
          <input type="text" inputmode="numeric" autocomplete="off" id="actual-${key}" data-overall-actual="${key}" placeholder="実績を入力" value="${input}" aria-label="${day}の実際の獲得Pt">
          <div class="overall-actual-buttons">
            <button type="button" data-overall-confirm="${key}" ${valid(clean)?'':'disabled'}>${actual?'実績を更新':'実績を確定'}</button>
            ${actual?`<button type="button" class="overall-release" data-overall-release="${key}">確定を解除</button>`:''}
          </div>
        </div>
        ${key === 'd67' ? `<div class="overall-no-rank"><span>デイリーランキング</span><div class="overall-no-rank-value">加算なし</div></div><div class="note-small">順位ボーナス：+0 Pt</div>` : `<label>デイリーランキング<select class="rank-select" data-bonus="${key}">${rankOptions.map(([v,label])=>`<option value="${v}" ${String(state.bonuses[key] || 0) === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label><div class="note-small">順位ボーナス：+${format(state.bonuses[key] || 0)} Pt</div>`}
        <button data-go="${key}">計算画面を開く →</button>
      </article>`;
    }).join('');
  }
  // Override only the TOP aggregator, preserving the original ranking-bonus inputs.
  renderTop = render;
  ensureState();
  document.addEventListener('input', e=>{
    const el = e.target;
    if (!el.dataset || el.dataset.overallActual === undefined) return;
    const key = el.dataset.overallActual;
    if (!DAYS.some(d=>d[0] === key)) return;
    const original = el.value;
    const cursor = el.selectionStart ?? original.length;
    const digitOffset = original.slice(0,cursor).replace(/\D/g,'').length;
    const digits = original.replace(/\D/g,'');
    state.dayActualDrafts[key] = digits;
    el.value = digits ? format(number(digits)) : '';
    let pos=0, seen=0;
    while (pos < el.value.length && seen < digitOffset) { if (/\d/.test(el.value[pos])) seen++; pos++; }
    try { el.setSelectionRange(pos,pos); } catch (_e) { /* unsupported input method */ }
    const confirm = document.querySelector(`[data-overall-confirm="${key}"]`);
    if (confirm) confirm.disabled = !valid(digits);
    persist();
  },true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    if (b.id === 'overallReset') {
      const message = '総合ダッシュボードをリセットします。\n\n削除するもの：\n・6日程の計画反映Pt\n・確定した実績Ptと入力途中の実績\n・デイリーランキングと順位ボーナス\n\n残るもの：\n・各日の計算画面で設定した内容\n・マイデータの兵士・資材・装備など\n\n次回のTCではマイデータの保有数を更新してから、必要な日程を再試算してください。\n\nリセットしますか？';
      if (!window.confirm(message)) return;
      // Reset only the six-date TOP summary; do not change individual calculators or My Data.
      state.dayPoints = {};
      state.dayActuals = {};
      state.dayActualDrafts = {};
      state.bonuses = {};
      persist();
      render();
      return;
    }
    const key = b.dataset.overallConfirm ?? b.dataset.overallRelease;
    if (key === undefined || !DAYS.some(d=>d[0] === key)) return;
    if (b.dataset.overallConfirm !== undefined) {
      const raw = draft(key);
      if (!valid(raw)) { alert('確定する実際の獲得Ptを入力してください。0 Ptも入力できます。'); return; }
      state.dayActuals[key] = {pt:number(raw),confirmed:true,updated:new Date().toISOString()};
      delete state.dayActualDrafts[key];
    } else {
      delete state.dayActuals[key];
      delete state.dayActualDrafts[key];
    }
    persist();
    render();
  },true);
  const title = document.querySelector('#top .metric:first-child span');
  if (title) title.textContent = '総合獲得Pt（計画＋確定）';
  const note = document.querySelector('#top .metric:first-child small');
  if (note) note.textContent = '確定済みは実績Pt、未確定は反映済み計画Ptを採用（順位ボーナス加算）';
  const plannedTitle = document.querySelector('#top .metric:nth-child(3) span');
  if (plannedTitle) plannedTitle.textContent = '入力済み日程';
  const topSteps = document.querySelector('#top .steps');
  if (topSteps) {
    const step4 = topSteps.children[3]?.querySelector('span');
    if (step4) step4.textContent = '日程終了後は総合画面で実際の獲得Ptを確定。計画がなくても実績だけ入力できます';
  }
  render();
})();
