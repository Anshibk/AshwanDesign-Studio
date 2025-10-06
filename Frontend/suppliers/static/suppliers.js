// Suppliers page JS (migrated from inline script)
(function(){
  document.addEventListener('DOMContentLoaded', function(){
    const allSuppliers = JSON.parse(document.getElementById('suppliers-data')?.textContent || '[]');
    const tableBody = document.getElementById('supplierTableBody');

    // Helper: renumber S.No column (first column) in the current table
    function renumberSerials(visibleOnly = true) {
      if (!tableBody) return;
      let serial = 0;
      for (const row of tableBody.rows) {
        const isHidden = row.style && row.style.display === 'none';
        if (visibleOnly && isHidden) continue;
        serial += 1;
        const serialCell = row.querySelector('td.serial-col');
        if (serialCell) {
          serialCell.textContent = String(serial);
        }
      }
    }

    // Mobile detection and optimizations
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    
    // Add mobile class to body for CSS targeting
    if (isMobile) {
      document.body.classList.add('mobile-device');
    }
    if (isTouch) {
      document.body.classList.add('touch-device');
    }

    // Category modal
    const categoryModal = document.getElementById('categoryModal');
    const openCategoryModalBtn = document.getElementById('openCategoryModalBtn');
    const closeCategoryModalBtn = document.getElementById('closeCategoryModal');
    if (openCategoryModalBtn && categoryModal) {
      openCategoryModalBtn.addEventListener('click',()=>{
        categoryModal.classList.add('open');
        // draw ocean waves for category header canvas
        const canvas = document.getElementById('categoryWaves');
        if (canvas){
          const ctx = canvas.getContext('2d');
          let width, height;
          function resize() {
            const dpr = Math.max(1, window.devicePixelRatio || 1);
            const cssW = canvas.offsetWidth || 400;
            const cssH = canvas.offsetHeight || 56;
            canvas.width = Math.floor(cssW * dpr);
            canvas.height = Math.floor(cssH * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            width = cssW; height = cssH;
          }
          resize();
          
          function wave(yOffset, amplitude, wavelength, color, phaseShift = 0) {
            ctx.beginPath();
            ctx.moveTo(0, height);
            for (let x = 0; x <= width; x++) {
              let y = yOffset
                + Math.sin((x / wavelength) + phaseShift) * amplitude
                + Math.sin((x / (wavelength / 2)) + phaseShift) * (amplitude * 0.4);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(width, height);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
          }

          function drawFluidStaticWaves() {
            const gradient = ctx.createLinearGradient(0, 0, 0, height);
            gradient.addColorStop(0, "#a6ecf2");
            gradient.addColorStop(1, "#00b8c9");
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);

            // Fluid, wavy static look
            wave(height * 0.55, 22, 110, "rgba(0, 184, 201, 0.5)", 0);
            wave(height * 0.65, 18, 90, "rgba(0, 166, 181, 0.6)", Math.PI / 3);
            wave(height * 0.75, 15, 70, "rgba(0, 146, 161, 0.7)", Math.PI / 1.5);
          }
          
          drawFluidStaticWaves();
        }
      });
    }
    if (closeCategoryModalBtn && categoryModal) {
      closeCategoryModalBtn.addEventListener('click',()=>categoryModal.classList.remove('open'));
    }
    if (categoryModal) {
      categoryModal.addEventListener('click', (e)=>{ if (e.target===categoryModal) categoryModal.classList.remove('open'); });
      document.addEventListener('keydown', (e)=>{ if (e.key==='Escape') categoryModal.classList.remove('open'); });
    }

    // Form elements
    const addSupplierBtn = document.getElementById('addSupplierBtn');
    const formPanel = document.getElementById('supplierFormPanel');
    const supplierForm = document.getElementById('supplierForm');
    const formTitle = document.getElementById('formTitle');
    const submitBtn = document.getElementById('submitBtn');
    const cancelFormBtn = document.getElementById('cancelFormBtn');
    const closeFormBtn = document.getElementById('closeFormBtn');
    const supplierIdField = document.getElementById('supplierId');
    const supplierNameInput = document.getElementById('supplierName');
    const supplierCategory = document.getElementById('supplierCategory');
    const suggestionsBox = document.getElementById('supplierSuggestions');

    // Small helper to ask for confirmation with graceful fallback
    async function askConfirm(options){
      if (window.uiConfirm) return await window.uiConfirm(options);
      const msg = options?.message || 'Are you sure?';
      return Promise.resolve(window.confirm(msg));
    }

    // Inline validation helpers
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
    function validateSupplierForm(){
      const nameVal = (supplierNameInput?.value || '').trim();
      clearFieldError(supplierNameInput);
      if (!nameVal){
        showFieldError(supplierNameInput, 'At least name is required');
        supplierNameInput?.focus();
        return false;
      }
      return true;
    }

    function populateFormWithSupplier(supplierId){
      const supplierData = allSuppliers.find(s=> s.id==supplierId);
      if(!supplierData) return;
      supplierIdField.value = supplierData.id;
      document.getElementById('supplierName').value = supplierData.name;
      document.getElementById('supplierPhone').value = supplierData.phone || '';
      const stateEl = document.getElementById('supplierState');
      if (stateEl) stateEl.value = supplierData.state || '';
      const categorySelect = document.getElementById('supplierCategory');
      const existingOption = Array.from(categorySelect.options).find(o=>o.value===supplierData.category);
      if(existingOption){ categorySelect.value = supplierData.category; }
      else {
        const newOpt = new Option(supplierData.category, supplierData.category, false, true);
        categorySelect.add(newOpt);
        categorySelect.value = supplierData.category;
      }
      supplierForm.action = `/suppliers/${supplierData.id}/edit`;
      const delBtn = document.getElementById('deleteSupplierBtn');
      if (delBtn) {
        delBtn.classList.remove('is-hidden');
        delBtn.href = `/suppliers/${supplierData.id}/delete`;
      }
      
      // Hide Import button in Edit mode
      const importBtn = document.getElementById('importSuppliersBtn');
      if (importBtn) importBtn.classList.add('is-hidden');
    }

    let isEditMode = false;
    let isBulkMode = false;
    let originalSupplier = null;
    function snapshotSupplierFromRow(data){
      return {
        id: data?.id,
        name: (data?.name||'').trim(),
        state: (data?.state||'').trim(),
        phone: (data?.phone||'').trim(),
        category: (data?.category||'').trim(),
      };
    }
    function currentFormData(){
      return {
        name: (supplierNameInput?.value||'').trim(),
        state: (document.getElementById('supplierState')?.value||'').trim(),
        phone: (document.getElementById('supplierPhone')?.value||'').trim(),
        category: (supplierCategory?.value||'').trim(),
      };
    }
    function isEqualSupplier(a,b){
      return a && b && a.name===b.name && a.state===b.state && a.phone===b.phone && a.category===b.category;
    }

    function playReveal(){
      if (!formPanel) return;
      formPanel.classList.remove('reveal');
      void formPanel.offsetWidth;
      formPanel.classList.add('reveal');
    }
    function showForm(isEdit=false, supplierData=null){
      isEditMode = !!isEdit;
      clearFieldError(supplierNameInput);
      formTitle.textContent = isEdit ? 'Edit Supplier' : 'Add Supplier';
      submitBtn.textContent = isEdit ? 'Update Supplier' : 'Save Supplier';
      supplierForm.reset();
      supplierIdField.value = '';
      if(isEdit){
        if(supplierData){
          supplierNameInput.value = supplierData.name;
          populateFormWithSupplier(supplierData.id);
          originalSupplier = snapshotSupplierFromRow(supplierData);
        } else if (allSuppliers.length){
          supplierNameInput.value = allSuppliers[0].name;
          populateFormWithSupplier(allSuppliers[0].id);
          originalSupplier = snapshotSupplierFromRow(allSuppliers[0]);
        }
      } else {
        supplierNameInput.value = '';
        supplierForm.action = '/suppliers/add';
        const delBtn2 = document.getElementById('deleteSupplierBtn');
        if (delBtn2) delBtn2.classList.add('is-hidden');
        
        // Show Import button in Add mode
        const importBtn = document.getElementById('importSuppliersBtn');
        if (importBtn) importBtn.classList.remove('is-hidden');
        if (suggestionsBox) { suggestionsBox.style.display='none'; }
        supplierNameInput.setAttribute('aria-expanded','false');
        if (supplierCategory) { supplierCategory.value=''; }
        originalSupplier = null;
      }
  // ...existing code... (removed header dropdown cleanup)

      formPanel.style.display = 'block';
      playReveal();
    }
    function hideForm(){ formPanel.style.display='none'; }

    if (addSupplierBtn) addSupplierBtn.addEventListener('click', ()=>{ clearFieldError(supplierNameInput); showForm(false); });
    const bulkBtn = document.getElementById('bulkDeleteBtn');
    const bulkToolbar = document.getElementById('bulkToolbar');
    const bulkConfirmBtn = document.getElementById('bulkConfirmBtn');
    const bulkCancelBtn = document.getElementById('bulkCancelBtn');
    let selectAll = null; // created dynamically in bulk mode

    function ensureHeaderSelectAll(){
      if (selectAll && document.body.contains(selectAll)) return selectAll;
      const th = document.querySelector('.data-table thead .actions-col');
      if (!th) return null;
      selectAll = document.createElement('input');
      selectAll.type = 'checkbox';
      selectAll.className = 'select-all';
      selectAll.setAttribute('aria-label', 'Select all visible');
      // Hide edit label when checkbox is present
      const label = th.querySelector('.edit-label');
      if (label) label.style.display = 'none';
      th.appendChild(selectAll);
      selectAll.addEventListener('change', function(){
        const cbs = visibleRowCheckboxes();
        cbs.forEach(cb=> cb.checked = !!this.checked);
        updateBulkCount();
      });
      return selectAll;
    }

    function insertRowCheckboxes(){
      if (!tableBody) return;
      for (const row of tableBody.rows){
        const actions = row.querySelector('td.actions-col');
        if (!actions) continue;
        if (actions.querySelector('input.row-select')) continue; // already present
        let id = null;
        try { const data = JSON.parse(row.getAttribute('data-supplier')); id = data?.id; } catch(_){ }
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'row-select';
        if (id != null) cb.value = id;
        cb.setAttribute('aria-label', 'Select row');
        cb.addEventListener('change', updateBulkCount);
        actions.insertBefore(cb, actions.firstChild);
      }
    }

    function removeBulkCheckboxes(){
      if (selectAll && selectAll.parentElement){
        const th = selectAll.parentElement;
        selectAll.remove();
        const label = th.querySelector('.edit-label');
        if (label) label.style.display = '';
      }
      selectAll = null;
      tableBody?.querySelectorAll('input.row-select').forEach(cb=> cb.remove());
    }

    function setBulkMode(on){
      isBulkMode = !!on;
      document.body.classList.toggle('bulk-mode', isBulkMode);
      if (bulkToolbar) bulkToolbar.setAttribute('aria-hidden', isBulkMode ? 'false' : 'true');
      if (isBulkMode){
        ensureHeaderSelectAll();
        insertRowCheckboxes();
        updateBulkCount();
      } else {
        // leaving bulk mode
        removeBulkCheckboxes();
      }
    }

    function visibleRowCheckboxes(){
      if (!tableBody) return [];
      return Array.from(tableBody.querySelectorAll('tr')).filter(r=>!(r.style && r.style.display==='none')).map(r=>r.querySelector('input.row-select')).filter(Boolean);
    }

    function updateBulkCount(){
      const cbs = visibleRowCheckboxes();
      const selected = cbs.filter(cb=>cb.checked).length;
      if (bulkConfirmBtn){ bulkConfirmBtn.textContent = `Delete Selected (${selected})`; }
      if (selectAll){
        if (selected === 0){ selectAll.checked = false; selectAll.indeterminate = false; }
        else if (selected === cbs.length){ selectAll.checked = true; selectAll.indeterminate = false; }
        else { selectAll.checked = false; selectAll.indeterminate = true; }
      }
    }

    if (bulkBtn){
      bulkBtn.addEventListener('click', ()=> setBulkMode(true));
    }
    if (bulkCancelBtn){
      bulkCancelBtn.addEventListener('click', ()=> setBulkMode(false));
    }
    // selectAll handler is attached on creation in ensureHeaderSelectAll()
    if (tableBody){
      tableBody.addEventListener('change', function(e){
        if (e.target && e.target.classList && e.target.classList.contains('row-select')){
          updateBulkCount();
        }
      });
    }
    if (bulkConfirmBtn){
      bulkConfirmBtn.addEventListener('click', async ()=>{
        const cbs = visibleRowCheckboxes().filter(cb=>cb.checked);
        if (!cbs.length) return;
        const ok = await askConfirm({ title:'Delete Selected Suppliers?', message:`This will remove ${cbs.length} supplier(s).`, confirmText:'Delete', cancelText:'Cancel', danger:true });
        if (!ok) return;
        // Delete server-side (best-effort) and remove rows from UI
        const deletions = [];
        for (const cb of cbs){
          const row = cb.closest('tr');
          const form = row?.querySelector('.inline-delete-form');
          if (form){
            try { deletions.push(fetch(form.action, { method: 'POST', headers: { 'X-Requested-With':'fetch' } })); } catch(_){}
          }
          // update in-memory list
          try { const data = JSON.parse(row.getAttribute('data-supplier')); const id = data?.id; const idx = allSuppliers.findIndex(s=>s.id===id); if (idx>=0) allSuppliers.splice(idx,1); } catch(_){}
          row?.remove();
        }
        try { await Promise.allSettled(deletions); } catch(_){ }
        renumberSerials(true);
        updateBulkCount();
        if (window.uiToast) window.uiToast('Selected suppliers deleted.','success');
        setBulkMode(false);
      });
    }
    if (closeFormBtn) closeFormBtn.addEventListener('click', hideForm);
    if (cancelFormBtn) cancelFormBtn.addEventListener('click', hideForm);

    // Confirm on submit for add/edit
    if (supplierForm) {
      supplierForm.addEventListener('submit', async function(e){
        e.preventDefault();
        if (!validateSupplierForm()) return;
        if (isEditMode && originalSupplier){
          const cur = currentFormData();
          if (isEqualSupplier(cur, originalSupplier)){
            if (window.uiToast) window.uiToast('No changes made.', 'info'); else showBanner('No changes made.', 'info'); return;
          }
        }
        const ok = await askConfirm({
          title: isEditMode ? 'Update Supplier?' : 'Save Supplier?',
          message: isEditMode ? 'Proceed with updating this supplier?' : 'Proceed with saving this new supplier?',
          confirmText: 'Yes', cancelText: 'Cancel'
        });
        if (ok) this.submit();
      });
    }

    // Name suggestions
    let nameInputTimer = null;
    if (supplierNameInput) {
      supplierNameInput.addEventListener('input', function(){
        clearTimeout(nameInputTimer);
        const val = this.value.trim();
        if (val) { clearFieldError(supplierNameInput); }
        if (!isEditMode) {
          return;
        }
        this.setAttribute('aria-expanded','true');
        if (val) { renderSuggestions(val); } else { if (suggestionsBox) suggestionsBox.style.display='none'; }
        nameInputTimer = setTimeout(()=>{
          if(!val){ supplierIdField.value=''; return; }
          const match = allSuppliers.find(s=> s.name.toLowerCase() === val.toLowerCase());
          if(match){
            populateFormWithSupplier(match.id);
          }
        }, 250);
      });
    }

    function tokenize(str){
      return (str||'').toLowerCase().trim().split(/[\s\-_.]+/).filter(Boolean);
    }
    function nameWords(str){
      return (str||'').toLowerCase().trim().split(/[\s\-_.]+/).filter(Boolean);
    }
    function matchByTokens(name, tokens){
      if (!tokens.length) return true;
      const words = nameWords(name);
      return tokens.every(t => words.some(w => w.startsWith(t)));
    }

    function renderSuggestions(filter){
      const tokens = tokenize(filter||'');
      const matches = tokens.length ? allSuppliers.filter(s=> matchByTokens(s.name, tokens)) : allSuppliers.slice();
      suggestionsBox.innerHTML='';
      if(matches.length===0){
        suggestionsBox.innerHTML = '<div class="no-results">No suppliers found</div>';
        suggestionsBox.style.display = 'block';
        return;
      }
      for(const s of matches){
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.setAttribute('role','option');
        div.textContent = s.name;
        div.dataset.id = s.id;
        div.addEventListener('mousedown', (ev)=>{
          ev.preventDefault();
          supplierNameInput.value = s.name;
          populateFormWithSupplier(s.id);
          suggestionsBox.style.display = 'none';
          supplierNameInput.setAttribute('aria-expanded','false');
        });
        suggestionsBox.appendChild(div);
      }
      suggestionsBox.style.display = 'block';
    }

    if (supplierNameInput && suggestionsBox) {
      supplierNameInput.addEventListener('keydown', (e)=>{
        if (!isEditMode) return;
        const items = Array.from(suggestionsBox.querySelectorAll('.suggestion-item'));
        const active = suggestionsBox.querySelector('.active');
        let idx = items.indexOf(active);
        if(e.key==='ArrowDown'){
          e.preventDefault();
          if(idx < items.length - 1) idx++;
          if(idx < 0) idx = 0;
          items.forEach(i=>i.classList.remove('active'));
          if(items[idx]) items[idx].classList.add('active');
        } else if (e.key==='ArrowUp'){
          e.preventDefault();
          if(idx > 0) idx--;
          items.forEach(i=>i.classList.remove('active'));
          if(items[idx]) items[idx].classList.add('active');
        } else if (e.key==='Enter'){
          if(items[idx]){
            e.preventDefault();
            const id = items[idx].dataset.id;
            const s = allSuppliers.find(x=> x.id==id);
            if(s){ supplierNameInput.value = s.name; populateFormWithSupplier(s.id); }
            suggestionsBox.style.display = 'none';
          }
        } else if (e.key==='Escape'){
          suggestionsBox.style.display = 'none';
        }
      });
      supplierNameInput.addEventListener('focus', function(){ if (!isEditMode) return; renderSuggestions(this.value); this.setAttribute('aria-expanded','true'); });
      supplierNameInput.addEventListener('blur', function(){ setTimeout(()=>{ if (suggestionsBox) suggestionsBox.style.display='none';}, 150); this.setAttribute('aria-expanded','false'); });
      supplierNameInput.addEventListener('click', function(){ if (!isEditMode) return; if (suggestionsBox.style.display !== 'block') renderSuggestions(this.value); });
    }

    // Delete supplier without leaving the page
    const deleteBtn = document.getElementById('deleteSupplierBtn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async (e)=>{
        e.preventDefault();
        const form = document.querySelector('.inline-delete-form');
        if (!form) return;
        const ok = await askConfirm({ title:'Delete Supplier?', message:'This will permanently remove the supplier.', confirmText:'Delete', cancelText:'Cancel', danger:true });
        if (!ok) return;
        try {
          const fd = new FormData(form);
          await fetch(form.action, { method: 'POST', body: fd, headers: { 'X-Requested-With':'fetch' } });
        } catch(_){ }
        const sid = parseInt((supplierIdField?.value||'0'),10);
        if (!Number.isNaN(sid)) {
          const idx = allSuppliers.findIndex(s=> s.id===sid);
          if (idx>=0) allSuppliers.splice(idx,1);
          const body = document.getElementById('supplierTableBody');
          if (body) {
            for (const row of body.rows){
              try { const data = JSON.parse(row.getAttribute('data-supplier')); if (data.id===sid) { row.remove(); break; } } catch(_){}
            }
            // Renumber after deletion
            renumberSerials(true);
          }
        }
        if (window.uiToast) window.uiToast('Supplier deleted.','success'); else showBanner('Supplier deleted.','success');
      });
    }

    // Handle add category form
    const addCategoryForm = document.querySelector('.category-form');
    if (addCategoryForm) {
      addCategoryForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const categoryName = this.querySelector('input[name="category_name"]').value.trim();
        if (!categoryName) return;
        
        const formData = new FormData();
        formData.append('category_name', categoryName);
        
        fetch(this.action, {
          method: 'POST',
          body: formData,
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        })
        .then(response => response.json())
        .then(data => {
          if (data.success) {
            if (window.uiToast) {
              window.uiToast(data.message, 'success');
            } else {
              showBanner(data.message, 'success');
            }
            // Clear the input
            this.querySelector('input[name="category_name"]').value = '';
            // Update UI in place
            addCategoryToUI(categoryName);
          }
        })
        .catch(error => {
          console.error('Error adding category:', error);
          if (window.uiToast) {
            window.uiToast('Error adding category', 'danger');
          } else {
            showBanner('Error adding category', 'danger');
          }
        });
      });
    }

    // Handle category deletion and editing from Manage Categories modal
    const categoryListEl = document.getElementById('categoryList');
    if (categoryListEl) {
      // Handle delete form submission
      categoryListEl.addEventListener('submit', async function(ev){
        const form = ev.target.closest('form');
        if (!form) return;
        ev.preventDefault();
        
        // Check if category is in use
        const encodedName = form.action.split('/').pop();
        const categoryName = decodeURIComponent(encodedName || '');
        const isInUse = allSuppliers.some(s => (s.category || '') === categoryName);
        
        const ok = await askConfirm({
          title:'Delete Category?',
          message: isInUse
            ? `"${categoryName}" is currently assigned. Those suppliers will be marked as unassigned. Continue?`
            : `Are you sure you want to delete the category "${categoryName}"?`,
          confirmText:'Delete',
          cancelText:'Cancel',
          danger:true
        });
        if (ok) {
          // Submit delete via AJAX
          fetch(form.action, {
            method: 'POST',
            headers: {
              'X-Requested-With': 'XMLHttpRequest'
            }
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              if (window.uiToast) {
                window.uiToast(data.message, 'success');
              } else {
                showBanner(data.message, 'success');
              }
              // Update UI in place
              removeCategoryFromUI(categoryName);
              // Detach category from cached suppliers so in-use check stays accurate
              allSuppliers.forEach(s => {
                if ((s.category || '') === categoryName) {
                  s.category = '';
                }
              });
            }
          })
          .catch(error => {
            console.error('Error deleting category:', error);
            if (window.uiToast) {
              window.uiToast('Error deleting category', 'danger');
            } else {
              showBanner('Error deleting category', 'danger');
            }
          });
        }
      });
      
      // Handle edit button clicks
      categoryListEl.addEventListener('click', async function(ev){
        const editBtn = ev.target.closest('.btn-edit');
        if (!editBtn) return;
        
        const categoryName = editBtn.dataset.category;
        const newName = await showEditCategoryModal(categoryName);
        
        if (newName && newName.trim() && newName.trim() !== categoryName) {
          // Submit edit via AJAX
          const formData = new FormData();
          formData.append('new_name', newName.trim());
          
          fetch(`/suppliers/category/edit/${encodeURIComponent(categoryName)}`, {
            method: 'POST',
            body: formData,
            headers: {
              'X-Requested-With': 'XMLHttpRequest'
            }
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              if (window.uiToast) {
                window.uiToast(data.message, 'success');
              } else {
                showBanner(data.message, 'success');
              }
              // Update UI in place
              renameCategoryInUI(categoryName, newName.trim());
            }
          })
          .catch(error => {
            console.error('Error updating category:', error);
            if (window.uiToast) {
              window.uiToast('Error updating category', 'danger');
            } else {
              showBanner('Error updating category', 'danger');
            }
          });
        }
      });
    }

    // Row edit buttons (delegated)
    if (tableBody) {
      tableBody.addEventListener('click', function(e){
        const editBtn = e.target.closest('.row-edit-btn');
        if (!editBtn || !tableBody.contains(editBtn)) return;
        const row = editBtn.closest('tr');
        if (!row) return;
        const data = JSON.parse(row.getAttribute('data-supplier'));
        showForm(true, data);
      });
    }

    // Small banner helper (fallback if toast not present)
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

    // ----- Category UI helpers (avoid page reloads) -----
    function addCategoryToUI(categoryName){
      // Add to Manage Categories list
      const list = document.getElementById('categoryList');
      if (list){
        const item = document.createElement('div');
        item.className = 'category-item';
        item.innerHTML = `
          <span class="name flex-1"></span>
          <div class="category-actions">
            <button type="button" class="btn-icon btn-edit" title="Edit category" data-category="${categoryName}">
              <i class="fas fa-pencil-alt"></i>
            </button>
            <form action="/suppliers/category/delete/${encodeURIComponent(categoryName)}" method="post">
              <button type="submit" class="btn-icon btn-delete" title="Delete category"><i class="fas fa-trash"></i></button>
            </form>
          </div>`;
        const nameSpan = item.querySelector('.name');
        nameSpan.textContent = categoryName;
        list.appendChild(item);
      }

  // Header dropdown removed — no-op here

      // Add to supplier form select
      const select = document.getElementById('supplierCategory');
      if (select){
        const exists = Array.from(select.options).some(o=>o.value===categoryName);
        if(!exists){
          const opt = new Option(categoryName, categoryName, false, false);
          select.add(opt);
        }
      }
    }

    function removeCategoryFromUI(categoryName){
      // Remove from Manage list
      const list = document.getElementById('categoryList');
      if (list){
        const items = Array.from(list.querySelectorAll('.category-item'));
        const found = items.find(i=> (i.querySelector('.name')?.textContent||'').trim()===categoryName);
        if (found) found.remove();
      }
  // Header dropdown removed — no-op here
      // Remove from select
      const select = document.getElementById('supplierCategory');
      if (select){
        const idx = Array.from(select.options).findIndex(o=>o.value===categoryName);
        if (idx>=0) select.remove(idx);
      }
    }

    function renameCategoryInUI(oldName, newName){
      // Manage list
      const list = document.getElementById('categoryList');
      if (list){
        const items = Array.from(list.querySelectorAll('.category-item'));
        const found = items.find(i=> (i.querySelector('.name')?.textContent||'').trim()===oldName);
        if (found){
          const nameSpan = found.querySelector('.name');
          if (nameSpan) nameSpan.textContent = newName;
          const editBtn = found.querySelector('.btn-edit');
          if (editBtn) editBtn.dataset.category = newName;
          const form = found.querySelector('form');
          if (form) form.action = `/suppliers/category/delete/${encodeURIComponent(newName)}`;
        }
      }

  // Header dropdown removed — no-op here

      // Supplier form select
      const select = document.getElementById('supplierCategory');
      if (select){
        const opt = Array.from(select.options).find(o=>o.value===oldName);
        if (opt){ opt.value = newName; opt.text = newName; }
      }

      // Update table cells and data-supplier attributes
      const body = document.getElementById('supplierTableBody');
      if (body){
        for (const row of body.rows){
          try {
            const data = JSON.parse(row.getAttribute('data-supplier'));
            if (data && data.category === oldName){
              data.category = newName;
              row.setAttribute('data-supplier', JSON.stringify(data));
              // category cell is the third column (index 2): S.No, Name, Category
              const cell = row.cells && row.cells[2];
              if (cell) cell.textContent = newName;
            }
          } catch(_){/* ignore */}
        }
      }

      // Keep in-memory list updated
      for (const s of allSuppliers){ if (s.category === oldName) s.category = newName; }
    }

    // Custom edit category modal (compact, themed)
    async function showEditCategoryModal(currentName) {
      return new Promise((resolve) => {
        // Create modal overlay
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.style.display = 'flex';
        overlay.style.zIndex = '10000';
        
        // Create modal card
        const modal = document.createElement('div');
        modal.className = 'modal-card rename-modal';
        
        modal.innerHTML = `
          <div class="modal-header">
            <h2 class="modal-title">Rename Category</h2>
            <button class="btn btn-icon" id="closeEditModal" aria-label="Close">&times;</button>
          </div>
          <div class="field">
            <label>New name</label>
            <input type="text" id="editCategoryInput" class="text-input" value="${currentName}" placeholder="Enter new category name" />
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" id="cancelEdit">Cancel</button>
            <button class="btn btn-primary" id="saveEdit">Save</button>
          </div>
        `;
        
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        
        // Focus on input
        const input = modal.querySelector('#editCategoryInput');
        input.focus();
        input.select();
        
        // Event handlers
        const closeModal = () => {
          document.body.removeChild(overlay);
          resolve(null);
        };
        
        const saveEdit = () => {
          const newName = input.value.trim();
          if (newName && newName !== currentName) {
            document.body.removeChild(overlay);
            resolve(newName);
          } else {
            input.focus();
          }
        };
        
        // Event listeners
        modal.querySelector('#closeEditModal').addEventListener('click', closeModal);
        modal.querySelector('#cancelEdit').addEventListener('click', closeModal);
        modal.querySelector('#saveEdit').addEventListener('click', saveEdit);
        
        // Close on overlay click
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) closeModal();
        });
        
        // Close on escape key
        const handleEscape = (e) => {
          if (e.key === 'Escape') {
            closeModal();
            document.removeEventListener('keydown', handleEscape);
          }
        };
        document.addEventListener('keydown', handleEscape);
        
        // Save on enter key
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveEdit();
          }
        });
      });
    }

    // Date hover tooltip handled globally in ui/hover_time.js

    // Header dropdown removed — keep text filter only
    const filterInput = document.getElementById('supplierFilter');
    if (filterInput && tableBody){
      function applyTextFilter(){
        const term = (filterInput.value || '').toLowerCase();
        for (const row of tableBody.rows){
          const shouldShow = !term || (row.innerText || '').toLowerCase().includes(term);
          row.style.display = shouldShow ? '' : 'none';
        }
        renumberSerials(true);
        try { updateBulkCount(); } catch(_){ }
      }
      filterInput.addEventListener('keyup', applyTextFilter);
    }

    // Import Suppliers functionality
    const importBtn = document.getElementById('importSuppliersBtn');
    const importFileInput = document.getElementById('importFileInput');
    
    if (importBtn && importFileInput) {
      importBtn.addEventListener('click', () => {
        importFileInput.click();
      });
      
      importFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          handleFileImport(file);
        }
      });
    }
  });
})();

// Handle file import
function handleFileImport(file) {
  const fileType = file.name.split('.').pop().toLowerCase();
  
  if (!['xlsx', 'csv'].includes(fileType)) {
    alert('Please select a valid Excel (.xlsx) or CSV (.csv) file.');
    return;
  }
  
  // Show loading state
  const importBtn = document.getElementById('importSuppliersBtn');
  const originalText = importBtn.innerHTML;
  importBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
  importBtn.disabled = true;
  
  // Create FormData for file upload
  const formData = new FormData();
  formData.append('file', file);
  
  // Send file to backend
  fetch('/suppliers/import', {
    method: 'POST',
    body: formData
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      alert(`Successfully imported ${data.count} suppliers!`);
      // Refresh the page or reload suppliers data
      location.reload();
    } else {
      alert(`Import failed: ${data.error}`);
    }
  })
  .catch(error => {
    console.error('Import error:', error);
    alert('Import failed. Please try again.');
  })
  .finally(() => {
    // Reset button state
    importBtn.innerHTML = originalText;
    importBtn.disabled = false;
    importFileInput.value = '';
  });
}
