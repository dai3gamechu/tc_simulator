/* Soldier holdings formatting: no changes to canonical state, keys or formulas. */
'use strict';
(function(){
 const match=el=>el instanceof HTMLInputElement&&el.matches('#soldierInputs input[data-soldier]');
 const val=el=>{const digits=el.value.replace(/[^0-9]/g,'');const num=Number(digits||'0');return Number.isSafeInteger(num)?num:0;};
 function format(el){
   const before=el.selectionStart??el.value.length;
   const digitsBefore=el.value.slice(0,before).replace(/\D/g,'').length;
   const digits=el.value.replace(/\D/g,'');
   const number=val(el);
   const formatted=digits?number.toLocaleString('ja-JP'):'';
   el.value=formatted;
   let p=0,count=0;
   if(digitsBefore){while(p<formatted.length&&count<digitsBefore){if(/\d/.test(formatted[p]))count++;p++;}}
   try{el.setSelectionRange(p,p)}catch(_){/* selection not supported */}
 }
 document.addEventListener('input',event=>{
   const el=event.target;if(!match(el))return;
   const idx=Number(el.dataset.soldier);state.soldiers[idx]=val(el);
   format(el);persist();renderAll();
   event.stopImmediatePropagation();
 },true);
 document.addEventListener('change',event=>{
   const el=event.target;if(!match(el))return;
   state.soldiers[Number(el.dataset.soldier)]=val(el);
   el.value=state.soldiers[Number(el.dataset.soldier)].toLocaleString('ja-JP');
   persist();renderAll();event.stopImmediatePropagation();
 },true);
})();
