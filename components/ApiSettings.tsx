import React, { useState, useEffect } from 'react';
import { ApiSettings as ApiSettingsType, ApiProvider } from '../types';
import { Settings, Key, Server, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getApiService } from '../services/apiService';

interface ApiSettingsProps {
  onSettingsChange: (settings: ApiSettingsType) => void;
  initialSettings?: ApiSettingsType;
}

export const ApiSettings: React.FC<ApiSettingsProps> = ({ 
  onSettingsChange, 
  initialSettings 
}) => {
  const [settings, setSettings] = useState<ApiSettingsType>(() => ({
    provider: 'google',
    googleApiKey: '',
    openrouterApiKey: '',
    openrouterModel: 'anthropic/claude-3-haiku',
    ...initialSettings
  }));

  const [testingConnection, setTestingConnection] = useState<'google' | 'openrouter' | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [customModel, setCustomModel] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('apiSettings');
    if (saved) {
      const savedSettings = JSON.parse(saved);
      setSettings(prev => ({ ...prev, ...savedSettings }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('apiSettings', JSON.stringify(settings));
    onSettingsChange(settings);
  }, [settings, onSettingsChange]);

  const updateSettings = (updates: Partial<ApiSettingsType>) => {
    setSettings(prev => ({ ...prev, ...updates }));
    setConnectionStatus('idle');
    setStatusMessage('');
  };

  const testConnection = async (provider: 'google' | 'openrouter') => {
    setTestingConnection(provider);
    setConnectionStatus('testing');
    setStatusMessage('Testing connection...');

    try {
      const testSettings = { ...settings, provider };
      const apiService = getApiService(testSettings);
      
      // Test with a simple translation request
      const testText = "Hello";
      const result = await apiService.findArabicTranslationForTerm(testText, "Test translation");
      
      if (result && result.trim() && result !== testText) {
        setConnectionStatus('success');
        setStatusMessage(`✅ Connection successful! Test translation: "Hello" → "${result}"`);
      } else {
        setConnectionStatus('error');
        setStatusMessage('❌ Connection failed: No valid translation received');
      }
    } catch (error: any) {
      setConnectionStatus('error');
      let errorMessage = '❌ Connection failed: ';
      
      if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
        errorMessage += 'API quota exceeded or rate limit reached';
      } else if (error.message?.includes('API key') || error.message?.includes('invalid')) {
        errorMessage += 'Invalid API key';
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        errorMessage += 'Network error - check your connection';
      } else {
        errorMessage += error.message || 'Unknown error';
      }
      
      setStatusMessage(errorMessage);
    } finally {
      setTestingConnection(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Settings className="w-5 h-5" />
        <h2 className="text-xl font-semibold">API Settings</h2>
      </div>

      <div className="space-y-6">
        {/* Provider Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">API Provider</label>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => updateSettings({ provider: 'google' })}
              className={`p-4 rounded-lg border-2 transition-all ${
                settings.provider === 'google'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5" />
                <span className="font-medium">Google Gemini</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Free tier available
              </p>
            </button>

            <button
              onClick={() => updateSettings({ provider: 'openrouter' })}
              className={`p-4 rounded-lg border-2 transition-all ${
                settings.provider === 'openrouter'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5" />
                <span className="font-medium">OpenRouter</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Multiple models available
              </p>
            </button>
          </div>
        </div>

        {/* Google API Key */}
        {settings.provider === 'google' && (
          <div>
            <label className="block text-sm font-medium mb-2">
              <Key className="inline w-4 h-4 mr-1" />
              Google Gemini API Key
            </label>
            <input
              type="password"
              value={settings.googleApiKey}
              onChange={(e) => updateSettings({ googleApiKey: e.target.value })}
              placeholder="Enter your Google Gemini API key"
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <button
              onClick={() => testConnection('google')}
              disabled={!settings.googleApiKey.trim() || testingConnection === 'google'}
              className="mt-2 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {testingConnection === 'google' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Test Connection
                </>
              )}
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Get your key from{' '}
              <a 
                href="https://makersuite.google.com/app/apikey" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
              >
                Google AI Studio
              </a>
            </p>
          </div>
        )}

        {/* OpenRouter API Key */}
        {settings.provider === 'openrouter' && (
          <div>
            <label className="block text-sm font-medium mb-2">
              <Key className="inline w-4 h-4 mr-1" />
              OpenRouter API Key
            </label>
            <input
              type="password"
              value={settings.openrouterApiKey}
              onChange={(e) => updateSettings({ openrouterApiKey: e.target.value })}
              placeholder="Enter your OpenRouter API key"
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <button
              onClick={() => testConnection('openrouter')}
              disabled={!settings.openrouterApiKey.trim() || testingConnection === 'openrouter'}
              className="mt-2 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {testingConnection === 'openrouter' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Test Connection
                </>
              )}
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Get your key from{' '}
              <a 
                href="https://openrouter.ai/keys" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
              >
                OpenRouter
              </a>
            </p>
          </div>
        )}

        {/* OpenRouter Model Selection */}
        {settings.provider === 'openrouter' && (
          <div>
            <label className="block text-sm font-medium mb-2">Model Selection</label>
            <div className="space-y-2">
              <select
                value={settings.openrouterModel}
                onChange={(e) => updateSettings({ openrouterModel: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="anthropic/claude-3-haiku">Claude 3 Haiku (Fast)</option>
                <option value="anthropic/claude-3-sonnet">Claude 3 Sonnet</option>
                <option value="openai/gpt-4">GPT-4</option>
                <option value="openai/gpt-4-turbo">GPT-4 Turbo</option>
                <option value="openai/gpt-3.5-turbo">GPT-3.5 Turbo</option>
                <option value="meta-llama/llama-3.1-8b-instruct">Llama 3.1 8B</option>
                <option value="meta-llama/llama-3.1-70b-instruct">Llama 3.1 70B</option>
                <option value="google/gemini-2.0-flash-exp">Gemini 2.0 Flash (Experimental)</option>
                <option value="custom">Custom Model (Enter Below)</option>
              </select>
              
              {settings.openrouterModel === 'custom' && (
                <input
                  type="text"
                  value={customModel}
                  onChange={(e) => {
                    setCustomModel(e.target.value);
                    updateSettings({ openrouterModel: e.target.value });
                  }}
                  placeholder="Enter custom model name (e.g., google/gemini-2.0-flash-001)"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              )}
            </div>
            
            <div className="mt-2">
              <button
                onClick={() => {
                  // Toggle between custom and predefined
                  if (settings.openrouterModel === 'custom') {
                    updateSettings({ openrouterModel: 'anthropic/claude-3-haiku' });
                    setCustomModel('');
                  } else {
                    updateSettings({ openrouterModel: 'custom' });
                  }
                }}
                className="text-xs text-blue-500 hover:text-blue-600 underline"
              >
                {settings.openrouterModel === 'custom' ? 'Use predefined models' : 'Or enter custom model name'}
              </button>
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              💡 You can use any model from{' '}
              <a 
                href="https://openrouter.ai/models" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-500 hover:underline"
              >
                OpenRouter Models
              </a>
            </p>
          </div>
        )}

        {/* Connection Status */}
        {statusMessage && (
          <div className={`p-4 rounded-lg border ${
            connectionStatus === 'success' 
              ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
              : connectionStatus === 'error'
              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'
              : 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300'
          }`}>
            <div className="flex items-center gap-2">
              {connectionStatus === 'success' && <CheckCircle className="w-5 h-5" />}
              {connectionStatus === 'error' && <XCircle className="w-5 h-5" />}
              {connectionStatus === 'testing' && <Loader2 className="w-5 h-5 animate-spin" />}
              <span className="text-sm">{statusMessage}</span>
            </div>
          </div>
        )}

        {/* Usage Tips */}
        <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4">
          <h3 className="font-medium mb-2">💡 Usage Tips</h3>
          <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
            <li>• Test your API key before using Deep Scan or Translate features</li>
            <li>• Google Gemini has a free tier with daily limits</li>
            <li>• OpenRouter offers multiple models with different pricing</li>
            <li>• If you hit rate limits, wait a few minutes and try again</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
