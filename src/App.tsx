import { useEffect, useState } from 'react';
import { Plus, Save, Loader2, CheckCircle, AlertCircle, Palette, Settings, Clock, Grid3X3 } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { TaskView } from './components/TaskView';
import { TaskManagement } from './components/TaskManagement';
import { useAuthStore, startAutoLock, stopAutoLock } from './stores/authStore';
import { useDataStore } from './stores/dataStore';
import { useThemeStore, THEME_COLORS } from './stores/themeStore';
import { useTaskStore } from './stores/taskStore';
import { useViewStore, type ViewType } from './stores/viewStore';
import type { CreateThemeData } from './types/data';

function App() {
  const { isAuthenticated, updateActivity } = useAuthStore();
  const { isLoaded, hasUnsavedChanges, loadData, saveData, startAutoSave, stopAutoSave } = useDataStore();
  const { themes, createTheme } = useThemeStore();
  const { tasks } = useTaskStore();
  const { currentView, setView } = useViewStore();

  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Theme form state
  const [newThemeName, setNewThemeName] = useState('');
  const [selectedColor, setSelectedColor] = useState(THEME_COLORS[0]);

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

  // Initialize data when authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoaded) {
      const initData = async () => {
        setIsLoading(true);
        try {
          await loadData();
          startAutoSave();
          showStatus('success', 'Data loaded successfully');
        } catch (error) {
          showStatus('error', 'Failed to load data - starting fresh');
        } finally {
          setIsLoading(false);
        }
      };
      initData();
    }

    return () => {
      if (isAuthenticated) {
        stopAutoSave();
      }
    };
  }, [isAuthenticated, isLoaded]);

  const showStatus = (type: 'success' | 'error' | 'info', message: string) => {
    setStatus({ type, message });
    setTimeout(() => setStatus(null), 3000);
  };

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThemeName.trim()) return;

    try {
      const themeData: CreateThemeData = {
        name: newThemeName.trim(),
        color: selectedColor,
      };

      createTheme(themeData);
      setNewThemeName('');
      setSelectedColor(THEME_COLORS[0]);
      showStatus('success', 'Theme created successfully');
    } catch (error) {
      showStatus('error', 'Failed to create theme');
    }
  };

  const handleSaveData = async () => {
    setIsLoading(true);
    try {
      await saveData();
      showStatus('success', 'Data saved successfully');
    } catch (error) {
      showStatus('error', 'Failed to save data');
    } finally {
      setIsLoading(false);
    }
  };

  // Navigation items
  const navigationItems = [
    {
      id: 'ongoing' as ViewType,
      name: 'Ongoing',
      icon: Clock,
      description: 'Tasks in progress',
      count: tasks.filter(t => t.status === 'in progress').length,
    },
    {
      id: 'themes' as ViewType,
      name: 'Theme View',
      icon: Palette,
      description: 'Tasks organized by theme',
      count: themes.length,
    },
    {
      id: 'consolidated' as ViewType,
      name: 'All Tasks',
      icon: Grid3X3,
      description: 'Consolidated view of all tasks',
      count: tasks.length,
    },
    {
      id: 'management' as ViewType,
      name: 'Management',
      icon: Settings,
      description: 'Create & manage themes and tasks',
      count: null,
    },
  ];

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Todo App - Phase 4 Complete! 🚀
          </h1>
          <p className="text-lg text-gray-600 mb-4">
            Advanced Views with Filtering, Sorting & Search
          </p>

          {/* Save Status */}
          <div className="flex items-center justify-center gap-4 text-sm">
            <span className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              hasUnsavedChanges
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                : 'bg-green-100 text-green-800 border border-green-200'
            }`}>
              {hasUnsavedChanges ? (
                <>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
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
              onClick={handleSaveData}
              disabled={isLoading || !hasUnsavedChanges}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Now
            </button>
          </div>
        </div>

        {/* Navigation - Tab Style */}
        <div className="flex justify-center mb-8">
          <div className="bg-white/90 backdrop-blur-sm rounded-t-2xl shadow-lg border border-white/20 border-b-0">
            <div className="flex">
              {navigationItems.map((item, index) => {
                const isActive = currentView === item.id;
                const isFirst = index === 0;
                const isLast = index === navigationItems.length - 1;

                return (
                  <button
                    key={item.id}
                    onClick={() => setView(item.id)}
                    className={`relative group flex flex-col items-center gap-1 px-6 py-4 font-medium transition-all border-b-2 ${
                      isActive
                        ? 'bg-white text-blue-600 border-blue-600 shadow-sm z-10'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-white/50 border-transparent hover:border-gray-200'
                    } ${isFirst ? 'rounded-tl-2xl' : ''} ${isLast ? 'rounded-tr-2xl' : ''}`}
                  >
                    {/* Tab separator */}
                    {!isFirst && !isActive && (
                      <div className="absolute left-0 top-3 bottom-3 w-px bg-gray-200 group-hover:bg-gray-300" />
                    )}

                    {/* Icon and Title Row */}
                    <div className="flex items-center gap-2">
                      <item.icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'}`} />
                      <span className="text-sm font-semibold">{item.name}</span>
                    </div>

                    {/* Count Row */}
                    {item.count !== null && (
                      <div className={`text-xs ${isActive ? 'text-blue-500' : 'text-gray-500'}`}>
                        {item.count} {item.id === 'themes' ? 'themes' : 'tasks'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl rounded-tl-none shadow-xl border border-white/20 border-t-0 p-8 min-h-[600px]">
          {currentView === 'management' ? (
            <div className="space-y-8">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Theme & Task Management</h2>
                <p className="text-gray-600">Create and organize your themes and tasks</p>
              </div>

              <TaskManagement />

              {/* Quick Theme Creation */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Quick Theme Creation</h3>
                <form onSubmit={handleCreateTheme} className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={newThemeName}
                      onChange={(e) => setNewThemeName(e.target.value)}
                      placeholder="Enter theme name..."
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    {THEME_COLORS.slice(0, 6).map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`w-8 h-8 rounded-lg border-2 transition-all ${
                          selectedColor === color ? 'border-gray-900 scale-110' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Theme
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <TaskView viewType={currentView} />
          )}
        </div>

        {/* Status Messages */}
        {status && (
          <div className="fixed bottom-4 right-4 z-50">
            <div className={`p-4 rounded-xl border shadow-lg ${
              status.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : status.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}>
              <div className="flex items-center">
                {status.type === 'success' && <CheckCircle className="w-5 h-5 mr-2" />}
                {status.type === 'error' && <AlertCircle className="w-5 h-5 mr-2" />}
                {status.type === 'info' && <Settings className="w-5 h-5 mr-2" />}
                <p className="text-sm font-medium">{status.message}</p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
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
