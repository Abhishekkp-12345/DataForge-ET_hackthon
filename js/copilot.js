/* ============================================================
   copilot.js — Officer AI Copilot Chat Interface
   DRISHTI v6.0 (Release Candidate 1)
   ============================================================ */

window.copilotSessionId = null;

const getAuthHeaders = () => {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('drishti_token')}`
  };
};

window.initCopilot = async function() {
  let sid = localStorage.getItem('drishti_copilot_session');
  if (!sid) {
    sid = 'copilot_' + Date.now();
    localStorage.setItem('drishti_copilot_session', sid);
  }
  window.copilotSessionId = sid;
  
  await loadCopilotHistory();
};

async function loadCopilotHistory() {
  const chatWindow = document.getElementById('copilot-chat-window');
  if (!chatWindow) return;
  
  chatWindow.innerHTML = '<div style="padding:10px;text-align:center;color:#94a3b8;font-size:12px;">Loading history...</div>';
  
  try {
    const res = await fetch(`${window.API_URL}/ai/copilot/history/${window.copilotSessionId}`, {
      headers: getAuthHeaders()
    });
    const data = await res.json();
    
    chatWindow.innerHTML = '';
    
    // Add default greeting
    chatWindow.innerHTML = '<div class="chat-msg msg-agent"><strong>DRISHTI Copilot:</strong><br/>Hello Officer. I am connected to the Agent Bus. I can summarise investigations, search the evidence graph, or draft FIRs. How can I assist you today?</div>';
    
    if (data.success && data.messages && data.messages.length > 0) {
      data.messages.forEach(msg => {
        const div = document.createElement('div');
        div.className = `chat-msg ${msg.role === 'user' ? 'msg-user' : 'msg-agent'}`;
        
        if (msg.role === 'user') {
          div.textContent = msg.content;
        } else {
          div.innerHTML = `<strong>DRISHTI Copilot:</strong><br/>${msg.content}`;
        }
        chatWindow.appendChild(div);
      });
    }
    chatWindow.scrollTop = chatWindow.scrollHeight;
  } catch (err) {
    console.error(err);
    chatWindow.innerHTML = '<div class="chat-msg msg-agent"><strong style="color:var(--accent-red)">Error:</strong><br/>Failed to load chat history.</div>';
  }
}

window.sendCopilotMsg = async function(msgText) {
  const inputEl = document.getElementById('copilot-input');
  const chatWindow = document.getElementById('copilot-chat-window');
  
  if (!inputEl || !chatWindow) return;
  
  const text = msgText || inputEl.value.trim();
  if (!text) return;
  
  // Append user message
  const userMsg = document.createElement('div');
  userMsg.className = 'chat-msg msg-user';
  userMsg.textContent = text;
  chatWindow.appendChild(userMsg);
  
  inputEl.value = '';
  chatWindow.scrollTop = chatWindow.scrollHeight;
  
  // Loader
  const loaderId = 'loader_' + Date.now();
  const loaderMsg = document.createElement('div');
  loaderMsg.id = loaderId;
  loaderMsg.className = 'chat-msg msg-agent';
  loaderMsg.innerHTML = `<strong>DRISHTI Copilot:</strong><br/>
    <div style="display:flex; align-items:center; gap:8px;">
      <span style="display:inline-block; width:12px; height:12px; border:2px solid var(--accent-cyan); border-radius:50%; border-top-color:transparent; animation:spin 1s linear infinite;"></span>
      <span style="color:var(--accent-cyan)">Consulting Intelligence...</span>
    </div>`;
  chatWindow.appendChild(loaderMsg);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  try {
    const res = await fetch(`${window.API_URL}/ai/copilot`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ prompt: text, sessionId: window.copilotSessionId })
    });
    
    const data = await res.json();
    const loader = document.getElementById(loaderId);
    if (loader) loader.remove();

    if (data.success && data.aiResponse) {
      let replyText = data.aiResponse.data.reply || "Analysis complete.";
      
      // Handle Function Calling
      if (data.aiResponse.data.action) {
        const actionType = data.aiResponse.data.action.type;
        replyText += `<br/><br/><span style="color:var(--accent-green)">⚡ Executing Action: ${actionType}</span>`;
        setTimeout(() => {
          if (actionType === 'DOWNLOAD_FIR' && typeof window.downloadFIR === 'function') window.downloadFIR();
          if (actionType === 'EXPORT_REPORT' && typeof window.exportCaseReport === 'function') window.exportCaseReport();
          if (actionType === 'SHOW_GRAPH' && typeof window.showTab === 'function') window.showTab('tab-fraud-graph');
        }, 800);
      }

      const agentMsg = document.createElement('div');
      agentMsg.className = 'chat-msg msg-agent';
      
      const providerColor = data.aiResponse.fallback ? 'var(--accent-amber)' : 'var(--accent-cyan)';
      const providerBadge = `<span style="font-size:10px; padding:2px 6px; border-radius:12px; background:rgba(255,255,255,0.1); color:${providerColor}; margin-left:6px; border:1px solid ${providerColor}">${data.aiResponse.provider}</span>`;

      agentMsg.innerHTML = `<strong>DRISHTI Copilot</strong> ${providerBadge}<br/>
      <div style="margin-top:6px;">${replyText}</div>
      <div style="font-size:10px; color:var(--text-muted); margin-top:8px; border-top:1px solid rgba(255,255,255,0.1); padding-top:4px;">
        Model: ${data.aiResponse.model_name} | Conf: ${(data.aiResponse.confidence * 100).toFixed(0)}% | Time: ${data.aiResponse.inference_time}<br/>
      </div>`;
      chatWindow.appendChild(agentMsg);
    } else {
      throw new Error(data.error || data.message || "Failed to generate AI response.");
    }
  } catch (err) {
    const loader = document.getElementById(loaderId);
    if (loader) loader.remove();
    const errorMsg = document.createElement('div');
    errorMsg.className = 'chat-msg msg-agent';
    errorMsg.innerHTML = `<strong style="color:var(--accent-red)">Error:</strong><br/>${err.message}`;
    chatWindow.appendChild(errorMsg);
  }
  
  chatWindow.scrollTop = chatWindow.scrollHeight;
};

window.clearCopilot = function() {
  localStorage.removeItem('drishti_copilot_session');
  window.initCopilot();
};

// Start listening for enter key if the input exists
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('copilot-input');
  if (input) {
    input.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        window.sendCopilotMsg();
      }
    });
  }
});
