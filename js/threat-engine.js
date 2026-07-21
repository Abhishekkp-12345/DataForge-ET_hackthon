/* ============================================================
   threat-engine.js — DRISHTI v3.0 Threat Intelligence Engine
   ============================================================ */

window.initThreatEngine = function() {
  // Initial load
  loadThreatHistory(1);
};

function getAuthToken() {
  return localStorage.getItem('drishti_token');
}

// ----------------------------------------
// Validation Functions
// ----------------------------------------
function validateInput(type, value) {
  if (!value) return false;
  value = value.trim();
  
  if (type === 'IP') {
    const ipv4Regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
    return ipv4Regex.test(value) || ipv6Regex.test(value);
  }
  
  if (type === 'URL') {
    try {
      new URL(value);
      return true;
    } catch(e) { return false; }
  }
  
  if (type === 'Domain') {
    const domainRegex = /^(?!:\/\/)([a-zA-Z0-9-_]+\.)*[a-zA-Z0-9][a-zA-Z0-9-_]+\.[a-zA-Z]{2,11}?$/;
    return domainRegex.test(value);
  }
  
  if (type === 'Email') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  }
  
  if (type === 'Phone') {
    const phoneRegex = /^\+?[0-9]{10,15}$/;
    return phoneRegex.test(value.replace(/[- ]/g, ''));
  }
  
  return true;
}

// ----------------------------------------
// Scanning
// ----------------------------------------
window.executeThreatScan = async function() {
  const typeSelect = document.getElementById('threat-input-type');
  const valueInput = document.getElementById('threat-input-value');
  const errDiv = document.getElementById('threat-scan-error');
  const loadDiv = document.getElementById('threat-scan-loading');
  const resultsDiv = document.getElementById('threat-scan-results');
  
  const type = typeSelect.value;
  const value = valueInput.value.trim();
  
  errDiv.style.display = 'none';
  resultsDiv.style.display = 'none';
  
  if (!value) {
    errDiv.textContent = 'Please enter a target to scan.';
    errDiv.style.display = 'block';
    return;
  }
  
  if (!validateInput(type, value)) {
    errDiv.textContent = `Invalid ${type} format.`;
    errDiv.style.display = 'block';
    return;
  }
  
  loadDiv.style.display = 'block';
  document.getElementById('btn-threat-scan').disabled = true;
  
  try {
    const token = getAuthToken();
    const res = await fetch(`${API_URL}/ai/threat-scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ inputType: type, inputValue: value })
    });
    
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Scan failed');
    
    const log = data.data;
    
    // Show Results
    document.getElementById('res-threat-score').textContent = log.threatScore;
    document.getElementById('res-threat-risk').textContent = log.riskLevel;
    document.getElementById('res-threat-provider').textContent = log.provider;
    document.getElementById('res-threat-summary').textContent = log.aiSummary || 'No summary available.';
    document.getElementById('res-threat-recommendation').textContent = log.recommendation || 'No recommendation.';
    
    const scoreColor = log.threatScore > 80 ? 'var(--accent-red)' : (log.threatScore > 50 ? 'var(--accent-orange)' : 'var(--accent-green)');
    document.getElementById('res-threat-score').style.color = scoreColor;
    
    resultsDiv.style.display = 'flex';
    
    // Refresh History
    loadThreatHistory(1);
    
    // Notify Event Bus
    if (log.riskLevel === 'Critical' || log.riskLevel === 'High') {
      showToast(`High Risk Threat Detected: ${log.category}`, 'danger');
    } else {
      showToast('Scan completed successfully', 'success');
    }
    
    valueInput.value = '';
  } catch (err) {
    errDiv.textContent = err.message || 'Network Error';
    errDiv.style.display = 'block';
  } finally {
    loadDiv.style.display = 'none';
    document.getElementById('btn-threat-scan').disabled = false;
  }
};

// ----------------------------------------
// History & Table
// ----------------------------------------
let currentThreatPage = 1;

window.loadThreatHistory = async function(page = 1) {
  currentThreatPage = page;
  const tbody = document.getElementById('threat-history-tbody');
  const search = document.getElementById('threat-search').value;
  const risk = document.getElementById('threat-filter-risk').value;
  const type = document.getElementById('threat-filter-type').value;
  
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;"><span class="spinner"></span> Loading history...</td></tr>';
  
  try {
    const token = getAuthToken();
    let url = `${API_URL}/ai/threat-history?page=${page}&limit=10`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (risk) url += `&riskLevel=${risk}`;
    if (type) url += `&inputType=${type}`;
    
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    
    if (!data.success) throw new Error(data.message);
    
    tbody.innerHTML = '';
    
    if (data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No threat logs found.</td></tr>';
    } else {
      data.data.forEach(log => {
        const riskColor = log.riskLevel === 'Critical' ? 'red' : (log.riskLevel === 'High' ? 'orange' : (log.riskLevel === 'Medium' ? 'yellow' : 'green'));
        const date = new Date(log.createdAt).toLocaleString();
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${date}</td>
          <td><strong>${log.inputValue}</strong></td>
          <td>${log.inputType}</td>
          <td>${log.threatScore}</td>
          <td><span class="badge-status badge-${riskColor}">${log.riskLevel}</span></td>
          <td>${log.provider}</td>
          <td>${log.analyst ? log.analyst.name : 'Unknown'}</td>
          <td>
             <button class="btn btn-sm btn-ghost" onclick="viewThreatDetails('${log._id}')">View</button>
             <button class="btn btn-sm btn-ghost" onclick="deleteThreatLog('${log._id}')" style="color:var(--accent-red)">Del</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }
    
    renderPagination(data.pagination);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--accent-red)">Failed to load history</td></tr>`;
  }
};

function renderPagination(pg) {
  const pagDiv = document.getElementById('threat-pagination');
  if (!pagDiv) return;
  pagDiv.innerHTML = '';
  
  if (pg.pages <= 1) return;
  
  if (pg.page > 1) {
    const prev = document.createElement('button');
    prev.className = 'btn btn-sm btn-ghost';
    prev.textContent = 'Prev';
    prev.onclick = () => loadThreatHistory(pg.page - 1);
    pagDiv.appendChild(prev);
  }
  
  const info = document.createElement('span');
  info.style.padding = '5px 10px';
  info.textContent = `Page ${pg.page} of ${pg.pages}`;
  pagDiv.appendChild(info);
  
  if (pg.page < pg.pages) {
    const next = document.createElement('button');
    next.className = 'btn btn-sm btn-ghost';
    next.textContent = 'Next';
    next.onclick = () => loadThreatHistory(pg.page + 1);
    pagDiv.appendChild(next);
  }
}

// ----------------------------------------
// Details Modal
// ----------------------------------------
window.viewThreatDetails = async function(id) {
  try {
    const token = getAuthToken();
    const res = await fetch(`${API_URL}/ai/threat-history/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (!data.success) throw new Error();
    
    const log = data.data;
    const body = document.getElementById('modal-threat-body');
    
    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom: 20px;">
        <div>
          <h3>Target</h3>
          <p style="font-size:18px; color:white;">${log.inputValue} <span style="font-size:12px;color:var(--text-secondary)">(${log.inputType})</span></p>
        </div>
        <div style="text-align:right">
          <h3>Score / Risk</h3>
          <p style="font-size:18px; color:white;">${log.threatScore} / ${log.riskLevel}</p>
        </div>
      </div>
      <div style="margin-bottom: 15px;">
        <h3>AI Analysis</h3>
        <p>${log.aiSummary}</p>
      </div>
      <div style="margin-bottom: 15px;">
        <h3>Recommendation</h3>
        <p style="color:var(--accent-cyan)">${log.recommendation}</p>
      </div>
      <div style="margin-bottom: 15px;">
        <h3>Metadata</h3>
        <pre style="background:var(--bg-dark); padding:10px; border-radius:4px; overflow-x:auto;">${JSON.stringify(log.metadata, null, 2)}</pre>
      </div>
      <div style="font-size:12px; color:var(--text-muted); text-align:right;">
        Scanned by ${log.analyst?.name || 'Unknown'} via ${log.provider} on ${new Date(log.createdAt).toLocaleString()}
      </div>
    `;
    
    document.getElementById('threat-modal').style.display = 'flex';
  } catch(err) {
    showToast('Failed to load details', 'danger');
  }
};

window.closeThreatModal = function() {
  document.getElementById('threat-modal').style.display = 'none';
};

// ----------------------------------------
// Delete & Export
// ----------------------------------------
window.deleteThreatLog = async function(id) {
  if (!confirm('Are you sure you want to delete this scan log?')) return;
  try {
    const token = getAuthToken();
    const res = await fetch(`${API_URL}/ai/threat-history/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      showToast('Deleted successfully', 'success');
      loadThreatHistory(currentThreatPage);
    }
  } catch(err) {
    showToast('Failed to delete', 'danger');
  }
};

window.exportThreatHistory = function(format) {
  const token = getAuthToken();
  // Using window.open for download. Passing token as a query param for simplicity in this demo.
  // In a real app, you might use fetch and Blob.
  const url = `${API_URL}/ai/threat-history/export/${format}?token=${token}`;
  window.open(url, '_blank');
};

// Listen to escape key for modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeThreatModal();
});
