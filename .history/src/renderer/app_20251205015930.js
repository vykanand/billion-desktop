// State Management
let currentModule = null;
let currentRecord = null;
let modules = [];
let fetchedMetadata = null;
let serverRunning = false;
let currentPage = 0;
let pageSize = 50;
let totalRecords = 0;

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  await loadModules();
  initializeEventListeners();
  await checkServerStatus();
  updateUIForEnvironment();
  // Initialize developer settings from localStorage
  initDevSettings();
});

// Check if running in Electron or Web and adapt UI
function updateUIForEnvironment() {
  try {
    const isElectron = API && API.isElectron && API.isElectron();
    const serverBtn = document.getElementById('btn-start-server');
    if (!isElectron && serverBtn) serverBtn.style.display = 'none';
  } catch (e) {
    // ignore in web context
  }
}

// Event Listeners
function initializeEventListeners() {
  const safe = id => document.getElementById(id);

  // Module Modal
  safe('btn-new-module')?.addEventListener('click', () => openModuleModal(false));
  safe('btn-cancel-module')?.addEventListener('click', closeModuleModal);
  safe('btn-save-module')?.addEventListener('click', saveModule);
  safe('module-mode')?.addEventListener('change', toggleModeConfig);
  safe('btn-fetch-metadata')?.addEventListener('click', fetchMetadata);

  // Record Modal
  safe('btn-add-record')?.addEventListener('click', () => openRecordModal());
  safe('btn-cancel-record')?.addEventListener('click', closeRecordModal);
  safe('btn-save-record')?.addEventListener('click', saveRecord);

  // Module Actions
  safe('btn-refresh')?.addEventListener('click', refreshCurrentModule);
  safe('btn-delete-module')?.addEventListener('click', deleteCurrentModule);
  safe('btn-add-field')?.addEventListener('click', openAddFieldModal);

  // Sync Modal
  safe('btn-sync-manager')?.addEventListener('click', openSyncModal);
  safe('btn-close-sync')?.addEventListener('click', closeSyncModal);
  safe('btn-save-sync')?.addEventListener('click', saveSyncConfig);
  safe('btn-detect-mappings')?.addEventListener('click', detectMappings);

  // Add Field Modal
  safe('btn-cancel-field')?.addEventListener('click', closeAddFieldModal);
  safe('btn-save-field')?.addEventListener('click', saveCustomField);

  // Web Server
  safe('btn-start-server')?.addEventListener('click', startWebServer);
  safe('btn-stop-server')?.addEventListener('click', stopWebServer);
  safe('btn-close-server-modal')?.addEventListener('click', closeServerModal);
  safe('btn-copy-url')?.addEventListener('click', copyServerUrl);

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabName = e.target.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // Close modals on background click
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });
  });

  // Close buttons
  document.querySelectorAll('.close').forEach(btn => {
    btn.addEventListener('click', () => document.querySelectorAll('.modal').forEach(m => m.classList.remove('active')));
  });

  // Mobile nav
  safe('nav-home')?.addEventListener('click', () => {
    document.getElementById('welcome-screen').scrollIntoView({behavior:'smooth'});
    document.getElementById('server-modal')?.classList.remove('active');
    document.getElementById('sync-modal')?.classList.remove('active');
    document.getElementById('settings-modal')?.classList.remove('active');
  });

  safe('nav-settings')?.addEventListener('click', () => {
    openSettingsModal();
  });

  // Settings modal actions
  safe('settings-create-module')?.addEventListener('click', () => {
    document.getElementById('btn-new-module').click();
    closeSettingsModal();
  });
  safe('settings-sync-manager')?.addEventListener('click', () => {
    document.getElementById('btn-sync-manager').click();
    closeSettingsModal();
  });
  safe('settings-start-server')?.addEventListener('click', async () => {
    await startWebServer();
    closeSettingsModal();
  });
  

  safe('settings-close')?.addEventListener('click', closeSettingsModal);
  safe('settings-close-btn')?.addEventListener('click', closeSettingsModal);
}

// Developer settings: persist using localStorage and toggle UI
function initDevSettings() {
  try {
    const enabled = localStorage.getItem('devSettingsEnabled') === 'true';
    const checkbox = document.getElementById('settings-dev-toggle');
    if (checkbox) {
      checkbox.checked = enabled;
      checkbox.addEventListener('change', (e) => {
        const val = !!e.target.checked;
        localStorage.setItem('devSettingsEnabled', val ? 'true' : 'false');
        applyDevSettings(val);
      });
    }
    applyDevSettings(enabled);
  } catch (err) {
    console.warn('Dev settings init failed:', err);
  }
}

function applyDevSettings(enabled) {
  // Show/hide Add Field button in module view
  const addFieldBtn = document.getElementById('btn-add-field');
  if (addFieldBtn) addFieldBtn.style.display = enabled && currentModule?.mode === 'offline' ? 'inline-block' : 'none';

  // Show/hide Sync Manager button (header)
  const syncBtn = document.getElementById('btn-sync-manager');
  if (syncBtn) syncBtn.style.display = enabled ? 'inline-block' : 'none';

  // Show/hide New Module button (header) — only available when developer settings enabled
  const newModuleBtn = document.getElementById('btn-new-module');
  if (newModuleBtn) newModuleBtn.style.display = enabled ? 'inline-block' : 'none';

  // Also adjust module item actions if present (desktop sidebar)
  document.querySelectorAll('.module-item .module-item-mode').forEach(el => {
    el.style.display = 'block';
  });
}

// Module Management
async function loadModules() {
  try {
    const result = await API.getModules();
    // API.getModules may return an array or an object { modules: [...] }
    if (Array.isArray(result)) modules = result;
    else if (result && Array.isArray(result.modules)) modules = result.modules;
    else modules = [];
    renderModulesList();
  } catch (error) {
    console.error('Error loading modules:', error);
    showError('Failed to load modules');
  }
}

function renderModulesList() {
  const sidebarContainer = document.getElementById('modules-list');

  if (sidebarContainer) {
    if (modules.length === 0) {
      sidebarContainer.innerHTML = '<p class="empty-state">No modules yet. Create one to get started!</p>';
    } else {
      sidebarContainer.innerHTML = modules.map(module => `
        <div class="module-item ${currentModule?.id === module.id ? 'active' : ''}" 
             onclick="selectModule('${module.id}')">
          <div class="module-item-name">${escapeHtml(module.name)}</div>
          <div class="module-item-mode">${module.mode === 'online' ? '🌐 Online' : '💾 Offline'}</div>
          <div class="module-item-id" title="${escapeHtml(module.id)}">${escapeHtml(formatFriendlyId(module.id))} <button class="btn btn-sm" onclick="copyFullId('${escapeJs(module.id)}'); event.stopPropagation();">📋</button></div>
        </div>
      `).join('');
    }
  }

  // Also render module cards on the main welcome screen
  const cards = document.getElementById('modules-cards');
  if (cards) {
    if (modules.length === 0) {
      cards.innerHTML = '<p class="empty-state">No modules yet. Create one to get started!</p>';
    } else {
      cards.innerHTML = modules.map(m => `
        <div class="module-card" onclick="selectModule('${m.id}')">
          <div class="mc-title">${escapeHtml(m.name)}</div>
          <div class="mc-sub">${m.mode === 'online' ? 'Online • Remote API' : 'Offline • Local JSON/Excel'}</div>
          <div style="margin-top:6px;font-size:0.85rem;color:#666">ID: ${escapeHtml(formatFriendlyId(m.id))} <button class="btn btn-sm" onclick="copyFullId('${escapeJs(m.id)}'); event.stopPropagation();">📋</button></div>
          <div class="mc-meta">
            <div class="mc-badge">${m.mode === 'online' ? 'Online' : 'Offline'}</div>
            <div style="flex:1"></div>
          </div>
        </div>
      `).join('');
    }
  }
}

async function selectModule(moduleId) {
  try {
    currentModule = modules.find(m => m.id === moduleId);
    if (!currentModule) return;

    renderModulesList();
    // Reset paging on module switch
    currentPage = 0;
    await loadModuleData();
    showModuleView();
  } catch (error) {
    console.error('Error selecting module:', error);
    showError('Failed to load module');
  }
}

async function loadModuleData() {
  try {
    if (!currentModule) return;
    const moduleTitleEl = document.getElementById('module-title');
    if (moduleTitleEl) moduleTitleEl.textContent = currentModule.name;
    const badge = document.getElementById('module-mode-badge');
    if (badge) {
      badge.textContent = currentModule.mode === 'online' ? 'Online' : 'Offline';
      badge.className = `badge ${currentModule.mode}`;
    }

    // Show/hide add field button for offline modules
    const addFieldBtn = document.getElementById('btn-add-field');
    try {
      const devEnabled = localStorage.getItem('devSettingsEnabled') === 'true';
      if (addFieldBtn) addFieldBtn.style.display = (devEnabled && currentModule.mode === 'offline') ? 'inline-block' : 'none';
    } catch (err) {
      if (addFieldBtn) addFieldBtn.style.display = currentModule.mode === 'offline' ? 'inline-block' : 'none';
    }

      // Fetch paginated data
      const offset = currentPage * pageSize;
      let result;
      if (currentModule.mode === 'online') {
        try {
          result = await API.onlineFetchRecords(currentModule.id, offset, pageSize);
        } catch (err) {
          console.warn('onlineFetchRecords failed, falling back:', err && err.message);
          result = await API.onlineFetchData(currentModule.id);
        }
      } else {
        try {
          result = await API.offlineFetchRecords(currentModule.id, offset, pageSize);
        } catch (err) {
          console.warn('offlineFetchRecords failed, falling back:', err && err.message);
          result = await API.offlineFetchData(currentModule.id);
        }
      }

    if (result.success) {
      totalRecords = result.total || (result.data ? result.data.length : 0);
      renderDataTable(result.data || []);
      renderPaginationControls();
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error loading module data:', error);
    showError('Failed to load data');
  }
}

function renderDataTable(data) {
  try {
    const tableHead = document.getElementById('table-head');
    const tableBody = document.getElementById('table-body');
    const noDataMessage = document.getElementById('no-data-message');
    const table = document.getElementById('data-table');

    // Determine module fields from current module config
    const moduleFields = currentModule?.config?.fields || [];

    // If no data but module fields are provided, render header from fields
    if ((!data || data.length === 0) && moduleFields && moduleFields.length > 0) {
        const keys = ['id', ...moduleFields.map(f => f.name)];

      // Render header only
      tableHead.innerHTML = `
        <tr>
          ${keys.map(key => `<th>${formatLabel(key)}</th>`).join('')}
          <th>Actions</th>
        </tr>
      `;

      tableBody.innerHTML = '';
      table.style.display = 'table';
      noDataMessage.style.display = 'block';
      return;
    }

    if (!data || data.length === 0) {
      table.style.display = 'none';
      noDataMessage.style.display = 'block';
      return;
    }

    table.style.display = 'table';
    noDataMessage.style.display = 'none';

    // Get all unique keys from data and ensure `id` is first column when present
    const allKeys = [...new Set(data.flatMap(Object.keys))];
    const keys = allKeys.includes('id') ? ['id', ...allKeys.filter(k => k !== 'id')] : allKeys;
    
    // Render header
    tableHead.innerHTML = `
      <tr>
        ${keys.map(key => `<th>${formatLabel(key)}</th>`).join('')}
        <th>Actions</th>
      </tr>
    `;

    // Render body
    tableBody.innerHTML = data.map(record => {
      const recordId = record.id || record[currentModule.config?.idField || 'id'];
      const cells = keys.map(key => {
        const value = record[key];
        if (key === 'id') {
          const full = String(value || '');
          const friendly = formatFriendlyId(full);
          // show friendly id with tooltip and small copy button
          return `<td><div style="display:flex;align-items:center;gap:8px"><code style=\"font-family:monospace;\" title=\"${escapeHtml(full)}\">${escapeHtml(friendly)}</code><button class=\"btn btn-sm\" onclick=\"copyFullId('${escapeJs(full)}')\">📋</button></div></td>`;
        }
        // display human-readable time for common timestamp keys
        if (/createdAt|updatedAt|created_at|updated_at|timestamp/i.test(key)) {
          return `<td>${formatValue(value)}</td>`;
        }
        return `<td>${formatValue(value)}</td>`;
      }).join('');

      return `
        <tr>
          ${cells}
          <td class="actions">
            <button class="btn btn-sm btn-secondary" onclick='editRecord(${JSON.stringify(record)})'>Edit</button>
            <button class="btn btn-sm btn-danger" onclick="deleteRecord('${recordId}')">Delete</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error rendering data table:', err);
    showError('Failed to render table: ' + (err.message || err));
  }
}

// Utility: create a human-friendly short id for display
function formatFriendlyId(id) {
  if (!id) return '';
  // If looks like UUID, show start...end
  if (/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-/.test(id)) {
    return id.slice(0, 8) + '…' + id.slice(-4);
  }
  // For long strings, shorten
  if (id.length > 14) return id.slice(0, 6) + '…' + id.slice(-4);
  return id;
}

function copyFullId(text) {
  try {
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showSuccess('ID copied to clipboard');
  } catch (err) {
    console.error('Copy failed', err);
    showError('Failed to copy ID');
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escapeJs(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\"/g, '\\"').replace(/\n/g, '\\n');
}

function formatLabel(key) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^\w/, c => c.toUpperCase())
    .trim();
}

function formatValue(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  // If value looks like ISO timestamp, format human-readable
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const d = new Date(value);
    if (!isNaN(d)) return d.toLocaleString();
  }

  // If value is a numeric epoch (seconds or milliseconds)
  if (typeof value === 'number') {
    // treat as ms if large (> 1e10), else seconds
    const asMs = value > 1e10 ? value : value * 1000;
    const d = new Date(asMs);
    if (!isNaN(d) && Math.abs(Date.now() - asMs) < 1000 * 60 * 60 * 24 * 365 * 50) {
      return d.toLocaleString();
    }
  }

  return String(value);
}

// Pagination controls
function renderPaginationControls() {
  const containerId = 'pagination-controls';
  let container = document.getElementById(containerId);
  if (!container) return;

  const totalPages = Math.max(1, Math.ceil((totalRecords || 0) / pageSize));
  const info = `Page ${currentPage + 1} of ${totalPages} • ${totalRecords} records`;

  container.innerHTML = `
    <div class="pagination-row">
      <button class="btn btn-secondary" id="page-prev" ${currentPage === 0 ? 'disabled' : ''}>◀ Prev</button>
      <div class="page-info">${info}</div>
      <button class="btn btn-secondary" id="page-next" ${currentPage + 1 >= totalPages ? 'disabled' : ''}>Next ▶</button>
      <select id="page-size-select" class="page-size-select">
        <option value="20" ${pageSize===20? 'selected':''}>20</option>
        <option value="50" ${pageSize===50? 'selected':''}>50</option>
        <option value="100" ${pageSize===100? 'selected':''}>100</option>
      </select>
    </div>
  `;

  document.getElementById('page-prev').addEventListener('click', async () => {
    if (currentPage === 0) return;
    currentPage -= 1;
    await loadModuleData();
  });

  document.getElementById('page-next').addEventListener('click', async () => {
    const totalPages = Math.max(1, Math.ceil((totalRecords || 0) / pageSize));
    if (currentPage + 1 >= totalPages) return;
    currentPage += 1;
    await loadModuleData();
  });

  document.getElementById('page-size-select').addEventListener('change', async (e) => {
    pageSize = parseInt(e.target.value, 10) || 50;
    currentPage = 0;
    await loadModuleData();
  });
}

// Module Modal
function openModuleModal(editMode = false) {
  const modal = document.getElementById('module-modal');
  const title = document.getElementById('module-modal-title');
  
  if (editMode && currentModule) {
    title.textContent = 'Edit Module';
    document.getElementById('module-name').value = currentModule.name;
    document.getElementById('module-mode').value = currentModule.mode;
    document.getElementById('module-mode').disabled = true; // Can't change mode
    
    if (currentModule.mode === 'online') {
      document.getElementById('api-list').value = currentModule.config.apiEndpoints.list;
      document.getElementById('api-create').value = currentModule.config.apiEndpoints.create;
      document.getElementById('api-update').value = currentModule.config.apiEndpoints.update;
      document.getElementById('api-delete').value = currentModule.config.apiEndpoints.delete;
      document.getElementById('api-headers').value = JSON.stringify(currentModule.config.headers, null, 2);
      document.getElementById('api-id-field').value = currentModule.config.idField;
    }
    
    toggleModeConfig();
  } else {
    title.textContent = 'Create Module';
    document.getElementById('module-form').reset();
    document.getElementById('module-mode').disabled = false;
    toggleModeConfig();
  }
  
  modal.classList.add('active');
}

function closeModuleModal() {
  document.getElementById('module-modal').classList.remove('active');
  document.getElementById('module-form').reset();
  fetchedMetadata = null;
  document.getElementById('metadata-preview').style.display = 'none';
}

// Sidebar toggle for mobile
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  const isVisible = sidebar.style.display !== 'none' && getComputedStyle(sidebar).display !== 'none';
  if (window.innerWidth <= 600) {
    sidebar.style.display = isVisible ? 'none' : 'block';
    sidebar.style.position = isVisible ? '' : 'fixed';
    sidebar.style.zIndex = isVisible ? '' : '1300';
    sidebar.style.left = isVisible ? '' : '0';
    sidebar.style.top = isVisible ? '' : '64px';
    sidebar.style.height = isVisible ? '' : 'calc(100% - 64px)';
    sidebar.style.boxShadow = isVisible ? '' : '0 8px 24px rgba(0,0,0,0.15)';
  }
}

function toggleModeConfig() {
  const mode = document.getElementById('module-mode').value;
  const onlineConfig = document.getElementById('online-config');
  const offlineConfig = document.getElementById('offline-config');

  if (mode === 'online') {
    onlineConfig.style.display = 'block';
    offlineConfig.style.display = 'none';
  } else {
    onlineConfig.style.display = 'none';
    offlineConfig.style.display = 'block';
  }
}

async function fetchMetadata() {
  const apiUrl = document.getElementById('api-list').value;
  const headersText = document.getElementById('api-headers').value;

  if (!apiUrl) {
    showError('Please enter the List API URL');
    return;
  }

  let headers = {};
  if (headersText.trim()) {
    try {
      headers = JSON.parse(headersText);
    } catch (error) {
      showError('Invalid JSON in headers');
      return;
    }
  }

  try {
    const result = await API.fetchApiMetadata(apiUrl, headers);
    
    if (result.success) {
      fetchedMetadata = result.metadata;
      displayMetadata(result.metadata);
      showSuccess('Metadata fetched successfully');
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error fetching metadata:', error);
    showError('Failed to fetch metadata');
  }
}

function displayMetadata(metadata) {
  const preview = document.getElementById('metadata-preview');
  const fieldsList = document.getElementById('metadata-fields-list');

  fieldsList.innerHTML = metadata.fields.map(field => 
    `<li>${field.label} (${field.name}) - ${field.type}</li>`
  ).join('');

  preview.style.display = 'block';
}

async function saveModule() {
  const name = document.getElementById('module-name').value;
  const mode = document.getElementById('module-mode').value;

  if (!name) {
    showError('Please enter module name');
    return;
  }

  const moduleData = { name, mode };

  if (mode === 'online') {
    const apiList = document.getElementById('api-list').value;
    const apiCreate = document.getElementById('api-create').value;
    const apiUpdate = document.getElementById('api-update').value;
    const apiDelete = document.getElementById('api-delete').value;
    const headersText = document.getElementById('api-headers').value;
    const idField = document.getElementById('api-id-field').value || 'id';

    if (!apiList || !apiCreate || !apiUpdate || !apiDelete) {
      showError('Please fill all API endpoints');
      return;
    }

    let headers = {};
    if (headersText.trim()) {
      try {
        headers = JSON.parse(headersText);
      } catch (error) {
        showError('Invalid JSON in headers');
        return;
      }
    }

    moduleData.config = {
      apiEndpoints: {
        list: apiList,
        create: apiCreate,
        update: apiUpdate,
        delete: apiDelete
      },
      headers,
      idField,
      metadata: fetchedMetadata
    };
  }

  try {
    let result;
    if (currentModule && document.getElementById('module-modal-title').textContent === 'Edit Module') {
      result = await API.updateModule(currentModule.id, moduleData);
    } else {
      result = await API.createModule(moduleData);
    }

    await loadModules();
    closeModuleModal();
    showSuccess('Module saved successfully');
    
    if (result.id) {
      selectModule(result.id);
    }
  } catch (error) {
    console.error('Error saving module:', error);
    showError('Failed to save module');
  }
}

async function editCurrentModule() {
  if (currentModule) {
    openModuleModal(true);
  }
}

async function deleteCurrentModule() {
  if (!currentModule) return;

  if (confirm(`Are you sure you want to delete "${currentModule.name}"? This action cannot be undone.`)) {
    try {
      await API.deleteModule(currentModule.id);
      currentModule = null;
      await loadModules();
      showSuccess('Module deleted successfully');
    } catch (error) {
      console.error('Error deleting module:', error);
      showError('Failed to delete module');
    }
  }
}

async function refreshCurrentModule() {
  if (currentModule) {
    await loadModuleData();
    showSuccess('Data refreshed');
  }
}

// Record Management
function openRecordModal(record = null) {
  if (!currentModule) return;

  const modal = document.getElementById('record-modal');
  const title = document.getElementById('record-modal-title');
  const form = document.getElementById('record-form');

  currentRecord = record;

  if (record) {
    title.textContent = 'Edit Record';
  } else {
    title.textContent = 'Add Record';
  }

  // Get fields
  let fields = [];
  if (currentModule.mode === 'online' && currentModule.config.metadata) {
    fields = currentModule.config.metadata.fields.filter(f => f.name !== currentModule.config.idField);
  } else {
    // Get fields from current data or config
    const tableHead = document.getElementById('table-head');
    if (tableHead.children.length > 0) {
      const headers = Array.from(tableHead.children[0].children);
      fields = headers.slice(0, -1).map(th => ({
        name: th.textContent.toLowerCase().replace(/\s+/g, '_'),
        label: th.textContent,
        type: 'string'
      })).filter(f => f.name !== 'id' && f.name !== 'created_at' && f.name !== 'updated_at');
    } else if (currentModule.config && Array.isArray(currentModule.config.fields) && currentModule.config.fields.length > 0) {
      // Fallback to module config fields when no table header/data
      fields = currentModule.config.fields.map(f => ({ name: f.name, label: f.label || f.name, type: f.type || 'string' }));
    }
  }

  // Generate form
  form.innerHTML = fields.map(field => {
    const value = record ? (record[field.name] || '') : '';
    
    switch (field.type) {
      case 'number':
        return `
          <div class="form-group">
            <label for="field-${field.name}">${field.label || field.name}</label>
            <input type="number" id="field-${field.name}" name="${field.name}" value="${value}">
          </div>
        `;
      case 'boolean':
        return `
          <div class="form-group">
            <label>
              <input type="checkbox" id="field-${field.name}" name="${field.name}" ${value ? 'checked' : ''}>
              ${field.label || field.name}
            </label>
          </div>
        `;
      case 'date':
        return `
          <div class="form-group">
            <label for="field-${field.name}">${field.label || field.name}</label>
            <input type="date" id="field-${field.name}" name="${field.name}" value="${value}">
          </div>
        `;
      default:
        return `
          <div class="form-group">
            <label for="field-${field.name}">${field.label || field.name}</label>
            <input type="text" id="field-${field.name}" name="${field.name}" value="${value}">
          </div>
        `;
    }
  }).join('');

  modal.classList.add('active');
}

function closeRecordModal() {
  document.getElementById('record-modal').classList.remove('active');
  currentRecord = null;
}

async function saveRecord() {
  if (!currentModule) return;

  const form = document.getElementById('record-form');
  const formData = new FormData(form);
  const data = {};

  for (const [key, value] of formData.entries()) {
    const input = form.querySelector(`[name="${key}"]`);
    if (input.type === 'checkbox') {
      data[key] = input.checked;
    } else if (input.type === 'number') {
      data[key] = parseFloat(value) || 0;
    } else {
      data[key] = value;
    }
  }

  try {
    let result;
    if (currentRecord) {
      const recordId = currentRecord.id || currentRecord[currentModule.config?.idField || 'id'];
      if (currentModule.mode === 'online') {
        result = await API.onlineUpdateRecord(currentModule.id, recordId, data);
      } else {
        result = await API.offlineUpdateRecord(currentModule.id, recordId, data);
      }
    } else {
      if (currentModule.mode === 'online') {
        result = await API.onlineCreateRecord(currentModule.id, data);
      } else {
        result = await API.offlineCreateRecord(currentModule.id, data);
      }
    }

    if (result.success) {
      closeRecordModal();
      await loadModuleData();
      showSuccess('Record saved successfully');
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error saving record:', error);
    showError('Failed to save record');
  }
}

function editRecord(record) {
  openRecordModal(record);
}

async function deleteRecord(recordId) {
  if (!currentModule) return;

  if (confirm('Are you sure you want to delete this record?')) {
    try {
      let result;
      if (currentModule.mode === 'online') {
        result = await API.onlineDeleteRecord(currentModule.id, recordId);
      } else {
        result = await API.offlineDeleteRecord(currentModule.id, recordId);
      }

      if (result.success) {
        await loadModuleData();
        showSuccess('Record deleted successfully');
      } else {
        showError(result.error);
      }
    } catch (error) {
      console.error('Error deleting record:', error);
      showError('Failed to delete record');
    }
  }
}

// Add Field functionality
function openAddFieldModal() {
  if (!currentModule || currentModule.mode !== 'offline') return;
  
  document.getElementById('add-field-form').reset();
  document.getElementById('add-field-modal').classList.add('active');
}

function closeAddFieldModal() {
  document.getElementById('add-field-modal').classList.remove('active');
}

async function saveCustomField() {
  const fieldName = document.getElementById('field-name').value;
  const fieldType = document.getElementById('field-type').value;

  if (!fieldName) {
    showError('Please enter field name');
    return;
  }

  try {
    const result = await API.offlineAddField(currentModule.id, fieldName, fieldType);
    
    if (result.success) {
      closeAddFieldModal();
      await loadModuleData();
      showSuccess('Field added successfully');
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error adding field:', error);
    showError('Failed to add field');
  }
}

// Sync Management
async function openSyncModal() {
  const modal = document.getElementById('sync-modal');
  modal.classList.add('active');
  
  // Load modules for sync
  await populateSyncModules();
  await loadSyncConfigs();
}

function closeSyncModal() {
  document.getElementById('sync-modal').classList.remove('active');
}

async function populateSyncModules() {
  const sourceSelect = document.getElementById('sync-source-module');
  const targetSelect = document.getElementById('sync-target-module');

  const options = modules.map(m => 
    `<option value="${m.id}">${m.name} (${m.mode})</option>`
  ).join('');

  sourceSelect.innerHTML = '<option value="">Select Source Module</option>' + options;
  targetSelect.innerHTML = '<option value="">Select Target Module</option>' + options;
}

async function loadSyncConfigs() {
  try {
    const result = await API.getSyncConfigs();
    
    if (result.success) {
      renderSyncConfigs(result.configs);
    }
  } catch (error) {
    console.error('Error loading sync configs:', error);
  }
}

function renderSyncConfigs(configs) {
  const container = document.getElementById('sync-configs-list');

  if (!configs || configs.length === 0) {
    container.innerHTML = '<p class="empty-state">No sync configurations yet</p>';
    return;
  }

  container.innerHTML = configs.map(config => {
    const sourceModule = modules.find(m => m.id === config.sourceModuleId);
    const targetModule = modules.find(m => m.id === config.targetModuleId);

    return `
      <div class="sync-config-item">
        <div class="sync-config-info">
          <h4>${config.name}</h4>
          <p>Source: ${sourceModule?.name || 'Unknown'} → Target: ${targetModule?.name || 'Unknown'}</p>
          <p>Bidirectional: ${config.bidirectional ? 'Yes' : 'No'} | Mappings: ${config.mappings?.length || 0}</p>
          <p style="font-size: 0.85rem; color: #999;">Last Sync: ${config.lastSyncAt ? new Date(config.lastSyncAt).toLocaleString() : 'Never'}</p>
        </div>
        <div class="sync-config-actions">
          <button class="btn btn-sm btn-success" onclick="executeSync('${config.id}')">Sync Now</button>
        </div>
      </div>
    `;
  }).join('');
}

async function detectMappings() {
  const sourceModuleId = document.getElementById('sync-source-module').value;
  const targetModuleId = document.getElementById('sync-target-module').value;

  if (!sourceModuleId || !targetModuleId) {
    showError('Please select both source and target modules');
    return;
  }

  if (sourceModuleId === targetModuleId) {
    showError('Source and target modules must be different');
    return;
  }

  try {
    const result = await API.getSyncMappings(sourceModuleId, targetModuleId);
    
    if (result.success) {
      renderMappings(result);
      document.getElementById('btn-save-sync').style.display = 'inline-block';
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error detecting mappings:', error);
    showError('Failed to detect mappings');
  }
}

function renderMappings(mappingResult) {
  const container = document.getElementById('mappings-container');
  const mappingsList = document.getElementById('mappings-list');

  const { sourceModule, targetModule, suggestedMappings } = mappingResult;

  mappingsList.innerHTML = suggestedMappings.map((mapping, index) => `
    <div class="mapping-item">
      <select id="source-field-${index}" data-mapping-index="${index}">
        ${sourceModule.fields.map(field => 
          `<option value="${field.name}" ${field.name === mapping.sourceField ? 'selected' : ''}>
            ${field.label || field.name}
          </option>`
        ).join('')}
      </select>
      <span class="mapping-arrow">→</span>
      <select id="target-field-${index}" data-mapping-index="${index}">
        ${targetModule.fields.map(field => 
          `<option value="${field.name}" ${field.name === mapping.targetField ? 'selected' : ''}>
            ${field.label || field.name}
          </option>`
        ).join('')}
      </select>
      <span style="font-size: 0.85rem; color: ${mapping.autoMapped ? 'green' : 'orange'};">
        ${mapping.autoMapped ? '✓ Auto' : '⚠ Manual'}
      </span>
    </div>
  `).join('');

  container.style.display = 'block';
  container.dataset.sourceModuleId = sourceModule.id;
  container.dataset.targetModuleId = targetModule.id;
}

async function saveSyncConfig() {
  const name = document.getElementById('sync-name').value;
  const sourceModuleId = document.getElementById('sync-source-module').value;
  const targetModuleId = document.getElementById('sync-target-module').value;
  const bidirectional = document.getElementById('sync-bidirectional').checked;

  if (!name || !sourceModuleId || !targetModuleId) {
    showError('Please fill all required fields');
    return;
  }

  // Collect mappings
  const mappings = [];
  const mappingItems = document.querySelectorAll('.mapping-item');
  
  mappingItems.forEach((item, index) => {
    const sourceField = document.getElementById(`source-field-${index}`).value;
    const targetField = document.getElementById(`target-field-${index}`).value;
    
    mappings.push({
      sourceField,
      targetField
    });
  });

  if (mappings.length === 0) {
    showError('Please detect field mappings first');
    return;
  }

  const syncConfig = {
    name,
    sourceModuleId,
    targetModuleId,
    bidirectional,
    mappings
  };

  try {
    const result = await API.saveSyncConfig(syncConfig);
    
    if (result.success) {
      await loadSyncConfigs();
      switchTab('sync-list');
      document.getElementById('sync-form').reset();
      document.getElementById('mappings-container').style.display = 'none';
      document.getElementById('btn-save-sync').style.display = 'none';
      showSuccess('Sync configuration saved successfully');
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error saving sync config:', error);
    showError('Failed to save sync configuration');
  }
}

async function executeSync(syncConfigId) {
  if (!confirm('Are you sure you want to execute this sync?')) return;

  try {
    showSuccess('Sync in progress...');
    const result = await API.executeSync(syncConfigId);
    
    if (result.success) {
      await loadSyncConfigs();
      showSuccess(`Sync completed! Created: ${result.results.created}, Updated: ${result.results.updated}, Errors: ${result.results.errors.length}`);
      
      if (result.results.errors.length > 0) {
        console.error('Sync errors:', result.results.errors);
      }
    } else {
      showError(result.error);
    }
  } catch (error) {
    console.error('Error executing sync:', error);
    showError('Failed to execute sync');
  }
}

// UI Helpers
function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });

  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.toggle('active', content.id === tabName);
  });
}

function showWelcomeScreen() {
  const welcomeEl = document.getElementById('welcome-screen');
  const moduleViewEl = document.getElementById('module-view');
  if (welcomeEl) welcomeEl.style.display = 'block';
  if (moduleViewEl) moduleViewEl.style.display = 'none';
}

function showModuleView() {
  const welcomeEl = document.getElementById('welcome-screen');
  const moduleViewEl = document.getElementById('module-view');
  if (welcomeEl) welcomeEl.style.display = 'none';
  if (moduleViewEl) moduleViewEl.style.display = 'block';
}

function showError(message) {
  // Simple alert for now, can be replaced with toast notifications
  alert('Error: ' + message);
}

function showSuccess(message) {
  // Simple alert for now, can be replaced with toast notifications
  console.log('Success:', message);
}

// Web Server Management
async function checkServerStatus() {
  try {
    const result = await API.getServerStatus();
    if (result.success && result.isRunning) {
      serverRunning = true;
      updateServerButton(true);
    } else {
      serverRunning = false;
      updateServerButton(false);
    }
  } catch (error) {
    console.error('Error checking server status:', error);
  }
}

function updateServerButton(isRunning) {
  const btn = document.getElementById('btn-start-server');
  if (isRunning) {
    btn.textContent = '🌐 Server Running';
    btn.className = 'btn btn-success';
    btn.style.cursor = 'pointer';
  } else {
    btn.textContent = '🌐 Start Server';
    btn.className = 'btn btn-success';
    btn.style.cursor = 'pointer';
  }
}

async function startWebServer() {
  if (serverRunning) {
    // Server already running, show modal
    await showServerModal();
    return;
  }

  try {
    const btn = document.getElementById('btn-start-server');
    btn.textContent = '⏳ Starting...';
    btn.disabled = true;

    // If user has selected a preferred IP in the modal, pass it to the backend
    const ipSelect = document.getElementById('server-ip-select');
    const selectedIp = ipSelect && ipSelect.value ? ipSelect.value : null;
    const result = await API.startWebServer(selectedIp);
    
    if (result.success) {
      serverRunning = true;
      updateServerButton(true);
      await showServerModal(result);
      showSuccess('Web server started successfully!');
    } else {
      showError(result.error || 'Failed to start server');
      updateServerButton(false);
    }
  } catch (error) {
    console.error('Error starting server:', error);
    showError('Failed to start server');
    updateServerButton(false);
  } finally {
    document.getElementById('btn-start-server').disabled = false;
  }
}

async function stopWebServer() {
  try {
    const result = await API.stopWebServer();
    
    if (result.success) {
      serverRunning = false;
      updateServerButton(false);
      closeServerModal();
      showSuccess('Web server stopped');
    } else {
      showError(result.error || 'Failed to stop server');
    }
  } catch (error) {
    console.error('Error stopping server:', error);
    showError('Failed to stop server');
  }
}

async function showServerModal(serverInfo = null) {
  const modal = document.getElementById('server-modal');
  
  // Get server info if not provided
  if (!serverInfo) {
    const result = await API.getServerStatus();
    if (result.success && result.isRunning) {
      serverInfo = result;
      // Generate QR code
      // server already running; serverInfo may include qrCode
      if (!serverInfo.qrCode) {
        // ensure QR present by generating via start (pass no-op)
        const qrResult = await API.startWebServer();
        if (qrResult.success && qrResult.qrCode) {
          serverInfo.qrCode = qrResult.qrCode;
        }
      }
    } else {
      showError('Server is not running');
      return;
    }
  }

  // Populate IP select with local IPv4 addresses
  try {
    const ipsResult = await API.getLocalIPs();
    const ipSelect = document.getElementById('server-ip-select');
    ipSelect.innerHTML = '';

    if (ipsResult && ipsResult.success && Array.isArray(ipsResult.ips)) {
      const ips = ipsResult.ips;
      // Group by type
      const wifi = ips.filter(i => i.type === 'wifi');
      const lan = ips.filter(i => i.type === 'lan');
      const other = ips.filter(i => i.type === 'other');

      const addOptions = (list, label) => {
        if (list.length === 0) return;
        const group = document.createElement('optgroup');
        group.label = label;
        list.forEach(item => {
          const opt = document.createElement('option');
          opt.value = item.address;
          opt.textContent = `${item.interface} — ${item.address}`;
          group.appendChild(opt);
        });
        ipSelect.appendChild(group);
      };

      addOptions(wifi, 'Wi-Fi');
      addOptions(lan, 'LAN');
      addOptions(other, 'Other');

      // Preselect the serverInfo.ipAddress if present
      if (serverInfo.ipAddress) {
        ipSelect.value = serverInfo.ipAddress;
      }
    }
  } catch (err) {
    console.error('Error populating IP select:', err);
  }

    // When user changes selected IP, regenerate URL and QR for the selected address
    try {
      const ipSelectEl = document.getElementById('server-ip-select');
      ipSelectEl.addEventListener('change', async (e) => {
        const selected = e.target.value;
        if (!selected) return;
        try {
          const newInfo = await API.regenerateServerInfo(selected);
          if (newInfo && newInfo.success) {
            document.getElementById('server-url').value = newInfo.url || document.getElementById('server-url').value;
            document.getElementById('server-ip').textContent = newInfo.ipAddress || selected;
            document.getElementById('server-port').textContent = newInfo.port || document.getElementById('server-port').textContent;
            if (newInfo.qrCode) document.getElementById('qr-code-image').src = newInfo.qrCode;
          } else {
            console.error('Failed to regenerate server info:', newInfo.error);
          }
        } catch (err) {
          console.error('Error regenerating server info:', err);
        }
      });
    } catch (err) {
      // ignore if select not found
    }

  // Populate modal with server info
  document.getElementById('server-url').value = serverInfo.url;
  document.getElementById('server-ip').textContent = serverInfo.ipAddress;
  document.getElementById('server-port').textContent = serverInfo.port;
  
  if (serverInfo.qrCode) {
    document.getElementById('qr-code-image').src = serverInfo.qrCode;
  }

  modal.classList.add('active');
}

function closeServerModal() {
  document.getElementById('server-modal').classList.remove('active');
}

function openSettingsModal() {
  document.getElementById('settings-modal').classList.add('active');
}

function closeSettingsModal() {
  document.getElementById('settings-modal').classList.remove('active');
}

async function copyServerUrl() {
  const urlInput = document.getElementById('server-url');
  urlInput.select();
  
  try {
    await navigator.clipboard.writeText(urlInput.value);
    const btn = document.getElementById('btn-copy-url');
    const originalText = btn.textContent;
    btn.textContent = '✓ Copied!';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 2000);
  } catch (error) {
    console.error('Failed to copy:', error);
    // Fallback for older browsers
    document.execCommand('copy');
  }
}

