import { useEffect } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { useAuthStore, startAutoLock, stopAutoLock } from './stores/authStore';

function App() {
  const { isAuthenticated, updateActivity } = useAuthStore();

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

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            Todo App - Phase 1 Complete!
          </h1>
          <div className="bg-white rounded-lg shadow p-6 max-w-md mx-auto">
            <h2 className="text-xl font-semibold text-green-600 mb-4">
              ✅ Authentication Working
            </h2>
            <p className="text-gray-600 mb-4">
              You've successfully authenticated with your passkey. The basic authentication system is now complete.
            </p>
            <p className="text-sm text-gray-500">
              Next: Phase 2 will add encryption and file storage capabilities.
            </p>
            <button
              onClick={() => useAuthStore.getState().logout()}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
