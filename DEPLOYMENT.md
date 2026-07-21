# DRISHTI Deployment Guide

DRISHTI consists of a lightweight static frontend and an Express.js backend. The deployment architecture separates these into two robust components.

## 1. Deploying the Backend (Node.js/Express)

The backend must be deployed to a Node.js-compatible hosting environment. Recommended platforms: **Render**, **Heroku**, or **AWS Elastic Beanstalk**.

### Example: Deploying to Render
1. Create a new "Web Service" on [Render](https://render.com).
2. Connect your Git repository.
3. Set the **Root Directory** to `backend-node`.
4. Set the **Build Command** to `npm install`.
5. Set the **Start Command** to `npm start`.
6. Add the following **Environment Variables**:
   - `MONGODB_URI` (Your MongoDB Atlas connection string)
   - `JWT_SECRET` (A strong random string)
   - `JWT_REFRESH_SECRET` (A strong random string)
   - `GEMINI_API_KEY` (Your Google Gemini API Key)
7. Deploy. Render will provide a URL like `https://drishti-backend-xyz.onrender.com`.

## 2. Deploying the Frontend (Static HTML/JS/CSS)

The frontend is a purely static bundle. It can be hosted on any static CDN. Recommended platforms: **Vercel**, **Netlify**, or **GitHub Pages**.

### Environment Configuration
Before deploying, ensure that the API URL points to your deployed backend.
In `js/app.js`, the code automatically detects if it's running locally:
```javascript
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
window.API_URL = isLocal ? 'http://localhost:3000/api' : 'https://your-deployed-backend-url.com/api';
```
Ensure you update the fallback URL to match the backend you deployed in Step 1.

### Example: Deploying to Vercel
1. Create a new project on [Vercel](https://vercel.com).
2. Import your Git repository.
3. Set the **Root Directory** to the main project folder (`ET-hackthon`).
4. Skip the build command (leave it empty), as the project uses raw HTML/CSS/JS.
5. Deploy.

## 3. Database (MongoDB Atlas)

For production, you must use a hosted MongoDB instance like **MongoDB Atlas**.
1. Create a cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under "Network Access", allow IP access from `0.0.0.0/0` (or specifically whitelist your backend host IP).
3. Retrieve the Connection String and add it to your Backend Environment Variables (`MONGODB_URI`).

*Note: If the MongoDB connection fails during deployment, the DRISHTI backend is designed to gracefully degrade to a temporary in-memory database using `mongodb-memory-server` to keep the application online.*
