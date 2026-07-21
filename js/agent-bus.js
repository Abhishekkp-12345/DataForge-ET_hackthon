/* ============================================================
   agent-bus.js — Multi-Agent Communication Bus
   DRISHTI v2.0
   ============================================================ */

/**
 * AgentBus — lightweight pub/sub for coordinating AI agents.
 * Agents publish events; other agents/UI subscribes to channels.
 */
window.AgentBus = (function () {
  const listeners = {};
  const agentStates = {};
  const messageLog = [];

  const AGENTS = [
    { id: 'scam',     name: 'Scam Detection',    icon: '🛡', model: 'NLP-BERT-v2' },
    { id: 'cv',       name: 'CV Currency',        icon: '👁', model: 'ResNet-152' },
    { id: 'graph',    name: 'Graph Intelligence', icon: '◎', model: 'GNN-v3' },
    { id: 'geo',      name: 'GeoAI Analytics',    icon: '🗺', model: 'LSTM-Spatial' },
    { id: 'fusion',   name: 'Fusion Engine',      icon: '🔗', model: 'Ensemble-XL' },
    { id: 'kavach',   name: 'KAVACH Bot',         icon: '❋', model: 'GPT-4-Mini' },
    { id: 'predict',  name: 'Predictive Agent',   icon: '📈', model: 'LSTM-Temporal' },
    { id: 'copilot',  name: 'Officer Copilot',    icon: '🤖', model: 'DRISHTI-LLM-v3' },
    { id: 'threat',   name: 'Threat Engine',      icon: '🚨', model: 'Hybrid-AI-Rules' },
  ];

  // Initialise agent states
  AGENTS.forEach(a => {
    agentStates[a.id] = { ...a, status: 'idle', throughput: 0, processed: 0, lastPing: Date.now() };
  });

  function subscribe(channel, callback) {
    if (!listeners[channel]) listeners[channel] = [];
    listeners[channel].push(callback);
  }

  function publish(channel, data) {
    const msg = { channel, data, timestamp: Date.now() };
    messageLog.push(msg);
    if (messageLog.length > 500) messageLog.shift();
    (listeners[channel] || []).forEach(cb => {
      try { cb(data); } catch (e) { /* log removed */ }
    });
    // Also publish to wildcard
    (listeners['*'] || []).forEach(cb => {
      try { cb(msg); } catch (e) {}
    });
  }

  function setAgentStatus(agentId, status, throughput) {
    if (agentStates[agentId]) {
      agentStates[agentId].status = status;
      if (throughput !== undefined) agentStates[agentId].throughput = throughput;
      agentStates[agentId].processed++;
      agentStates[agentId].lastPing = Date.now();
      publish('agent:status', { agentId, status, throughput, agent: agentStates[agentId] });
    }
  }

  function getAgent(id)  { return agentStates[id]; }
  function getAllAgents() { return Object.values(agentStates); }
  function getLog()      { return messageLog; }

  // Heartbeat simulation — agents emit status every few seconds
  function startHeartbeats() {
    const agentIds = AGENTS.map(a => a.id);
    setInterval(() => {
      const id = agentIds[Math.floor(Math.random() * agentIds.length)];
      const statuses = ['idle', 'idle', 'running', 'idle'];
      const status = id === 'fusion' ? 'running' : statuses[Math.floor(Math.random() * statuses.length)];
      const throughput = Math.floor(Math.random() * 2000 + 200);
      setAgentStatus(id, status, throughput);
    }, 2500);

    // Occasional alert events
    setInterval(() => {
      if (Math.random() > 0.6) {
        const alertTypes = [
          { type: 'SCAM_DETECTED',   agentId: 'scam',   severity: 'high',   msg: 'New scam pattern detected — CBI impersonation' },
          { type: 'FICN_FOUND',      agentId: 'cv',     severity: 'high',   msg: 'FICN detected — ₹500 series, security thread absent' },
          { type: 'RING_EXPANDED',   agentId: 'graph',  severity: 'medium', msg: 'Fraud ring MO-228 expanded — 2 new nodes linked' },
          { type: 'HOTSPOT_SHIFT',   agentId: 'geo',    severity: 'low',    msg: 'Crime hotspot shift detected — Surat district' },
          { type: 'FUSION_COMPLETE', agentId: 'fusion', severity: 'info',   msg: 'Threat package TI-' + Math.floor(Math.random()*9000+1000) + ' correlated across 4 sources' },
        ];
        const ev = alertTypes[Math.floor(Math.random() * alertTypes.length)];
        publish('agent:alert', ev);
        publish('intel:update', ev);
      }
    }, 7000);
  }

  return { subscribe, publish, setAgentStatus, getAgent, getAllAgents, getLog, startHeartbeats, AGENTS };
})();

// Start heartbeats once DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  AgentBus.startHeartbeats();
});
