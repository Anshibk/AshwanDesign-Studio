// Add/Edit Suppliers page JS (extracted)
(function(){
  document.addEventListener('DOMContentLoaded', function(){
    // Sidebar toggle handled by app.js
    const supMenu = document.getElementById('suppliersMenu');
    if (supMenu) {
      const anchor = supMenu.querySelector('a');
      anchor.addEventListener('click', function(e){
        if (e.target.closest('.caret')) { e.preventDefault(); supMenu.classList.toggle('open'); }
      });
    }

    // Category management moved to Manage Categories area

    // Minimal validation helpers
    function clearFieldError(input){
      if (!input) return;
      input.classList.remove('input-error');
      input.removeAttribute('aria-invalid');
      const container = input.closest('.field') || input.parentElement;
      const next = container?.querySelector('.field-error');
      if (next) next.remove();
    }
    function showFieldError(input, message){
      if (!input) return;
      clearFieldError(input);
      input.classList.add('input-error');
      input.setAttribute('aria-invalid','true');
      const err = document.createElement('div');
      err.className = 'field-error';
      err.textContent = message;
      const container = input.closest('.field') || input.parentElement;
      container?.appendChild(err);
    }

    function showBanner(message, type='info'){
      const wrapper = document.querySelector('.content-wrapper') || document.body;
      const div = document.createElement('div');
      div.className = `alert-banner alert-${type}`;
      div.innerHTML = `<span>${message}</span><button class="alert-close" aria-label="Close">&times;</button>`;
      wrapper.prepend(div);
      const btn = div.querySelector('.alert-close');
      if (btn) btn.addEventListener('click', ()=> div.remove());
      setTimeout(()=>{ if (div && div.parentNode) div.remove(); }, 3500);
    }

    // Confirm on submit (add vs edit based on hidden supplier_id presence)
    const pageForm = document.querySelector('.panel form');
    let initialData = null;
    if (pageForm){
      // snapshot initial values for edit detection
      const nameInput = pageForm.querySelector('input[name="name"]');
      const addrInput = pageForm.querySelector('input[name="address"]');
      const phoneInput = pageForm.querySelector('input[name="phone"]');
      const catSelect = pageForm.querySelector('select[name="category"]');
      initialData = {
        name: (nameInput?.value||'').trim(),
        address: (addrInput?.value||'').trim(),
        phone: (phoneInput?.value||'').trim(),
        category: (catSelect?.value||'').trim(),
      };
    }
    if (pageForm) {
      pageForm.addEventListener('submit', async function(e){
        e.preventDefault();
        const nameInput = pageForm.querySelector('input[name="name"]');
        const nameVal = (nameInput?.value || '').trim();
        clearFieldError(nameInput);
        if (!nameVal){ showFieldError(nameInput, 'At least name is required'); nameInput?.focus(); return; }
        const isEdit = !!document.querySelector('input[name="supplier_id"]');
        if (isEdit && initialData){
          const addrInput = pageForm.querySelector('input[name="address"]');
          const phoneInput = pageForm.querySelector('input[name="phone"]');
          const catSelect = pageForm.querySelector('select[name="category"]');
          const cur = {
            name: nameVal,
            address: (addrInput?.value||'').trim(),
            phone: (phoneInput?.value||'').trim(),
            category: (catSelect?.value||'').trim(),
          };
          const same = cur.name===initialData.name && cur.address===initialData.address && cur.phone===initialData.phone && cur.category===initialData.category;
          if (same){ if (window.uiToast) window.uiToast('No changes made.','info'); else showBanner('No changes made.','info'); return; }
        }
        const ok = await window.uiConfirm({
          title: isEdit ? 'Update Supplier?' : 'Save Supplier?',
          message: isEdit ? 'Proceed with updating this supplier?' : 'Proceed with saving this new supplier?',
          confirmText: 'Yes', cancelText: 'Cancel'
        });
        if (ok) this.submit();
      });
      const nameInput = pageForm.querySelector('input[name="name"]');
      if (nameInput) nameInput.addEventListener('input', function(){ if (this.value.trim()) clearFieldError(nameInput); });
    }
  });
})();
