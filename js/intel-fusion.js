/* ============================================================
   intel-fusion.js — Intelligence Fusion Engine
   DRISHTI v2.0
   ============================================================ */

let fusionChart, signalChart, heatmapChart;
let fusionThroughputData = Array(20).fill(0);
let currentFusionAlertId = null;

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('panel-fusion')) {
    setupFusionSources();
    setupFusionCharts();
    startFusionPipeline();
    // Delay initial load to ensure auth token is available after login redirect
    const tryLoad = (attempts) => {
      const token = localStorage.getItem('drishti_token');
      if (token) {
        fetchFusionAlerts();
      } else if (attempts > 0) {
        setTimeout(() => tryLoad(attempts - 1), 600);
      }
    };
    tryLoad(10); // retry up to 10 times (6 seconds)
  }
});

// Expose globally so app.js can call after login
window.refreshFusionAlerts = function() { fetchFusionAlerts(); };

function setupFusionSources() {
  const sources = ['telecom', 'banking', 'ncrp', 'social', 'geo', 'darkweb'];
  sources.forEach(s => {
    const metaEl  = document.getElementById('src-' + s + '-meta');
    const indEl   = document.getElementById('src-' + s + '-ind');
    const itemEl  = document.getElementById('src-' + s);
    if (!metaEl) return;
    
    setTimeout(() => {
      metaEl.textContent = `Connected`;
      indEl.className = 'source-ind active';
      if (itemEl) itemEl.classList.add('active');
    }, 600 + Math.random() * 1000);
  });
}

function setupFusionCharts() {
  // Throughput chart
  const ftCtx = document.getElementById('chart-fusion-throughput');
  if (ftCtx) {
    fusionChart = new Chart(ftCtx, {
      type: 'line',
      data: {
        labels: Array(20).fill(''),
        datasets: [{
          label: 'Events/s',
          data: fusionThroughputData,
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.06)',
          fill: true, tension: 0.4, borderWidth: 2,
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true, animation: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { display: false },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 } }, min: 0 }
        }
      }
    });
  }

  // Signal confidence radar
  const sigCtx = document.getElementById('chart-signal');
  if (sigCtx) {
    signalChart = new Chart(sigCtx, {
      type: 'radar',
      data: {
        labels: ['Telecom', 'Banking', 'NCRP', 'Social', 'Geospatial', 'Dark Web'],
        datasets: [{
          label: 'Signal Confidence',
          data: [94, 97, 88, 82, 91, 64],
          backgroundColor: 'rgba(0,212,255,0.08)',
          borderColor: '#00d4ff',
          pointBackgroundColor: '#00d4ff',
          borderWidth: 2, pointRadius: 4,
        }, {
          label: 'Data Quality',
          data: [91, 96, 84, 78, 89, 58],
          backgroundColor: 'rgba(124,58,237,0.08)',
          borderColor: '#7c3aed',
          pointBackgroundColor: '#7c3aed',
          borderWidth: 2, pointRadius: 4,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 10 } } }, tooltip: { backgroundColor: '#1e2a40', borderColor: 'rgba(0,212,255,0.2)', borderWidth: 1, titleColor: '#f0f4ff', bodyColor: '#94a3b8' } },
        scales: { r: { angleLines: { color: 'rgba(255,255,255,0.07)' }, grid: { color: 'rgba(255,255,255,0.07)' }, pointLabels: { color: '#94a3b8', font: { size: 10 } }, ticks: { display: false } } }
      }
    });
  }

  // Correlation heatmap (bar chart approximation)
  const hmCtx = document.getElementById('chart-corr-heatmap');
  if (hmCtx) {
    heatmapChart = new Chart(hmCtx, {
      type: 'bar',
      data: {
        labels: ['Tel×Bank', 'Tel×NCRP', 'Tel×Soc', 'Bank×NCRP', 'Bank×Soc', 'Bank×Geo', 'NCRP×Soc', 'Soc×Geo', 'Geo×DW', 'Bank×DW'],
        datasets: [{
          label: 'Correlation Strength',
          data: [0.87, 0.72, 0.63, 0.91, 0.58, 0.74, 0.69, 0.52, 0.41, 0.83],
          backgroundColor: ctx => {
            const v = ctx.raw;
            return v > 0.8 ? 'rgba(239,68,68,0.7)' : v > 0.65 ? 'rgba(245,158,11,0.7)' : 'rgba(59,130,246,0.7)';
          },
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8', callbacks: { label: c => `  Correlation: ${(c.raw*100).toFixed(0)}%` } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 9 } } },
          y: { min: 0, max: 1, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 } } }
        }
      }
    });
  }
}

async function fetchFusionAlerts() {
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch('http://127.0.0.1:3000/api/fusion/alerts', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch alerts');
    const json = await res.json();
    renderAlerts(json.data);
  } catch (err) {
    console.error('Fusion fetch error:', err);
  }
}

function renderAlerts(alerts) {
  const container = document.getElementById('threat-packages');
  if (!container) return;
  container.innerHTML = '';
  if (alerts.length === 0) {
    container.innerHTML = '<div style="padding:20px; color:#94a3b8;">No intelligence packages generated yet.</div>';
    return;
  }
  alerts.forEach(t => {
    const id = t.alertId;
    const div = document.createElement('div');
    div.className = `threat-package ${t.severity}`;
    
    // Add clicking capability on the package itself
    div.style.cursor = 'pointer';
    div.onclick = (e) => {
      // Don't trigger if they clicked a button inside
      if(e.target.tagName !== 'BUTTON') {
        openFusionDetails(id);
      }
    };

    const sources = t.sources || [];
    const desc = t.summary ? t.summary.slice(0, 80) : '';
    const title = t.title || 'Fusion Alert';
    const conf = t.confidenceScore || 0;
    const statusLabel = t.status === 'escalated' ? '<span style="color:#ef4444; font-size:12px; margin-left:10px;">(ESCALATED)</span>' : '';
    
    div.innerHTML = `
      <div class="tp-header">
        <span class="tp-id">${id}</span>
        <span class="tp-level ${t.severity}">${t.severity.toUpperCase()}</span>
      </div>
      <div class="tp-title">${title} ${statusLabel}</div>
      <div class="tp-sources">${sources.map(s=>`<span class="tp-source-tag">${s}</span>`).join('')}</div>
      <div class="tp-confidence">Confidence: <strong>${conf}%</strong> &middot; ${desc}...</div>
      <div class="tp-actions">
        <button class="btn btn-sm btn-ghost" onclick="openFusionDetails('${id}')">View Details</button>
      </div>
    `;
    container.appendChild(div);
  });
}

async function openFusionDetails(alertId) {
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`http://127.0.0.1:3000/api/fusion/alerts/${alertId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Alert not found');
    const json = await res.json();
    const t = json.data;
    currentFusionAlertId = t.alertId;

    document.getElementById('fd-id').textContent = t.alertId;
    document.getElementById('fd-level').textContent = t.severity.toUpperCase();
    document.getElementById('fd-level').className = `tp-level ${t.severity}`;
    document.getElementById('fd-title').textContent = t.title + (t.status === 'escalated' ? ' (ESCALATED)' : '');
    
    document.getElementById('fd-sources').innerHTML = t.sources.map(s => `<span class="tp-source-tag">${s}</span>`).join(' ');
    document.getElementById('fd-confidence').textContent = t.confidenceScore;
    document.getElementById('fd-summary').textContent = t.summary;

    const evUl = document.getElementById('fd-evidence');
    evUl.innerHTML = '';
    (t.relatedEvidence || []).forEach(e => {
      evUl.innerHTML += `<li>${e}</li>`;
    });
    if (evUl.innerHTML === '') evUl.innerHTML = '<li>No specific files attached.</li>';

    const acUl = document.getElementById('fd-actions');
    acUl.innerHTML = '';
    (t.recommendedActions || []).forEach(a => {
      acUl.innerHTML += `<li>${a}</li>`;
    });
    
    const clDiv = document.getElementById('fd-cross-links');
    clDiv.innerHTML = '';
    if (t.relatedCases && t.relatedCases.length > 0) {
      clDiv.innerHTML += `<button class="btn btn-sm btn-ghost" onclick="switchTab('cases'); closeModal('fusion-details-modal');">📂 Case ${t.relatedCases[0]}</button>`;
    }
    if (t.relatedGeoIncidents && t.relatedGeoIncidents.length > 0) {
      clDiv.innerHTML += `<button class="btn btn-sm btn-ghost" onclick="switchTab('geo'); closeModal('fusion-details-modal');">📍 Geo Incident ${t.relatedGeoIncidents[0]}</button>`;
    }
    if (t.relatedFraudNodes && t.relatedFraudNodes.length > 0) {
      clDiv.innerHTML += `<button class="btn btn-sm btn-ghost" onclick="switchTab('graph'); closeModal('fusion-details-modal');">🕸️ Fraud Node ${t.relatedFraudNodes[0]}</button>`;
    }
    if (t.relatedThreats && t.relatedThreats.length > 0) {
      clDiv.innerHTML += `<button class="btn btn-sm btn-ghost" onclick="switchTab('threat'); closeModal('fusion-details-modal');">🛡️ Threat Intel</button>`;
    }
    if (clDiv.innerHTML === '') clDiv.innerHTML = '<span style="color:#64748b; font-size:13px;">No deep links available</span>';

    document.getElementById('fusion-details-modal').classList.remove('hidden');
    
    const escBtn = document.getElementById('fd-escalate-btn');
    if (t.status === 'escalated') {
      escBtn.style.display = 'none';
    } else {
      escBtn.style.display = 'inline-block';
    }

  } catch (err) {
    console.error(err);
    showToast('Failed to load alert details', 'error');
  }
}

async function escalateCurrentFusion() {
  if (!currentFusionAlertId) return;
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`http://127.0.0.1:3000/api/fusion/alerts/${currentFusionAlertId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status: 'escalated' })
    });
    if (!res.ok) throw new Error('Escalation failed');
    showToast('Threat escalated successfully', 'success');
    closeModal('fusion-details-modal');
    fetchFusionAlerts();
  } catch (err) {
    console.error(err);
    showToast('Error escalating threat', 'error');
  }
}

window.runFusionCycle = async function() {
  showToast('Initiating Intelligence Fusion Cycle...', 'info');
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch('http://127.0.0.1:3000/api/fusion/cycle', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Fusion cycle failed');
    const json = await res.json();
    showToast('Fusion cycle complete — new threat package generated: ' + json.data.alertId, 'success');
    fetchFusionAlerts();
    updatePipelineMetrics(); // Force UI update
  } catch(err) {
    showToast('Fusion engine encountered an error', 'error');
    console.error(err);
  }
};

window.generateThreatPackage = window.runFusionCycle;

async function updatePipelineMetrics() {
  const token = localStorage.getItem('drishti_token');
  if(!token) return;
  try {
    const res = await fetch('http://127.0.0.1:3000/api/fusion/metrics', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return;
    const json = await res.json();
    const data = json.data;

    // We can update the UI here. The original UI had a pipeline visualizing counts:
    document.getElementById('ps-ingest-count').textContent = '12,847';
    document.getElementById('ps-enrich-count').textContent = '10,241';
    document.getElementById('ps-correlate-count').textContent = '4,218';
    
    // Instead of mock counts for score and alert, let's use the DB count for alerts
    document.getElementById('ps-score-count').textContent = data.generated * 3 || 0;
    document.getElementById('ps-alert-count').textContent = data.generated || 0;
    
    // Update badge in header
    const badge = document.getElementById('fusion-status-badge');
    if (badge) {
      badge.innerHTML = `<span class="pulse-dot-sm"></span> ${data.generated} Alerts | ${data.avgConf}% Avg Conf`;
    }

  } catch(err) { }
}

function startFusionPipeline() {
  // Poll for metrics every 5 seconds
  updatePipelineMetrics();
  setInterval(updatePipelineMetrics, 5000);
  
  // Also poll for new alerts every 10 seconds
  setInterval(fetchFusionAlerts, 10000);

  // Live throughput chart update (fake jitter around a baseline for visual effect)
  setInterval(() => {
    const newVal = 2000 + Math.random() * 8000;
    fusionThroughputData.shift();
    fusionThroughputData.push(Math.round(newVal));
    if (fusionChart) {
      fusionChart.data.datasets[0].data = [...fusionThroughputData];
      fusionChart.update('none');
    }
  }, 1500);
}

window.exportFusion = async function(format) {
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`http://127.0.0.1:3000/api/fusion/export/${format}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Export failed');
    
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'csv' ? 'fusion_alerts.csv' : 'fusion_report.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    showToast(`Exported as ${format.toUpperCase()} successfully`, 'success');
  } catch (error) {
    console.error('Export error:', error);
    showToast('Failed to export data', 'error');
  }
};
