const AIProvider = require('./AIProvider');

class AutoCascadeProvider extends AIProvider {
  constructor(providers) {
    super();
    this.providers = providers; // Array of instantiated providers [Gemini, OpenAI, Offline]
  }

  getProviderName() {
    return "Auto Cascade";
  }

  getModelName() {
    return "auto-failover-engine";
  }

  async generateText(prompt, systemInstruction = null) {
    let lastError = null;
    
    for (const provider of this.providers) {
      try {
        const response = await provider.generateText(prompt, systemInstruction);
        // If it succeeds, return immediately
        return response;
      } catch (err) {
        console.warn(`[AutoCascade] Provider ${provider.getProviderName()} failed:`, err.message);
        lastError = err;
        // Continue to the next provider
      }
    }
    
    throw new Error(`All AutoCascade providers failed. Last error: ${lastError ? lastError.message : 'Unknown'}`);
  }
}

module.exports = AutoCascadeProvider;
