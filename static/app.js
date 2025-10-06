
// App-wide JS (shared across pages)
(function(){
  document.addEventListener('DOMContentLoaded', function(){
    var toggle = document.getElementById('toggleSidebar');
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    var smallScreen = window.matchMedia('(max-width: 860px)');

    function setSidebar(collapsed){
      document.body.classList.toggle('sidebar-collapsed', !!collapsed);
    }
    function toggleSidebar(){
      document.body.classList.toggle('sidebar-collapsed');
    }
    if (toggle) {
      toggle.addEventListener('click', toggleSidebar);
    }

    // Touch enhancements: edge swipe to open/close
    if (isTouch) {
      var startX = 0, startY = 0, dx = 0, dy = 0;
      var fromEdgeOpen = false;   // swipe from left edge to open
      var fromSidebarClose = false; // swipe on sidebar to close

      function onTouchStart(e){
        if (!smallScreen.matches) return;
        var t = e.touches && e.touches[0];
        if (!t) return;
        startX = t.clientX; startY = t.clientY; dx = 0; dy = 0;
        var collapsed = document.body.classList.contains('sidebar-collapsed');
        fromEdgeOpen = collapsed && startX <= 24;          // 24px edge gesture area
        fromSidebarClose = !collapsed && startX <= 260;    // inside sidebar width
      }

      function onTouchMove(e){
        if (!smallScreen.matches) return;
        var t = e.touches && e.touches[0];
        if (!t) return;
        dx = t.clientX - startX; dy = t.clientY - startY;
      }

      function onTouchEnd(){
        if (!smallScreen.matches) return;
        // Determine primary direction
        var horizontal = Math.abs(dx) > Math.abs(dy) + 10;

        // Swipe gestures
        if (horizontal) {
          if (fromEdgeOpen && dx > 60) { // swipe right from edge -> open
            setSidebar(false);
            resetSwipe();
            return;
          }
          if (fromSidebarClose && dx < -60) { // swipe left on sidebar -> close
            setSidebar(true);
            resetSwipe();
            return;
          }
        }
        resetSwipe();
      }

      function resetSwipe(){
        fromEdgeOpen = false;
        fromSidebarClose = false;
        startX = startY = dx = dy = 0;
      }

      document.addEventListener('touchstart', onTouchStart, { passive: true });
      document.addEventListener('touchmove', onTouchMove, { passive: true });
      document.addEventListener('touchend', onTouchEnd, { passive: true });
    }

    // Dismiss alert banners
    document.querySelectorAll('.alert-close').forEach(function(btn){
      btn.addEventListener('click', function(){
        var parent = btn.closest('.alert-banner');
        if (parent) parent.style.display = 'none';
      });
    });

    // Note: 390-410px gating handled via CSS in inventory.css
  });
})();

