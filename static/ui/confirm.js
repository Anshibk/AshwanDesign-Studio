// Shared Wave Confirmation Modal (exported as window.uiConfirm)
(function(){
  const doc = document;
  let overlay, modal, canvas, ctx, confirmBtn, cancelBtn, altBtn, titleEl, msgEl, closeBtn;
  let animationId = null;
  let ro = null;

  function ensureElements(){
    if (overlay) return;
    overlay = doc.createElement('div');
    overlay.className = 'ui-confirm-overlay';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');

    modal = doc.createElement('div');
    modal.className = 'ui-confirm-modal';

    // Close (X) button for explicit dismissal
    closeBtn = doc.createElement('button');
    closeBtn.className = 'ui-confirm-close';
    closeBtn.setAttribute('aria-label','Close');
    closeBtn.textContent = '×';

    canvas = doc.createElement('canvas');
    canvas.className = 'ui-confirm-canvas';
    ctx = canvas.getContext('2d');

    const content = doc.createElement('div');
    content.className = 'ui-confirm-content';

    titleEl = doc.createElement('h2');
    titleEl.className = 'ui-confirm-title';
    msgEl = doc.createElement('p');
    msgEl.className = 'ui-confirm-message';

    const actions = doc.createElement('div');
    actions.className = 'ui-confirm-actions';

    cancelBtn = doc.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'ui-btn ui-btn-cancel';
    cancelBtn.textContent = 'Cancel';

    confirmBtn = doc.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'ui-btn ui-btn-confirm';
    confirmBtn.textContent = 'Confirm';

    altBtn = doc.createElement('button');
    altBtn.type = 'button';
    altBtn.className = 'ui-btn ui-btn-alt';
    altBtn.style.display = 'none';

    actions.append(cancelBtn, altBtn, confirmBtn);
    content.append(titleEl, msgEl, actions);
    modal.append(closeBtn, canvas, content);
    overlay.append(modal);
    doc.body.appendChild(overlay);
  }

  function startWaves(){
    function resize(){
      canvas.width = modal.clientWidth;
      canvas.height = modal.clientHeight;
    }
    resize();
    let time = 0;
    function wave(yOffset, amplitude, wavelength, speed, color, roughness = 0.3) {
      ctx.beginPath();
      ctx.moveTo(0, canvas.height);
      for (let x = 0; x <= canvas.width; x += 2) {
        const y = yOffset
          + Math.sin((x / wavelength) + time * speed) * amplitude
          + Math.sin((x / (wavelength / 2)) + time * speed * 1.5) * amplitude * roughness
          + Math.sin((x / (wavelength / 4)) + time * speed * 2) * amplitude * roughness * 0.5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(canvas.width, canvas.height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function frame(){
      ctx.clearRect(0,0,canvas.width, canvas.height);
      time += 0.045;
      const gradient = ctx.createLinearGradient(0,0,0,canvas.height);
      gradient.addColorStop(0, '#a6ecf2');
      gradient.addColorStop(1, '#00b8c9');
      ctx.fillStyle = gradient;
      ctx.fillRect(0,0,canvas.width, canvas.height);
      wave(canvas.height*0.65, 26, 200, 0.9, 'rgba(0, 184, 201, 0.45)', 0.45);
      wave(canvas.height*0.74, 18, 150, 1.2, 'rgba(0, 166, 181, 0.55)', 0.45);
      wave(canvas.height*0.80, 12, 110, 1.5, 'rgba(0, 146, 161, 0.65)', 0.45);
      animationId = requestAnimationFrame(frame);
    }
    cancelAnimationFrame(animationId);
    // Draw first frame immediately to avoid perceived delay
    frame();
    // Continue animating
    // animationId set in frame
    if (!ro) ro = new ResizeObserver(()=>{
      canvas.width = modal.clientWidth;
      canvas.height = modal.clientHeight;
    });
    ro.observe(modal);
  }

  async function uiConfirm(options={}){
    ensureElements();
    const { title='Are you sure?', message='This action cannot be undone.', confirmText='Confirm', cancelText='Cancel', altText=null, danger=false, dismissValue=false } = options;
    titleEl.textContent = title;
    msgEl.textContent = message;
    confirmBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;
    if (altText){ altBtn.textContent = altText; altBtn.style.display = 'inline-flex'; } else { altBtn.style.display = 'none'; }
    
    // Hide cancel button if cancelText is null
    if (cancelText === null) {
      cancelBtn.style.display = 'none';
    } else {
      cancelBtn.style.display = 'inline-flex';
    }
    
    if (danger) overlay.classList.add('ui-danger'); else overlay.classList.remove('ui-danger');

    const active = doc.activeElement;
    overlay.classList.add('open');
    startWaves();
    return await new Promise(resolve => {
      function cleanup(result){
        overlay.classList.remove('open');
        cancelAnimationFrame(animationId);
        confirmBtn.removeEventListener('click', onYes);
        cancelBtn.removeEventListener('click', onNo);
        altBtn.removeEventListener('click', onAlt);
        overlay.removeEventListener('click', onBackdrop);
        doc.removeEventListener('keydown', onKey);
        if (active && typeof active.focus === 'function') { try { active.focus(); } catch(_){} }
        resolve(result);
      }
      function onYes(){ cleanup(true); }
      function onAlt(){ cleanup('alt'); }
      function onNo(){ cleanup(dismissValue); }
      function onBackdrop(e){ /* clicking outside should do nothing */ }
      function onKey(e){ if (e.key === 'Enter') onYes(); /* Escape does not close */ }
      confirmBtn.addEventListener('click', onYes);
      cancelBtn.addEventListener('click', onNo);
      if (altText) altBtn.addEventListener('click', onAlt);
      closeBtn.addEventListener('click', onNo);
      overlay.addEventListener('click', onBackdrop);
      doc.addEventListener('keydown', onKey);
      setTimeout(()=>{ confirmBtn.focus(); }, 0);
    });
  }

  window.uiConfirm = uiConfirm;
  // Pre-initialize elements as soon as DOM is ready to avoid first-use lag
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureElements, { once: true });
  } else {
    ensureElements();
  }
})();
