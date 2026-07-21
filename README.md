# DRISHTI v6.0 — National Cyber Intelligence & Fraud Defense Platform

DRISHTI is an enterprise-grade, AI-powered Cyber Safety ecosystem designed to bridge the gap between citizens, law enforcement, and financial institutions. By providing real-time threat intelligence, automated FIR drafting, and cross-agency data fusion, DRISHTI acts as a comprehensive defense layer against digital fraud, scams, and financial crimes in India.

## 🌟 Key Features

### 🛡️ For Citizens (KAVACH AI Shield)
- **Conversational AI Agent**: Natural language interaction powered by Google Gemini to report frauds without navigating complex forms.
- **Intent Routing & Threat Analysis**: Single-pass LLM pipeline detects intent, extracts entities (UPI, Phone, Amount), and classifies threats (e.g., Digital Arrest, Phishing).
- **Auto-FIR Drafting**: Generates official complaint drafts dynamically from conversation context.
- **Multi-Modal Evidence**: Supports upload and analysis of suspicious SMS, call recordings, and screenshots.
- **Instant Triage**: Real-time actionable guidance, dynamic suggested questions, and emergency 1930 dialing.

### 🏛️ For Law Enforcement & Agencies
- **Command Centre Dashboard**: Live telemetry, sparklines, and threat maps visualizing the national cybercrime landscape.
- **Case Management System**: Automated case creation, cross-agency escalation, and timeline tracking.
- **Intelligence Fusion Engine**: Unifies data across telecom and banking sectors to spot coordinated syndicates.
- **Predictive Analytics**: Forecasts scam spikes (e.g., Jamtara operations) using temporal models.
- **Fraud Network Graph**: Maps out mule account clusters and phone numbers to visualize syndicate networks.

## 🏗️ Technical Architecture

- **Frontend**: Pure HTML5, Vanilla JavaScript, and raw CSS for maximum performance and minimum bundle size.
- **State Management**: Dynamic DOM rendering based on deterministic backend JSON state, ensuring consistency without bulky frameworks.
- **Backend API**: Node.js + Express.js gateway handling rate limiting (100req/15m), JWT authentication, and global error handling.
- **AI Engine**: Google Gemini API (`gemini-1.5-flash`) for NLP and reasoning.
- **Database**: MongoDB Atlas (with graceful fallback to `mongodb-memory-server`).
- **Real-Time Data**: Socket.IO for live agency alerts.

## 🚀 Getting Started

Please refer to the following documents to get DRISHTI up and running:
- [Installation Guide](./INSTALLATION.md) — For local development and testing.
- [Deployment Guide](./DEPLOYMENT.md) — For production deployment instructions.
- [Demo Script](./DEMO_SCRIPT.md) — For a guided walkthrough of the platform.
- [Judge Q&A](./JUDGE_QA.md) — Technical FAQ and architectural decisions.

## 📄 License
Created for the ET Hackathon. Not for commercial distribution.
