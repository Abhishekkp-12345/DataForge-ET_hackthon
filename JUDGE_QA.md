# DRISHTI — Top 25 Judge Q&A

This document contains technically accurate, concise answers to the most probable questions judges will ask during the ET Hackathon.

### 1. How does your AI process user input? Do you use a multi-agent system?
**Answer:** We deliberately moved away from a multi-agent or multi-pass LLM pipeline for the citizen interface to reduce latency. Instead, we use a **Single-Pass Architecture**. The backend sends the user's message and chat history to the Gemini 1.5 API with a strict system prompt. The model detects intent, extracts entities, assesses risk, and generates the conversational reply all in one JSON payload.

### 2. How do you ensure the LLM doesn't hallucinate UI components?
**Answer:** The LLM does not generate UI components. It only returns structured JSON data (e.g., `risk_level: "High"`, `intent: "Fraud Report"`). Our frontend uses deterministic JavaScript to read this JSON and render the appropriate UI components (like Action Cards or Timelines). This guarantees UI stability.

### 3. What happens if the Gemini API goes down or rate limits you?
**Answer:** The backend uses an `AbortController` timeout for the Gemini request. If it fails, times out, or returns a 500 error, our custom `AutoCascadeProvider` automatically falls back to an offline, deterministic mock provider that can safely guide the user to dial 1930 without requiring an external internet connection.

### 4. How did you handle JSON parsing errors from the LLM?
**Answer:** LLMs occasionally wrap JSON in markdown (```json ... ```). Our backend `GeminiProvider.js` utilizes a strict try-catch pipeline. If `JSON.parse` fails, it uses Regex to strip markdown artifacts and retries. If it still fails, it yields a safe fallback JSON object rather than crashing the server.

### 5. What framework did you use for the frontend?
**Answer:** We did not use React, Angular, or Vue. We used **Pure HTML, Vanilla JavaScript, and CSS**. This eliminates massive node_modules dependencies, ensures near-instant load times on low-end mobile devices in rural areas, and drastically reduces the attack surface for vulnerabilities.

### 6. How is user authentication handled?
**Answer:** We implemented secure JSON Web Tokens (JWT). The backend issues a short-lived access token (15 mins) and a long-lived refresh token. The UI manages routing via Role-Based Access Control (RBAC), dynamically hiding/showing dashboards based on the user's role (Citizen, Police, Admin).

### 7. What database are you using?
**Answer:** We use **MongoDB** (via Mongoose). However, for maximum resilience, we implemented a failover mechanism in `server.js`. If the cloud Atlas cluster is unreachable, the server automatically spins up an in-memory database (`mongodb-memory-server`) to keep the APIs operational during emergencies.

### 8. How do you prevent users from spamming the system?
**Answer:** 
1. **Frontend:** We implemented an `isAiTyping` lock in `citizen-shield.js` that disables the chat input and submit button until the AI responds.
2. **Backend:** We use `express-rate-limit` middleware across all API routes (capped at 100 requests per 15 minutes per IP).

### 9. How does the Automated FIR Drafting work?
**Answer:** When the AI evaluates the context of a conversation and flags it as a high-risk fraud report, the frontend surfaces a "Draft Complaint" action card. Clicking this pipes the AI's extracted entities (suspect phone, amount lost, incident date) directly into our JS PDF engine (`jsPDF`) to generate a standardized local FIR document dynamically.

### 10. How does the system handle real-time notifications for the Police Dashboard?
**Answer:** We integrated **Socket.IO**. When a citizen submits a high-risk complaint through KAVACH, the Express backend emits a secure websocket event to all connected clients authenticated with law enforcement roles, updating their dashboards instantly.

### 11. Is your routing a true Single Page Application (SPA)?
**Answer:** Yes. We built a custom hash-based routing engine in `app.js`. It intercepts URL hash changes and toggles the CSS visibility of dashboard panels without reloading the page. It fully supports browser forward/back buttons and deep linking.

### 12. How do you handle file uploads for evidence?
**Answer:** The frontend posts files via `FormData` to the `/api/upload` endpoint. The backend handles the file securely. For analysis, the system sends metadata and transcripts (using multimodal capabilities when enabled) to the AI engine to evaluate for threat vectors.

### 13. What happens if a user submits sensitive PII to the AI?
**Answer:** While KAVACH encourages users to share details like Phone Numbers or UPI IDs to cross-reference with databases, we limit the LLM context scope exclusively to threat classification. In a production environment, this would route through a PII scrubbing middleware before hitting public APIs.

### 14. Why is your system better than the current National Cyber Crime Reporting Portal?
**Answer:** The current portal relies on static, exhaustive forms that overwhelm victims in a state of panic. DRISHTI uses conversational AI to extract necessary form data dynamically through natural dialogue, offering immediate empathy, triage, and emergency actions (like dialing 1930) while building the FIR in the background.

### 15. How do you extract entities effectively?
**Answer:** In our system prompt, we strictly enforce a JSON schema asking the LLM to output arrays of specific entities (Person, Organization, Phone, UPI, Bank). By forcing the LLM to categorize its extractions into this schema, we get highly accurate entity tagging without needing a secondary NER (Named Entity Recognition) model.

### 16. How does the AI assess "Confidence" or "Risk"?
**Answer:** The prompt instructs the LLM to evaluate the presence of known cybercrime signatures (e.g., impersonation, urgency, request for remote desktop tools). The LLM assigns a confidence score (0.0 to 1.0) and a risk level based on the density and severity of these signatures.

### 17. How do the interactive charts on the Police Dashboard work?
**Answer:** We integrated **Chart.js**. The charts render dynamic mock telemetry representing national fraud trends, correlation matrices between telecom and banking sectors, and geospatial heatmaps.

### 18. Why do some responses feel slightly delayed?
**Answer:** Generating structured JSON from an LLM inherently takes inference time (usually 1.5 - 3 seconds). To prevent the user from feeling disconnected, we show a "KAVACH is analyzing..." typing indicator. Once the payload arrives, we use a `simulateStreamingText` function to gracefully render the response character-by-character to mimic typical ChatGPT/Gemini UI behavior.

### 19. How scalable is this solution?
**Answer:** Highly scalable. The static frontend can be deployed on edge CDNs (Vercel/Cloudflare) serving millions with near-zero latency. The stateless Node.js backend handles horizontal scaling seamlessly, limited only by the Gemini API quota and Database write throughput.

### 20. Did you write tests for the platform?
**Answer:** We conducted a rigorous 9-Phase Top-to-Bottom QA Audit (RC1). We verified everything from JWT invalidation on logout, to hash routing, duplicate form submission prevention, UI edge cases (rapid clicking), and backend graceful degradation.

### 21. How do you handle non-English speakers?
**Answer:** KAVACH has built-in UI language toggles. While the UI placeholders update instantly to Hindi, Tamil, Telugu, or Bengali, Gemini natively handles cross-lingual intent detection. A user can type in Hindi, and the AI will analyze the threat and respond appropriately.

### 22. What is the Intelligence Fusion Engine?
**Answer:** It's a conceptual backend layer in DRISHTI that cross-references data. If a telecom flags a VOIP number, and a bank flags a UPI ID, the Fusion Engine correlates these points to map out a single syndicate operating across different vectors, surfacing it to investigators.

### 23. What libraries did you use?
**Answer:** 
- **Frontend:** Chart.js (Data viz), jsPDF (PDF generation), JSZip (Evidence packaging), Marked.js (Markdown parsing).
- **Backend:** Express, Mongoose, Socket.IO, jsonwebtoken, bcrypt, express-rate-limit.

### 24. What happens when a police officer escalates a case?
**Answer:** In the Case Manager, escalating a case updates the case priority status locally (and in the DB), triggering visual UI updates (Critical red badges), which alerts higher command levels on the Dashboard view.

### 25. What was the hardest technical challenge you solved?
**Answer:** Bridging the gap between non-deterministic AI and strict UI requirements. We solved it by prohibiting the AI from generating UI state. We forced it to output pure analytical variables (`is_safe`, `threat_type`), and used our own bulletproof JavaScript to render Action Cards and UI elements deterministically.
