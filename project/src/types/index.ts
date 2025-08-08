export interface QueryResponse {
  topic: string;
  summary: string;
  confidence: 'high' | 'medium' | 'low';
  sources_used: number;
}

export interface RetrievedChunk {
  text: string;
  metadata: {
    filename?: string;
    chunk_index?: number;
    timestamp?: string;
  };
  similarity: number;
}

export interface QueryResult {
  query: string;
  response: QueryResponse;
  context_sources: number;
  retrieved_chunks: RetrievedChunk[];
}

export interface Document {
  id: string;
  content: string;
  length: number;
}

export interface Stats {
  documents_indexed: number;
  vector_database: string;
  llm_service: string;
  embedding_dimension: number;
  embeddings_enabled?: boolean;
  timestamp?: string;
}