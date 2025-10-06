// Global hover tooltip for time on elements with .date-cell
(function(){
  function onReady(fn){ if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once:true }); else fn(); }
  onReady(function(){
    var tip = document.createElement('div');
    tip.className = 'ui-tip';
    document.body.appendChild(tip);
    var active = null;

    function fmt12h(str){
      if (!str) return '';
      var parts = String(str).split(' ');
      var time = parts[1] || parts[0] || '';
      var m = /(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(time);
      if (!m) return '';
      var hh = parseInt(m[1],10), mm = m[2];
      var ampm = hh >= 12 ? 'PM' : 'AM';
      hh = hh % 12; if (hh === 0) hh = 12;
      return hh + ':' + mm + ' ' + ampm;
    }
    function showTip(text, x, y){
      tip.textContent = text || '';
      tip.style.left = Math.max(6, Math.min(window.innerWidth - 6, x + 12)) + 'px';
      tip.style.top  = Math.max(6, Math.min(window.innerHeight - 6, y + 12)) + 'px';
      tip.classList.add('show');
    }
    function hideTip(){ tip.classList.remove('show'); }

    document.addEventListener('mousemove', function(e){
      var el = e.target.closest('.date-cell');
      if (!el){ active = null; hideTip(); return; }
      if (active !== el){ active = el; }
      var txt = fmt12h(el.getAttribute('data-datetime'));
      if (txt) showTip(txt, e.clientX, e.clientY);
    });
    document.addEventListener('mouseleave', function(){ active = null; hideTip(); }, true);
  });
})();

