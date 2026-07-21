/* ============================================================
   dashboard.js — Command Centre Dashboard — DRISHTI v2.0
   ============================================================ */

const CHART_DEFAULTS = {
  color: { cyan:'#00d4ff', purple:'#7c3aed', amber:'#f59e0b', green:'#10b981', red:'#ef4444', blue:'#3b82f6', orange:'#f97316' }
};

// ── Sparklines ──
function drawSparkline(id, data, color) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
  ctx.clearRect(0, 0, W, H);
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, color + '66'); grad.addColorStop(1, color);
  ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = (i / (data.length-1)) * W, y = H - ((v-min)/range) * (H-4) - 2;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function initSparklines() {
  drawSparkline('spark-scam',   [400,520,480,600,750,820,970,1100,1247], CHART_DEFAULTS.color.red);
  drawSparkline('spark-curr',   [4200,4000,3900,3700,3600,3750,3820,3700,3812], CHART_DEFAULTS.color.green);
  drawSparkline('spark-rings',  [28,30,31,34,36,37,39,41,42], CHART_DEFAULTS.color.amber);
  drawSparkline('spark-cit',    [20000,25000,30000,36000,42000,46000,50000,54000,58209], CHART_DEFAULTS.color.purple);
  drawSparkline('spark-fusion', [800,1020,980,1200,1450,1620,1570,1800,1847], CHART_DEFAULTS.color.cyan);
  drawSparkline('spark-pred',   [82,83,84,85,86,87,88,89,89.3], CHART_DEFAULTS.color.blue);
  drawSparkline('spark-cases',  [90,95,100,105,108,112,118,124,127], CHART_DEFAULTS.color.orange);
  drawSparkline('spark-resp',   [2.8,2.6,2.5,2.4,2.3,2.3,2.2,2.1,2.1], CHART_DEFAULTS.color.green);
}

// ── Multi-Agent Status Panel ──
const AGENT_DEFS = [
  { id:'scam',    name:'Scam Detection',    icon:'🛡', model:'NLP-BERT',  status:'running', tp:'2,847/s' },
  { id:'cv',      name:'CV Currency',        icon:'👁', model:'ResNet-152',status:'idle',    tp:'124/s'   },
  { id:'graph',   name:'Graph Intel',        icon:'◎', model:'GNN-v3',    status:'idle',    tp:'847/s'   },
  { id:'geo',     name:'GeoAI',              icon:'🗺', model:'LSTM-Geo',  status:'idle',    tp:'312/s'   },
  { id:'fusion',  name:'Fusion Engine',      icon:'🔗', model:'Ensemble',  status:'running', tp:'12,847/s'},
  { id:'kavach',  name:'KAVACH Bot',         icon:'❋', model:'GPT-4-Mini',status:'idle',    tp:'1,204/s' },
  { id:'predict', name:'Predictive Agent',   icon:'📈', model:'LSTM-Time', status:'running', tp:'247/s'   },
  { id:'xai',     name:'XAI Engine',         icon:'⚖', model:'SHAP-v2',   status:'idle',    tp:'on-demand'},
];

function initAgentPanel() {
  const grid = document.getElementById('agent-grid');
  if (!grid) return;
  AGENT_DEFS.forEach(a => {
    const card = document.createElement('div');
    card.className = 'agent-card ' + (a.status === 'running' ? 'running' : 'idle');
    card.id = 'agent-card-' + a.id;
    card.innerHTML = `
      <div class="ac-icon">${a.icon}</div>
      <div class="ac-name">${a.name}</div>
      <div class="ac-status ${a.status}">${a.status.toUpperCase()}</div>
      <div class="ac-throughput">${a.tp}</div>
      <div style="font-size:9px;color:var(--text-muted);margin-top:2px">${a.model}</div>
    `;
    grid.appendChild(card);
  });
}

// ── Correlation Matrix Chart ──
function initCorrelationChart() {
  const ctx = document.getElementById('chart-correlation');
  if (!ctx) return;
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['00:00','02:00','04:00','06:00','08:00','10:00','12:00','14:00'],
      datasets: [
        { label:'Tel×Bank', data:[0.82,0.84,0.85,0.89,0.91,0.90,0.87,0.87], borderColor:'#00d4ff', tension:0.4, borderWidth:2, pointRadius:2 },
        { label:'Bank×NCRP',data:[0.78,0.79,0.82,0.86,0.91,0.89,0.88,0.88], borderColor:'#7c3aed', tension:0.4, borderWidth:2, pointRadius:2 },
        { label:'Soc×Geo',  data:[0.60,0.62,0.65,0.68,0.71,0.70,0.69,0.69], borderColor:'#f59e0b', tension:0.4, borderWidth:2, pointRadius:2 },
      ]
    },
    options: {
      responsive:true,
      plugins: { legend:{ labels:{ color:'#94a3b8', font:{size:9}, padding:8, boxWidth:10 } }, tooltip:{ backgroundColor:'#1e2a40', titleColor:'#f0f4ff', bodyColor:'#94a3b8' } },
      scales: {
        x:{ grid:{display:false}, ticks:{ color:'#475569', font:{size:9} } },
        y:{ min:0.5, max:1.0, grid:{ color:'rgba(255,255,255,0.05)' }, ticks:{ color:'#475569', font:{size:9}, callback: v=>v.toFixed(1) } }
      }
    }
  });
}

// ── Trend Chart ──
function initTrendChart() {
  const ctx = document.getElementById('chart-trend');
  if (!ctx) return;
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  new Chart(ctx, {
    type:'line',
    data:{
      labels,
      datasets:[
        { label:'Digital Arrest', data:[3200,3800,4100,5200,6800,8200,9400,10800,12400,14200,15800,17600], borderColor:CHART_DEFAULTS.color.cyan, backgroundColor:'rgba(0,212,255,0.05)', fill:true, tension:0.4, pointRadius:3, borderWidth:2, pointBackgroundColor:CHART_DEFAULTS.color.cyan },
        { label:'Financial Fraud',data:[8400,9200,10100,11400,12800,14200,15600,17200,19000,21200,23400,25800], borderColor:CHART_DEFAULTS.color.purple, backgroundColor:'rgba(124,58,237,0.05)', fill:true, tension:0.4, pointRadius:3, borderWidth:2 },
        { label:'FICN Seizures', data:[210,240,280,310,350,380,340,420,390,450,480,520], borderColor:CHART_DEFAULTS.color.amber, backgroundColor:'rgba(245,158,11,0.05)', fill:true, tension:0.4, pointRadius:3, borderWidth:2 },
        { label:'Predicted',     data:[null,null,null,null,null,null,null,null,null,15200,17100,19400], borderColor:CHART_DEFAULTS.color.green, backgroundColor:'rgba(16,185,129,0.05)', fill:true, tension:0.4, pointRadius:4, borderWidth:2, borderDash:[6,3], pointStyle:'triangle' },
      ]
    },
    options:{
      responsive:true, interaction:{ mode:'index', intersect:false },
      plugins:{ legend:{ display:false }, tooltip:{ backgroundColor:'#1e2a40', borderColor:'rgba(0,212,255,0.2)', borderWidth:1, titleColor:'#f0f4ff', bodyColor:'#94a3b8' } },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' }, ticks:{ color:'#475569', font:{size:11} } }, y:{ grid:{ color:'rgba(255,255,255,0.05)' }, ticks:{ color:'#475569', font:{size:11} } } }
    }
  });
}

// ── Donut Chart ──
function initDonutChart() {
  const ctx = document.getElementById('chart-donut');
  if (!ctx) return;
  new Chart(ctx, {
    type:'doughnut',
    data:{
      labels:['Digital Arrest','UPI Fraud','FICN','Phishing','Investment Scam','Other'],
      datasets:[{ data:[28,24,12,18,11,7], backgroundColor:['rgba(0,212,255,0.8)','rgba(124,58,237,0.8)','rgba(245,158,11,0.8)','rgba(239,68,68,0.8)','rgba(16,185,129,0.8)','rgba(71,85,105,0.8)'], borderWidth:0, hoverOffset:6 }]
    },
    options:{ cutout:'65%', plugins:{ legend:{ position:'bottom', labels:{ color:'#94a3b8', font:{size:11}, padding:12, boxWidth:12 } }, tooltip:{ backgroundColor:'#1e2a40', borderColor:'rgba(0,212,255,0.2)', borderWidth:1, titleColor:'#f0f4ff', bodyColor:'#94a3b8', callbacks:{ label:c=>` ${c.label}: ${c.parsed}%` } } } }
  });
}

// ── States Chart ──
function initStatesChart() {
  const ctx = document.getElementById('chart-states');
  if (!ctx) return;
  new Chart(ctx, {
    type:'bar',
    data:{
      labels:['UP','MH','RJ','GJ','KA','WB','DL','TN','BR','MP'],
      datasets:[{ label:'Complaints (thousands)', data:[142,118,97,84,76,71,68,62,58,54],
        backgroundColor: c => { const colors=['rgba(239,68,68,0.8)','rgba(249,115,22,0.8)','rgba(245,158,11,0.8)']; return c.dataIndex < 3 ? colors[c.dataIndex] : 'rgba(124,58,237,0.6)'; },
        borderRadius:6, borderSkipped:false
      }]
    },
    options:{ indexAxis:'y', responsive:true, plugins:{ legend:{ display:false }, tooltip:{ backgroundColor:'#1e2a40', borderColor:'rgba(0,212,255,0.2)', borderWidth:1, titleColor:'#f0f4ff', bodyColor:'#94a3b8' } }, scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' }, ticks:{ color:'#475569', font:{size:11} } }, y:{ grid:{ display:false }, ticks:{ color:'#94a3b8', font:{size:11} } } } }
  });
}

// ── Live Alert Feed ──
const ALERT_DATA = [
  { level:'high',   icon:'🚨', title:'Digital Arrest Scam — Active', detail:'Victim: +91-98XXX-XXXXX | CBI impersonation | Duration: 47 min | XAI Risk: 96/100', time:'Just now' },
  { level:'high',   icon:'💸', title:'Mass UPI Fraud Attempt', detail:'312 transactions flagged — ₹2.4 Cr at risk | Fusion engine correlated 3 sources', time:'2 min ago' },
  { level:'medium', icon:'₹',  title:'FICN Detected — Bengaluru Branch', detail:'3× ₹500 fake notes | Security thread absent | CV confidence: 99.2%', time:'7 min ago' },
  { level:'high',   icon:'📡', title:'Number Spoofing Campaign', detail:'+91-011 prefix — 847 spoofed calls/h | Predictive model: 89% continuation probability', time:'12 min ago' },
  { level:'medium', icon:'🔍', title:'Fraud Ring Activity — MO-228', detail:'New mule account linked | Graph node added | Case CASE-2024-0127 updated', time:'18 min ago' },
  { level:'high',   icon:'🔗', title:'Fusion Alert — TI-2024-7841', detail:'Threat package: Digital Arrest + UPI Fraud correlated | Confidence: 97%', time:'21 min ago' },
  { level:'low',    icon:'⚠',  title:'Suspicious Portal Detected', detail:'Fake MHA portal: mha-govt-india[.]online | Phishing active | Takedown requested', time:'25 min ago' },
  { level:'medium', icon:'📱', title:'AI Voice Clone Detected', detail:'Speech AI: 94% match to ED officer voice model | Telecom intercept requested', time:'31 min ago' },
];

function initAlertFeed() {
  const list = document.getElementById('alert-list');
  if (!list) return;
  ALERT_DATA.forEach((a, i) => {
    setTimeout(() => {
      const item = document.createElement('div');
      item.className = `alert-item ${a.level}`;
      item.innerHTML = `<div class="alert-icon">${a.icon}</div><div class="alert-body"><div class="alert-title">${a.title}</div><div class="alert-detail">${a.detail}</div></div><div class="alert-time">${a.time}</div>`;
      list.insertBefore(item, list.firstChild);
      if (list.children.length > 10) list.removeChild(list.lastChild);
    }, i * 350);
  });
  setInterval(() => {
    const live = [
      { level:'high',   icon:'🚨', title:'New Scam Call Detected',   detail:`+91-7${Math.floor(Math.random()*9)}XXX | Risk: ${Math.floor(Math.random()*20+80)}/100 | XAI: authority+payment signals` },
      { level:'medium', icon:'💳', title:'Suspicious UPI Transaction',detail:`₹${(Math.random()*5+0.5).toFixed(1)} Lakh flagged | Mule account pattern match` },
      { level:'high',   icon:'🔗', title:'Fusion Package Generated',  detail:`TI-${Math.floor(Math.random()*9000+1000)} — ${Math.floor(Math.random()*3+2)} source correlation` },
    ];
    const a = live[Math.floor(Math.random() * live.length)];
    const item = document.createElement('div');
    item.className = `alert-item ${a.level}`;
    item.innerHTML = `<div class="alert-icon">${a.icon}</div><div class="alert-body"><div class="alert-title">${a.title}</div><div class="alert-detail">${a.detail}</div></div><div class="alert-time">Just now</div>`;
    list.insertBefore(item, list.firstChild);
    if (list.children.length > 10) list.removeChild(list.lastChild);
  }, 8000);
}

// ── Sessions Table ──
const ACTIVE_SESSIONS = [
  { id:'SES-2024-8847', num:'+91-98204-XXXXX', claim:'CBI Officer',   dur:'1h 12m', risk:96, riskLbl:'CRITICAL', voice:'AI Detected', status:'active'  },
  { id:'SES-2024-8848', num:'+91-98765-XXXXX', claim:'ED Official',   dur:'38m',    risk:82, riskLbl:'HIGH',     voice:'Possible',   status:'active'  },
  { id:'SES-2024-8849', num:'+91-78965-XXXXX', claim:'TRAI Officer',  dur:'14m',    risk:74, riskLbl:'HIGH',     voice:'Unknown',    status:'flagged' },
];

function initSessionsTable() {
  const tbody = document.getElementById('sessions-tbody');
  if (!tbody) return;
  ACTIVE_SESSIONS.forEach(s => {
    const tr = document.createElement('tr');
    const rc = s.risk >= 90 ? 'risk-critical' : s.risk >= 75 ? 'risk-high' : 'risk-medium';
    const sc = s.status === 'active' ? 'status-active' : s.status === 'flagged' ? 'status-flagged' : 'status-resolved';
    const vc = s.voice === 'AI Detected' ? 'var(--accent-red)' : s.voice === 'Possible' ? 'var(--accent-amber)' : 'var(--text-muted)';
    tr.innerHTML = `
      <td><code style="color:var(--accent-cyan);font-size:11px">${s.id}</code></td>
      <td>${s.num}</td><td>${s.claim}</td><td>${s.dur}</td>
      <td><span class="risk-badge ${rc}">${s.riskLbl} (${s.risk})</span></td>
      <td style="color:${vc};font-size:11px;font-weight:600">${s.voice}</td>
      <td><span class="status-tag ${sc}">${s.status.toUpperCase()}</span></td>
      <td style="display:flex;gap:6px">
        <button class="btn btn-danger btn-sm" onclick="interceptSession('${s.id}')">Intercept</button>
        <button class="btn btn-ghost btn-sm" onclick="openCaseFromSession('${s.id}')">📁</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.interceptSession = function(id) { 
  const el = Array.from(document.querySelectorAll('.log-item')).find(x=>x.innerText.includes(id));
  if(el) { el.style.borderLeft = '3px solid var(--accent-red)'; }
  showToast(`Session ${id} - Intercept signal sent to telecom provider`, 'warning'); 
};
window.openCaseFromSession = function(id) { 
  window.openCase(); 
  showToast(`Case opened for session ${id}`, 'success'); 
};

// ── KPI Update ──
window.updateDashboardKPIs = async function() {
  try {
    const token = localStorage.getItem('drishti_token');
    
    
    if (token) {
      const res = await fetch(`${API_URL}/metrics/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      if (data.success) {
        const d = data.data;
        const mappings = [
          ['kpi-scam-val', d.scamDetected],
          ['kpi-curr-val', d.currencyScanned],
          ['kpi-ring-val', d.ringsBusted],
          ['kpi-cit-val', d.citizensActive],
          ['kpi-fusion-val', d.fusionIntel],
          ['kpi-pred-val', d.predictiveScore],
          ['kpi-case-val', d.activeCases],
          ['kpi-resp-val', d.responseTime]
        ];
        
        mappings.forEach(([id, val]) => {
          const el = document.getElementById(id);
          if (el) el.textContent = val.toLocaleString('en-IN');
        });
        initSparklines();
        return;
      }
    }
  } catch (err) {
    console.warn('Dashboard fetch failed, falling back to cached view');
  }
};

// ── FICN Charts ──
window.initFICNCharts = function() {
  const ctx1 = document.getElementById('chart-ficn-denom');
  const ctx2 = document.getElementById('chart-ficn-trend');
  if (ctx1) new Chart(ctx1, { type:'bar', data:{ labels:['₹2000','₹500','₹200','₹100','₹50'], datasets:[{ label:'FICN Pieces', data:[18420,47832,8920,3210,890], backgroundColor:['rgba(239,68,68,0.8)','rgba(249,115,22,0.8)','rgba(245,158,11,0.8)','rgba(16,185,129,0.6)','rgba(124,58,237,0.6)'], borderRadius:6 }] }, options:{ responsive:true, plugins:{ legend:{display:false}, title:{ display:true, text:'FICN by Denomination', color:'#94a3b8', font:{size:12} }, tooltip:{ backgroundColor:'#1e2a40', titleColor:'#f0f4ff', bodyColor:'#94a3b8' } }, scales:{ x:{ grid:{display:false}, ticks:{color:'#475569'} }, y:{ grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:'#475569'} } } } });
  if (ctx2) new Chart(ctx2, { type:'line', data:{ labels:['2019-20','2020-21','2021-22','2022-23','2023-24','2024-25'], datasets:[{ label:'FICN Seizures', data:[54000,48000,57000,65000,71000,79300], borderColor:CHART_DEFAULTS.color.amber, backgroundColor:'rgba(245,158,11,0.08)', fill:true, tension:0.4, borderWidth:2, pointRadius:4, pointBackgroundColor:CHART_DEFAULTS.color.amber }] }, options:{ responsive:true, plugins:{ legend:{display:false}, title:{ display:true, text:'FICN Trend (RBI Data)', color:'#94a3b8', font:{size:12} }, tooltip:{ backgroundColor:'#1e2a40', titleColor:'#f0f4ff', bodyColor:'#94a3b8' } }, scales:{ x:{ grid:{display:false}, ticks:{color:'#475569', font:{size:10}} }, y:{ grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:'#475569'} } } } });
};

// ── DOMContentLoaded ──
document.addEventListener('DOMContentLoaded', () => {
  initSparklines();
  initTrendChart();
  initDonutChart();
  initStatesChart();
  initAlertFeed();
  initSessionsTable();
  initAgentPanel();
  initCorrelationChart();
});
