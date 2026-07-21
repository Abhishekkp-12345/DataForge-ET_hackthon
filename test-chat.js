async function runTest() {
  const sessionId = "test-v6-session-" + Date.now();
  const prompts = [
    "Hi",
    "Who are you?",
    "Someone claiming to be an RBI officer called me.",
    "Yes, they asked me to transfer ₹50,000.",
    "They called me again.",
    "They threatened me with arrest.",
    "I already transferred the money.",
    "Can I recover my money?",
    "Can you draft my complaint?",
    "Thank you.",
    "Goodbye."
  ];

  console.log("Authenticating test user...");
  const authRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'citizen@drishti.ai', password: 'Citizen@123' })
  });
  const authData = await authRes.json();
  const token = authData.token;
  console.log("Token:", token ? "Success" : "Failed");

  console.log("\nStarting v6.0 AI End-to-End Chat Test...");
  console.log("Session ID:", sessionId);
  console.log("=========================================\n");

  for (const p of prompts) {
    console.log(`👤 USER: ${p}`);
    
    const res = await fetch('http://localhost:3000/api/ai/citizen-shield', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        content: p,
        type: 'text',
        sessionId: sessionId,
        history: [] // the backend handles history now
      })
    });
    
    const data = await res.json();
    if (data.success && data.aiResponse) {
      const ai = data.aiResponse;
      console.log(`🤖 KAVACH (${ai.provider}): ${ai.data.conversation?.reply}`);
      if (ai.data.analysis?.follow_up_questions?.length > 0) {
        console.log(`💡 Suggested Questions: ${ai.data.analysis.follow_up_questions.join(' | ')}`);
      }
      console.log(`\n[🧠 MANAGER STATE]`);
      console.log(`   - Intent: ${ai.data.intent}`);
      console.log(`   - Risk: ${ai.data.analysis?.risk_level}`);
      console.log(`   - Entities: ${JSON.stringify(ai.data.analysis?.entities || {})}`);
      console.log(`   - Summary: ${ai.data.analysis?.summary || ""}`);
      console.log(`   - Timeline: ${JSON.stringify(ai.data.manager_state?.timeline || [])}`);
    } else {
      console.log("Error:", data);
    }
    console.log("\n=========================================\n");

    // Wait 5 seconds to respect Gemini Free Tier rate limits (15 RPM)
    await new Promise(r => setTimeout(r, 5000));
  }
}

runTest().catch(console.error);
