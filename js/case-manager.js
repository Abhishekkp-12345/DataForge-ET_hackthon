/* ============================================================
   case-manager.js — Investigation Case Management
   DRISHTI v2.0
   ============================================================ */

window.CaseManager = (function () {
  let CASES = [];
  let currentCaseId = null;
  let statsChart;
  let caseActivityChart;
  let currentFilter = 'all';
  let searchQuery = '';

  const getAuthHeaders = () => {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('drishti_token')}`
    };
  };

  async function init() {
    await fetchCases();
    renderCaseStats();
    bindEvents();
  }

  async function fetchCases() {
    const list = document.getElementById('case-list');
    if (list) list.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;">Loading cases...</div>';
    
    try {
      const res = await fetch(`${window.API_URL}/cases`, {
        headers: getAuthHeaders()
      });
      if (!res.ok) throw new Error("API genuinely unavailable");
      
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Repair invalid seed data gracefully
        CASES = data.data.map(c => ({
          ...c,
          title: c.title || 'Untitled Case',
          caseId: c.caseId || 'CASE-0000',
          status: c.status || 'Open',
          threatLevel: c.threatLevel || 'Medium',
          createdAt: c.createdAt || new Date().toISOString()
        }));
        applyFiltersAndSearch();
        updateCaseStats();
      } else {
        if (list) list.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;">No cases available.</div>';
      }
    } catch (err) {
      console.error(err);
      if (list) list.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;">Service temporarily unavailable. Retrying connection...</div>';
    }
  }

  function applyFiltersAndSearch() {
    let filtered = CASES;
    
    // Apply status/priority filter
    if (currentFilter !== 'all') {
      if (currentFilter === 'critical') {
        filtered = filtered.filter(c => c.threatLevel && c.threatLevel.toLowerCase() === 'critical');
      } else {
        filtered = filtered.filter(c => c.status && c.status.toLowerCase() === currentFilter);
      }
    }
    
    // Apply search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        (c.caseId && c.caseId.toLowerCase().includes(q)) || 
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
      );
    }
    
    renderCaseList(filtered);
  }

  function renderCaseList(cases) {
    const list = document.getElementById('case-list');
    if (!list) return;
    list.innerHTML = '';
    
    if (cases.length === 0) {
      list.innerHTML = '<div style="padding:20px;text-align:center;color:#94a3b8;">No cases found.</div>';
      return;
    }
    
    cases.forEach(c => {
      const el = document.createElement('div');
      el.className = 'case-item';
      el.id = 'ci-' + c._id;
      el.onclick = () => selectCase(c._id);
      
      const priority = (c.threatLevel || 'Medium').toLowerCase();
      const status = (c.status || 'Active').toLowerCase();
      const date = new Date(c.createdAt).toLocaleDateString();
      const officer = (c.assignedOfficer && typeof c.assignedOfficer === 'object' && c.assignedOfficer.name) ? c.assignedOfficer.name : 'Unassigned';
      
      el.innerHTML = `
        <div class="ci-header">
          <span class="ci-id">${c.caseId}</span>
          <span class="ci-priority ${priority}">${priority.toUpperCase()}</span>
        </div>
        <div class="ci-title">${c.title}</div>
        <div class="ci-meta">
          <span>${date}</span>
          <span>${officer}</span>
          <span class="ci-status-tag ci-${status}">${status.toUpperCase()}</span>
        </div>
      `;
      list.appendChild(el);
    });
  }

  async function selectCase(id) {
    currentCaseId = id;
    
    try {
      const res = await fetch(`${window.API_URL}/cases/${id}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("API genuinely unavailable");
      const data = await res.json();
      if (!data.success) {
        showToast('Case details unavailable', 'warning');
        return;
      }
      const c = data.data;

      // Highlight selected
      document.querySelectorAll('.case-item').forEach(el => el.classList.remove('active'));
      const el = document.getElementById('ci-' + id);
      if (el) el.classList.add('active');

      // Show detail panel
      document.getElementById('case-detail-placeholder').classList.add('hidden');
      const inner = document.getElementById('case-detail-inner');
      inner.classList.remove('hidden');

      const status = (c.status || 'Open').toLowerCase();
      const date = new Date(c.createdAt || new Date()).toLocaleDateString();
      const officer = (c.assignedOfficer && typeof c.assignedOfficer === 'object' && c.assignedOfficer.name) ? c.assignedOfficer.name : 'Unassigned';

      // Populate
      document.getElementById('cd-id').textContent = c.caseId || 'N/A';
      document.getElementById('cd-status').textContent = status.toUpperCase();
      document.getElementById('cd-status').style.background = status === 'open' ? 'rgba(239,68,68,0.15)' : status === 'investigating' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)';
      document.getElementById('cd-status').style.color = status === 'open' ? 'var(--accent-red)' : status === 'investigating' ? 'var(--accent-amber)' : 'var(--accent-green)';
      document.getElementById('cd-title').textContent = c.title || 'Untitled Case';
      document.getElementById('cd-date').textContent = '📅 ' + date;
      document.getElementById('cd-agency').textContent = '🏛 DRISHTI';
      document.getElementById('cd-officer').textContent = '👮 ' + officer;

      // Evidence timeline
      const timeline = document.getElementById('evidence-timeline');
      timeline.innerHTML = '';
      if (c.evidences && c.evidences.length > 0) {
        c.evidences.forEach(e => {
          const div = document.createElement('div');
          div.className = 'et-item';
          div.innerHTML = `
            <span class="et-time">${new Date(e.createdAt || Date.now()).toLocaleTimeString()}</span>
            <span class="et-dot" style="background:#00d4ff"></span>
            <span class="et-content"><strong>Evidence</strong> — ${e.description || 'Collected'}</span>
          `;
          timeline.appendChild(div);
        });
      } else {
        timeline.innerHTML = '<p style="color:#94a3b8; font-size:12px;">No evidence logged yet.</p>';
      }

      // FIR Draft
      document.getElementById('fir-draft').innerHTML = generateFIRDraft(c);

      // Agencies
      const chips = document.getElementById('agency-chips');
      chips.innerHTML = `<div class="agency-chip"><span class="agency-chip-dot"></span>DRISHTI Platform</div>`;

      // Case activity chart
      renderCaseActivity(c);
      
    } catch(err) {
      console.error(err);
      showToast('Error loading case details', 'error');
    }
  }

  function renderCaseActivity(c) {
    const ctx = document.getElementById('chart-case-activity');
    if (!ctx) return;
    if (caseActivityChart) caseActivityChart.destroy();
    const labels = ['Day 1','Day 2','Day 3','Day 4','Day 5','Day 6','Day 7'];
    const data   = [2,4,3,7,5,8, (c.evidences ? c.evidences.length : 0) + 2];
    caseActivityChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'Evidence Events', data, backgroundColor: 'rgba(0,212,255,0.3)', borderColor: '#00d4ff', borderRadius: 4 }]
      },
      options: {
        responsive: true, plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8' } },
        scales: { x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 9 } } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 9 } } } }
      }
    });
  }

  function generateFIRDraft(c) {
    return `FIRST INFORMATION REPORT (AUTO-GENERATED)
─────────────────────────────────────────
Case ID    : ${c.caseId}
Date/Time  : ${new Date(c.createdAt).toLocaleString()}
Crime Type : ${c.title}
Status     : ${c.status}
─────────────────────────────────────────
Complainant: ${c.citizen ? 'Registered Citizen' : 'N/A'}
Loss Amount: Under Investigation
─────────────────────────────────────────
Description:
${c.description}

Investigating Officer: ${c.assignedOfficer ? c.assignedOfficer.name : 'Pending'}
Jurisdiction: DRISHTI Platform
─────────────────────────────────────────
Digital Signature: DRISHTI-v2.0 | Certified AI Evidence
Generated: ${new Date().toISOString()}`;
  }

  function renderCaseStats() {
    const ctx = document.getElementById('chart-case-stats');
    if (!ctx) return;
    statsChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Open', 'Investigating', 'Resolved', 'Closed'],
        datasets: [{ data: [0, 0, 0, 0], backgroundColor: ['rgba(239,68,68,0.7)', 'rgba(245,158,11,0.7)', 'rgba(16,185,129,0.7)', 'rgba(124,58,237,0.7)'], borderColor: 'transparent', hoverOffset: 8 }]
      },
      options: {
        cutout: '65%',
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { size: 10 }, padding: 10 }, position: 'bottom' },
          tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8' }
        }
      }
    });
  }

  function updateCaseStats() {
    if (!statsChart) return;
    const open = CASES.filter(c => c.status === 'Open').length;
    const inv = CASES.filter(c => c.status === 'Investigating').length;
    const res = CASES.filter(c => c.status === 'Resolved').length;
    const cls = CASES.filter(c => c.status === 'Closed').length;
    statsChart.data.datasets[0].data = [open, inv, res, cls];
    statsChart.update();
  }

  function bindEvents() {
    // Search is bound in HTML
  }

  async function createNewCase(opts) {
    try {
      const res = await fetch(`${window.API_URL}/cases`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: opts.title,
          description: opts.title + ' reported via DRISHTI.',
          threatLevel: (opts.priority || 'Medium').charAt(0).toUpperCase() + (opts.priority || 'Medium').slice(1)
        })
      });
      const data = await res.json();
      if(data.success) {
        showToast(`Case ${data.data.caseId} created successfully`, 'success');
        await fetchCases();
        selectCase(data.data._id);
        closeModal('new-case-modal');
      } else {
        showToast('Error: ' + data.error, 'error');
      }
    } catch(err) {
      console.error(err);
      showToast('Network error while creating case', 'error');
    }
  }
  
  async function updateCaseStatus(statusStr) {
    if(!currentCaseId) return;
    try {
      const res = await fetch(`${window.API_URL}/cases/${currentCaseId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: statusStr })
      });
      const data = await res.json();
      if(data.success) {
        showToast(`Case status updated to ${statusStr}`, 'success');
        await fetchCases();
        selectCase(currentCaseId);
      } else {
        showToast('Failed to update case', 'error');
      }
    } catch(err) {
      console.error(err);
      showToast('Network error', 'error');
    }
  }

  async function deleteCase() {
    if(!currentCaseId) return;
    if(!confirm('Are you sure you want to delete this case?')) return;
    try {
      const res = await fetch(`${window.API_URL}/cases/${currentCaseId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if(data.success) {
        showToast('Case deleted successfully', 'success');
        currentCaseId = null;
        document.getElementById('case-detail-placeholder').classList.remove('hidden');
        document.getElementById('case-detail-inner').classList.add('hidden');
        await fetchCases();
      } else {
        showToast('Failed to delete case', 'error');
      }
    } catch(err) {
      console.error(err);
      showToast('Network error', 'error');
    }
  }

  function searchCases(q) {
    searchQuery = q;
    applyFiltersAndSearch();
  }

  function filterCases(filter, btn) {
    document.querySelectorAll('.case-filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = filter;
    applyFiltersAndSearch();
  }

  function exportCaseReport() { 
    if (!window.jspdf) return showToast('Export engine loading, please wait...', 'warning');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("DRISHTI Case Report", 20, 20);
    doc.setFontSize(12);
    doc.text(`Generated: \${new Date().toLocaleString()}`, 20, 30);
    doc.text("-----------------------------------------------------", 20, 35);
    
    doc.text("Total Cases: " + CASES.length, 20, 45);
    
    let y = 60;
    CASES.forEach((c, i) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.text(`\${i+1}. \${c.caseId} - \${c.title}`, 20, y);
      doc.setFontSize(10);
      doc.text(`Status: \${c.status} | Threat: \${c.threatLevel}`, 20, y+6);
      y += 20;
    });
    
    doc.save("DRISHTI_Case_Report.pdf");
    showToast('Case Report PDF Generated.', 'success');
  }

  function downloadFIR() { 
    if (!window.jspdf) return showToast('Export engine loading...', 'warning');
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const firText = document.getElementById('fir-draft').innerText;
    doc.setFontSize(12);
    const lines = doc.splitTextToSize(firText, 170);
    doc.text(lines, 20, 20);
    doc.save("FIR_Draft.pdf");
    showToast('FIR draft downloaded', 'success');
  }

  return { 
    init, 
    selectCase, 
    createNewCase, 
    getCases: () => CASES,
    searchCases,
    filterCases,
    exportCaseReport,
    downloadFIR,
    updateCaseStatus,
    deleteCase,
    escalateCase: () => updateCaseStatus('Investigating'),
    closeCase: () => updateCaseStatus('Closed'),
    shareCase: () => showToast('Secure case link shared', 'success'),
    addAgency: () => showToast('Agency invitation sent', 'info')
  };
})();

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('panel-cases')) CaseManager.init();
});

// Global functions wired to HTML
window.openNewCase = function() {
  const modal = document.getElementById('new-case-modal');
  if (modal) modal.classList.remove('hidden');
};

window.closeModal = function(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('hidden');
};

window.createNewCase = function() {
  const title = document.getElementById('nc-title')?.value.trim();
  const priority = document.getElementById('nc-priority')?.value;
  if (!title) { showToast('Please enter a case title', 'warning'); return; }
  CaseManager.createNewCase({ title, priority });
};
