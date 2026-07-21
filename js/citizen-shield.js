/* ============================================================
   citizen-shield.js — KAVACH Citizen Fraud Shield v3.0
   Full AI-powered Fraud Reporting & Assistance Portal
   ============================================================ */

/* ─── Language Support ─── */
const LANGUAGES = {
  en: { greeting: "Namaste! I'm KAVACH, your personal fraud safety assistant. How can I help you stay safe today? You can describe what happened, upload a suspicious screenshot, or record a scam call.", typing: "KAVACH is analysing...", placeholder: "Describe what happened or ask anything..." },
  hi: { greeting: "नमस्ते! मैं कवच हूँ, आपका व्यक्तिगत धोखाधड़ी सुरक्षा सहायक। आज मैं आपकी कैसे मदद कर सकता हूँ?", typing: "कवच विश्लेषण कर रहा है...", placeholder: "क्या हुआ बताएं..." },
  ta: { greeting: "வணக்கம்! நான் கவசம். இன்று உங்களுக்கு எப்படி உதவலாம்?", typing: "கவசம் பகுப்பாய்வு செய்கிறது...", placeholder: "என்ன நடந்தது என்று விவரிக்கவும்..." },
  te: { greeting: "నమస్కారం! నేను కవచ్. ఈ రోజు మీకు ఎలా సహాయం చేయగలను?", typing: "కవచ్ విశ్లేషిస్తోంది...", placeholder: "ఏం జరిగిందో వివరించండి..." },
  bn: { greeting: "নমস্কার! আমি কবচ। আজ আপনাকে কীভাবে সাহায্য করতে পারি?", typing: "কবচ বিশ্লেষণ করছে...", placeholder: "কী হয়েছে তা বর্ণনা করুন..." }
};

/* ─── State ─── */
let currentLang = 'en';
let messageCount = 0;
let currentAttachment = null;   // { file, fileUrl, mimeType }
let lastAnalysisData = null;    // Stores last AI analysis for PDF generation
let lastComplaintData = null;   // Stores submitted complaint data
let mediaRecorder = null;
let isRecording = false;
let kavachSessionId = 'kvs_' + Date.now();

/* ─── Init ─── */
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => addBotMessage(LANGUAGES[currentLang].greeting), 500);
  loadMyComplaints();
});

/* ─── Language ─── */
window.changeLanguage = function(lang) {
  currentLang = lang;
  showToast('Language changed — KAVACH now responding in ' + lang.toUpperCase(), 'info');
};

/* ─── Quick Action Cards ─── */
window.triggerQuickAction = function(action) {
  const prompts = {
    suspicious_call:  'I received a suspicious phone call. The caller claimed to be a government officer and threatened me.',
    sms_analysis:     'I received a suspicious SMS message. Let me paste it for you to analyze.',
    qr_code:          'I found a suspicious QR code. Please help me analyze it.',
    currency:         '',
    website_link:     'I received a suspicious link. Can you check if it is safe?',
    upload_evidence:  '',
    digital_arrest:   'I am being threatened with digital arrest over a video call. The caller says I will be arrested if I hang up.',
    emergency:        'EMERGENCY: I am currently being scammed right now. Please help immediately.'
  };

  if (action === 'currency') {
    document.getElementById('kavach-file-input').accept = 'image/*';
    document.getElementById('kavach-file-input').click();
    return;
  }
  if (action === 'upload_evidence') {
    document.getElementById('kavach-file-input').accept = 'image/*,audio/*,video/*,.pdf';
    document.getElementById('kavach-file-input').click();
    return;
  }
  if (action === 'emergency') {
    window.open('tel:1930');
    addBotMessage('🆘 **EMERGENCY PROTOCOL ACTIVATED**\n\nCalling **1930** (National Cyber Helpline) now.\n\nWhile on the call:\n1. Stay calm\n2. Do NOT follow scammer instructions\n3. Do NOT transfer money\n4. Stay near family or a trusted person\n\nWould you also like to file a complaint with the police?', 'high');
    return;
  }

  const text = prompts[action];
  if (text) {
    document.getElementById('citizen-chat-input').value = text;
    sendCitizenMessage();
  }
};

/* ─── Mic / Recording ─── */
window.handleMicClick = function() {
  if (isRecording) {
    stopRecording();
  } else {
    // First try microphone, fallback to file upload
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startRecording();
    } else {
      document.getElementById('kavach-audio-input').click();
    }
  }
};

function startRecording() {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      isRecording = true;
      const btn = document.getElementById('mic-btn');
      btn.innerHTML = '🔴';
      btn.style.animation = 'pulse 1s infinite';
      btn.title = 'Recording... Click to stop';

      const chunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = e => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], 'recording_' + Date.now() + '.webm', { type: 'audio/webm' });
        processAudioFile(file);
        stream.getTracks().forEach(t => t.stop());
      };
      mediaRecorder.start();
      showToast('Recording started — click 🔴 again to stop', 'info');
    })
    .catch(() => {
      document.getElementById('kavach-audio-input').click();
    });
}

function stopRecording() {
  if (mediaRecorder) {
    mediaRecorder.stop();
    isRecording = false;
    const btn = document.getElementById('mic-btn');
    btn.innerHTML = '🎤';
    btn.style.animation = '';
    btn.title = 'Record or upload audio for transcription';
    showToast('Recording stopped — uploading for analysis', 'info');
  }
}

window.handleAudioAttach = function(input) {
  if (input.files && input.files[0]) {
    processAudioFile(input.files[0]);
  }
};

function processAudioFile(file) {
  previewFile(file);
  addBotMessage('🎤 Audio received. Uploading for AI transcription and scam analysis...', 'low');
  uploadAndAnalyze(file, 'audio');
}

/* ─── File Attachment ─── */
window.handleFileAttach = function(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  previewFile(file);
};

function previewFile(file) {
  currentAttachment = { file };
  const preview = document.getElementById('kavach-file-preview');
  const icon = getFileIcon(file.type);
  document.getElementById('kfp-icon').textContent = icon;
  document.getElementById('kfp-name').textContent = file.name;
  document.getElementById('kfp-size').textContent = ' · ' + formatFileSize(file.size);

  const contentEl = document.getElementById('kfp-preview-content');
  contentEl.innerHTML = '';

  if (file.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.style.cssText = 'max-width:100%;max-height:180px;border-radius:8px;margin-top:8px;object-fit:contain';
    contentEl.appendChild(img);
  } else if (file.type.startsWith('audio/')) {
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.style.cssText = 'width:100%;margin-top:8px';
    audio.src = URL.createObjectURL(file);
    contentEl.appendChild(audio);
  } else if (file.type.startsWith('video/')) {
    const video = document.createElement('video');
    video.controls = true;
    video.style.cssText = 'max-width:100%;max-height:160px;margin-top:8px;border-radius:8px';
    video.src = URL.createObjectURL(file);
    contentEl.appendChild(video);
  }

  // Add analyze button
  const analyzeBtn = document.createElement('button');
  analyzeBtn.className = 'btn btn-primary';
  analyzeBtn.style.marginTop = '10px';
  analyzeBtn.textContent = '🔍 Analyze with AI';
  analyzeBtn.onclick = () => uploadAndAnalyze(file, file.type.split('/')[0]);
  contentEl.appendChild(analyzeBtn);

  preview.classList.remove('hidden');
}

window.clearAttachment = function() {
  currentAttachment = null;
  document.getElementById('kavach-file-preview').classList.add('hidden');
  document.getElementById('kfp-preview-content').innerHTML = '';
};

/* ─── Upload & AI Analysis ─── */
async function uploadAndAnalyze(file, mediaType) {
  const token = localStorage.getItem('drishti_token');
  if (!token) {
    addBotMessage('⚠️ Please login to DRISHTI to upload files for AI analysis.', 'medium');
    return;
  }

  // Show Analysis Panel with progress
  const panel = document.getElementById('kavach-analysis-panel');
  if (panel) panel.classList.remove('hidden');
  if (document.getElementById('kap-empty-state')) document.getElementById('kap-empty-state').classList.add('hidden');
  if (document.getElementById('kap-results')) document.getElementById('kap-results').classList.remove('hidden');
  if (document.getElementById('kap-risk-badge')) document.getElementById('kap-risk-badge').classList.add('hidden');
  
  setProgress('upload');

  try {
    // Step 1: Upload file
    const formData = new FormData();
    formData.append('file', file);
    const uploadRes = await fetch(`${window.API_URL}/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const uploadData = await uploadRes.json();

    if (!uploadData.success) throw new Error('Upload failed: ' + uploadData.error);
    setProgress('analyze');

    // Step 2: Run AI analysis
    const analysisType = mediaType === 'audio' ? 'audio_transcript' : (mediaType === 'image' ? 'image_evidence' : 'document');
    const aiRes = await fetch(`${window.API_URL}/ai/citizen-shield`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        content: `File uploaded for analysis. FileName: ${file.name}, Type: ${file.type}, URL: ${uploadData.fileUrl}`,
        type: analysisType,
        fileUrl: uploadData.fileUrl,
        fileName: file.name
      })
    });
    const aiData = await aiRes.json();

    setProgress('report');
    await new Promise(r => setTimeout(r, 600));

    if (aiData.success && aiData.aiResponse) {
      const ai = aiData.aiResponse;
      lastAnalysisData = { ai, file: uploadData, timestamp: new Date().toISOString() };

      // Populate analysis panel
      const isSafe = ai.data.is_safe !== false;
      const risk = isSafe ? 'LOW' : 'HIGH';
      const riskColor = isSafe ? 'var(--accent-green)' : 'var(--accent-red)';
      
      const badge = document.getElementById('kap-risk-badge');
      if (badge) {
        badge.textContent = risk + ' RISK';
        badge.style.background = riskColor;
        badge.classList.remove('hidden');
      }

      if (document.getElementById('kap-type')) document.getElementById('kap-type').textContent = ai.data.warning ? detectScamType(ai.data.warning) : 'Unknown';
      if (document.getElementById('kap-risk')) document.getElementById('kap-risk').textContent = risk;
      if (document.getElementById('kap-reasoning')) document.getElementById('kap-reasoning').textContent = ai.reasoning || 'AI analysis complete.';
      if (document.getElementById('kap-action')) {
        document.getElementById('kap-action').textContent = isSafe
          ? 'No immediate threat detected. Continue with caution and monitor for unusual activity.'
          : 'HIGH RISK DETECTED. Do NOT proceed. Call 1930 immediately and file a complaint.';
      }

      setProgress('done');

      // Also add to chat
      addBotMessage(`📎 **File Analysis Complete**\n\nFile: ${file.name}\nRisk Level: ${risk}\n\n${ai.data.warning || 'Analysis complete.'}`, isSafe ? 'low' : 'high');

      if (!isSafe) {
        showFIRBuilderWithData(ai.data.warning || '', file.name);
      }
    } else {
      throw new Error('AI analysis failed');
    }
  } catch (err) {
    console.error('Upload/Analysis error:', err);
    if (document.getElementById('kap-empty-state')) {
      document.getElementById('kap-empty-state').innerHTML = '⚠️ Analysis failed. Please try again.';
      document.getElementById('kap-empty-state').classList.remove('hidden');
    }
    if (document.getElementById('kap-results')) document.getElementById('kap-results').classList.add('hidden');
    
    addBotMessage('Sorry, the file analysis service encountered an error. Please try again or describe the issue in text.', 'low');
  }
}

function setProgress(step) {
  const steps = { upload: 'kprog-upload', analyze: 'kprog-analyze', report: 'kprog-report', done: 'kprog-done' };
  const order = ['upload', 'analyze', 'report', 'done'];
  const idx = order.indexOf(step);
  order.forEach((s, i) => {
    const el = document.getElementById(steps[s]);
    if (!el) return;
    el.classList.toggle('active', i <= idx);
    el.classList.toggle('completed', i < idx);
  });
}

/* ─── Chat ─── */
window.clearChat = function() {
  document.getElementById('chat-messages').innerHTML = '';
  messageCount = 0;
  window.chatHistory = []; // Reset global history state
  kavachSessionId = 'kvs_' + Date.now();
  
  if (document.getElementById('kap-empty-state')) {
    document.getElementById('kap-empty-state').innerHTML = 'No analysis in progress.<br>Upload evidence or ask a question to begin.';
    document.getElementById('kap-empty-state').classList.remove('hidden');
  }
  if (document.getElementById('kap-results')) document.getElementById('kap-results').classList.add('hidden');
  
  const steps = ['upload', 'analyze', 'report', 'done'];
  steps.forEach(s => {
    const el = document.getElementById('kprog-' + s);
    if (el) { el.classList.remove('active'); el.classList.remove('completed'); }
  });
  
  setTimeout(() => addBotMessage(LANGUAGES[currentLang].greeting), 300);
};

window.handleChatKey = function(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendCitizenMessage(); }
};

window.quickPrompt = function(text) {
  document.getElementById('citizen-chat-input').value = text;
  sendCitizenMessage();
};

let isAiTyping = false;

window.sendCitizenMessage = async function() {
  if (isAiTyping) return; // Prevent multiple rapid messages
  const input = document.getElementById('citizen-chat-input');
  const btn = document.querySelector('.chat-input-area button');
  const text = input.value.trim();
  if (!text) return;

  isAiTyping = true;
  if (input) { input.disabled = true; input.placeholder = LANGUAGES[currentLang].typing; }
  if (btn) btn.disabled = true;

  addUserMessage(text);
  input.value = '';
  messageCount++;

  if (!window.chatHistory) window.chatHistory = [];
  window.chatHistory.push({ role: 'user', content: text });

  const typingId = 'typing-' + Date.now();
  addTypingIndicator(typingId);

  try {
    const token = localStorage.getItem('drishti_token');
    const res = await fetch(`${window.API_URL}/ai/citizen-shield`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { 'Authorization': `Bearer ${token}` }) },
      body: JSON.stringify({ content: text, type: 'text', sessionId: kavachSessionId, history: window.chatHistory })
    });

    const data = await res.json();
    removeTypingIndicator(typingId);

    if (data.success && data.aiResponse) {
      const ai = data.aiResponse;
      // Use the new single-pass JSON structure
      const isSafe = ai.data.analysis?.is_safe !== false;
      const riskLevel = isSafe ? 'low' : 'high';
      const replyText = ai.data.conversation?.reply || 'Analysis complete.';
      const intent = ai.data.intent || 'General Conversation';

      window.chatHistory.push({ role: 'assistant', content: replyText });

      // Update Analysis Panel (Live Evolving State)
      if (ai.data.analysis) {
        // Pass intent so the panel can display it or act on it
        updateAnalysisPanel(ai.data, ai.data.analysis);
      }

      // Update session risk bar
      updateSessionRisk(!isSafe ? 85 : 15);

      const providerStr = ai.provider || 'KAVACH AI';
      const isFallback = providerStr.toLowerCase().includes('offline');
      const badgeColor = isFallback ? 'var(--warning-orange)' : 'var(--accent-cyan)';
      const metaHtml = `
      <div style="font-size:10px; color:var(--text-muted); border-top:1px solid rgba(255,255,255,0.1); padding-top:6px; margin-top:12px; display:flex; align-items:center; gap:8px; opacity:0; transition:opacity 0.5s" id="meta-${typingId}">
        <span style="color:${badgeColor}; font-weight:600; display:flex; align-items:center; gap:4px">
          ${isFallback ? '⚡' : '✨'} Powered by ${providerStr}
        </span>
        <span>·</span>
        <span>Model: ${ai.model_name || 'AI'}</span>
        <span>·</span>
        <span>Confidence: ${((ai.data.analysis?.confidence || ai.confidence || 0.9)*100).toFixed(0)}%</span>
        <span>·</span>
        <span style="color:var(--accent-cyan)">[${intent}]</span>
      </div>
      `;

      // Render markdown string container
      const containerId = 'msg-' + Date.now();
      const bubbleHtml = `
      <div class="chat-msg bot">
        <div class="chat-msg-avatar">🛡</div>
        <div style="flex:1">
          <div class="chat-bubble ai kavach-markdown" id="${containerId}"></div>
          ${metaHtml}
        </div>
      </div>`;
      
      const chatContainer = document.getElementById('chat-messages');
      chatContainer.insertAdjacentHTML('beforeend', bubbleHtml);
      chatContainer.scrollTop = chatContainer.scrollHeight;

      // Show FIR builder only if high risk AND it's a Fraud Report
      if (!isSafe && intent.includes('Fraud Report')) {
        showFIRBuilderWithData(replyText, '');
      }

      // Render Dynamic UI Components
      if (ai.data.analysis?.follow_up_questions) {
        renderSuggestedQuestions(ai.data.analysis.follow_up_questions);
      }
      if (ai.data.analysis) {
        // We pass analysis as managerState here for the cards
        renderActionCards(ai.data.analysis);
      }

      // Simulated Streaming
      await simulateStreamingText(replyText, containerId, metaHtml, typingId);

    } else {
      removeTypingIndicator(typingId);
      addBotMessage("KAVACH is temporarily offline. Please call **1930** for immediate assistance.", 'low');
    }
  } catch (err) {
    removeTypingIndicator(typingId);
    console.error(err);
    addBotMessage("Network error. Please check your connection and try again, or call **1930** directly.", 'low');
  } finally {
    isAiTyping = false;
    const input = document.getElementById('citizen-chat-input');
    const btn = document.querySelector('.chat-input-area button');
    if (input) { input.disabled = false; input.placeholder = LANGUAGES[currentLang].placeholder; input.focus(); }
    if (btn) btn.disabled = false;
  }
};

// Helper: Simulated Streaming for ChatGPT aesthetics
async function simulateStreamingText(fullText, containerId, metaHtml, typingId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  // We process the full text in small chunks (words or 2-3 characters) to fake network stream
  const chunks = fullText.split(/(?<=\s|-|,|\.|!|\?)/); // Split keeping delimiters
  let currentText = "";
  
  for (const chunk of chunks) {
    currentText += chunk;
    container.innerHTML = window.marked ? window.marked.parse(currentText) : markdownToHtml(currentText);
    const chatBox = document.getElementById('chat-messages');
    chatBox.scrollTop = chatBox.scrollHeight;
    
    // Random typing delay
    await new Promise(r => setTimeout(r, 15 + Math.random() * 40));
  }
  
  // Fade in metadata
  const metaEl = document.getElementById(`meta-${typingId}`);
  if (metaEl) metaEl.style.opacity = '1';
}

function updateAnalysisPanel(aiData, managerState) {
  const panel = document.getElementById('kavach-analysis-panel');
  if (!panel) return;
  
  // If the intent is just a greeting or general, maybe we don't even need to show the results block.
  // But we can show it with "No Threat" to be transparent.
  panel.classList.remove('hidden');
  const emptyState = document.getElementById('kap-empty-state');
  if (emptyState) emptyState.classList.add('hidden');
  
  const results = document.getElementById('kap-results');
  if (results) results.classList.remove('hidden');

  // Badge
  const badge = document.getElementById('kap-risk-badge');
  if (badge) {
    const isSafe = managerState.is_safe !== false;
    badge.textContent = (managerState.risk_level || 'UNKNOWN').toUpperCase() + ' RISK';
    badge.style.background = isSafe ? 'var(--accent-green)' : 'var(--accent-red)';
    badge.classList.remove('hidden');
  }

  // Update specific fields
  const typeEl = document.getElementById('kap-type');
  if (typeEl) typeEl.textContent = managerState.threat_type || 'None';
  
  const riskEl = document.getElementById('kap-risk');
  if (riskEl) riskEl.textContent = managerState.risk_level || 'Low';

  // Format entities nicely
  let entitiesText = "No major entities detected yet.";
  if (managerState.entities && Object.keys(managerState.entities).length > 0) {
    const entArr = [];
    for (const [key, val] of Object.entries(managerState.entities)) {
      if (val && val.length > 0) {
        entArr.push(`<b>${key}:</b> ${val.join(', ')}`);
      }
    }
    if (entArr.length > 0) entitiesText = entArr.join('<br>');
  }

  const reasonEl = document.getElementById('kap-reasoning');
  if (reasonEl) reasonEl.innerHTML = `<strong>Extracted Entities:</strong><br>${entitiesText}<br><br><strong>Evolving Case Summary:</strong><br>${managerState.summary || 'Initial contact.'}`;

  const actionEl = document.getElementById('kap-action');
  if (actionEl) {
     if (managerState.recommended_actions && managerState.recommended_actions.length > 0) {
        actionEl.textContent = managerState.recommended_actions[0];
     } else {
        actionEl.textContent = "Pending more information.";
     }
  }

  // Update Timeline
  const timelineDetails = document.getElementById('kap-timeline-details');
  const timelineDiv = document.getElementById('kap-timeline');
  if (timelineDetails && timelineDiv && managerState.timeline && managerState.timeline.length > 0) {
     timelineDetails.classList.remove('hidden');
     timelineDiv.innerHTML = managerState.timeline.map(t => {
         const d = new Date(t.time);
         const timeStr = `${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
         return `<div style="display:flex; gap:10px;"><span style="color:var(--accent-cyan); min-width:40px;">${timeStr}</span> <span>${t.event}</span></div>`;
     }).join('');
  }
}

// Render Suggested Questions
function renderSuggestedQuestions(questions) {
  const container = document.getElementById('kap-suggestions');
  if (!container) return;
  if (!questions || questions.length === 0) {
    container.classList.add('hidden');
    return;
  }
  
  container.classList.remove('hidden');
  container.innerHTML = questions.map(q => 
    `<button class="btn btn-outline" style="border-radius:20px; font-size:11px; padding:4px 12px; border-color:var(--accent-cyan); color:var(--accent-cyan);" onclick="document.getElementById('chat-input').value='${q.replace(/'/g, "\\'")}'; document.querySelector('#kavach-chat form').dispatchEvent(new Event('submit'));">${q}</button>`
  ).join('');
}

// Render Smart Action Cards based on deterministic rules
function renderActionCards(managerState) {
  const container = document.getElementById('kap-action-cards');
  if (!container) return;

  const isHighRisk = managerState.risk_level === 'High' || managerState.risk_level === 'Critical';
  let cards = [];
  
  if (isHighRisk) {
    cards.push(`<button class="btn btn-primary" onclick="alert('Dialing 1930...')" style="background:var(--accent-red); border:none; padding:8px; font-size:12px; border-radius:6px; display:flex; justify-content:center; align-items:center; gap:5px;"><span style="font-size:14px;">☎️</span> Call 1930</button>`);
    cards.push(`<button class="btn btn-primary" onclick="alert('Opening bank contact directory...')" style="background:var(--card-bg); border:1px solid var(--accent-cyan); color:var(--accent-cyan); padding:8px; font-size:12px; border-radius:6px; display:flex; justify-content:center; align-items:center; gap:5px;"><span style="font-size:14px;">🏦</span> Contact Bank</button>`);
    cards.push(`<button class="btn btn-primary" onclick="document.getElementById('chat-input').value='Can you draft my complaint?'; document.querySelector('#kavach-chat form').dispatchEvent(new Event('submit'));" style="background:var(--card-bg); border:1px solid var(--text-muted); color:var(--text-main); padding:8px; font-size:12px; border-radius:6px; display:flex; justify-content:center; align-items:center; gap:5px;"><span style="font-size:14px;">📄</span> Draft Complaint</button>`);
  }

  if (cards.length > 0) {
    container.classList.remove('hidden');
    container.innerHTML = cards.join('');
  } else {
    container.classList.add('hidden');
  }
}

function showFIRBuilderWithData(description, filename) {
  const fb = document.getElementById('fir-builder');
  if (!fb || !fb.classList.contains('hidden')) return;
  fb.classList.remove('hidden');
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const dtEl = document.getElementById('fir-datetime');
  if (dtEl) dtEl.value = now;
  const typeEl = document.getElementById('fir-type');
  if (typeEl && description) typeEl.value = detectScamType(description);
}

/* ─── Escalation ─── */
window.escalateComplaintToOfficer = function() {
  const form = document.getElementById('kavach-escalate-form');
  form.classList.remove('hidden');
  // Pre-fill date
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('comp-date').value = today;
  // Scroll to form
  form.scrollIntoView({ behavior: 'smooth' });
};

window.submitOfficialComplaint = async function() {
  const category = document.getElementById('comp-category').value;
  const dateStr = document.getElementById('comp-date').value;
  const loss = parseFloat(document.getElementById('comp-loss').value) || 0;
  const phone = document.getElementById('comp-suspect-phone').value;
  const upi = document.getElementById('comp-suspect-upi').value;
  const description = document.getElementById('comp-description').value.trim();

  if (!description) { showToast('Please describe the incident', 'warning'); return; }
  if (!dateStr) { showToast('Please enter the date of the incident', 'warning'); return; }

  const token = localStorage.getItem('drishti_token');
  if (!token) { showToast('Please login to submit a complaint', 'warning'); return; }

  const submitBtn = document.querySelector('#kavach-escalate-form .btn-primary');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '⏳ Submitting...'; }

  try {
    const payload = {
      category,
      description,
      dateOfIncident: new Date(dateStr).toISOString(),
      financialLoss: loss,
      suspectInfo: { phone, upiId: upi }
    };

    const res = await fetch(`${window.API_URL}/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      const complaintId = data.data.complaintId;
      lastComplaintData = { ...data.data, timestamp: new Date().toISOString() };

      // Show success
      document.getElementById('kavach-complaint-result').classList.remove('hidden');
      document.getElementById('kcr-id').textContent = complaintId;
      document.getElementById('kap-complaint-download').style.display = 'inline-flex';

      // Notify chat
      addBotMessage(`✅ **Complaint Registered: ${complaintId}**\n\nYour complaint has been forwarded to the Cyber Crime Cell. An officer will contact you within 24 hours.\n\nYou can download your complaint receipt below.`, 'low');

      // Refresh complaints list
      loadMyComplaints();
      showToast(`Complaint ${complaintId} registered successfully!`, 'success');

      // Notify officer dashboard via Socket.IO
      if (window.io && window.socket) {
        window.socket.emit('new-citizen-complaint', { complaintId, category, severity: loss > 0 ? 'High' : 'Medium' });
      }
    } else {
      throw new Error(data.error || 'Failed to submit complaint');
    }
  } catch (err) {
    showToast('Failed to submit complaint: ' + err.message, 'error');
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '📤 Submit Complaint'; }
  }
};

/* ─── My Complaints List ─── */
window.loadMyComplaints = async function() {
  const token = localStorage.getItem('drishti_token');
  const list = document.getElementById('kavach-complaints-list');
  if (!list) return;

  if (!token) {
    list.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:16px">Login to view your complaints</div>';
    return;
  }

  try {
    const res = await fetch(`${window.API_URL}/complaints`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();

    if (data.success && data.data.length > 0) {
      list.innerHTML = data.data.map(c => `
        <div style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.07);font-size:11px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span style="color:var(--accent-cyan);font-weight:600">${c.complaintId}</span>
            <span class="status-badge status-${c.status.toLowerCase()}" style="font-size:9px">${c.status}</span>
          </div>
          <div style="color:var(--text-muted);margin-top:2px">${c.category}</div>
          <div style="color:var(--text-muted)">${new Date(c.createdAt).toLocaleDateString('en-IN')}</div>
        </div>
      `).join('');
    } else {
      list.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:16px">No complaints filed yet</div>';
    }
  } catch (e) {
    list.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center;padding:16px">Could not load complaints</div>';
  }
};

/* ─── Downloads ─── */
window.downloadAnalysisReport = function() {
  if (!window.jspdf) { showToast('PDF engine loading...', 'warning'); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const ai = lastAnalysisData ? lastAnalysisData.ai : null;
  const ts = lastAnalysisData ? lastAnalysisData.timestamp : new Date().toISOString();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 297, 'F');
  doc.setTextColor(0, 212, 255);
  doc.setFontSize(22);
  doc.text('DRISHTI - KAVACH AI Analysis Report', 15, 20);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('Generated: ' + new Date(ts).toLocaleString('en-IN'), 15, 30);
  doc.setDrawColor(0, 212, 255);
  doc.line(15, 33, 195, 33);

  let y = 42;
  const field = (label, val) => {
    doc.setTextColor(150, 200, 255);
    doc.setFontSize(9);
    doc.text(label, 15, y);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(String(val || '—'), 170);
    doc.text(lines, 15, y + 5);
    y += 10 + (lines.length - 1) * 5;
  };

  field('AI PROVIDER', ai ? ai.provider : 'KAVACH AI');
  field('MODEL', ai ? ai.model_name : '—');
  field('CONFIDENCE', ai ? ((ai.confidence || 0.9) * 100).toFixed(0) + '%' : '—');
  field('INFERENCE TIME', ai ? ai.inference_time : '—');
  field('RISK LEVEL', ai && ai.data.is_safe === false ? 'HIGH — LIKELY SCAM' : 'LOW — APPEARS SAFE');
  field('SCAM TYPE', ai ? detectScamType(ai.data.warning || '') : 'Unknown');
  field('AI REASONING', ai ? ai.reasoning : '—');
  field('RECOMMENDED ACTION', ai && ai.data.is_safe === false
    ? 'Do NOT comply. Call 1930 immediately. File complaint on cybercrime.gov.in.'
    : 'No immediate threat. Stay vigilant.');
  field('TIMESTAMP', new Date(ts).toISOString());
  field('REPORT ID', 'KAVACH-' + Date.now().toString().slice(-8));

  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.text('This report is generated by DRISHTI Platform - AI Powered by KAVACH. For official use.', 15, 285);

  doc.save('KAVACH_AI_Analysis_Report.pdf');
  showToast('AI Analysis Report downloaded', 'success');
};

window.downloadEvidenceSummary = function() {
  if (!window.JSZip) { showToast('JSZip loading...', 'warning'); return; }
  const zip = new window.JSZip();

  const summary = {
    report_id: 'KAVACH-' + Date.now().toString().slice(-8),
    timestamp: new Date().toISOString(),
    ai_analysis: lastAnalysisData ? {
      provider: lastAnalysisData.ai.provider,
      model: lastAnalysisData.ai.model_name,
      confidence: lastAnalysisData.ai.confidence,
      risk: lastAnalysisData.ai.data.is_safe === false ? 'HIGH' : 'LOW',
      reasoning: lastAnalysisData.ai.reasoning,
    } : null,
    complaint: lastComplaintData ? {
      id: lastComplaintData.complaintId,
      category: lastComplaintData.category,
      status: lastComplaintData.status,
    } : null
  };

  zip.file('evidence_summary.json', JSON.stringify(summary, null, 2));
  zip.file('README.txt', 'DRISHTI KAVACH Evidence Package\nGenerated: ' + new Date().toLocaleString('en-IN') + '\n\nThis package contains AI analysis data for evidence submission.\n');

  zip.generateAsync({ type: 'blob' }).then(blob => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'KAVACH_Evidence_Package.zip';
    link.click();
    showToast('Evidence Package downloaded', 'success');
  });
};

window.downloadComplaintReceipt = function() {
  if (!window.jspdf) { showToast('PDF engine loading...', 'warning'); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const comp = lastComplaintData;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 297, 'F');
  doc.setTextColor(0, 212, 255);
  doc.setFontSize(22);
  doc.text('DRISHTI - Complaint Receipt', 15, 20);
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text(comp ? comp.complaintId : 'COMP-XXXXXX', 15, 32);
  doc.setDrawColor(0, 212, 255);
  doc.line(15, 36, 195, 36);

  let y = 46;
  const field = (label, val) => {
    doc.setTextColor(150, 200, 255);
    doc.setFontSize(9);
    doc.text(label, 15, y);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(String(val || '—'), 170);
    doc.text(lines, 15, y + 5);
    y += 10 + (lines.length - 1) * 5;
  };

  field('COMPLAINT STATUS', 'Registered & Forwarded to Cyber Crime Cell');
  field('INCIDENT TYPE', comp ? comp.category : '—');
  field('DATE OF INCIDENT', comp ? new Date(comp.dateOfIncident).toLocaleDateString('en-IN') : '—');
  field('FINANCIAL LOSS', comp ? '₹' + (comp.financialLoss || 0) : '—');
  field('SUSPECT PHONE', comp ? (comp.suspectInfo && comp.suspectInfo.phone || '—') : '—');
  field('SUBMITTED ON', comp ? new Date(comp.createdAt || Date.now()).toLocaleString('en-IN') : new Date().toLocaleString('en-IN'));
  field('NEXT STEP', 'An officer will contact you within 24 hours. Keep this receipt for reference.');
  field('CYBER HELPLINE', '1930 (24x7)');

  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.text('DRISHTI Platform — National Cyber Crime Portal | cybercrime.gov.in', 15, 285);

  doc.save('Complaint_Receipt.pdf');
  showToast('Complaint Receipt downloaded', 'success');
};

/* ─── Chat Render Helpers ─── */
function addUserMessage(text) {
  const container = document.getElementById('chat-messages');
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const msg = document.createElement('div');
  msg.className = 'chat-msg user';
  msg.innerHTML = `<div><div class="chat-bubble">${escapeHtml(text)}</div><div class="chat-time" style="text-align:right">${now}</div></div><div class="chat-msg-avatar">👤</div>`;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function addBotMessage(htmlContent, risk) {
  const container = document.getElementById('chat-messages');
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  
  let riskBadge = '';
  if (risk === 'high')   riskBadge = '<div class="chat-verdict high-risk">🚨 HIGH RISK — Likely Scam</div>';
  if (risk === 'medium') riskBadge = '<div class="chat-verdict medium-risk">⚠ MEDIUM RISK — Be Cautious</div>';
  if (risk === 'low')    riskBadge = '<div class="chat-verdict low-risk" style="display:none">✅ LOW RISK</div>';

  const msg = document.createElement('div');
  msg.className = 'chat-msg bot';
  msg.innerHTML = `<div class="chat-msg-avatar">🛡</div><div><div class="chat-bubble ai">${htmlContent}${riskBadge ? '<br>' + riskBadge : ''}</div><div class="chat-time">${now} · KAVACH AI</div></div>`;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;

  if (risk === 'high') showToast('High-risk scenario detected — see KAVACH advice', 'error');
}

function addTypingIndicator(id) {
  const container = document.getElementById('chat-messages');
  const typing = document.createElement('div');
  typing.className = 'chat-msg bot';
  typing.id = id;
  const label = LANGUAGES[currentLang]?.typing || 'KAVACH is analysing...';
  typing.innerHTML = `<div class="chat-msg-avatar">🛡</div><div class="chat-bubble" style="display:flex;gap:6px;align-items:center"><span style="width:7px;height:7px;border-radius:50%;background:var(--accent-cyan);animation:pulse 0.6s infinite;display:inline-block"></span><span style="width:7px;height:7px;border-radius:50%;background:var(--accent-cyan);animation:pulse 0.6s 0.2s infinite;display:inline-block"></span><span style="width:7px;height:7px;border-radius:50%;background:var(--accent-cyan);animation:pulse 0.6s 0.4s infinite;display:inline-block"></span><span style="font-size:11px;color:var(--text-muted);margin-left:6px">${label}</span></div>`;
  container.appendChild(typing);
  container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

/* ─── Utilities ─── */
function markdownToHtml(text) {
  return (text || '')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

function updateSessionRisk(value) {
  const fill = document.getElementById('srt-fill');
  const val = document.getElementById('srt-val');
  if (!fill || !val) return;
  fill.style.width = value + '%';
  if (value >= 70) { fill.style.background = 'var(--accent-red)'; val.textContent = 'High'; }
  else if (value >= 40) { fill.style.background = 'var(--accent-orange)'; val.textContent = 'Medium'; }
  else { fill.style.background = 'var(--accent-green)'; val.textContent = 'Low'; }
}

function detectScamType(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('cbi') || t.includes('arrest') || t.includes('digital arrest')) return 'Digital Arrest Scam';
  if (t.includes('upi') || t.includes('payment') || t.includes('transfer')) return 'UPI/Payment Fraud';
  if (t.includes('phish') || t.includes('link') || t.includes('otp')) return 'Phishing';
  if (t.includes('aadhaar') || t.includes('kyc') || t.includes('pan')) return 'Identity Theft';
  if (t.includes('lottery') || t.includes('prize') || t.includes('won')) return 'Lottery Scam';
  if (t.includes('counterfeit') || t.includes('currency') || t.includes('note')) return 'Counterfeit Currency';
  return 'General Fraud';
}

function getFileIcon(mimeType) {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.startsWith('audio/')) return '🎵';
  if (mimeType.startsWith('video/')) return '🎥';
  if (mimeType.includes('pdf')) return '📄';
  return '📎';
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
  return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
}

/* ─── Legacy compatibility ─── */
window.escalateToOfficer = window.escalateComplaintToOfficer;
window.openReport = function(type) {
  const urls = { '1930': 'tel:1930', cybercrime: 'https://cybercrime.gov.in', rbi: 'https://bankingombudsman.rbi.org.in', certin: 'mailto:incident@cert-in.org.in' };
  if (urls[type]) { window.open(urls[type]); }
};
