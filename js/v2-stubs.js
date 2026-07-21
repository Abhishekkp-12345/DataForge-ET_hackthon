/* ============================================================
   v2-stubs.js - Global Stub Functions for DRISHTI v2.0
   Handles all HTML onclick references not covered by other modules
   ============================================================ */

// --- Citizen Shield ---
window.escalateToOfficer = function() {
  document.getElementById('shield-chat-window').innerHTML += '<div style="color:var(--accent-cyan); margin-top:10px;">Connecting to Live Officer... (Connected)</div>';
  showToast('Chat session escalated to live duty officer', 'warning');
};

window.submitFIR = function() {
  const type = document.getElementById('fir-type')?.value || 'Digital Fraud';
  const number = document.getElementById('fir-number')?.value || 'Unknown';
  const loss = document.getElementById('fir-loss')?.value || 'Unknown';
  if (!number) { showToast('Please enter the accused number', 'warning'); return; }
  
  if (window.jspdf) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.text("CITIZEN FIR RECEIPT", 20, 20);
    doc.setFontSize(12);
    doc.text(`FIR Ref: NCR-2026-` + Math.floor(Math.random()*90000+10000), 20, 30);
    doc.text(`Accused Number: ` + number, 20, 40);
    doc.text(`Reported Loss: INR ` + loss, 20, 50);
    doc.text(`Date: ` + new Date().toLocaleString(), 20, 60);
    doc.save("FIR_Receipt.pdf");
  }
  
  showToast('FIR submitted to cybercrime.gov.in and receipt downloaded.', 'success');
  const fb = document.getElementById('fir-builder');
  if(fb) fb.classList.add('hidden');
};

window.showFIRBuilder = function() {
  const fb = document.getElementById('fir-builder');
  if (fb) {
    fb.classList.remove('hidden');
    const now = new Date().toISOString().slice(0,16).replace('T',' ');
    const dt = document.getElementById('fir-datetime');
    if (dt) dt.value = now;
  }
};

// --- Currency Scanner ---
window.switchScanMode = function() {
  document.getElementById('upload-area').innerHTML = '<div style="color:var(--accent-cyan); font-weight:bold;">Batch Mode Active - Drop folder here</div>';
  showToast('Batch scanning mode activated - upload multiple notes', 'info');
};

// --- Fraud Graph ---
window.filterGraphTimeline = function(val) {
  const label = val == 30 ? 'All Time' : val == 0 ? 'Today' : `Last ` + val + ` days`;
  document.getElementById('timeline-label-val').textContent = label;
  
  if (typeof renderGraph === 'function' && typeof graphData !== 'undefined') {
    const filteredNodes = graphData.nodes.slice(0, Math.floor(graphData.nodes.length * (val/30 + 0.1)));
    renderGraph({nodes: filteredNodes, links: graphData.links.filter(l => filteredNodes.find(n=>n.id===l.source.id) && filteredNodes.find(n=>n.id===l.target.id))});
  }
  showToast('Graph timeline: ' + label, 'info');
};

window.detectClusters = function() {
  const btn = document.querySelector('button[onclick="detectClusters()"]');
  if(btn) btn.innerHTML = '<span class="loader-spinner" style="display:inline-block;width:12px;height:12px;border:2px solid #fff;border-bottom-color:transparent;border-radius:50%;animation:spin 1s linear infinite;"></span> Analyzing...';
  
  setTimeout(() => {
    if(btn) btn.innerHTML = '🎯 Detect Fraud Clusters';
    document.getElementById('node-panel').innerHTML += '<div style="margin-top:10px; color:var(--accent-orange)">4 Clusters Detected: Jamtara(12), Mewat(8), Delhi(7), Mumbai(5)</div>';
    showToast('Community detection complete', 'success');
  }, 1800);
};

window.freezeAsset = function() {
  const btn = document.querySelector('button[onclick="freezeAsset()"]');
  if(btn) { btn.innerText = "Request Submitted"; btn.style.background = "var(--accent-red)"; btn.style.color = "#fff"; }
  showToast('Asset freeze request submitted - Section 102 CrPC', 'warning');
};

window.applyCentrality = function(metric) {
  const labels = { none:'Reset', degree:'Degree Centrality applied', betweenness:'Betweenness Centrality applied', risk:'Risk Score sizing applied' };
  showToast(labels[metric] || metric, 'info');
};

// --- Currency Scanner additional ---
window.reportFICN = function() {
  const btn = document.querySelector('button[onclick="reportFICN()"]');
  if(btn) { btn.innerText = "Reported to RBI"; btn.style.background = "var(--accent-green)"; btn.style.color = "#000"; }
  showToast('FICN report submitted to RBI Intelligence Unit', 'success');
};

window.flagBranch = function() {
  const btn = document.querySelector('button[onclick="flagBranch()"]');
  if(btn) { btn.innerText = "Branch Flagged"; btn.style.background = "var(--accent-red)"; btn.style.color = "#fff"; }
  showToast('Bank branch flagged for enhanced monitoring - NIA & RBI notified', 'warning');
};

window.addCurrencyToCase = function() {
  const btn = document.querySelector('button[onclick="addCurrencyToCase()"]');
  if(btn) { btn.innerText = "Added to Case"; btn.style.background = "var(--accent-cyan)"; btn.style.color = "#000"; }
  showToast('Currency scan evidence added to active case', 'success');
};

// --- Geo Intel ---
window.updateGeoData = function(range) {
  showToast('Geo data refreshed: ' + range, 'info');
  if(typeof initGeoIntel === 'function') initGeoIntel();
};

// --- Misc Dashboard ---
window.loadNewNetwork = function() {
  const btn = document.querySelector('button[onclick="loadNewNetwork()"]');
  if(btn) btn.innerHTML = '<span class="loader-spinner" style="display:inline-block;width:12px;height:12px;border:2px solid #fff;border-bottom-color:transparent;border-radius:50%;animation:spin 1s linear infinite;"></span> Fetching...';
  
  setTimeout(() => {
    if (window.initFraudGraph) initFraudGraph();
    if(btn) btn.innerHTML = '🔄 Live Refresh';
    showToast('Network updated from NCRB', 'success');
  }, 1500);
};

// Citizen report portal
window.openReport = function(type) {
  const msgs = { '1930':'Dialling 1930 - National Cyber Helpline', cybercrime:'Opening cybercrime.gov.in portal', rbi:'Opening RBI Banking Ombudsman portal', certin:'Opening CERT-In incident portal' };
  showToast(msgs[type] || 'Opening portal...', 'info');
  if (type === 'cybercrime') window.open('https://cybercrime.gov.in', '_blank');
  if (type === 'rbi') window.open('https://cms.rbi.org.in/', '_blank');
};
