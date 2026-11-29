/* Equipment editor V6 <-> TC My Data. Other day calculations untouched. */
'use strict';
(function(){
 const frame=document.getElementById('equipmentEditor');
 if(!frame)return;
 let editorReady=false;
 const valid=records=>records&&typeof records==='object'&&['helmet','gun','armor','backpack','knife','pants','boots'].every(id=>records[id]&&Array.isArray(records[id].parts)&&records[id].parts.length===3);
 const copy=x=>JSON.parse(JSON.stringify(x));
 function send(){if(editorReady&&valid(state.equipmentV6))frame.contentWindow.postMessage({tcEquipment:'set',records:copy(state.equipmentV6)},'*')}
 window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow||!event.data||!event.data.tcEquipment)return;
  const message=event.data;
  if(message.tcEquipment==='height'){
   const h=Number(message.height);
   if(Number.isFinite(h)&&h>200&&h<10000)frame.style.height=(h+12)+'px';
   return;
  }
  if(message.tcEquipment==='ready'){
   editorReady=true;
   frame.contentWindow.postMessage({tcEquipment:'theme',theme:state.theme||'dark'},'*');
   if(valid(state.equipmentV6)){send();return;}
   // Independent V6 trial data are adopted only if the main simulator has no V6 data.
   if(valid(message.records)){
    state.equipmentV6=copy(message.records);
    persist();renderD5Result();
    send();
   }
  }
  if(message.tcEquipment==='changed'&&valid(message.records)){
   state.equipmentV6=copy(message.records);
   persist();renderD5Result();
  }
 });
 frame.addEventListener('load',()=>frame.contentWindow.postMessage({tcEquipment:'hello'},'*'));
 const themeWatcher=new MutationObserver(()=>{if(editorReady)frame.contentWindow.postMessage({tcEquipment:'theme',theme:document.body.classList.contains('light')?'light':'dark'},'*')});
 themeWatcher.observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('click',event=>{if(event.target.closest('[data-eq-go]'))switchMy('stats')},true);
})();
