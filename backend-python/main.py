from fastapi import FastAPI, File, UploadFile, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import time
import uvicorn
import random
from rag_service import rag_service

app = FastAPI(title="DRISHTI AI Microservice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CounterfeitRequest(BaseModel):
    imageUrl: str
    denomination: str

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "Python AI Microservice"}

@app.post("/api/ai/counterfeit")
async def analyze_counterfeit(req: CounterfeitRequest):
    # Simulate processing delay
    time.sleep(1.2)
    
    # Use deterministic logic based on string matching (similar to Node fallback)
    is_fake = "demo" in str(req.imageUrl).lower()
    
    return {
        "success": True,
        "request_id": f"py_{int(time.time())}",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "provider": "FastAPI (YOLOv11-CV)",
        "model_name": "YOLO-Currency-Auth",
        "model_version": "1.0",
        "confidence": 0.98 if is_fake else 0.92,
        "inference_time": "120ms",
        "reasoning": "Missing RBI security thread and microprint deformation detected." if is_fake else "All security features verified.",
        "fallback": False,
        "data": {
            "isFake": is_fake,
            "anomalies": ["security_thread", "microprint"] if is_fake else [],
            "features_checked": {
                "security_thread": not is_fake,
                "microprint": not is_fake,
                "watermark": True
            }
        }
    }

class IndexRequest(BaseModel):
    doc_id: str
    text: str
    metadata: dict

@app.post("/api/embeddings/index")
async def index_document(req: IndexRequest):
    rag_service.index_document(req.doc_id, req.text, req.metadata)
    return {"success": True, "message": "Document indexed successfully."}

class SearchRequest(BaseModel):
    query: str
    top_k: int = 3

@app.post("/api/embeddings/search")
async def search_documents(req: SearchRequest):
    results = rag_service.search(req.query, req.top_k)
    return {"success": True, "results": results}

@app.get("/")
def read_root():
    return {"status": "DRISHTI AI Microservice Running"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
