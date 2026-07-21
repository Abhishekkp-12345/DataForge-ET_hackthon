const OfflineDemoProvider = require('./services/ai/OfflineDemoProvider');

async function test() {
  const ai = new OfflineDemoProvider();
  
  const tests = [
    { prompt: "Hi", history: "" },
    { prompt: "Thank you", history: "" },
    { prompt: "Someone claiming to be a CBI officer called me.", history: "" },
    { prompt: "Someone claiming to be an RBI officer called me.", history: "" },
    { prompt: "They called me again.", history: "<history>USER: Someone claiming to be an RBI officer called me.</history>" },
    { prompt: "I already transferred ₹50,000.", history: "<history>USER: Someone claiming to be an RBI officer called me.</history>" },
    { prompt: "They sent me a QR code.", history: "<history>USER: Someone claiming to be an RBI officer called me.</history>" },
    { prompt: "They threatened to arrest me.", history: "<history>USER: Someone claiming to be an RBI officer called me.</history>" },
    { prompt: "I received an SMS with a payment link.", history: "" }
  ];

  for (const t of tests) {
    console.log("--------------------------------------------------");
    console.log("USER:", t.prompt);
    console.log("HISTORY:", t.history || "None");
    const res = await ai.generateText(t.prompt, t.history);
    console.log("AI:", res.data.reply);
    console.log("SAFE:", res.data.is_safe);
  }
}

test().catch(console.error);
