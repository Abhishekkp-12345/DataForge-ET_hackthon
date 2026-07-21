/* ============================================================
   currency-scanner.js — Counterfeit Currency Identification
   ============================================================ */

let currentDenom = 500;
let noteImageFile = null;

window.selectDenom = function(btn, denom) {
  document.querySelectorAll('.denom-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentDenom = denom;
  resetScan();
};

window.handleDragOver = function(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.add('drag-over');
};

window.handleDrop = function(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && validateFile(file)) processImage(file);
};

window.handleNoteUpload = function(e) {
  const file = e.target.files[0];
  if (file && validateFile(file)) processImage(file);
};

function validateFile(file) {
  const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (!validTypes.includes(file.type)) {
    showToast('Unsupported file type. Use JPG or PNG.', 'error');
    return false;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast('File too large. Max 10MB.', 'error');
    return false;
  }
  return true;
}

function processImage(file) {
  noteImageFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    const canvas = document.getElementById('note-canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      canvas.classList.remove('hidden');
      document.getElementById('upload-zone').classList.add('hidden');
      document.getElementById('scan-btn').disabled = false;
      drawAnalysisGrid(ctx, canvas.width, canvas.height);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function drawAnalysisGrid(ctx, W, H) {
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
  ctx.lineWidth = 1;
  const cols = 6, rows = 4;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath(); ctx.moveTo(W/cols*i, 0); ctx.lineTo(W/cols*i, H); ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    ctx.beginPath(); ctx.moveTo(0, H/rows*j); ctx.lineTo(W, H/rows*j); ctx.stroke();
  }
}

const FEATURE_KEYS = ['microprint','thread','serial','latent','watermark','intaglio','optvar'];

function resetScan() {
  FEATURE_KEYS.forEach(k => {
    const el = document.getElementById('fs-'+k);
    if(el) {
      el.textContent = 'Awaiting scan';
      el.className = 'feature-status pending';
    }
    const fi = document.getElementById('fi-'+k);
    if(fi) fi.className = 'feature-indicator';
    const feat = document.getElementById('feat-'+k);
    if(feat) feat.className = 'feature-item';
  });
  document.getElementById('authenticity-verdict').classList.add('hidden');
  document.getElementById('ficn-actions')?.classList.add('hidden');
}

window.runDemoScan = function() {
  showToast('Demo deprecated. Please run real analysis.', 'warning');
};

window.scanNote = async function() {
  if (!noteImageFile) { showToast('Please upload a currency note image first', 'warning'); return; }
  
  resetScan();
  
  FEATURE_KEYS.forEach(k => {
    const statusEl = document.getElementById('fs-'+k);
    if(statusEl) {
      statusEl.textContent = 'Scanning...';
      statusEl.className   = 'feature-status checking';
    }
  });

  const scanBtn = document.getElementById('scan-btn');
  const ogText = scanBtn.textContent;
  scanBtn.disabled = true;
  scanBtn.textContent = '⏳ Analyzing...';
  
  try {
    const token = localStorage.getItem('drishti_token');
    const formData = new FormData();
    formData.append('note', noteImageFile);
    formData.append('denomination', currentDenom);

    const res = await fetch(`${API_URL}/ai/counterfeit`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Counterfeit analysis failed');
    }

    const data = await res.json();
    const log = data.data;

    displayResult(log);
    fetchCounterfeitHistory(1);
    
  } catch (e) {
    console.error("Counterfeit API Error:", e);
    showToast("Analysis Error: " + e.message, 'error');
  } finally {
    scanBtn.disabled = false;
    scanBtn.textContent = ogText;
  }
};

function displayResult(log) {
  const verdict = document.getElementById('authenticity-verdict');
  const icon    = document.getElementById('auth-icon');
  const title   = document.getElementById('auth-title');
  const confFill = document.getElementById('auth-confidence-fill');
  const confLbl  = document.getElementById('auth-confidence');

  verdict.classList.remove('hidden');
  verdict.className = `authenticity-verdict ${log.isCounterfeit ? 'verdict-counterfeit' : 'verdict-authentic'}`;

  if (log.isCounterfeit) {
    icon.textContent  = '🚫';
    title.textContent = 'COUNTERFEIT (' + log.riskClassification + ')';
    title.style.color = 'var(--accent-red)';
    confFill.style.background = 'linear-gradient(90deg, #ef4444, #f97316)';
    document.getElementById('ficn-actions').classList.remove('hidden');
    showToast('⚠ FICN DETECTED — Counterfeit note identified', 'error');
  } else {
    icon.textContent  = '✅';
    title.textContent = 'AUTHENTIC (' + log.riskClassification + ')';
    title.style.color = 'var(--accent-green)';
    confFill.style.background = 'linear-gradient(90deg, #10b981, #06b6d4)';
    document.getElementById('ficn-actions').classList.add('hidden');
    showToast('Note authenticated successfully', 'success');
  }

  confLbl.textContent = log.confidenceScore + '%';
  setTimeout(() => { confFill.style.width = log.confidenceScore + '%'; }, 100);

  // Map features to UI
  FEATURE_KEYS.forEach(k => {
    const statusEl = document.getElementById('fs-'+k);
    if(statusEl) {
      const isMissing = log.missingFeatures.some(mf => mf.toLowerCase().includes(k));
      const isAnomaly = log.anomalies.some(an => an.toLowerCase().includes(k));
      const pass = !(isMissing || isAnomaly) && !log.isCounterfeit;
      
      statusEl.textContent = pass ? 'Feature Verified' : '⚠ Anomalous or Missing';
      statusEl.className   = `feature-status ${pass ? 'pass' : 'fail'}`;
      document.getElementById('fi-'+k).className = `feature-indicator ${pass ? 'pass' : 'fail'}`;
      document.getElementById('feat-'+k).className = `feature-item ${pass ? 'pass' : 'fail'}`;
    }
  });
}

// History & Modals
let counterfeitHistoryPage = 1;
let counterfeitSearchTimeout;

window.debounceCounterfeitSearch = function(val) {
  clearTimeout(counterfeitSearchTimeout);
  counterfeitSearchTimeout = setTimeout(() => fetchCounterfeitHistory(1), 500);
};

window.filterCounterfeitHistory = function(val) {
  fetchCounterfeitHistory(1);
};

window.fetchCounterfeitHistory = async function(page = 1) {
  counterfeitHistoryPage = page;
  const tbody = document.getElementById('counterfeit-history-tbody');
  const search = document.getElementById('counterfeit-search').value;
  const risk = document.getElementById('counterfeit-filter').value;
  
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Loading...</td></tr>';
  try {
    const token = localStorage.getItem('drishti_token');
    const res = await fetch(`${API_URL}/ai/counterfeit-history?page=${page}&limit=10&search=${encodeURIComponent(search)}&riskLevel=${encodeURIComponent(risk)}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    
    if (data.success && data.data.length > 0) {
      tbody.innerHTML = '';
      data.data.forEach(log => {
        const badgeClass = log.isCounterfeit ? 'badge-danger' : 'badge-success';
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${new Date(log.createdAt).toLocaleString()}</td>
          <td>₹${log.denomination}</td>
          <td><span class="badge ${badgeClass}">${log.isCounterfeit ? 'Counterfeit' : 'Authentic'}</span></td>
          <td>${log.confidenceScore}%</td>
          <td><span class="badge badge-info">${log.provider}</span></td>
          <td>${log.analyst ? log.analyst.name : 'System'}</td>
          <td>
            <button class="btn btn-sm btn-ghost" onclick="viewCounterfeitDetails('${log._id}')">View</button>
            <button class="btn btn-sm btn-danger" onclick="deleteCounterfeitRecord('${log._id}')">Del</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
      
      const pg = document.getElementById('counterfeit-pagination');
      pg.innerHTML = `
        <button class="btn btn-sm btn-ghost" ${page===1 ? 'disabled' : ''} onclick="fetchCounterfeitHistory(${page-1})">Prev</button>
        <span>Page ${page} of ${data.totalPages || 1}</span>
        <button class="btn btn-sm btn-ghost" ${page>=data.totalPages ? 'disabled' : ''} onclick="fetchCounterfeitHistory(${page+1})">Next</button>
      `;
    } else {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No records found.</td></tr>';
    }
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:red;">Error loading history.</td></tr>';
  }
};

window.viewCounterfeitDetails = async function(id) {
  try {
    const token = localStorage.getItem('drishti_token');
    const res = await fetch(`${API_URL}/ai/counterfeit-history/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    
    if (data.success) {
      const log = data.data;
      document.getElementById('counterfeit-modal-provider').textContent = log.provider;
      document.getElementById('counterfeit-modal-date').textContent = new Date(log.createdAt).toLocaleString();
      document.getElementById('counterfeit-modal-time').textContent = log.processingTime;
      document.getElementById('counterfeit-modal-risk').textContent = log.riskClassification;
      document.getElementById('counterfeit-modal-confidence').textContent = log.confidenceScore;
      document.getElementById('counterfeit-modal-verdict').textContent = log.isCounterfeit ? 'COUNTERFEIT' : 'AUTHENTIC';
      
      document.getElementById('counterfeit-modal-image').src = window.API_URL.replace('/api', '') + log.imageUrl;
      document.getElementById('counterfeit-modal-summary').textContent = log.aiSummary || 'No summary provided.';
      
      const populateList = (elId, items) => {
        const el = document.getElementById(elId);
        el.innerHTML = '';
        if (items && items.length) {
          items.forEach(i => {
            const li = document.createElement('li');
            li.textContent = i;
            el.appendChild(li);
          });
        } else {
          el.innerHTML = '<li>None</li>';
        }
      };
      
      populateList('counterfeit-modal-detected', log.detectedFeatures);
      populateList('counterfeit-modal-missing', log.missingFeatures);
      populateList('counterfeit-modal-anomalies', log.anomalies);
      populateList('counterfeit-modal-actions', log.recommendedActions);
      
      document.getElementById('counterfeit-details-modal').classList.remove('hidden');
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to load details', 'error');
  }
};

window.closeCounterfeitDetailsModal = function() {
  document.getElementById('counterfeit-details-modal').classList.add('hidden');
};

window.deleteCounterfeitRecord = async function(id) {
  if(!confirm('Are you sure you want to delete this record?')) return;
  try {
    const token = localStorage.getItem('drishti_token');
    const res = await fetch(`${API_URL}/ai/counterfeit-history/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if(res.ok) {
      showToast('Record deleted', 'success');
      fetchCounterfeitHistory(counterfeitHistoryPage);
    }
  } catch(e) {
    console.error(e);
  }
};

window.exportCounterfeit = function(type) {
  const token = localStorage.getItem('drishti_token');
  window.open(`${API_URL}/ai/counterfeit-history/export/${type}?token=${token}`, '_blank');
};

// Auto-load history when tab is opened
document.addEventListener('DOMContentLoaded', () => {
  const tabBtn = document.querySelector('button[onclick="switchTab(\'currency\')"]');
  if(tabBtn) {
    tabBtn.addEventListener('click', () => {
      fetchCounterfeitHistory(1);
    });
  }
});
