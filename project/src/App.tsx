import { useState } from 'react';
import Header from './components/Header';
import DocumentUploader from './components/DocumentUploader';
import QueryInterface from './components/QueryInterface';
import SystemStats from './components/SystemStats';
import { QueryResult } from './types';
import { API_ENDPOINTS } from './config';

function App() {
  const [refreshStats, setRefreshStats] = useState(0);

  const handleUploadSuccess = () => {
    setRefreshStats(prev => prev + 1);
  };

  const handleClear = () => {
    setRefreshStats(prev => prev + 1);
  };

  const handleQuery = async (query: string): Promise<QueryResult> => {
    const response = await fetch(API_ENDPOINTS.QUERY, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, max_results: 3 }),
    });

    if (!response.ok) {
      throw new Error('Query failed');
    }

    return response.json();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Document Management & Stats */}
          <div className="lg:col-span-1 space-y-8">
            <DocumentUploader onUploadSuccess={handleUploadSuccess} />
            <SystemStats key={refreshStats} onClear={handleClear} />
          </div>
          
          {/* Right Column - Query Interface */}
          <div className="lg:col-span-2">
            <QueryInterface onQuery={handleQuery} />
          </div>
        </div>
        
        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-gray-200">
          <div className="text-center text-gray-500">
            <p className="text-sm">
              RAG System - Combining Vector Search with Large Language Models
            </p>
            <p className="text-xs mt-2">
              Built with React, Express, Transformers.js, and OpenAI API
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;