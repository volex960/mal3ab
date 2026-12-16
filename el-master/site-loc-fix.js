(function(){
  function tmsg(msg, bad){
    try{
      var d = document.createElement('div');
      d.textContent = msg;
      d.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;'
        + 'background:' + (bad ? '#2a1414' : '#14141a') + ';color:' + (bad ? '#f0b3b3' : '#e8cd8a') + ';'
        + 'border:1px solid rgba(232,205,138,.45);padding:12px 16px;border-radius:14px;'
        + 'font:14px/1.7 system-ui,-apple-system,Segoe UI,Tahoma;max-width:86vw;text-align:center;'
        + 'box-shadow:0 10px 34px rgba(0,0,0,.55)';
      document.body.appendChild(d);
      setTimeout(function(){ try{ d.remove(); }catch(e){} }, 7000);
    }catch(e){}
  }

  function fixed(){
    if(!navigator.geolocation){
      tmsg('المتصفح ده مش بيدعم تحديد الموقع — افتح الموقع من كروم أو سفاري', true);
      return;
    }
    tmsg('بندوّر على موقعك… استنى لحد ١٠ ثواني', false);
    navigator.geolocation.getCurrentPosition(
      function(p){
        try{ window.applyPosition(p.coords); }
        catch(e){ tmsg('حصل خطأ وإحنا بنحسب أقرب فرع — جرّب تاني', true); }
      },
      function(e){
        var c = (e && e.code) || 0;
        if(c === 1){
          tmsg('إذن الموقع مرفوض. دوس على علامة القفل جنب اللينك فوق ← الموقع ← «السماح»، وبعدين اضغط «فعّل الموقع» تاني', true);
        } else if(c === 3){
          tmsg('الموقع خد وقت ومردّش. اتأكد إن خدمة الموقع (GPS) شغالة في الموبايل وجرّب تاني', true);
        } else {
          tmsg('مش قادرين نحدد موقعك دلوقتي. جرّب تاني أو اتأكد إن خدمة الموقع شغالة', true);
        }
      },
      {enableHighAccuracy:false, timeout:10000, maximumAge:60000}
    );
  }

  function install(){
    if(typeof window.autoLocate !== 'function'){ setTimeout(install, 400); return; }
    window.autoLocate = fixed;
  }

  if(document.readyState === 'complete') install();
  else window.addEventListener('load', function(){ setTimeout(install, 300); });
})();
