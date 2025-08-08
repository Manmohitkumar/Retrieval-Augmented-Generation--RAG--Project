import React, { useState } from 'react';
import { Search, Loader2, MessageSquare, TrendingUp } from 'lucide-react';
import { QueryResult } from '../types';

interface QueryInterfaceProps {
  onQuery: (query: string) => Promise<QueryResult>;
}

export default function QueryInterface({ onQuery }: QueryInterfaceProps) {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<QueryResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const response = await onQuery(query);
      setResult(response);
    } catch (error) {
      console.error('Query error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
      <div className="p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-purple-100 p-2 rounded-lg">
            <MessageSquare className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Query Knowledge Base</h2>
            <p className="text-gray-600 text-sm">Ask questions and get structured JSON responses</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a question about your documents..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-gray-900 placeholder-gray-500"
            />
          </div>
          
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Search Knowledge Base</span>
              </>
            )}
          </button>
        </form>

        {result && (
          <div className="mt-8 space-y-6">
            <div className="border-t pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Response</h3>
                <div className="flex items-center space-x-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getConfidenceColor(result.response.confidence)}`}>
                    {result.response.confidence} confidence
                  </span>
                  <span className="text-sm text-gray-500">
                    {result.context_sources} sources
                  </span>
                </div>
              </div>

              <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-100">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-purple-900 mb-2 flex items-center">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Topic
                    </h4>
                    <p className="text-purple-800 font-medium">{result.response.topic}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-purple-900 mb-2">Summary</h4>
                    <p className="text-gray-700 leading-relaxed">{result.response.summary}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-purple-200">
                    <div>
                      <span className="text-sm text-purple-700 font-medium">Sources Used</span>
                      <p className="text-lg font-bold text-purple-900">{result.response.sources_used}</p>
                    </div>
                    <div>
                      <span className="text-sm text-purple-700 font-medium">Confidence</span>
                      <p className="text-lg font-bold text-purple-900 capitalize">{result.response.confidence}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {result.retrieved_chunks && result.retrieved_chunks.length > 0 && (
              <div className="border-t pt-6">
                <h4 className="font-semibold text-gray-900 mb-4">Retrieved Context</h4>
                <div className="space-y-3">
                  {result.retrieved_chunks.map((chunk, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium text-gray-700">
                          {chunk.metadata.filename || 'Unknown Document'}
                        </span>
                        <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded">
                          {(chunk.similarity * 100).toFixed(1)}% match
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">{chunk.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}