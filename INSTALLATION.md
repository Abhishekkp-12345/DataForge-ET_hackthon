# DRISHTI Local Installation Guide

This guide will walk you through setting up DRISHTI locally on your machine for development and testing.

## Prerequisites
- **Node.js** (v18.x or higher)
- **MongoDB** (Local instance or MongoDB Atlas URI)
- **Google Gemini API Key** (Get one from [Google AI Studio](https://aistudio.google.com/))

## 1. Clone the Repository
Ensure you have the full source code for DRISHTI.
```bash
# If using git
git clone <repository_url>
cd ET-hackthon
```

## 2. Backend Setup
The backend is an Express Node.js application.

```bash
cd backend-node
npm install
```

### Environment Variables
Create a `.env` file in the `backend-node` directory with the following variables:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/drishti
JWT_SECRET=your_super_secret_jwt_key
JWT_REFRESH_SECRET=your_super_secret_refresh_key
GEMINI_API_KEY=your_gemini_api_key_here
```
*(Note: If `MONGODB_URI` is omitted or invalid, the backend will gracefully fall back to an in-memory MongoDB instance using `mongodb-memory-server`.)*

### Start the Server
```bash
npm start
# Server should run on http://localhost:3000
```

## 3. Frontend Setup
The frontend is built with pure HTML/JS/CSS and does not require a bundler or build step.

To run the frontend locally, use any static HTTP server. For example:

### Using VS Code Live Server
- Open `index.html` in VS Code.
- Click "Go Live" at the bottom right.

### Using Node `serve`
```bash
# From the root directory (ET-hackthon)
npx serve .
```

### Note on API Connectivity
By default, `app.js` is configured to detect if it is running on `localhost`. If so, it points to `http://localhost:3000/api`. If you change the backend port, be sure to update `window.API_URL` in `js/app.js`.

## 4. Default Test Credentials
Use the following credentials to access the different dashboards:
- **Citizen:** any valid email / any password (e.g., `citizen@india.gov.in` / `1234`)
- **Police / Admin:** select the respective role during login (mocked for demo purposes).

## 5. Troubleshooting
- **API Rate Limit Exceeded**: Wait 15 minutes or restart the backend to clear the rate limit cache.
- **Offline Mode Triggered**: If the Gemini API is unresponsive, KAVACH AI will automatically fall back to its offline deterministic engine. Ensure your internet and API key are functional.
