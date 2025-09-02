import { CheckCircle, Loader2, Save, LogOut } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useDataStore } from '../stores/dataStore';

interface HeaderProps {
  isLoading: boolean;
  onSave: () => void;
}

export function Header({ isLoading, onSave }: HeaderProps) {
  const { hasUnsavedChanges } = useDataStore();

  return (
    <div className="bg-white/90 backdrop-blur-sm border-b border-gray-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and App Name */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-900" style={{ fontFamily: "'JetBrains Mono', 'Courier New', monospace" }}>
              TODO APP
            </h1>
          </div>

          {/* Save Status and Actions */}
          <div className="flex items-center gap-4">
            {/* Save Status */}
            <div className="flex items-center gap-3">
              <span className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
                hasUnsavedChanges
                  ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                  : 'bg-green-100 text-green-800 border border-green-200'
              }`}>
                {hasUnsavedChanges ? (
                  <>
                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                    Unsaved changes
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    All saved
                  </>
                )}
              </span>
              <button
                onClick={onSave}
                disabled={isLoading || !hasUnsavedChanges}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Save Now"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              </button>
            </div>

            {/* Sign Out Button */}
            <button
              onClick={async () => {
                try {
                  await useAuthStore.getState().logout(true); // Clear file handle on intentional logout
                } catch (error) {
                  console.error('Error during logout:', error);
                }
              }}
              className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}