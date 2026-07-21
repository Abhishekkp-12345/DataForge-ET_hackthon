from sklearn.feature_extraction.text import TfidfVectorizer
import faiss
import numpy as np
import json
import os

class RAGService:
    def __init__(self):
        print("Initializing RAG Service (TF-IDF Mock for SentenceTransformers)...")
        # Use TFIDF for lightweight local embedding without PyTorch
        self.vectorizer = TfidfVectorizer(max_features=384)
        self.dimension = 384
        self.index = faiss.IndexFlatL2(self.dimension)
        self.documents = []  # Store metadata for each vector
        self.is_fitted = False
        print("RAG Service Initialized. FAISS index ready.")

    def _refit_and_rebuild_index(self):
        if not self.documents:
            return
        texts = [doc["text"] for doc in self.documents]
        embeddings = self.vectorizer.fit_transform(texts).toarray().astype('float32')
        self.is_fitted = True
        
        # Rebuild FAISS index
        self.index = faiss.IndexFlatL2(self.dimension)
        # Pad embeddings to fixed dimension if vocab is smaller
        if embeddings.shape[1] < self.dimension:
            pad = np.zeros((embeddings.shape[0], self.dimension - embeddings.shape[1]), dtype='float32')
            embeddings = np.hstack((embeddings, pad))
            
        faiss.normalize_L2(embeddings)
        self.index.add(embeddings)

    def index_document(self, doc_id, text, metadata):
        """Indexes a single document into FAISS."""
        if not text:
            return
        
        self.documents.append({
            "id": doc_id,
            "text": text,
            "metadata": metadata
        })
        self._refit_and_rebuild_index()
        print(f"Indexed document: {doc_id}")

    def search(self, query, top_k=3):
        """Searches FAISS for the most relevant documents."""
        if self.index.ntotal == 0 or not self.is_fitted:
            return []

        query_embedding = self.vectorizer.transform([query]).toarray().astype('float32')
        if query_embedding.shape[1] < self.dimension:
            pad = np.zeros((query_embedding.shape[0], self.dimension - query_embedding.shape[1]), dtype='float32')
            query_embedding = np.hstack((query_embedding, pad))
            
        faiss.normalize_L2(query_embedding)
        
        distances, indices = self.index.search(query_embedding, min(top_k, self.index.ntotal))
        
        results = []
        for i in range(len(indices[0])):
            idx = indices[0][i]
            if idx != -1 and idx < len(self.documents):
                results.append({
                    "score": float(distances[0][i]),
                    "document": self.documents[idx]
                })
        
        return results

rag_service = RAGService()
