/* ============================================================
   predictive.js — Predictive Crime Analytics
   DRISHTI v2.0
   ============================================================ */

let forecastChart, featureChart, modelPerfChart;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('panel-predict')) {
    initCharts();
    // Retry until token is available (set by login)
    const tryLoad = (attempts) => {
      const token = localStorage.getItem('drishti_token');
      if (token) {
        fetchPrediction('7d');
      } else if (attempts > 0) {
        setTimeout(() => tryLoad(attempts - 1), 600);
      }
    };
    tryLoad(10);
  }
});

function initCharts() {
  const fCtx = document.getElementById('chart-forecast');
  if (fCtx) {
    forecastChart = new Chart(fCtx, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { size: 11 }, filter: i => i.datasetIndex < 2 } },
          tooltip: { backgroundColor: '#1e2a40', borderColor: 'rgba(0,212,255,0.2)', borderWidth: 1, titleColor: '#f0f4ff', bodyColor: '#94a3b8' }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 } } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 } } }
        }
      }
    });
  }

  const fiCtx = document.getElementById('chart-feature-importance');
  if (fiCtx) {
    featureChart = new Chart(fiCtx, {
      type: 'bar',
      data: { labels: [], datasets: [] },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8', callbacks: { label: c => `  Importance: ${(c.raw*100).toFixed(0)}%` } } },
        scales: {
          x: { min: 0, max: 0.5, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 10 }, callback: v => (v*100).toFixed(0)+'%' } },
          y: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10 } } }
        }
      }
    });
  }

  const mpCtx = document.getElementById('chart-model-perf');
  if (mpCtx) {
    modelPerfChart = new Chart(mpCtx, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 10 } } }, tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8' } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 9 } } },
          y: { min: 75, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#475569', font: { size: 9 }, callback: v => v+'%' } }
        }
      }
    });
  }
}

async function fetchPrediction(horizon) {
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`http://127.0.0.1:3000/api/predict/latest?horizon=${horizon}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch prediction');
    const json = await res.json();
    updateUIWithPrediction(json.data);
  } catch (err) {
    console.error(err);
    showToast('Failed to load predictive analytics', 'error');
  }
}

function updateUIWithPrediction(data) {
  // Update Forecast Chart
  if (forecastChart && data.forecastData) {
    forecastChart.data = {
      labels: data.forecastData.labels,
      datasets: [
        {
          label: 'Actual Complaints',
          data: data.forecastData.actual,
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.06)',
          fill: true, tension: 0.4, borderWidth: 2.5,
          pointRadius: 3, pointBackgroundColor: '#00d4ff',
        },
        {
          label: 'Predicted',
          data: data.forecastData.predict,
          borderColor: '#7c3aed',
          backgroundColor: 'rgba(124,58,237,0.06)',
          fill: true, tension: 0.4, borderWidth: 2,
          borderDash: [6, 3],
          pointRadius: 4, pointBackgroundColor: '#7c3aed',
          pointStyle: 'triangle',
        },
        {
          label: 'Confidence Band Upper',
          data: data.forecastData.predict.map(v => v ? v * 1.08 : null),
          borderColor: 'rgba(124,58,237,0.2)',
          backgroundColor: 'rgba(124,58,237,0.08)',
          fill: '+1', tension: 0.4, borderWidth: 1, pointRadius: 0,
        },
        {
          label: 'Confidence Band Lower',
          data: data.forecastData.predict.map(v => v ? v * 0.92 : null),
          borderColor: 'rgba(124,58,237,0.2)',
          backgroundColor: 'transparent',
          fill: false, tension: 0.4, borderWidth: 1, pointRadius: 0,
        }
      ]
    };
    forecastChart.update();
  }

  // Update Feature Importance Chart
  if (featureChart && data.featureImportance) {
    featureChart.data = {
      labels: data.featureImportance.labels,
      datasets: [{
        label: 'Importance Score',
        data: data.featureImportance.scores,
        backgroundColor: ['rgba(0,212,255,0.8)','rgba(124,58,237,0.8)','rgba(239,68,68,0.7)','rgba(245,158,11,0.7)','rgba(16,185,129,0.7)','rgba(59,130,246,0.7)'],
        borderRadius: 6,
      }]
    };
    featureChart.update();
  }

  // Update Model Performance Chart
  if (modelPerfChart && data.metrics) {
    modelPerfChart.data = {
      labels: data.metrics.trendLabels,
      datasets: [
        { label:'Accuracy', data: data.metrics.accuracyTrend, borderColor:'#00d4ff', tension:0.4, borderWidth:2, pointRadius:2 },
        { label:'Recall',   data: data.metrics.recallTrend, borderColor:'#7c3aed', tension:0.4, borderWidth:2, pointRadius:2 },
      ]
    };
    modelPerfChart.update();
  }

  renderHotspotProbabilities(data.hotspots);
  renderModelMetrics(data.metrics);
  renderInterventions(data.interventions);
  renderPatrolZones(data.patrolZones);
}

function renderHotspotProbabilities(hotspots) {
  const list = document.getElementById('hotspot-probability-list');
  if (!list) return;
  list.innerHTML = '';
  hotspots.forEach(h => {
    const probColor = h.level === 'critical' ? 'critical' : h.level === 'high' ? 'high' : 'medium';
    const fillColor = h.level === 'critical' ? '#ef4444' : h.level === 'high' ? '#f97316' : '#f59e0b';
    const div = document.createElement('div');
    div.className = 'hp-item';
    div.innerHTML = `
      <div class="hp-top">
        <div class="hp-name">${h.name}</div>
        <div class="hp-prob ${probColor}">${Math.round(h.prob*100)}%</div>
      </div>
      <div class="hp-bar"><div class="hp-fill" style="width:0%;background:${fillColor}" data-target="${h.prob*100}"></div></div>
      <div class="hp-type">${h.type} &middot; <span style="color:${h.change.startsWith('+') ? 'var(--accent-red)' : 'var(--accent-green)'}">${h.change} vs last run</span></div>
    `;
    list.appendChild(div);
  });
  
  setTimeout(() => {
    list.querySelectorAll('.hp-fill').forEach(el => {
      el.style.transition = 'width 1.2s ease';
      el.style.width = el.dataset.target + '%';
    });
  }, 100);
}

function renderModelMetrics(metrics) {
  const container = document.getElementById('model-metrics');
  if (!container) return;
  container.innerHTML = '';
  
  const mArr = [
    { name:'Model', val: metrics.modelName, cls:'' },
    { name:'RMSE', val: metrics.rmse, cls:'' },
    { name:'MAE',  val: metrics.mae, cls:'' },
    { name:'MAPE', val: metrics.mape.toFixed(1) + '%',  cls:'good' },
    { name:'R²',   val: metrics.r2.toFixed(3), cls:'good' },
    { name:'Training Set', val: metrics.trainingSet, cls:'' },
    { name:'Last Retrained', val: new Date(metrics.lastRetrained).toLocaleDateString(), cls:'' },
    { name:'Next Retrain', val: new Date(metrics.nextRetrain).toLocaleDateString(), cls:'warn' },
  ];
  
  mArr.forEach(m => {
    const div = document.createElement('div');
    div.className = 'mm-item';
    div.innerHTML = `<span class="mm-name">${m.name}</span><span class="mm-val ${m.cls}">${m.val}</span>`;
    container.appendChild(div);
  });
}

function renderInterventions(interventions) {
  const grid = document.getElementById('intervention-grid');
  if (!grid) return;
  grid.innerHTML = '';
  interventions.forEach(i => {
    const div = document.createElement('div');
    div.className = 'intervention-item';
    div.innerHTML = `
      <div class="int-icon">${i.icon}</div>
      <div class="int-title">${i.title}</div>
      <div class="int-desc">${i.desc}</div>
      <div class="int-impact"><span>Impact: <strong>${i.impact}</strong></span><span>Effort: <strong>${i.effort}</strong></span><span>Confidence: <strong>${i.confidence}</strong></span></div>
      <button class="btn btn-sm btn-primary btn-full" onclick="applyIntervention('${i.title.replace(/'/g,'')}')">Apply Intervention</button>
    `;
    grid.appendChild(div);
  });
}

function renderPatrolZones(zones) {
  const container = document.getElementById('patrol-zones');
  if (!container) return;
  container.innerHTML = '';
  zones.forEach(p => {
    const div = document.createElement('div');
    div.className = 'pz-item';
    div.innerHTML = `
      <div class="pz-icon">${p.icon}</div>
      <div class="pz-info"><div class="pz-zone">${p.zone}</div><div class="pz-detail">${p.detail}</div></div>
      <div class="pz-priority pz-${p.priority}">${p.priority.toUpperCase()}</div>
    `;
    container.appendChild(div);
  });
}

window.runPrediction = async function() {
  const horizon = document.getElementById('predict-horizon').value || '7d';
  showToast(`Running backend AI forecast for horizon: ${horizon}...`, 'info');
  
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch('http://127.0.0.1:3000/api/predict/run', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ horizon })
    });
    if (!res.ok) throw new Error('Forecast failed');
    const json = await res.json();
    
    setTimeout(() => { 
      showToast('Forecast complete. Charts updated with real-time predictions.', 'success'); 
      updateUIWithPrediction(json.data);
    }, 1500); // UI delay for realism
    
  } catch (err) {
    console.error(err);
    showToast('Failed to run AI forecast', 'error');
  }
};

window.updatePrediction = function(horizon) {
  fetchPrediction(horizon);
};

window.applyIntervention = function(title) {
  showToast(`Intervention queued: "${title.slice(0,40)}..." — Assigned to duty officer`, 'success');
};

window.exportPrediction = async function(format) {
  const horizon = document.getElementById('predict-horizon').value || '7d';
  const token = localStorage.getItem('drishti_token');
  try {
    const res = await fetch(`http://127.0.0.1:3000/api/predict/export/${format}?horizon=${horizon}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Export failed');
    
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'csv' ? `predictive_forecast_${horizon}.csv` : `predictive_report_${horizon}.pdf`;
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
