import React from 'react';
import { Brain, Database, Zap } from 'lucide-react';

export default function Header() {
  return (
    <div className="bg-gradient-to-r from-blue-900 via-purple-900 to-indigo-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm">
              <Brain className="h-8 w-8 text-blue-300" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
                RAG System
              </h1>
              <p className="text-blue-200 text-lg">
                Retrieval-Augmented Generation with Vector Database
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
              <div className="flex items-center space-x-3">
                <Database className="h-6 w-6 text-blue-300" />
                <div>
                  <h3 className="font-semibold text-white">Vector Search</h3>
                  <p className="text-blue-200 text-sm">Semantic similarity matching</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
              <div className="flex items-center space-x-3">
                <Brain className="h-6 w-6 text-purple-300" />
                <div>
                  <h3 className="font-semibold text-white">LLM Integration</h3>
                  <p className="text-blue-200 text-sm">Intelligent response generation</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
              <div className="flex items-center space-x-3">
                <Zap className="h-6 w-6 text-yellow-300" />
                <div>
                  <h3 className="font-semibold text-white">Structured Output</h3>
                  <p className="text-blue-200 text-sm">JSON-formatted responses</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}