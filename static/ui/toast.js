(function(){
  let container;
  function ensure(){
    if (container) return;
    container = document.createElement('div');
    container.className = 'ui-toast-container';
    document.body.appendChild(container);
  }
  function closeToast(el){
    if (!el) return;
    el.classList.remove('show');
    setTimeout(()=>{ if (el.parentNode) el.parentNode.removeChild(el); }, 220);
  }
  function startWaves(canvas){
    if (!canvas) return ()=>{};
    const ctx = canvas.getContext('2d');
    let width, height, rafId, time = 0;
    function resize(){
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const cssW = canvas.offsetWidth || 360;
      const cssH = canvas.offsetHeight || 25;
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      width = cssW; height = cssH;
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    resize();
    function wave(yOffset, amplitude, wavelength, speed, color, roughness = 0.3){
      ctx.beginPath(); ctx.moveTo(0, height);
      for (let x=0; x<=width; x+=2){
        const y = yOffset
          + Math.sin((x / wavelength) + time * speed) * amplitude
          + Math.sin((x / (wavelength / 2)) + time * speed * 1.5) * amplitude * roughness
          + Math.sin((x / (wavelength / 4)) + time * speed * 2) * amplitude * roughness * 0.5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    }
    function tick(){
      time += 0.035;
      ctx.clearRect(0,0,width,height);
      const gradient = ctx.createLinearGradient(0,0,0,height);
      gradient.addColorStop(0, '#a6ecf2');
      gradient.addColorStop(1, '#00b8c9');
      ctx.fillStyle = gradient; ctx.fillRect(0,0,width,height);
      wave(height * 0.65, 4, 190, 0.8, 'rgba(0, 184, 201, 0.45)', 0.45);
      wave(height * 0.72, 3, 140, 1.05, 'rgba(0, 166, 181, 0.55)', 0.45);
      wave(height * 0.78, 2, 100, 1.25, 'rgba(0, 146, 161, 0.65)', 0.45);
      rafId = requestAnimationFrame(tick);
    }
    tick();
    return ()=>{ cancelAnimationFrame(rafId); ro.disconnect(); };
  }

  function uiToast(message, type='info', opts={}){
    ensure();
    const duration = Math.max(1500, Math.min(opts.duration||3500, 8000));
    const el = document.createElement('div');
    el.className = `ui-toast ${type}`;
    el.innerHTML = `
      <canvas class="ui-toast-canvas"></canvas>
      <div class="ui-toast-content"><h2>${message}</h2></div>
      <button class="ui-toast-close" aria-label="Close">&times;</button>`;
    container.appendChild(el);
    const stop = startWaves(el.querySelector('.ui-toast-canvas'));
    const closer = el.querySelector('.ui-toast-close');
    if (closer) closer.addEventListener('click', ()=> { stop(); closeToast(el); });
    requestAnimationFrame(()=> el.classList.add('show'));
    setTimeout(()=> { stop(); closeToast(el); }, duration);
  }
  window.uiToast = uiToast;
})();

