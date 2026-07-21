const AIProvider = require('./AIProvider');

class OfflineDemoProvider extends AIProvider {
  constructor() {
    super();
  }

  getProviderName() {
    return "Offline Demo Engine";
  }

  getModelName() {
    return "drishti-conversational-v1";
  }

  async generateText(prompt, systemInstruction = null) {
    const safePrompt = prompt || '';
    const p = safePrompt.toLowerCase();
    
    // Simulate real AI network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    const mockInferenceTime = 200 + Math.floor(Math.random() * 300);

    let historyText = "";
    const sys = (systemInstruction || '').toLowerCase();
    const historyMatch = systemInstruction ? systemInstruction.match(/<history>([\s\S]*?)<\/history>/) : null;
    if (historyMatch) {
      historyText = historyMatch[1].toLowerCase();
    }
    
    // The context combines everything said so far
    const combinedContext = historyText + "\n" + p;

    let data = {
      is_safe: true,
      reply: "",
      warning: "",
      recommended_action: ""
    };
    let reasoning = "Context analyzed successfully.";
    let confidence = 0.85 + (Math.random() * 0.1);

    // Semantic Intent Categorization
    const impersonationKeywords = ['cbi', 'rbi', 'ed officer', 'police', 'customs', 'income tax', 'cyber crime', 'fedex', 'court notice', 'digital arrest'];
    const paymentKeywords = ['upi', 'qr', 'pin', 'transfer', 'transferred', 'money', 'paid', 'rs', 'rupees', 'payment', '₹'];
    const threatKeywords = ['arrest', 'threatened', 'jail', 'warrant', 'skype', 'video call'];
    const linkKeywords = ['sms', 'link', 'whatsapp', 'url', 'clicked', 'message'];
    
    // Check history for entity extraction
    const hasImpersonation = impersonationKeywords.some(k => combinedContext.includes(k));
    const hasPayment = paymentKeywords.some(k => combinedContext.includes(k));
    const hasThreat = threatKeywords.some(k => combinedContext.includes(k));
    const hasLink = linkKeywords.some(k => combinedContext.includes(k));
    
    // Check LATEST message for Intent Routing
    const isGreeting = /^(hi|hello|hey|namaste|morning)\b/.test(p);
    const isThanks = /^(thank|thanks|ok|got it)\b/.test(p);
    const isIdentity = /^(who are you|what are you)\b/.test(p);
    const isRecovery = /(recover|get back|refund).*money/i.test(p);
    const isComplaint = /(draft|write|file|create).*complaint/i.test(p);
    
    // If the latest message contains new threat indicators
    const isNewThreat = impersonationKeywords.some(k => p.includes(k)) || 
                        paymentKeywords.some(k => p.includes(k)) || 
                        threatKeywords.some(k => p.includes(k)) || 
                        linkKeywords.some(k => p.includes(k));

    // Dynamic random responses for realism
    const randomAck = ["I see.", "Thank you for sharing that.", "I'm sorry that happened.", "Understood."];
    const getAck = () => randomAck[Math.floor(Math.random() * randomAck.length)];

    let formattedIntent = "General Conversation";
    let isSafeResponse = true;

    if (isGreeting) {
      formattedIntent = "Greeting";
      data.reply = "Hello! I'm KAVACH, your AI fraud safety assistant. How can I help you today?";
    } else if (isThanks) {
      formattedIntent = "Gratitude";
      data.reply = "You're very welcome. Please stay vigilant. Let me know if you need any more help!";
    } else if (isIdentity) {
      formattedIntent = "Identity Question";
      data.reply = "I am KAVACH, an AI cyber investigator designed to help you analyze potential scams and guide you through reporting them.";
    } else if (isRecovery) {
      formattedIntent = "Recovery Guidance";
      data.reply = "Yes, recovery may still be possible. Contact your bank immediately, call 1930, and preserve all evidence. I can also help you draft a complaint.";
      isSafeResponse = !hasImpersonation && !hasPayment; // maintain previous risk
    } else if (isComplaint) {
      formattedIntent = "Complaint Draft";
      data.reply = "I will generate a complete complaint using the conversation history and extracted entities. Please review the details in the Analysis Panel and click the Report button when ready.";
      isSafeResponse = !hasImpersonation && !hasPayment;
    } else if (isNewThreat) {
      // It's a new fraud report
      formattedIntent = "Fraud Report";
      isSafeResponse = false;
      const isMissingInfo = hasImpersonation && !(hasPayment || hasThreat || hasLink); 
      
      if (isMissingInfo) {
        data.reply = `${getAck()} Before I can give you a complete threat assessment, can you tell me:\n\n- Did they ask you to transfer money?\n- Did they threaten you with arrest?\n- Did they send any documents or links?`;
      } else {
        confidence = 0.95 + (Math.random() * 0.04);
        let scamName = "Suspicious Activity";
        let specificAdvice = "";
        
        if (hasImpersonation && hasThreat) {
           scamName = "Digital Arrest / Government Impersonation";
           specificAdvice = "- **Do not comply.** Real law enforcement NEVER interrogates via Skype/WhatsApp.\n- Block the number immediately.";
        } else if (hasImpersonation && hasPayment) {
           scamName = "Authority Impersonation Extortion";
           specificAdvice = "- **Do not transfer any more money.** Real agencies do not demand immediate 'clearance fees'.\n- Contact your bank immediately to freeze the transaction.";
        } else if (hasLink) {
           scamName = "Phishing / Smishing";
           specificAdvice = "- **Do not click the link.** If you already did, disconnect from the internet and run an antivirus scan.";
        } else if (hasPayment) {
           scamName = "Financial Fraud";
           specificAdvice = "- Contact your bank immediately and freeze your accounts.";
        } else {
           scamName = "General Fraud Scheme";
           specificAdvice = "- Stop all communication with the perpetrators.";
        }

        data.reply = `### Threat Assessment\n🚨 **HIGH RISK — ${scamName} Detected.**\nBased on the details you provided, this matches a known fraud pattern.\n\n### Confidence\n**${(confidence * 100).toFixed(1)}%** match to documented scam operations.\n\n### Indicators Detected\n${hasImpersonation ? '- Government/Authority impersonation\n' : ''}${hasThreat ? '- Psychological pressure and threats\n' : ''}${hasPayment ? '- Financial extortion/transfer requests\n' : ''}${hasLink ? '- Delivery of suspicious links/SMS\n' : ''}\n### Recommended Actions\n${specificAdvice}\n- Do NOT share OTPs or personal information.\n\n### Emergency Contacts & Next Steps\n- Call **1930** immediately (National Cyber Crime Helpline).\n- File a formal report at **cybercrime.gov.in**.\n- You can also escalate this to an officer using the button above.`;
        data.scam_type = scamName;
        data.recommended_action = "Call 1930 and do not comply with demands.";
      }
    } else {
      formattedIntent = "General Conversation";
      data.reply = "Could you provide a bit more detail? For example, did someone call you asking for money, or did you receive a suspicious message?";
    }
    
    let mockFollowUps = [];
    if (isGreeting || isIdentity) {
      mockFollowUps = ["I received a suspicious call", "Can you help me check a message?", "How do I report fraud?"];
    } else if (formattedIntent === "Fraud Report") {
      mockFollowUps = ["Draft my cybercrime complaint", "Help me report this to 1930", "What should I do if I transferred money?"];
    } else if (isRecovery) {
      mockFollowUps = ["Contact my bank checklist", "What evidence should I collect?", "Generate an email to my bank"];
    } else if (isComplaint) {
      mockFollowUps = ["What happens after I file?", "How long does investigation take?"];
    }

    // Split into the conversation & analysis blocks
    const finalData = {
      intent: formattedIntent,
      conversation: {
         reply: data.reply
      },
      analysis: {
         threat_type: data.scam_type || "None",
         risk_level: isSafeResponse ? "Low" : "High",
         confidence: confidence,
         entities: {
           Threat: hasThreat ? ["Arrest/Action"] : [],
           Person: hasImpersonation ? ["Fake Officer"] : [],
           Organization: [],
           Amount: [],
           Phone: [],
           UPI: [],
           Bank: [],
           URL: [],
           QR: [],
           Date: [],
           Time: []
         },
         recommended_actions: data.recommended_action ? [data.recommended_action] : [],
         follow_up_questions: mockFollowUps,
         summary: "User discussed: " + (hasImpersonation ? "impersonation " : "") + (hasPayment ? "payments " : "") + (hasThreat ? "threats" : ""),
         is_safe: isSafeResponse
      }
    };

    return this.formatResponse(confidence, mockInferenceTime, reasoning, finalData, "success", true);
  }
}

module.exports = OfflineDemoProvider;
