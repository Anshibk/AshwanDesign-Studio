// Purchase Orders page JS aligned with Suppliers UI (filter + bulk delete)
(function(){
  document.addEventListener('DOMContentLoaded', function(){
    const tableBody = document.getElementById('poTableBody');
    const filterInput = document.getElementById('poFilter');
    const newPoBtn = document.getElementById('newPoBtn');
    const poFormPanel = document.getElementById('poFormPanel');
    const poForm = document.getElementById('poForm');
    const closePoFormBtn = document.getElementById('closePoFormBtn');
    const cancelPoFormBtn = document.getElementById('cancelPoFormBtn');
    const poItem = document.getElementById('poItem');
    const poQty = document.getElementById('poQty');
    const poDate = document.getElementById('poDate');
    const poMetric = document.getElementById('poMetric');
    const bulkBtn = document.getElementById('poBulkDeleteBtn');
    const bulkToolbar = document.getElementById('poBulkToolbar');
    const bulkConfirmBtn = document.getElementById('poBulkConfirmBtn');
    const bulkCancelBtn = document.getElementById('poBulkCancelBtn');
    const formTitleEl = poFormPanel ? poFormPanel.querySelector('.form-title') : null;
    const savePoBtn = document.getElementById('savePoBtn');
    const poSupplier = document.getElementById('poSupplier');
    const supplierData = (function(){
      try { return JSON.parse(document.getElementById('po-suppliers')?.textContent || '[]'); }
      catch(_){ return []; }
    })();
    const supplierMap = new Map(supplierData.map(s => [String(s.id), s]));
    let isEditMode = false;
    let editingRow = null;
    let selectAll = null;

    function supplierNameById(id){
      if (id === null || id === undefined || id === '') return '';
      const entry = supplierMap.get(String(id));
      return entry ? entry.name : '';
    }

    function ensureHeaderSelectAll(){
      if (selectAll && document.body.contains(selectAll)) return selectAll;
      const th = document.querySelector('.data-table thead .actions-col');
      if (!th) return null;
      selectAll = document.createElement('input');
      selectAll.type = 'checkbox';
      selectAll.className = 'select-all';
      selectAll.setAttribute('aria-label', 'Select all visible');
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
        if (actions.querySelector('input.row-select')) continue;
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'row-select';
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
      const onMode = !!on;
      document.body.classList.toggle('bulk-mode', onMode);
      if (bulkToolbar) bulkToolbar.setAttribute('aria-hidden', onMode ? 'false' : 'true');
      if (onMode){
        ensureHeaderSelectAll();
        insertRowCheckboxes();
        updateBulkCount();
      } else {
        removeBulkCheckboxes();
      }
    }

    function visibleRowCheckboxes(){
      if (!tableBody) return [];
      return Array.from(tableBody.querySelectorAll('tr'))
        .filter(r=>!(r.style && r.style.display==='none'))
        .map(r=>r.querySelector('input.row-select'))
        .filter(Boolean);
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

    if (bulkBtn){ bulkBtn.addEventListener('click', ()=> setBulkMode(true)); }
    if (bulkCancelBtn){ bulkCancelBtn.addEventListener('click', ()=> setBulkMode(false)); }
    if (bulkConfirmBtn){
      bulkConfirmBtn.addEventListener('click', async ()=>{
        const cbs = visibleRowCheckboxes().filter(cb=>cb.checked);
        if (!cbs.length) return;
        const ok = await (window.uiConfirm
          ? window.uiConfirm({
              title: 'Delete Selected Purchase Orders?',
              message: '',
              confirmText: 'Delete',
              cancelText: 'Cancel',
              danger: true
            })
          : Promise.resolve(window.confirm('Delete Selected Purchase Orders?')));
        if (!ok) return;
        for (const cb of cbs){ cb.closest('tr')?.remove(); }
        updateBulkCount();
        renumberSerials(true);
        if (window.uiToast) window.uiToast('Selected Purchase Orders deleted.','success');
        setBulkMode(false);
      });
    }

    function renumberSerials(visibleOnly = true){
      if (!tableBody) return;
      let serial = 0;
      for (const row of tableBody.rows){
        const isHidden = row.style && row.style.display === 'none';
        if (visibleOnly && isHidden) continue;
        serial += 1;
        const serialCell = row.querySelector('td.serial-col');
        if (serialCell) serialCell.textContent = String(serial);
      }
    }

    function applyFilter(){
      const term = (filterInput?.value || '').toLowerCase();
      if (!tableBody) return;
      for (const row of tableBody.rows){
        const show = !term || (row.innerText || '').toLowerCase().includes(term);
        row.style.display = show ? '' : 'none';
      }
      renumberSerials(true);
      try { updateBulkCount(); } catch(_){ }
    }

    if (filterInput && tableBody){ filterInput.addEventListener('input', applyFilter); }

    // --- New PO form handlers ---
    function todayISO(){ const d = new Date(); return d.toISOString().slice(0,10); }
    function nextPoId(){
      let max = 1000;
      for (const row of (tableBody?.rows || [])){
        const idCell = row.cells && row.cells[0];
        if (!idCell) continue;
        const m = /PO-(\d+)/.exec(idCell.textContent.trim());
        if (m) max = Math.max(max, parseInt(m[1],10));
      }
      return `PO-${(max+1).toString().padStart(4,'0')}`;
    }

    function playRevealPo(){
      if (!poFormPanel) return;
      poFormPanel.classList.remove('reveal');
      void poFormPanel.offsetWidth;
      poFormPanel.classList.add('reveal');
    }

    function showPoForm(){
      if (!poFormPanel) return;
      // Only reset when creating a new PO. In edit mode, keep existing values.
      if (!isEditMode) {
        poForm?.reset();
        if (poDate) poDate.value = todayISO();
        // Do not auto-select a metric; force explicit selection
        if (poSupplier) poSupplier.value = '';
      }
      try { updateMetricToggleLabel(); } catch(_) {}
      poFormPanel.style.display = 'block';
      playRevealPo();
    }
    function hidePoForm(){ if (poFormPanel) poFormPanel.style.display = 'none'; }

    if (newPoBtn) newPoBtn.addEventListener('click', function(){
      isEditMode = false;
      editingRow = null;
      if (formTitleEl) formTitleEl.textContent = 'New Purchase Order';
      if (savePoBtn) savePoBtn.textContent = 'Save PO';
      showPoForm();
    });
    if (closePoFormBtn) closePoFormBtn.addEventListener('click', hidePoForm);
    if (cancelPoFormBtn) cancelPoFormBtn.addEventListener('click', function(){
      isEditMode = false; editingRow = null; hidePoForm();
    });

    function populateFormFromRow(row){
      try {
        const data = JSON.parse(row.getAttribute('data-po')) || {};
        if (poItem) poItem.value = data.item || '';
        if (poQty) poQty.value = data.qty || '';
        if (poDate) poDate.value = data.date || todayISO();
        if (poMetric) { poMetric.value = data.metric || ''; updateMetricToggleLabel(); }
        if (poSupplier) {
          if (data.supplier_id !== null && data.supplier_id !== undefined) {
            const value = String(data.supplier_id);
            let option = Array.from(poSupplier.options || []).find(opt => opt.value === value);
            if (!option) {
              option = new Option(data.supplier_name || supplierNameById(value) || `Supplier ${value}`, value, true, true);
              poSupplier.add(option);
            }
            poSupplier.value = value;
          } else {
            poSupplier.value = '';
          }
        }
      } catch(_){ }
    }

    // Edit: open form with row values
    if (tableBody){
      tableBody.addEventListener('click', function(e){
        const btn = e.target.closest('.row-edit-btn');
        if (!btn) return;
        const row = btn.closest('tr');
        if (!row) return;
        isEditMode = true; editingRow = row;
        if (formTitleEl) formTitleEl.textContent = 'Edit Purchase Order';
        if (savePoBtn) savePoBtn.textContent = 'Update PO';
        populateFormFromRow(row);
        showPoForm();
      });
    }

    // Enhance Metric <select> to a custom dropdown that always opens below
    function updateMetricToggleLabel(){
      const wrap = document.getElementById('poMetricWrap');
      const label = wrap?.querySelector('.select-label');
      const toggle = wrap?.querySelector('.select-toggle');
      if (wrap && label && poMetric){
        const val = poMetric.value;
        if (!val){
          label.textContent = 'Select metric';
          if (toggle) toggle.classList.add('is-placeholder');
        } else {
          const opt = poMetric.options[poMetric.selectedIndex];
          label.textContent = opt ? opt.text : '';
          if (toggle) toggle.classList.remove('is-placeholder');
        }
      }
    }
    (function setupMetricDropdown(){
      if (!poMetric) return;
      // Build wrapper
      const wrap = document.createElement('div');
      wrap.className = 'select-wrap';
      wrap.id = 'poMetricWrap';
      const parent = poMetric.parentNode;
      parent.insertBefore(wrap, poMetric);
      wrap.appendChild(poMetric);
      // Hide native select
      poMetric.style.display = 'none';
      // Toggle button
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'select-toggle select-input';
      const label = document.createElement('span');
      label.className = 'select-label';
      toggle.appendChild(label);
      wrap.appendChild(toggle);
      // Menu below
      const menu = document.createElement('div');
      menu.className = 'select-menu';
      wrap.appendChild(menu);
      // Items (skip placeholder/disabled)
      const menuItems = [];
      Array.from(poMetric.options).forEach(function(opt){
        if (opt.disabled || !opt.value) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'select-item';
        btn.dataset.value = opt.value;
        btn.textContent = opt.text;
        btn.addEventListener('click', function(){
          poMetric.value = this.dataset.value;
          menu.classList.remove('open');
          updateMetricToggleLabel();
          // reflect selection in menu
          menuItems.forEach(b=> b.classList.toggle('selected', b===btn));
        });
        menu.appendChild(btn);
        menuItems.push(btn);
      });
      updateMetricToggleLabel();
      toggle.addEventListener('click', function(e){ e.stopPropagation(); menu.classList.toggle('open'); });
      // Type-ahead: press letters/digits to jump to metric
      let typeBuf = '';
      let typeTimer = null;
      function handleTypeahead(e){
        const k = e.key || '';
        if (k.length === 1 && /[a-z0-9]/i.test(k)){
          typeBuf += k.toLowerCase();
          clearTimeout(typeTimer);
          typeTimer = setTimeout(()=>{ typeBuf=''; }, 600);
          const opts = Array.from(poMetric.options).filter(o=>!o.disabled && o.value);
          let found = opts.find(o=> (o.text||'').toLowerCase().startsWith(typeBuf));
          if (!found) found = opts.find(o=> (o.text||'').toLowerCase().startsWith(k.toLowerCase()));
          if (found){
            poMetric.value = found.value;
            updateMetricToggleLabel();
            // update menu highlight
            menuItems.forEach(b=> b.classList.toggle('selected', b.dataset.value===found.value));
            e.preventDefault();
          }
        }
      }
      toggle.addEventListener('keydown', handleTypeahead);
      document.addEventListener('keydown', function(e){ if (menu.classList.contains('open')) handleTypeahead(e); });
      document.addEventListener('click', function(){ menu.classList.remove('open'); });
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape') menu.classList.remove('open'); });
    })();

    function statusClass(s){
      const key = (s||'').toLowerCase().replace(/\s+/g,'-');
      return `status-${key}`;
    }

    function addPoRow(po){
      if (!tableBody) return;
      const aliasMap = { Ashwan: 'Developer', Rahul: 'Production', Shamil: 'Store Keeper' };
      const uname = (po.user || 'Shamil');
      const ualias = aliasMap[uname] || '';
      const createdAt = po.created_at || (function(){
        const d = new Date();
        const pad = n=> String(n).padStart(2,'0');
        return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      })();
      const supplierId = (po.supplier_id !== undefined && po.supplier_id !== null && po.supplier_id !== '')
        ? Number(po.supplier_id)
        : null;
      const supplierName = po.supplier_name || (po.supplier && po.supplier.name) || supplierNameById(supplierId) || '';
      const record = Object.assign({}, po, {
        created_at: createdAt,
        supplier_id: supplierId,
        supplier_name: supplierName,
      });
      const displaySupplier = supplierName || '-';
      const tr = document.createElement('tr');
      tr.setAttribute('data-po', JSON.stringify(record));
      tr.innerHTML = `
        <td>${record.id}</td>
        <td class="user-col">
          <div class="user-cell">
            <div class="name">${uname}</div>
            <div class="alias">${ualias}</div>
          </div>
        </td>
        <td class="supplier-col">${displaySupplier}</td>
        <td><span class="date-cell" data-datetime="${createdAt}">${record.date || ''}</span></td>
        <td class="name-col">${record.item || ''}</td>
        <td>${record.qty || 0} ${record.metric || ''}</td>
        <td class="status-col"><div class="status-wrap"><span class="status-badge ${statusClass(record.status)}">${record.status || ''}</span></div></td>
        <td class="actions-col">
          <button type="button" class="row-edit-btn btn btn-primary btn-icon" title="Edit"><i class="fas fa-pencil-alt"></i></button>
        </td>
      `;
      tableBody.appendChild(tr);
      // persist to localStorage for approvals sync
      try {
        const list = JSON.parse(localStorage.getItem('purchaseOrders')||'[]');
        if (!list.find(x=>x.id===record.id)){
          list.push(record);
          localStorage.setItem('purchaseOrders', JSON.stringify(list));
        }
      } catch(_){ }
      // no serial column anymore
    }

    if (poForm){
      poForm.addEventListener('submit', function(e){
        e.preventDefault();
        const item = (poItem?.value||'').trim();
        const qty = parseInt(poQty?.value||'0',10) || 0;
        const date = poDate?.value || todayISO();
        const metric = (poMetric?.value || '').trim();
        const supplierIdRaw = poSupplier?.value || '';
        const supplierId = supplierIdRaw ? Number(supplierIdRaw) : null;
        const supplierName = supplierIdRaw ? (supplierNameById(supplierIdRaw) || poSupplier?.selectedOptions?.[0]?.textContent?.trim() || '') : '';
        let status = 'Order Pending';
        if (!item || qty <= 0 || !metric){
          const msg = !metric ? 'Select a metric' : 'Enter item and positive quantity';
          window.uiToast ? window.uiToast(msg,'error') : alert(msg);
          return;
        }
        if (isEditMode && editingRow){
          try {
            const data = JSON.parse(editingRow.getAttribute('data-po')) || {};
            status = data.status || status;
            const updated = Object.assign({}, data, {
              item,
              qty,
              metric,
              date,
              supplier_id: supplierId,
              supplier_name: supplierName,
            });
            editingRow.setAttribute('data-po', JSON.stringify(updated));
            // Update table cells
            if (editingRow.cells[2]) editingRow.cells[2].textContent = supplierName || '-';
            const dateSpan = editingRow.cells[3]?.querySelector('.date-cell');
            if (dateSpan) dateSpan.textContent = date;
            if (editingRow.cells[4]) editingRow.cells[4].textContent = item;
            if (editingRow.cells[5]) editingRow.cells[5].textContent = `${qty} ${metric}`;
            // sync storage
            try { const list = JSON.parse(localStorage.getItem('purchaseOrders')||'[]'); const idx = list.findIndex(x=>x.id===updated.id); if (idx>=0){ list[idx]=Object.assign({}, list[idx], updated); localStorage.setItem('purchaseOrders', JSON.stringify(list)); } } catch(_){ }
            if (window.uiToast) window.uiToast(`Purchase Order ${updated.id} has been updated`,'success');
          } catch(_){ }
          isEditMode = false; editingRow = null; hidePoForm();
        } else {
          const po = {
            id: nextPoId(),
            item,
            qty,
            metric,
            date,
            status,
            supplier_id: supplierId,
            supplier_name: supplierName,
            user: 'Shamil',
            created_at: new Date().toISOString().replace('T',' ').slice(0,19)
          };
          addPoRow(po);
          hidePoForm();
          if (window.uiToast) window.uiToast(`Purchase Order ${po.id} has been created`,'success');
        }
      });
    }

    // On load, seed or sync from storage so Approvals sees current data
    (function hydrateFromStorage(){
      try {
        const rows = Array.from(tableBody?.rows||[]).map(r=> JSON.parse(r.getAttribute('data-po'))||{});
        const stored = JSON.parse(localStorage.getItem('purchaseOrders')||'[]');
        if (!stored.length && rows.length){ localStorage.setItem('purchaseOrders', JSON.stringify(rows)); return; }
        // merge: update DOM to reflect storage, add any missing
        const byId = new Map(rows.map(r=>[r.id,r]));
        for (const po of stored){
          const row = Array.from(tableBody?.rows||[]).find(r=> (JSON.parse(r.getAttribute('data-po'))||{}).id === po.id);
          if (row){
            row.setAttribute('data-po', JSON.stringify(po));
            if (row.cells[2]) row.cells[2].textContent = po.supplier_name || supplierNameById(po.supplier_id) || '-';
            const dateSpan = row.cells[3]?.querySelector('.date-cell'); if (dateSpan) dateSpan.textContent = po.date;
            if (row.cells[4]) row.cells[4].textContent = po.item;
            if (row.cells[5]) row.cells[5].textContent = `${po.qty} ${po.metric||''}`;
            const badge = row.querySelector('.status-badge'); if (badge){ badge.className = 'status-badge ' + statusClass(po.status); badge.textContent = po.status; }
          } else {
            addPoRow(po);
          }
        }
      } catch(_){ }
    })();

    // Date hover tooltip handled globally in ui/hover_time.js

    // new form logic is defined earlier in this file (showPoForm/addPoRow/submit)
  });
})();
