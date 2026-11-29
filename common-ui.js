/* Glue the pre-existing TC theme class to the DLS TOOL HUB shared header theme.
   No saved calculation data, model state, or formulas are changed. */
(function(){
  'use strict';
  function sync(){
    var light=document.body.dataset.theme==='light';
    document.body.classList.toggle('light',light);
  }
  sync();
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
  document.querySelectorAll('.topnav button[data-page]').forEach(function(btn){
    btn.type='button';
  });
  // Keep legacy theme state aligned for safe re-renders, without replacing the app's storage key.
  document.getElementById('dls-theme-toggle')?.addEventListener('click',function(){
    try { state.theme=document.body.dataset.theme; }catch(_){}
  });
})();
