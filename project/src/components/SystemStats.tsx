import { useState, useEffect } from 'react';
import { Activity, Database, Cpu, Trash2, RefreshCw } from 'lucide-react';
import { Stats } from '../types';
import { API_ENDPOINTS } from '../config';

interface SystemStatsProps {
  onClear: () => void;
}

export default function SystemStats({ onClear }: SystemStatsProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.STATS);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats({
        documents_indexed: 0,
        vector_database: 'disconnected',
        llm_service: 'disconnected',
        embedding_dimension: 0,
        embeddings_enabled: false,
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearKnowledgeBase = async () => {
    if (!confirm('Are you sure you want to clear the entire knowledge base? This action cannot be undone.')) {
      return;
    }

    setIsClearing(true);
    try {
      const response = await fetch(API_ENDPOINTS.CLEAR_DOCUMENTS, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        await fetchStats();
        onClear();
      }
    } catch (error) {
      console.error('Error clearing knowledge base:', error);
    } finally {
      setIsClearing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  if (!stats) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <Activity className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">System Status</h2>
              <p className="text-gray-600 text-sm">Real-time system metrics and health</p>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={fetchStats}
              disabled={isLoading}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Refresh stats"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            
            <button
              onClick={handleClearKnowledgeBase}
              disabled={isClearing}
              className="px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center space-x-2 text-sm"
              title="Clear knowledge base"
            >
              <Trash2 className="h-4 w-4" />
              <span>{isClearing ? 'Clearing...' : 'Clear All'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Documents</p>
                <p className="text-2xl font-bold text-blue-900">{stats.documents_indexed}</p>
              </div>
              <Database className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">Vector DB</p>
                <p className={`text-sm font-bold capitalize ${
                  stats.vector_database === 'connected' ? 'text-purple-900' :
                  stats.vector_database === 'fallback_mode' ? 'text-yellow-700' : 'text-red-700'
                }`}>
                  {stats.vector_database.replace('_', ' ')}
                </p>
              </div>
              <Database className="h-8 w-8 text-purple-600" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">LLM Service</p>
                <p className="text-sm font-bold text-green-900 capitalize">{stats.llm_service}</p>
              </div>
              <Cpu className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">Dimensions</p>
                <p className="text-2xl font-bold text-orange-900">{stats.embedding_dimension}</p>
              </div>
              <Activity className="h-8 w-8 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>Last updated: {new Date(stats.timestamp ?? '').toLocaleTimeString()}</span>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                stats.vector_database === 'disconnected' ? 'bg-red-400' :
                stats.vector_database === 'fallback_mode' ? 'bg-yellow-400 animate-pulse' : 'bg-green-400 animate-pulse'
              }`}></div>
              <span>
                {stats.vector_database === 'disconnected' ? 'System Offline' :
                 stats.vector_database === 'fallback_mode' ? 'Limited Mode' : 'System Online'}
              </span>
            </div>
          </div>
          
          {stats.vector_database === 'fallback_mode' && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-yellow-800 text-sm">
                ⚠️ Running in fallback mode: Embeddings disabled. Document search will use basic text matching.
              </p>
            </div>
          )}
          
          {stats.vector_database === 'disconnected' && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">
                🔴 Backend server is not responding. Please ensure the server is running with 'npm run server'.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}