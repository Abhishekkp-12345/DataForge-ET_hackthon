const AIProvider = require('./AIProvider');

class OpenAIProvider extends AIProvider {
  constructor() {
    super();
    this.apiKey = process.env.OPENAI_API_KEY;
  }

  getProviderName() {
    return "OpenAI";
  }

  getModelName() {
    return "gpt-4o-mini";
  }

  async generateText(prompt, systemInstruction = null) {
    if (!this.apiKey || this.apiKey === 'your_openai_api_key_here') {
      throw new Error("OpenAI API Key missing or invalid.");
    }

    const startTime = Date.now();
    const fetch = require('node-fetch');
    const controller = new AbortController();
    const timeout = setTimeout(() => { controller.abort(); }, 15000);

    try {
      const messages = [];
      if (systemInstruction) {
        messages.push({ role: "system", content: `${systemInstruction}\nReturn ONLY a strict JSON object with a single string property 'reply' containing your analysis.` });
      } else {
        messages.push({ role: "system", content: "Return ONLY a strict JSON object with a single string property 'reply' containing your analysis." });
      }
      messages.push({ role: "user", content: prompt });

      const res = await fetch(`https://api.openai.com/v1/chat/completions`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.getModelName(),
          messages: messages,
          response_format: { type: "json_object" }
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`OpenAI API Error: ${res.statusText}`);
      }

      const raw = await res.json();
      const inferenceTime = Date.now() - startTime;
      
      let textOutput = raw.choices[0].message.content;
      textOutput = textOutput.replace(/```json/g, '').replace(/```/g, '').trim();
      let data = {};
      try {
        data = JSON.parse(textOutput);
      } catch(e) {
        data = { reply: textOutput };
      }

      return this.formatResponse(0.92, inferenceTime, "Analyzed context using GPT-4o architecture.", data, "success", false);
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  }
}

module.exports = OpenAIProvider;
