import { useEffect, useState } from 'react';
import { Save, Upload, Shield, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { useAuthStore, startAutoLock, stopAutoLock } from './stores/authStore';

function App() {
  const [testData, setTestData] = useState<{
    message: string;
    timestamp: number;
    tasks?: Array<{ id: number; name: string; status: string; priority: string }>;
  }>({ message: 'Hello, encrypted world!', timestamp: Date.now() });
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const { isAuthenticated, updateActivity, saveAppData, loadAppData, getStorageInfo } = useAuthStore();

  // Set up activity tracking and auto-lock
  useEffect(() => {
    if (isAuthenticated) {
      startAutoLock();

      // Track user activity
      const handleActivity = () => updateActivity();

      const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
      events.forEach(event => {
        document.addEventListener(event, handleActivity, { passive: true });
      });

      return () => {
        events.forEach(event => {
          document.removeEventListener(event, handleActivity);
        });
      };
    } else {
      stopAutoLock();
    }
  }, [isAuthenticated, updateActivity]);

  const handleSaveData = async () => {
    try {
      setStatus({ type: 'info', message: 'Saving encrypted data...' });
      await saveAppData(testData);
      setStatus({ type: 'success', message: 'Data saved and encrypted successfully!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      setStatus({ type: 'error', message: `Save failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  const handleLoadData = async () => {
    try {
      setStatus({ type: 'info', message: 'Loading and decrypting data...' });
      const loadedData = await loadAppData();
      setTestData(loadedData);
      setStatus({ type: 'success', message: 'Data loaded and decrypted successfully!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      setStatus({ type: 'error', message: `Load failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
    }
  };

  const updateTestData = () => {
    setTestData({
      message: 'Updated encrypted message!',
      timestamp: Date.now(),
      tasks: [
        { id: 1, name: 'Test task 1', status: 'pending', priority: 'high' },
        { id: 2, name: 'Test task 2', status: 'in progress', priority: 'medium' },
      ]
    });
  };

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const storageInfo = getStorageInfo();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Todo App - Phase 2 Complete! 🔐
          </h1>
          <p className="text-lg text-gray-600">
            Encryption & Storage functionality is now working
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Encryption Demo */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
            <div className="flex items-center mb-4">
              <Shield className="w-6 h-6 text-green-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Encryption Demo</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Test Data (will be encrypted)
                </label>
                <pre className="bg-gray-50 p-3 rounded-lg text-sm overflow-auto max-h-32">
{JSON.stringify(testData, null, 2)}
                </pre>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={updateTestData}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  Update Data
                </button>
                <button
                  onClick={handleSaveData}
                  className="flex-1 flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Encrypted
                </button>
                <button
                  onClick={handleLoadData}
                  className="flex-1 flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Load Encrypted
                </button>
              </div>
            </div>
          </div>

          {/* Storage Info */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
            <div className="flex items-center mb-4">
              <FileText className="w-6 h-6 text-blue-600 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Storage Info</h2>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Storage Initialized:</span>
                <span className={`text-sm font-medium ${storageInfo.isInitialized ? 'text-green-600' : 'text-red-600'}`}>
                  {storageInfo.isInitialized ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Auth Method:</span>
                <span className="text-sm font-medium text-gray-900 capitalize">
                  {storageInfo.authMethod || 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">File System API:</span>
                <span className={`text-sm font-medium ${storageInfo.supportsFileSystemAPI ? 'text-green-600' : 'text-orange-600'}`}>
                  {storageInfo.supportsFileSystemAPI ? 'Supported' : 'Fallback Mode'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Has File:</span>
                <span className={`text-sm font-medium ${storageInfo.hasFile ? 'text-green-600' : 'text-gray-600'}`}>
                  {storageInfo.hasFile ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            {!storageInfo.supportsFileSystemAPI && (
              <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-xs text-orange-800">
                  <strong>Note:</strong> File System Access API not supported. Files will be downloaded/uploaded manually.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Status Messages */}
        {status && (
          <div className="mt-6">
            <div className={`p-4 rounded-xl border ${
              status.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : status.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}>
              <div className="flex items-center">
                {status.type === 'success' && <CheckCircle className="w-5 h-5 mr-2" />}
                {status.type === 'error' && <AlertCircle className="w-5 h-5 mr-2" />}
                {status.type === 'info' && <FileText className="w-5 h-5 mr-2" />}
                <p className="text-sm font-medium">{status.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Phase Progress */}
        <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Phase Progress</h2>
          <div className="space-y-2">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              <span className="text-sm text-gray-700">✅ Phase 1: WebAuthn/Passkey authentication</span>
            </div>
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
              <span className="text-sm text-gray-700">✅ Phase 2: Encryption & Storage system</span>
            </div>
            <div className="flex items-center">
              <div className="w-5 h-5 border-2 border-gray-300 rounded-full mr-2"></div>
              <span className="text-sm text-gray-500">⏳ Phase 3: Task & Theme management (Next)</span>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={() => useAuthStore.getState().logout()}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
