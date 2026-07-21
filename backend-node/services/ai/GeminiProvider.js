const AIProvider = require('./AIProvider');

class GeminiProvider extends AIProvider {
  constructor() {
    super();
    this.apiKey = process.env.GEMINI_API_KEY;
  }

  getProviderName() {
    return "Google Gemini";
  }

  getModelName() {
    return "gemini-1.5-flash";
  }

  async generateText(prompt, systemInstruction = null) {
    if (!this.apiKey || this.apiKey === 'your_gemini_api_key_here') {
      throw new Error("Gemini API Key missing or invalid.");
    }

    const startTime = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => { controller.abort(); }, 15000);

    try {
      const systemContext = systemInstruction ? `${systemInstruction}\n\n` : '';
      const finalPrompt = `${systemContext}Prompt: ${prompt}\n\nReturn your response strictly as a JSON object matching this schema exactly:
{
  "intent": "String (e.g., 'Greeting', 'Identity Question', 'General Conversation', 'Fraud Report', 'Follow-up', 'Recovery Guidance', 'Complaint Draft', 'Advice', 'Goodbye', 'Gratitude')",
  "conversation": {
    "reply": "Your rich markdown response to the user, empathetic and professional."
  },
  "analysis": {
    "threat_type": "String (e.g., 'Government Impersonation', 'Phishing', 'None')",
    "risk_level": "String (e.g., 'Low', 'Medium', 'High', 'Critical')",
    "confidence": "Number between 0 and 1",
    "entities": {
      "Person": ["array of strings"],
      "Organization": ["array of strings"],
      "Amount": ["array of numbers"],
      "Phone": ["array of strings"],
      "UPI": ["array of strings"],
      "Bank": ["array of strings"],
      "URL": ["array of strings"],
      "Date": ["array of strings"],
      "Time": ["array of strings"],
      "Threat": ["array of strings"]
    },
    "recommended_actions": ["array of strings"],
    "follow_up_questions": ["array of strings"],
    "summary": "Updated brief narrative summary of the case so far.",
    "is_safe": "Boolean"
  }
}`;

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.getModelName()}:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: finalPrompt }] }],
          generationConfig: {
             responseMimeType: "application/json"
          }
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Gemini API Error: ${res.statusText}`);
      }

      const raw = await res.json();
      const inferenceTime = Date.now() - startTime;
      
      let textOutput = raw.candidates[0].content.parts[0].text;
      let data = {};
      try {
        data = JSON.parse(textOutput);
      } catch(e) {
        textOutput = textOutput.replace(/```json/g, '').replace(/```/g, '').trim();
        try {
            data = JSON.parse(textOutput);
        } catch(e2) {
            data = { 
               intent: "General Conversation",
               conversation: { reply: textOutput },
               analysis: { is_safe: true, risk_level: "Unknown", entities: {}, threat_type: "None", confidence: 0.5 }
            };
        }
      }

      // Format response exactly to match what frontend/controller expects
      const formattedData = {
         intent: data.intent || "General Conversation",
         conversation: {
            reply: data.conversation?.reply || data.reply || "Analysis complete."
         },
         analysis: {
            is_safe: data.analysis?.is_safe !== false,
            threat_type: data.analysis?.threat_type || "None",
            risk_level: data.analysis?.risk_level || "Low",
            confidence: data.analysis?.confidence || 0.95,
            entities: data.analysis?.entities || {},
            recommended_actions: data.analysis?.recommended_actions || [],
            follow_up_questions: data.analysis?.follow_up_questions || [],
            summary: data.analysis?.summary || ""
         }
      };

      return this.formatResponse(formattedData.analysis.confidence, inferenceTime, "Gemini Intent Router Execution", formattedData, "success", false);
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  }
}

module.exports = GeminiProvider;
