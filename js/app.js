/* ============================================================
   app.js — Main Application Controller — DRISHTI v2.0
   ============================================================ */

// ── Authentication & RBAC ──
// Detect if running locally or in production
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
window.API_URL = isLocal ? 'http://localhost:3000/api' : 'https://api.drishti-kavach.in/api';

window.handleLogin = async function(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  const btn = document.querySelector('#login-form button[type="submit"]');
  
  const originalText = btn.textContent;
  btn.textContent = 'Authenticating...';
  btn.disabled = true;
  
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem('drishti_token', data.token);
      localStorage.setItem('drishti_user', JSON.stringify(data.user));
      applyRBAC(data.user.role);
      document.getElementById('login-overlay').style.display = 'none';
      const landing = document.getElementById('landing-page');
      if (landing) landing.style.display = 'none';
      errorEl.style.display = 'none';
    } else {
      errorEl.textContent = data.message || 'Authentication failed';
      errorEl.style.display = 'block';
    }
  } catch (err) {
    errorEl.textContent = 'Server connection failed.';
    errorEl.style.display = 'block';
  } finally {
    btn.textContent = originalText;
    btn.disabled = false;
  }
};

window.openLoginModal = function(email, password) {
  if (email) {
    const emailEl = document.getElementById('login-email');
    const passEl = document.getElementById('login-password');
    if (emailEl) emailEl.value = email;
    if (passEl) passEl.value = password || '1234';
  }
  const overlay = document.getElementById('login-overlay');
  if (overlay) overlay.style.display = 'flex';
};

window.closeLoginModal = function() {
  const overlay = document.getElementById('login-overlay');
  if (overlay) overlay.style.display = 'none';
};

window.enterGuestPlatform = function() {
  const landing = document.getElementById('landing-page');
  const overlay = document.getElementById('login-overlay');
  if (landing) landing.style.display = 'none';
  if (overlay) overlay.style.display = 'none';
  applyRBAC('Administrator');
};

window.showLandingPage = function() {
  const landing = document.getElementById('landing-page');
  const overlay = document.getElementById('login-overlay');
  if (landing) landing.style.display = 'block';
  if (overlay) overlay.style.display = 'none';
};

window.quickRoleLogin = function(email, password) {
  const emailEl = document.getElementById('login-email');
  const passEl = document.getElementById('login-password');
  if (emailEl) emailEl.value = email;
  if (passEl) passEl.value = password || '1234';
  
  window.openLoginModal();
  
  const form = document.getElementById('login-form');
  if (form) {
    const event = new Event('submit', { cancelable: true, bubbles: true });
    form.dispatchEvent(event);
  }
};

window.logout = async function() {
  try {
    const user = JSON.parse(localStorage.getItem('drishti_user') || '{}');
    if (user.email) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
      });
    }
  } catch (err) {
    console.warn("Backend logout failed:", err);
  } finally {
    localStorage.removeItem('drishti_token');
    localStorage.removeItem('drishti_user');
    window.location.reload();
  }
};

function applyRBAC(role) {
  const ROLE_TABS = {
    'Citizen': ['citizen'],
    'Police Officer': ['dashboard', 'cases', 'threat', 'copilot', 'geo'],
    'Cyber Crime Officer': ['dashboard', 'fusion', 'predict', 'scam', 'graph', 'threat'],
    'Bank Officer': ['currency', 'dashboard'],
    'Telecom Officer': ['dashboard'],
    'Administrator': ['dashboard', 'fusion', 'predict', 'scam', 'currency', 'graph', 'geo', 'citizen', 'cases', 'copilot', 'threat', 'arch', 'ai-monitor', 'ai-settings']
  };
  
  const allowed = ROLE_TABS[role] || ROLE_TABS['Citizen'];
  
  document.querySelectorAll('.nav-item').forEach(btn => {
    const tabId = btn.dataset.tab;
    if (allowed.includes(tabId)) {
      btn.parentElement.style.display = 'block';
    } else {
      btn.parentElement.style.display = 'none';
    }
  });

  // Switch to current hash if allowed, otherwise first allowed tab
  let currentHash = window.location.hash.replace('#', '');
  if (currentHash && allowed.includes(currentHash)) {
    switchTab(currentHash, document.querySelector(`.nav-item[data-tab="${currentHash}"]`));
  } else if (allowed.length > 0) {
    switchTab(allowed[0], document.querySelector(`.nav-item[data-tab="${allowed[0]}"]`));
  }
}

async function checkAuth() {
  const token = localStorage.getItem('drishti_token');
  const overlay = document.getElementById('login-overlay');
  const landing = document.getElementById('landing-page');
  
  if (!token) {
    if (landing) landing.style.display = 'block';
    if (overlay) overlay.style.display = 'none';
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      localStorage.setItem('drishti_user', JSON.stringify(data.user));
      applyRBAC(data.user.role);
      if (overlay) overlay.style.display = 'none';
      if (landing) landing.style.display = 'none';
    } else {
      localStorage.removeItem('drishti_token');
      if (landing) landing.style.display = 'block';
      if (overlay) overlay.style.display = 'none';
    }
  } catch (err) {
    if (landing) landing.style.display = 'block';
    if (overlay) overlay.style.display = 'none';
  }
}

// ── Tab Navigation ──
function initNav() {
  document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      window.location.hash = btn.dataset.tab;
      // Close sidebar on mobile
      if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
      }
    });
  });

  window.addEventListener('hashchange', handleHashChange);
  // Trigger on init
  setTimeout(handleHashChange, 100);
}

function handleHashChange() {
  let hash = window.location.hash.replace('#', '');
  if (!hash) {
     const user = JSON.parse(localStorage.getItem('drishti_user') || '{}');
     if (user.role === 'Citizen') hash = 'citizen';
     else hash = 'dashboard';
  }
  const btn = document.querySelector(`.nav-item[data-tab="${hash}"]`);
  // Only switch if the button exists and is visible (RBAC allowed)
  if (btn && btn.parentElement.style.display !== 'none') {
    switchTab(hash, btn);
  } else {
    // Fallback to default
    const firstAllowedBtn = Array.from(document.querySelectorAll('.nav-item')).find(b => b.parentElement.style.display !== 'none');
    if (firstAllowedBtn) switchTab(firstAllowedBtn.dataset.tab, firstAllowedBtn);
  }
}

window.switchTab = function(tabId, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById('panel-' + tabId);
  if (panel) panel.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => { n.classList.remove('active'); n.removeAttribute('aria-current'); });
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-current', 'page'); }

  const labels = {
    dashboard: 'Command Centre',
    threat:    'Threat Intelligence & Recommendations',
    fusion:    'Intelligence Fusion Engine',
    predict:   'Predictive Crime Analytics',
    scam:      'Scam Detector',
    currency:  'Currency Scanner',
    graph:     'Fraud Network Graph',
    geo:       'Geo Intelligence',
    citizen:   'Citizen Shield — KAVACH',
    cases:     'Case Management',
    copilot:   'Officer AI Copilot',
    arch:      'System Architecture',
    'ai-monitor': 'AI Monitor',
    'ai-settings': 'AI Settings'
  };
  const bc = document.getElementById('breadcrumb');
  if (bc) bc.textContent = labels[tabId] || tabId;

  // Lazy-init modules
  if (tabId === 'graph'    && !window._graphInit)   { initFraudGraph();  window._graphInit = true; }
  if (tabId === 'geo') {
    if (!window._geoInit) { initGeoMap(); window._geoInit = true; }
    // Fix Leaflet resize bug when tab becomes visible
    setTimeout(() => { if (window.geoMap && typeof window.geoMap.invalidateSize === 'function') window.geoMap.invalidateSize(); }, 300);
  }
  if (tabId === 'currency' && !window._ficnInit)    { initFICNCharts();  window._ficnInit = true; }
  if (tabId === 'fusion'   && !window._fusionInit)  { window._fusionInit = true; }
  if (tabId === 'predict'  && !window._predictInit) { window._predictInit = true; }
  if (tabId === 'cases'    && !window._casesInit)   { window._casesInit = true; }
  if (tabId === 'threat'   && !window._threatInit)  { window._threatInit = true; if(window.initThreatEngine) initThreatEngine(); }
  if (tabId === 'copilot'  && !window._copilotInit) { window._copilotInit = true; if(window.initCopilot) initCopilot(); }
  if (tabId === 'ai-settings' && !window._aiSettingsInit) { window._aiSettingsInit = true; if(window.fetchAIMetrics) window.fetchAIMetrics(); }

  // Citizen Shield — fire greeting on first open
  if (tabId === 'citizen' && !window._citizenInit) {
    window._citizenInit = true;
    setTimeout(() => { if (typeof addBotMessage === 'function') addBotMessage(LANGUAGES[currentLang].greeting); }, 300);
  }
};

// ── Sidebar toggle ──
document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ── Particle Background ──
function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth;
  let H = canvas.height = window.innerHeight;
  const particles = Array.from({ length: 70 }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
    r: Math.random() * 1.5 + 0.5, a: Math.random()
  }));
  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,212,255,${p.a * 0.4})`; ctx.fill();
    });
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 110) {
          ctx.strokeStyle = `rgba(124,58,237,${0.12*(1-dist/110)})`; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y); ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
  window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; });
}

// ── Date/Time ──
function updateDatetime() {
  const el = document.getElementById('datetime-display');
  if (!el) return;
  el.textContent = new Date().toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
}

// ── Live threat counter ──
function animateCounters() {
  setInterval(() => {
    const el1 = document.getElementById('live-threats');
    const el2 = document.getElementById('live-blocked');
    if (el1) el1.textContent = (parseInt(el1.textContent.replace(/,/g,'')) + Math.floor(Math.random()*3-1)).toLocaleString('en-IN');
    if (el2) el2.textContent = (parseInt(el2.textContent.replace(/,/g,'')) + Math.floor(Math.random()*5)).toLocaleString('en-IN');
  }, 3000);
}

// ── Alert Ticker ──
const TICKER_MESSAGES = [
  '⚠ ALERT: Digital arrest ring active — Jamtara cluster, 12 sessions ongoing | Intercept in progress',
  '🔴 FICN seizure — ₹500 fake notes, 847 units, Kolkata Port | RBI Intel Notified',
  '🛡 Fraud ring MO-228 disrupted — 14 accounts frozen across 3 states | Recovery: ₹2.4 Cr',
  '📡 High-volume spoofed calls (+91-011 pattern) — 1,247 targets flagged by DRISHTI AI',
  '✅ Inter-district alert issued to Chennai & Hyderabad CID — Operation Kavach active',
  '🚨 New AI voice clone campaign detected — mimicking ED officers | Speech AI flagged 94%',
  '🔮 Predictive model alert: Mewat district showing +12% crime velocity — Patrol surge recommended',
  '🔗 Fusion Engine: Threat package TI-2024-7841 correlated across 4 sources — 97% confidence',
  '📋 Case CASE-2024-0127 update: Primary suspect arrested — Jamtara, ₹4.2 Cr loss mapped',
];
let tickerIdx = 0;
function rotateTicker() {
  const el = document.getElementById('ticker-text');
  if (el) el.textContent = TICKER_MESSAGES[tickerIdx];
  tickerIdx = (tickerIdx + 1) % TICKER_MESSAGES.length;
}

// ── Toast ──
window.showToast = function(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success:'✓', error:'✕', warning:'⚠', info:'ℹ' };
  toast.innerHTML = `<span>${icons[type]||'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transform='translateX(20px)'; toast.style.transition='0.3s'; setTimeout(() => toast.remove(), 300); }, 4500);
};

// ── Clear Alerts ──
window.clearAlerts = function() {
  const list = document.getElementById('alert-list');
  if (list) list.innerHTML = '';
  showToast('Alert feed cleared', 'info');
};

// ── Button Actions ──
document.addEventListener('DOMContentLoaded', () => {
  const refreshBtn = document.getElementById('refresh-btn');
  const exportBtn  = document.getElementById('export-report-btn');
  if (refreshBtn) refreshBtn.addEventListener('click', () => { showToast('Intel refreshed — all modules updated', 'success'); updateDashboardKPIs(); });
  if (exportBtn)  exportBtn.addEventListener('click',  () => showToast('Command Centre report exported as PDF', 'success'));
});

// ── AgentBus → Live Agent Panel ──
function subscribeAgentUpdates() {
  if (!window.AgentBus) return;
  AgentBus.subscribe('agent:status', data => {
    updateAgentCard(data.agentId, data.status, data.throughput);
  });
  AgentBus.subscribe('agent:alert', data => {
    addLiveAlert(data);
  });
}

function updateAgentCard(agentId, status, throughput) {
  const card = document.getElementById('agent-card-' + agentId);
  if (!card) return;
  card.className = 'agent-card ' + (status === 'running' ? 'running' : status === 'alert' ? 'alert' : 'idle');
  const statusEl = card.querySelector('.ac-status');
  if (statusEl) { statusEl.className = 'ac-status ' + status; statusEl.textContent = status.toUpperCase(); }
  const thEl = card.querySelector('.ac-throughput');
  if (thEl && throughput) thEl.textContent = throughput.toLocaleString('en-IN') + '/s';
}

function addLiveAlert(data) {
  const list = document.getElementById('alert-list');
  if (!list) return;
  const icons = { SCAM_DETECTED:'🚨', FICN_FOUND:'₹', RING_EXPANDED:'◎', HOTSPOT_SHIFT:'⊕', FUSION_COMPLETE:'🔗' };
  const item = document.createElement('div');
  item.className = 'alert-item ' + (data.severity || 'medium');
  item.innerHTML = `<div class="alert-icon">${icons[data.type]||'⚠'}</div><div class="alert-body"><div class="alert-title">${data.type?.replace(/_/g,' ')}</div><div class="alert-detail">${data.msg}</div></div><div class="alert-time">Just now</div>`;
  list.insertBefore(item, list.firstChild);
  if (list.children.length > 10) list.removeChild(list.lastChild);
}

// ── AI Admin Dashboards ──
window.fetchAIMetrics = async function() {
  const token = localStorage.getItem('drishti_token');
  if (!token) return;
  try {
    const res = await fetch(`${API_URL}/ai/metrics`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      const p1 = document.getElementById('monitor-active-provider'); if(p1) p1.textContent = data.activeProvider;
      const p2 = document.getElementById('monitor-active-model'); if(p2) p2.textContent = data.activeModel;
      const p3 = document.getElementById('monitor-total-requests'); if(p3) p3.textContent = data.totalRequests;
      const p4 = document.getElementById('monitor-avg-inference'); if(p4) p4.textContent = data.avgInferenceTime + 'ms';
      const p5 = document.getElementById('monitor-status'); if(p5) p5.textContent = data.status;
      
      const s1 = document.getElementById('monitor-fallback-status');
      if (data.fallbackActive) {
        if(p5) p5.style.color = "var(--accent-orange)";
        if(s1) { s1.textContent = "Yes"; s1.style.color = "var(--accent-orange)"; }
      } else {
        if(p5) p5.style.color = "var(--accent-green)";
        if(s1) { s1.textContent = "No"; s1.style.color = "var(--text-muted)"; }
      }
      
      const select = document.getElementById('settings-provider-select');
      if (select && data.activeProvider) {
        select.value = data.activeProvider;
      }
    }
  } catch(e) { /* log removed */ }
};

window.saveAIProvider = async function() {
  const token = localStorage.getItem('drishti_token');
  const providerName = document.getElementById('settings-provider-select').value;
  try {
    const res = await fetch(`${API_URL}/ai/provider`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerName })
    });
    const data = await res.json();
    if (data.success) {
      const msg = document.getElementById('settings-save-msg');
      msg.style.display = 'block';
      setTimeout(() => msg.style.display='none', 3000);
      showToast('AI Provider updated to ' + providerName, 'success');
      fetchAIMetrics();
    }
  } catch(e) { /* log removed */ }
};

// Start heartbeats & UI once DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Particle Animation Replaced with CSS Mesh
  // initParticles();
  updateDatetime();
  setInterval(updateDatetime, 1000);
  animateCounters();
  initNav();
  checkAuth();
  rotateTicker();
  setInterval(rotateTicker, 6000);
  setTimeout(subscribeAgentUpdates, 500);
});

// ── Theme Management ──
window.toggleTheme = function() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  window.setTheme(newTheme);
};

window.setTheme = function(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('drishti_theme', theme);
  
  const landingBtn = document.getElementById('landing-theme-toggle');
  const topbarBtn = document.getElementById('topbar-theme-toggle');
  const iconText = theme === 'light' ? '☀️ Light' : '🌙 Dark';
  
  if (landingBtn) landingBtn.innerHTML = iconText;
  if (topbarBtn) topbarBtn.innerHTML = iconText;
};

// Initialize theme immediately
(function initTheme() {
  const savedTheme = localStorage.getItem('drishti_theme') || 'dark';
  window.setTheme(savedTheme);
})();
