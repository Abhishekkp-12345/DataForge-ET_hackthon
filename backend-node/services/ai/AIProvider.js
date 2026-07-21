const crypto = require('crypto');

class AIProvider {
  constructor() {
    if (this.constructor === AIProvider) {
      throw new Error("Abstract classes can't be instantiated.");
    }
  }

  getProviderName() {
    throw new Error("Method 'getProviderName()' must be implemented.");
  }

  getModelName() {
    throw new Error("Method 'getModelName()' must be implemented.");
  }

  async generateText(prompt, systemInstruction = null) {
    throw new Error("Method 'generateText()' must be implemented.");
  }

  // Universal Response Formatter
  formatResponse(confidence, inferenceTimeMs, reasoning, data, status = "success", fallback = false) {
    return {
      success: status === "success",
      request_id: `req_${crypto.randomBytes(8).toString('hex')}`,
      timestamp: new Date().toISOString(),
      provider: this.getProviderName(),
      model_name: this.getModelName(),
      model_version: "v1.0",
      confidence: parseFloat(confidence.toFixed(2)),
      inference_time: `${inferenceTimeMs}ms`,
      reasoning: reasoning,
      fallback: fallback,
      data: data
    };
  }
}

module.exports = AIProvider;
