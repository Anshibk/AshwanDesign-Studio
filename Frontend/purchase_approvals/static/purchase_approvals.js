// Purchase Order Approvals page JS
(function(){
  document.addEventListener('DOMContentLoaded', function(){
    const tableBody = document.getElementById('poApprTableBody');
    const filterInput = document.getElementById('poFilter');
    const bulkBtn = document.getElementById('poApprBulkDeleteBtn');
    const bulkToolbar = document.getElementById('poApprBulkToolbar');
    const bulkConfirmBtn = document.getElementById('poApprBulkConfirmBtn');
    const bulkCancelBtn = document.getElementById('poApprBulkCancelBtn');
    const apprFormPanel = document.getElementById('apprFormPanel');
    const apprForm = document.getElementById('apprForm');
    const closeApprFormBtn = document.getElementById('closeApprFormBtn');
    const cancelApprFormBtn = document.getElementById('cancelApprFormBtn');
    const apprQty = document.getElementById('apprQty');
    const apprStatus = document.getElementById('apprStatus');
    const apprSupplier = document.getElementById('apprSupplier');
    const supplierData = (function(){
      try { return JSON.parse(document.getElementById('po-suppliers')?.textContent || '[]'); }
      catch(_){ return []; }
    })();
    const supplierMap = new Map(supplierData.map(s => [String(s.id), s]));
    const currentUser = (function(){ try{ return JSON.parse(document.getElementById('current-user')?.textContent||'""'); }catch(_){ return ''; } })();

    function supplierNameById(id){
      if (id === null || id === undefined || id === '') return '';
      const entry = supplierMap.get(String(id));
      return entry ? entry.name : '';
    }

    function loadStore(){
      try{ return JSON.parse(localStorage.getItem('purchaseOrders')||'[]'); }catch(_){ return []; }
    }
    function saveStore(list){
      try{ localStorage.setItem('purchaseOrders', JSON.stringify(list||[])); }catch(_){ }
    }
    function seedFromDOMIfNeeded(){
      const store = loadStore();
      if (store && store.length) return;
      const rows = Array.from(tableBody?.rows||[]).map(tr=> JSON.parse(tr.getAttribute('data-po')));
      saveStore(rows);
    }
    seedFromDOMIfNeeded();

    function renderFromStore(){
      const list = loadStore();
      if (!tableBody) return;
      tableBody.innerHTML='';
      for (const po of list){ addRow(po); }
    }

    function statusClass(s){ return 'status-' + String(s||'').toLowerCase().replace(/\s+/g,'-'); }
    function aliasFor(name){
      const map = { 'Ashwan':'Developer', 'Rahul':'Production', 'Shamil':'Store Keeper' };
      return map[name] || '';
    }

    function addRow(po){
      const supplierId = (po.supplier_id !== undefined && po.supplier_id !== null && po.supplier_id !== '')
        ? Number(po.supplier_id)
        : null;
      const supplierName = po.supplier_name || (po.supplier && po.supplier.name) || supplierNameById(supplierId) || '';
      const record = Object.assign({}, po, {
        supplier_id: supplierId,
        supplier_name: supplierName,
      });
      const tr = document.createElement('tr');
      tr.setAttribute('data-po', JSON.stringify(record));
      const isOwner = (record.user === currentUser);
      tr.innerHTML = `
        <td>${record.id}</td>
        <td class="user-col">
          <div class="user-cell">
            <div class="name">${record.user||''}</div>
            <div class="alias">${aliasFor(record.user||'')}</div>
          </div>
        </td>
        <td class="supplier-col">${supplierName || '-'}</td>
        <td><span class="date-cell" data-datetime="${record.created_at||''}">${record.date||''}</span></td>
        <td class="name-col">${record.item||''}</td>
        <td>${record.qty||0} ${record.metric||''}</td>
        <td class="status-col"><div class="status-wrap"><span class="status-badge ${statusClass(record.status)} appr-status-pill" ${isOwner?'data-disabled="1"':''}>${record.status||''}</span></div></td>
        <td class="actions-col">
          <button type="button" class="row-edit-btn btn btn-primary btn-icon" title="Edit" ${isOwner?'disabled':''}><i class="fas fa-pencil-alt"></i></button>
        </td>`;
      tableBody.appendChild(tr);
    }

    // --- Bulk delete helpers (match suppliers/PO behavior) ---
    let selectAll = null;
    function ensureHeaderSelectAll(){
      if (selectAll && document.body.contains(selectAll)) return selectAll;
      const th = document.querySelector('.data-table thead .actions-col');
      if (!th) return null;
      selectAll = document.createElement('input');
      selectAll.type = 'checkbox';
      selectAll.className = 'select-all';
      selectAll.setAttribute('aria-label','Select all visible');
      const label = th.querySelector('.edit-label'); if (label) label.style.display='none';
      th.appendChild(selectAll);
      selectAll.addEventListener('change', function(){
        const cbs = visibleRowCheckboxes(); cbs.forEach(cb=> cb.checked = !!this.checked); updateBulkCount();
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
        cb.type = 'checkbox'; cb.className='row-select'; cb.setAttribute('aria-label','Select row');
        cb.addEventListener('change', updateBulkCount);
        actions.insertBefore(cb, actions.firstChild);
      }
    }
    function removeBulkCheckboxes(){
      if (selectAll && selectAll.parentElement){ const th = selectAll.parentElement; selectAll.remove(); const label = th.querySelector('.edit-label'); if (label) label.style.display=''; }
      selectAll = null;
      tableBody?.querySelectorAll('input.row-select').forEach(cb=> cb.remove());
    }
    function setBulkMode(on){
      const onMode = !!on;
      document.body.classList.toggle('bulk-mode', onMode);
      if (bulkToolbar) bulkToolbar.setAttribute('aria-hidden', onMode ? 'false' : 'true');
      if (onMode){ ensureHeaderSelectAll(); insertRowCheckboxes(); updateBulkCount(); } else { removeBulkCheckboxes(); }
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
    if (bulkBtn) bulkBtn.addEventListener('click', ()=> setBulkMode(true));
    if (bulkCancelBtn) bulkCancelBtn.addEventListener('click', ()=> setBulkMode(false));
    if (bulkConfirmBtn){
      bulkConfirmBtn.addEventListener('click', async ()=>{
        const cbs = visibleRowCheckboxes().filter(cb=>cb.checked);
        if (!cbs.length) return;
        const ok = await (window.uiConfirm ? window.uiConfirm({ title:'Delete Selected Purchase Orders?', message:'', confirmText:'Delete', cancelText:'Cancel', danger:true, dismissValue:false }) : Promise.resolve(window.confirm('Delete selected?')));
        if (!ok) return;
        // Remove from storage and DOM
        const ids = [];
        for (const cb of cbs){ const row = cb.closest('tr'); if (!row) continue; try { const po = JSON.parse(row.getAttribute('data-po'))||{}; if (po.id) ids.push(po.id); } catch(_){ } row.remove(); }
        try {
          const list = loadStore();
          const next = list.filter(x=> !ids.includes(x.id));
          saveStore(next);
        } catch(_){ }
        updateBulkCount();
        if (window.uiToast) window.uiToast('Selected Purchase Orders deleted.','success');
        setBulkMode(false);
      });
    }

    function syncRowToDOM(row, po){
      row.setAttribute('data-po', JSON.stringify(po));
      if (row.cells[2]) row.cells[2].textContent = po.supplier_name || supplierNameById(po.supplier_id) || '-';
      const dateSpan = row.cells[3]?.querySelector('.date-cell');
      if (dateSpan) dateSpan.textContent = po.date || '';
      if (row.cells[4]) row.cells[4].textContent = po.item || '';
      if (row.cells[5]) row.cells[5].textContent = `${po.qty} ${po.metric||''}`;
      const badge = row.querySelector('.status-badge');
      if (badge){
        badge.className = 'status-badge ' + statusClass(po.status);
        badge.textContent = po.status;
      }
    }

    // Approval modal (Approve / Reject / Close)
    function chooseStatus(){
      return new Promise(async (resolve)=>{
        if (window.uiConfirm){
          const res = await window.uiConfirm({ title:'Change Status', message:'Approve or Reject this purchase order.', confirmText:'Approve', altText:'Reject', cancelText:null, danger:false, dismissValue:null });
          if (res === true) resolve('Order Approved');
          else if (res === 'alt') resolve('Order Rejected');
          else resolve(null);
        } else {
          const ok = window.confirm('Approve this purchase order? (OK=Approve, Cancel=Reject)');
          resolve(ok ? 'Order Approved' : 'Order Rejected');
        }
      });
    }

    function applyFilter(){
      const term = (filterInput?.value||'').toLowerCase();
      if (!tableBody) return;
      for (const row of tableBody.rows){
        const show = !term || (row.innerText||'').toLowerCase().includes(term);
        row.style.display = show ? '' : 'none';
      }
    }
    if (filterInput) filterInput.addEventListener('input', applyFilter);

    // Actions
    if (tableBody){
      tableBody.addEventListener('click', async function(e){
        const editBtn = e.target.closest('.row-edit-btn');
        const row = e.target.closest('tr');
        if (!row) return;
        const data = JSON.parse(row.getAttribute('data-po'))||{};
        const statusPill = e.target.closest('.appr-status-pill');
        if (statusPill){
          if (data.user === currentUser) return; // creator cannot approve
          if (String(data.status) !== 'Order Pending') return; // only pending pill opens modal
          const status = await chooseStatus();
          if (!status) return;
          data.status = status;
          const list = loadStore(); const idx = list.findIndex(x=>x.id===data.id);
          if (idx>=0){ list[idx] = Object.assign({}, list[idx], { status }); saveStore(list); }
          syncRowToDOM(row, data);
          if (window.uiToast) window.uiToast(`Purchase Order ${data.id} ${status.replace('Order ','')}`,'success');
          // Edit remains available for non-creator; pill becomes read-only by gating above
        } else if (editBtn){
          if (data.user === currentUser) return;
          // open inline edit
          apprForm?.reset();
          if (apprQty) apprQty.value = data.qty || 0;
          const metricSel = document.getElementById('apprMetric');
          if (metricSel) metricSel.value = data.metric || '';
          if (apprStatus) apprStatus.value = (data.status==='Order Approved' || data.status==='Order Rejected') ? data.status : 'Order Approved';
          const apprItem = document.getElementById('apprItem');
          if (apprItem) apprItem.value = data.item || '';
          if (apprSupplier) {
            if (data.supplier_id !== null && data.supplier_id !== undefined) {
              const value = String(data.supplier_id);
              let option = Array.from(apprSupplier.options || []).find(opt => opt.value === value);
              if (!option) {
                option = new Option(data.supplier_name || supplierNameById(value) || `Supplier ${value}`, value, true, true);
                apprSupplier.add(option);
              }
              apprSupplier.value = value;
            } else {
              apprSupplier.value = '';
            }
          }
          apprFormPanel.style.display = 'block';
          apprFormPanel.dataset.editingId = data.id;
        }
      });
    }

    if (closeApprFormBtn) closeApprFormBtn.addEventListener('click', ()=>{ apprFormPanel.style.display='none'; });
    if (cancelApprFormBtn) cancelApprFormBtn.addEventListener('click', ()=>{ apprFormPanel.style.display='none'; });
    if (apprForm){
      apprForm.addEventListener('submit', function(e){
        e.preventDefault();
        const id = apprFormPanel.dataset.editingId;
        const qty = parseInt(apprQty?.value||'0',10)||0;
        const metric = (document.getElementById('apprMetric')?.value||'').trim();
        const status = apprStatus?.value||'';
        const supplierIdRaw = apprSupplier?.value || '';
        const supplierId = supplierIdRaw ? Number(supplierIdRaw) : null;
        const supplierName = supplierIdRaw ? (supplierNameById(supplierIdRaw) || apprSupplier?.selectedOptions?.[0]?.textContent?.trim() || '') : '';
        if (!id || qty<=0 || !metric || !status) { if (window.uiToast) window.uiToast('Enter valid quantity, metric and status','error'); return; }
        const list = loadStore();
        const idx = list.findIndex(x=>x.id===id);
        if (idx>=0){ list[idx] = Object.assign({}, list[idx], { qty, metric, status, supplier_id: supplierId, supplier_name: supplierName }); saveStore(list); }
        // update row
        const row = Array.from(tableBody.rows).find(r=> (JSON.parse(r.getAttribute('data-po'))||{}).id === id);
        if (row){ const po = Object.assign({}, JSON.parse(row.getAttribute('data-po')), { qty, metric, status, supplier_id: supplierId, supplier_name: supplierName }); syncRowToDOM(row, po); }
        apprFormPanel.style.display='none';
        if (window.uiToast) window.uiToast(`Purchase Order ${id} has been updated`,'success');
      });
    }

    // Initial render
    renderFromStore();
  });
})();
