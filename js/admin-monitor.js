/* ============================================================
   admin-monitor.js — Priority 10: Admin AI Monitor
   DRISHTI v4.1
   ============================================================ */

const AM_API = 'http://127.0.0.1:3000/api/admin';
let amLatencyChart, amReqChart, amAiChart;
let amAuditPage = 1, amAuditTotal = 0, amAuditSearch = '', amAuditModule = '', amAuditSeverity = '';
let amPollTimer = null;

// ── Init ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('panel-ai-monitor')) {
    amInitCharts();
    const tryLoad = (n) => {
      const token = localStorage.getItem('drishti_token');
      if (token) { amLoadDashboard(); amLoadHealth(); amLoadProviders(); amLoadAudit(); amStartPolling(); }
      else if (n > 0) setTimeout(() => tryLoad(n - 1), 700);
    };
    tryLoad(15);
  }
});

function amToken() {
  return localStorage.getItem('drishti_token') || '';
}

function amHeaders() {
  return { 'Authorization': `Bearer ${amToken()}`, 'Content-Type': 'application/json' };
}

// ── Charts ────────────────────────────────────────────────────────────
function amInitCharts() {
  const commonOpts = (yLabel) => ({
    responsive: true,
    animation: false,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e2a40', titleColor: '#f0f4ff', bodyColor: '#94a3b8' } },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#475569', font: { size: 9 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#475569', font: { size: 9 } }, title: { display: true, text: yLabel, color: '#475569', font: { size: 8 } } }
    }
  });

  const lat = document.getElementById('chart-am-latency');
  if (lat) amLatencyChart = new Chart(lat, {
    type: 'line',
    data: { labels: [], datasets: [{ label: 'Latency ms', data: [], borderColor: '#00d4ff', backgroundColor: 'rgba(0,212,255,0.06)', tension: 0.4, fill: true, borderWidth: 2, pointRadius: 2 }] },
    options: commonOpts('ms')
  });

  const req = document.getElementById('chart-am-reqs');
  if (req) amReqChart = new Chart(req, {
    type: 'bar',
    data: { labels: [], datasets: [
      { label: 'Requests', data: [], backgroundColor: 'rgba(0,212,255,0.6)', borderRadius: 3 },
      { label: 'Errors', data: [], backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 3 }
    ]},
    options: { ...commonOpts('count'), plugins: { legend: { display: true, labels: { color: '#94a3b8', font: { size: 9 } } } } }
  });

  const ai = document.getElementById('chart-am-ai');
  if (ai) amAiChart = new Chart(ai, {
    type: 'line',
    data: { labels: [], datasets: [
      { label: 'AI Success %', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.06)', tension: 0.4, fill: true, borderWidth: 2, pointRadius: 2 },
      { label: 'Fallback %', data: [], borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.06)', tension: 0.4, fill: false, borderWidth: 1.5, borderDash: [4,2], pointRadius: 2 }
    ]},
    options: { ...commonOpts('%'), plugins: { legend: { display: true, labels: { color: '#94a3b8', font: { size: 9 } } } }, scales: { y: { min: 85, max: 100, ticks: { callback: v => v + '%', color: '#475569', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.04)' } }, x: { ticks: { color: '#475569', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.04)' } } } }
  });
}

function amUpdateCharts(data) {
  const labels = data.latencyTrend.map(p => p.label);

  if (amLatencyChart) {
    amLatencyChart.data.labels = labels;
    amLatencyChart.data.datasets[0].data = data.latencyTrend.map(p => p.value);
    amLatencyChart.update();
  }

  if (amReqChart) {
    amReqChart.data.labels = labels;
    amReqChart.data.datasets[0].data = data.reqTrend.map(p => p.value);
    amReqChart.data.datasets[1].data = data.errTrend.map(p => p.value);
    amReqChart.update();
  }

  if (amAiChart) {
    amAiChart.data.labels = labels;
    const successRate = data.aiSuccessRate;
    const fallbackRate = data.fallbackRate;
    amAiChart.data.datasets[0].data = labels.map(() => +(successRate + (Math.random() - 0.5) * 1).toFixed(1));
    amAiChart.data.datasets[1].data = labels.map(() => +(fallbackRate + (Math.random() - 0.5) * 0.5).toFixed(1));
    amAiChart.update();
  }
}

// ── Dashboard ─────────────────────────────────────────────────────────
async function amLoadDashboard() {
  try {
    const res = await fetch(`${AM_API}/dashboard`, { headers: amHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.data;

    // KPIs
    document.getElementById('am-stat-users').textContent       = d.stats.activeUsers;
    document.getElementById('am-stat-reqs').textContent        = d.stats.requestsToday.toLocaleString();
    document.getElementById('am-stat-alerts').textContent      = d.stats.alertsToday;
    document.getElementById('am-stat-preds').textContent       = d.stats.predictionRuns;
    document.getElementById('am-stat-threats').textContent     = d.stats.threatScans;
    document.getElementById('am-stat-arrests').textContent     = d.stats.digitalArrestScans;
    document.getElementById('am-stat-counterfeit').textContent = d.stats.counterfeitScans;
    document.getElementById('am-stat-geo').textContent         = d.stats.geoQueries;
    document.getElementById('am-stat-fraud').textContent       = d.stats.fraudGraphQueries;

    // System resources
    const cpu = parseFloat(d.system.cpuUsage);
    const mem = parseFloat(d.system.memUsage);
    amSetBar('am-cpu-bar', 'am-cpu-val', Math.min(cpu * 10, 100), cpu.toFixed(1) + '%');
    amSetBar('am-mem-bar', 'am-mem-val', mem, mem + '%');
    amSetBar('am-ai-bar', 'am-ai-val', d.aiSuccessRate, d.aiSuccessRate + '%');
    amSetBar('am-fall-bar', 'am-fall-val', d.fallbackRate * 10, d.fallbackRate.toFixed(1) + '%');

    const uptimeSec = d.system.uptime;
    const h = Math.floor(uptimeSec / 3600), m = Math.floor((uptimeSec % 3600) / 60);
    document.getElementById('am-node-ver').textContent  = d.system.nodeVersion;
    document.getElementById('am-uptime').textContent    = `${h}h ${m}m`;
    document.getElementById('am-audit-today').textContent = d.stats.auditEventsToday;

    amUpdateCharts(d);
  } catch (e) {
    console.warn('[Admin Monitor] Dashboard load failed:', e.message);
  }
}

function amSetBar(barId, valId, pct, label) {
  const bar = document.getElementById(barId);
  const val = document.getElementById(valId);
  if (bar) { bar.style.transition = 'width 0.8s ease'; bar.style.width = Math.min(pct, 100) + '%'; }
  if (val) val.textContent = label;
}

// ── System Health ─────────────────────────────────────────────────────
async function amLoadHealth() {
  try {
    const res = await fetch(`${AM_API}/system`, { headers: amHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    renderHealth(json.data);
  } catch (e) {
    console.warn('[Admin Monitor] Health load failed:', e.message);
  }
}

function renderHealth(health) {
  const grid = document.getElementById('am-health-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const now = new Date();
  document.getElementById('am-last-hb').textContent = `Last heartbeat: ${now.toLocaleTimeString('en-IN')}`;

  health.forEach(h => {
    const cls = h.status === 'healthy' ? 'ok' : h.status === 'degraded' ? 'warn' : 'crit';
    const icon = h.status === 'healthy' ? '●' : h.status === 'degraded' ? '◐' : '○';
    const div = document.createElement('div');
    div.className = `am-hc-item hc-${cls}`;
    div.innerHTML = `
      <div class="am-hc-icon ${cls}">${icon}</div>
      <div class="am-hc-body">
        <div class="am-hc-name">${h.component}</div>
        <div class="am-hc-meta">${h.responseTime}ms · ${h.uptime}% up</div>
      </div>
      <div class="am-hc-status ${cls}">${h.status}</div>
    `;
    grid.appendChild(div);
  });
}

// ── AI Providers ──────────────────────────────────────────────────────
async function amLoadProviders() {
  try {
    const res = await fetch(`${AM_API}/providers`, { headers: amHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    renderProviders(json.data);
  } catch (e) {
    console.warn('[Admin Monitor] Providers load failed:', e.message);
  }
}

function renderProviders(providers) {
  const list = document.getElementById('am-providers-list');
  if (!list) return;
  list.innerHTML = '';

  const icons = { Gemini: '🧠', OpenAI: '🤖', OfflineDemo: '💾', AutoCascade: '⚡' };
  providers.forEach(p => {
    const avail = p.availability.toFixed(1);
    const div = document.createElement('div');
    div.className = 'am-provider-item';
    div.innerHTML = `
      <div class="am-prov-icon">${icons[p.provider] || '🔌'}</div>
      <div class="am-prov-body">
        <div class="am-prov-name">${p.provider}</div>
        <div class="am-prov-meta">
          <span>Latency: <b>${p.averageLatency}ms</b></span>
          <span>Success: <b>${p.successRate.toFixed(1)}%</b></span>
          <span>Today: <b>${p.requestsToday}</b> req</span>
          <span>Fallbacks: <b>${p.fallbackCount}</b></span>
        </div>
        <div class="am-prov-bar-wrap">
          <div class="am-prov-bar"><div class="am-prov-fill" style="width:${avail}%;background:${p.isActive ? '#10b981' : '#ef4444'}"></div></div>
          <span class="am-prov-avail ${p.isActive ? 'ok' : 'crit'}">${avail}%</span>
        </div>
      </div>
      <div class="am-prov-badge ${p.isActive ? 'active' : 'inactive'}">${p.isActive ? 'ACTIVE' : 'OFFLINE'}</div>
    `;
    list.appendChild(div);
  });
}

// ── Audit Log ─────────────────────────────────────────────────────────
async function amLoadAudit() {
  try {
    const params = new URLSearchParams({
      page: amAuditPage, limit: 25,
      ...(amAuditSearch   && { search: amAuditSearch }),
      ...(amAuditModule   && { module: amAuditModule }),
      ...(amAuditSeverity && { severity: amAuditSeverity })
    });
    const res = await fetch(`${AM_API}/audit?${params}`, { headers: amHeaders() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    renderAuditLog(json.data, json.total, json.pages);
  } catch (e) {
    console.warn('[Admin Monitor] Audit load failed:', e.message);
  }
}

function renderAuditLog(logs, total, pages) {
  amAuditTotal = total;
  const tbody = document.getElementById('am-audit-body');
  const count = document.getElementById('am-audit-count');
  const pageInfo = document.getElementById('am-page-info');
  if (!tbody) return;

  if (count)    count.textContent = `${total} records`;
  if (pageInfo) pageInfo.textContent = `Page ${amAuditPage} of ${pages || 1}`;

  if (!logs || logs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="am-empty">No audit records found</td></tr>';
    return;
  }

  tbody.innerHTML = logs.map(l => {
    const sevCls = l.severity === 'critical' ? 'sev-crit' : l.severity === 'warning' ? 'sev-warn' : 'sev-info';
    const t = new Date(l.timestamp).toLocaleTimeString('en-IN');
    return `<tr>
      <td class="am-td-mono">${t}</td>
      <td>${l.user}</td>
      <td class="am-td-action">${l.action}</td>
      <td><span class="am-module-tag">${l.module}</span></td>
      <td class="am-td-mono">${l.ipAddress}</td>
      <td>${l.statusCode || '—'}</td>
      <td><span class="am-sev ${sevCls}">${l.severity.toUpperCase()}</span></td>
    </tr>`;
  }).join('');
}

window.amSearchAudit = function(val) {
  amAuditSearch = val;
  amAuditPage = 1;
  amLoadAudit();
};

window.amFilterAudit = function() {
  amAuditModule   = document.getElementById('am-audit-module')?.value   || '';
  amAuditSeverity = document.getElementById('am-audit-severity')?.value || '';
  amAuditPage = 1;
  amLoadAudit();
};

window.amAuditPrev = function() { if (amAuditPage > 1) { amAuditPage--; amLoadAudit(); } };
window.amAuditNext = function() {
  const pages = Math.ceil(amAuditTotal / 25);
  if (amAuditPage < pages) { amAuditPage++; amLoadAudit(); }
};

// ── Health Check ──────────────────────────────────────────────────────
window.amRunHealthCheck = async function() {
  const btn = document.querySelector('#panel-ai-monitor .btn-primary');
  if (btn) { btn.textContent = '⏳ Running…'; btn.disabled = true; }
  try {
    const res = await fetch(`${AM_API}/healthcheck`, { method: 'POST', headers: amHeaders() });
    const json = await res.json();
    showToast(`Health check complete — ${json.data?.healthy}/${json.data?.components} healthy in ${json.data?.elapsed}ms`, 'success');
    await amLoadHealth();
    await amLoadAudit();
  } catch (e) {
    showToast('Health check failed', 'error');
  } finally {
    if (btn) { btn.textContent = '⚡ Health Check'; btn.disabled = false; }
  }
};

// ── Export ────────────────────────────────────────────────────────────
window.amExport = async function(format) {
  const type = document.getElementById('am-audit-module')?.value ? 'audit' : 'audit';
  const url = format === 'csv'
    ? `${AM_API}/export/csv?type=${type}`
    : `${AM_API}/export/pdf`;
  try {
    const res = await fetch(url, { headers: amHeaders() });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = format === 'csv' ? `drishti_${type}_${Date.now()}.csv` : `drishti_admin_report_${Date.now()}.pdf`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    showToast(`Exported as ${format.toUpperCase()}`, 'success');
  } catch (e) {
    showToast('Export failed', 'error');
  }
};

// ── Live Polling ──────────────────────────────────────────────────────
function amStartPolling() {
  if (amPollTimer) return;
  amPollTimer = setInterval(() => {
    const panel = document.getElementById('panel-ai-monitor');
    if (panel && !panel.classList.contains('hidden')) {
      amLoadDashboard();
      amLoadHealth();
    }
  }, 15000); // refresh every 15s
}
