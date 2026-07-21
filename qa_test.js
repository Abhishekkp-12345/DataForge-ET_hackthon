const http = require('http');
const assert = require('assert');

const BASE_URL = 'http://localhost:5000/api';
let token = '';

async function request(method, path, body = null, useToken = true) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    if (useToken && token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runQA() {
  console.log("Starting QA Test Suite...");
  let errors = 0;

  try {
    // 1. Auth Test
    console.log("[QA] Testing Authentication (Registration & Login)...");
    const testEmail = `admin_${Date.now()}@drishti.gov.in`;
    const testPass = 'admin123';
    
    let res = await request('POST', '/auth/register', { name: 'Admin', email: testEmail, password: testPass, role: 'Administrator' }, false);
    if (res.status !== 201) {
       console.log("  [FAIL] Admin register failed:", res.status, res.body);
       errors++;
    } else {
       console.log("  [PASS] Admin register");
    }

    res = await request('POST', '/auth/login', { email: testEmail, password: testPass }, false);
    if (res.status !== 200) {
      console.log("  [FAIL] Admin login failed:", res.status, res.body);
      errors++;
    } else {
      token = res.body.token;
      console.log("  [PASS] Admin login");
    }

    // 2. Cases Test
    console.log("[QA] Testing Cases API...");
    res = await request('GET', '/cases');
    if (res.status !== 200) {
       console.log("  [FAIL] Get cases:", res.status, res.body);
       errors++;
    } else {
       console.log("  [PASS] Get cases (found " + res.body.data.length + ")");
    }

    // 3. Create Case Test (should trigger FAISS indexing)
    console.log("[QA] Testing Case Creation & FAISS Sync...");
    res = await request('POST', '/cases', {
       title: 'QA Test Fraud Case',
       description: 'This is a test case to verify the pipeline.',
       type: 'Financial Fraud',
       status: 'Open',
       severity: 'Medium',
       assignedTo: 'admin'
    });
    if (res.status !== 201) {
       console.log("  [FAIL] Create case:", res.status, res.body);
       errors++;
    } else {
       console.log("  [PASS] Create case");
    }

    // 4. Copilot AI RAG Test
    console.log("[QA] Testing Copilot AI (RAG & Orchestration)...");
    res = await request('POST', '/ai/copilot', {
       prompt: 'Summarize the QA Test Fraud Case.',
       context: {}
    });
    if (res.status !== 200) {
       console.log("  [FAIL] AI Copilot:", res.status, res.body);
       errors++;
    } else {
       console.log("  [PASS] AI Copilot responded with confidence:", res.body.confidence);
    }
    
    // 5. Fraud Network Test
    console.log("[QA] Testing Fraud Network...");
    res = await request('GET', '/cases/network');
    if (res.status !== 200) {
       console.log("  [FAIL] Fraud network:", res.status, res.body);
       errors++;
    } else {
       console.log("  [PASS] Fraud network (nodes: " + res.body.data.nodes.length + ")");
    }

    // 6. Python RAG Engine Test (Direct)
    console.log("[QA] Testing Python Backend Directly...");
    const pythonReq = await new Promise((resolve) => {
      const pReq = http.request({
        hostname: 'localhost',
        port: 8000,
        path: '/api/embeddings/search',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }, (pRes) => {
        let pData = '';
        pRes.on('data', chunk => pData += chunk);
        pRes.on('end', () => resolve({status: pRes.statusCode, body: JSON.parse(pData)}));
      });
      pReq.write(JSON.stringify({ query: 'QA Test', k: 2 }));
      pReq.end();
    });
    if (pythonReq.status !== 200) {
       console.log("  [FAIL] Python search:", pythonReq.status, pythonReq.body);
       errors++;
    } else {
       console.log("  [PASS] Python search (results: " + pythonReq.body.results.length + ")");
    }

  } catch (err) {
    console.error("QA Test script encountered an error:", err);
    errors++;
  }

  console.log(`QA Complete. Errors found: ${errors}`);
}

runQA();
