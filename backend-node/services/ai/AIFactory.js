const OpenAIProvider = require('./OpenAIProvider');
const GeminiProvider = require('./GeminiProvider');
const OfflineDemoProvider = require('./OfflineDemoProvider');
const AutoCascadeProvider = require('./AutoCascadeProvider');

class AIFactory {
  constructor() {
    this.activeProviderName = process.env.DEFAULT_AI_PROVIDER || 'Auto';
    
    const gemini = new GeminiProvider();
    const openai = new OpenAIProvider();
    const offline = new OfflineDemoProvider();
    const autoCascade = new AutoCascadeProvider([gemini, openai, offline]);

    this.providers = {
      'Auto': autoCascade,
      'Gemini': gemini,
      'OpenAI': openai,
      'Offline Demo': offline
    };
  }

  getActiveProvider() {
    return this.providers[this.activeProviderName] || this.providers['Auto'];
  }

  setActiveProvider(name) {
    if (this.providers[name]) {
      this.activeProviderName = name;
      return true;
    }
    return false;
  }

  getAvailableProviders() {
    return Object.keys(this.providers);
  }
  
  getActiveProviderName() {
    return this.activeProviderName;
  }
}

// Singleton instance
module.exports = new AIFactory();
