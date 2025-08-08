import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs/promises';
import { pipeline } from '@xenova/transformers';
import OpenAI from 'openai';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory vector store
class InMemoryVectorStore {
  constructor() {
    this.documents = [];
    this.embeddings = [];
    this.embedder = null;
    this.isInitialized = false;
  }

  async initialize() {
    try {
      console.log('Initializing vector store embedder...');
      this.embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      this.isInitialized = true;
      console.log('Vector store embedder initialized');
    } catch (error) {
      console.error('Error initializing embedder:', error);
      console.warn('Vector store will operate in fallback mode without embeddings');
      this.isInitialized = false;
    }
  }

  async addDocument(text, metadata = {}) {
    if (!this.isInitialized) {
      console.warn('Vector store not initialized - document added without embedding');
      this.documents.push({ text, metadata, id: this.documents.length });
      return this.documents.length - 1;
    }
    
    const embedding = await this.embedder(text, { pooling: 'mean', normalize: true });
    const embeddingArray = Array.from(embedding.data);
    
    this.documents.push({ text, metadata, id: this.documents.length });
    this.embeddings.push(embeddingArray);
    
    return this.documents.length - 1;
  }

  async search(queryText, topK = 3) {
    if (this.documents.length === 0) return [];
    
    if (!this.isInitialized) {
      // Fallback: return all documents without similarity scoring
      console.warn('Vector store not initialized - returning documents without similarity scoring');
      return this.documents.slice(0, topK).map((document, index) => ({
        index,
        similarity: 0.5, // Default similarity score
        document
      }));
    }
    
    const queryEmbedding = await this.embedder(queryText, { pooling: 'mean', normalize: true });
    const queryArray = Array.from(queryEmbedding.data);
    
    const similarities = this.embeddings.map((embedding, index) => {
      const similarity = this.cosineSimilarity(queryArray, embedding);
      return { index, similarity, document: this.documents[index] };
    });
    
    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  cosineSimilarity(a, b) {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }

  clear() {
    this.documents = [];
    this.embeddings = [];
  }

  getStats() {
    return {
      documentCount: this.documents.length,
      embeddingDimension: this.embeddings.length > 0 ? this.embeddings[0].length : 0,
      isInitialized: this.isInitialized
    };
  }
}

const vectorStore = new InMemoryVectorStore();

let openai;
try {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'demo-key'
  });
} catch (error) {
  console.log('OpenAI will be mocked for demo');
}

function chunkText(text, chunkSize = 500, overlap = 50) {
  const chunks = [];
  const words = text.split(' ');
  
  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(' ');
    if (chunk.trim()) {
      chunks.push(chunk.trim());
    }
  }
  
  return chunks;
}

async function initializeVectorStore() {
  try {
    await vectorStore.initialize();
    if (vectorStore.isInitialized) {
      console.log('✅ Vector store initialized successfully with embeddings');
    } else {
      console.log('⚠️  Vector store initialized in fallback mode (no embeddings)');
    }
  } catch (error) {
    console.error('Error initializing vector store:', error);
    console.log('🔄 Continuing with fallback vector store...');
  }
}

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      vectorStore: !!vectorStore,
      openai: !!openai
    }
  });
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    let text = '';

    if (req.file.mimetype === 'text/plain') {
      text = await fs.readFile(filePath, 'utf-8');
    } else {
      text = await fs.readFile(filePath, 'utf-8');
    }

    await fs.unlink(filePath);

    const chunks = chunkText(text);
    const processedChunks = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      try {
        await vectorStore.addDocument(chunk, {
          filename: req.file.originalname,
          chunk_index: i,
          timestamp: new Date().toISOString()
        });
        
        processedChunks.push({
          id: uuidv4(),
          text: chunk.substring(0, 100) + '...',
          length: chunk.length
        });
      } catch (error) {
        console.error('Error adding chunk to vector store:', error);
      }
    }

    res.json({
      message: 'Document processed successfully',
      filename: req.file.originalname,
      chunks_processed: processedChunks.length,
      chunks: processedChunks
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to process document' });
  }
});

app.post('/api/documents/add', async (req, res) => {
  try {
    const { content, filename, document_type } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const chunks = chunkText(content, 500, 50);
    const addedChunks = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      await vectorStore.addDocument(chunk, {
        filename: filename || 'Text Document',
        document_type: document_type || 'text',
        chunk_index: i,
        total_chunks: chunks.length,
        timestamp: new Date().toISOString()
      });
      
      addedChunks.push({
        id: i,
        content: chunk.substring(0, 100) + '...',
        length: chunk.length
      });
    }

    res.json({
      status: 'success',
      message: `Document processed into ${chunks.length} chunks`,
      chunks: addedChunks
    });

  } catch (error) {
    console.error('Error adding document:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/query', async (req, res) => {
  try {
    const { query, max_results = 3 } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const results = await vectorStore.search(query, max_results);
    
    if (results.length === 0) {
      return res.json({
        query,
        response: {
          topic: "No Information Available",
          summary: "I don't have enough information in my knowledge base to answer this question. Please upload relevant documents first.",
          confidence: "low",
          sources_used: 0
        },
        context_sources: 0,
        retrieved_chunks: []
      });
    }

    const context = results.map(r => r.document.text).join('\n\n');
    const sources = results.map((result, index) => ({
      filename: result.document.metadata.filename,
      chunk_index: result.document.metadata.chunk_index,
      relevance_score: result.similarity
    }));
    
    const prompt = `You are an AI assistant. Use the following context to answer the question. Return the answer in JSON format.

Context:
${context}

Question: ${query}

Respond in this exact JSON structure:
{
  "topic": "string - main topic of the question",
  "summary": "string - comprehensive answer based on the context",
  "confidence": "high/medium/low - based on context relevance",
  "sources_used": ${results.length}
}

If the context doesn't contain relevant information, indicate this in your response.`;

    let llmResponse;
    try {
      if (openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'demo-key') {
        const completion = await openai.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
          max_tokens: 500
        });
        
        llmResponse = completion.choices[0].message.content;
      } else {
        // Mock response for demo
        llmResponse = JSON.stringify({
          topic: query.split(' ').slice(0, 3).join(' '),
          summary: `Based on the available context, I can provide information related to your query about "${query}". The retrieved documents contain relevant information that addresses your question. This is a demo response since OpenAI API is not configured.`,
          confidence: results.length > 2 ? "high" : results.length > 1 ? "medium" : "low",
          sources_used: results.length
        });
      }
    } catch (error) {
      console.error('LLM error:', error);
      llmResponse = JSON.stringify({
        topic: "Query Processing",
        summary: "I found relevant information in the knowledge base but encountered an issue processing the response. The context contains information that may answer your question.",
        confidence: "medium",
        sources_used: results.length
      });
    }

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(llmResponse);
    } catch (error) {
      parsedResponse = {
        topic: "Response Processing",
        summary: llmResponse,
        confidence: "medium",
        sources_used: results.length
      };
    }

    res.json({
      query,
      response: parsedResponse,
      context_sources: results.length,
      retrieved_chunks: results.map((result, idx) => ({
        text: result.document.text.substring(0, 200) + '...',
        metadata: result.document.metadata || {},
        similarity: result.similarity || 0
      }))
    });

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({ error: 'Failed to process query' });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const stats = vectorStore.getStats();
    res.json({
      documents_indexed: stats.documentCount,
      vector_database: stats.isInitialized ? 'connected' : 'fallback_mode',
      llm_service: openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'demo-key' ? 'connected' : 'demo_mode',
      embedding_dimension: stats.embeddingDimension,
      embeddings_enabled: stats.isInitialized,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

app.delete('/api/documents/clear', async (req, res) => {
  try {
    vectorStore.clear();
    
    res.json({
      status: 'success',
      message: 'Knowledge base cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing knowledge base:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve static files (React app)
app.use(express.static('dist'));

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    await initializeVectorStore();
    
    app.listen(PORT, () => {
      console.log(`🚀 RAG System running on port ${PORT}`);
      console.log(`📱 Frontend: http://localhost:${PORT}`);
      console.log(`🔧 API: http://localhost:${PORT}/api`);
      console.log(`💡 Add your OpenAI API key to .env for full functionality`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();