import { useEffect, useState } from 'react';
import { Plus, Save, Loader2, CheckCircle, AlertCircle, Palette, List, Settings } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { useAuthStore, startAutoLock, stopAutoLock } from './stores/authStore';
import { useDataStore } from './stores/dataStore';
import { useThemeStore, THEME_COLORS } from './stores/themeStore';
import { useTaskStore } from './stores/taskStore';
import type { CreateThemeData, CreateTaskData, TaskStatus, TaskPriority } from './types/data';

function App() {
  const { isAuthenticated, updateActivity } = useAuthStore();
  const { isLoaded, hasUnsavedChanges, loadData, saveData, startAutoSave, stopAutoSave } = useDataStore();
  const { themes, createTheme, deleteTheme } = useThemeStore();
  const { tasks, createTask, updateTask, deleteTask, getTasksByTheme } = useTaskStore();

  const [activeTab, setActiveTab] = useState<'themes' | 'tasks'>('themes');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Theme form state
  const [newThemeName, setNewThemeName] = useState('');
  const [selectedColor, setSelectedColor] = useState(THEME_COLORS[0]);

  // Task form state
  const [newTaskName, setNewTaskName] = useState('');
  const [selectedThemeId, setSelectedThemeId] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');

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

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim() || !selectedThemeId) return;

    try {
      const taskData: CreateTaskData = {
        name: newTaskName.trim(),
        themeId: selectedThemeId,
        priority: taskPriority,
        status: 'pending',
      };

      createTask(taskData);
      setNewTaskName('');
      showStatus('success', 'Task created successfully');
    } catch (error) {
      showStatus('error', 'Failed to create task');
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

  const handleTaskStatusChange = (taskId: string, newStatus: TaskStatus) => {
    updateTask(taskId, { status: newStatus });
    showStatus('info', `Task status updated to ${newStatus}`);
  };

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
      <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Todo App - Phase 3 Complete! 📝
          </h1>
          <p className="text-lg text-gray-600 mb-4">
            Theme & Task Management with Encrypted Persistence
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

        {/* Tab Navigation */}
        <div className="flex justify-center mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-1 shadow-lg border border-white/20">
            <button
              onClick={() => setActiveTab('themes')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'themes'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Palette className="w-5 h-5" />
              Themes ({themes.length})
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'tasks'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <List className="w-5 h-5" />
              Tasks ({tasks.length})
            </button>
          </div>
        </div>

        {/* Content */}
        {activeTab === 'themes' ? (
          <div className="space-y-6">
            {/* Create Theme Form */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Theme</h2>
              <form onSubmit={handleCreateTheme} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Theme Name
                  </label>
                  <input
                    type="text"
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="Enter theme name..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Color
                  </label>
                  <div className="flex gap-2">
                    {THEME_COLORS.map((color) => (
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
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Theme
                </button>
              </form>
            </div>

            {/* Themes List */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Your Themes ({themes.length})
              </h2>
              {themes.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No themes yet. Create your first theme above!
                </p>
              ) : (
                <div className="grid gap-4">
                  {themes.map((theme) => {
                    const themeTasks = getTasksByTheme(theme.id);
                    return (
                      <div key={theme.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-6 h-6 rounded-lg border border-gray-200"
                            style={{ backgroundColor: theme.color }}
                          />
                          <div>
                            <h3 className="font-medium text-gray-900">{theme.name}</h3>
                            <p className="text-sm text-gray-500">
                              {themeTasks.length} task{themeTasks.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            deleteTheme(theme.id);
                            showStatus('info', `Theme "${theme.name}" deleted`);
                          }}
                          className="text-red-600 hover:text-red-700 font-medium text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Create Task Form */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Task</h2>
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Task Name
                  </label>
                  <input
                    type="text"
                    value={newTaskName}
                    onChange={(e) => setNewTaskName(e.target.value)}
                    placeholder="Enter task name..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Theme
                    </label>
                    <select
                      value={selectedThemeId}
                      onChange={(e) => setSelectedThemeId(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select a theme...</option>
                      {themes.map((theme) => (
                        <option key={theme.id} value={theme.id}>
                          {theme.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Priority
                    </label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="top">Top</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={themes.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Task
                </button>
                {themes.length === 0 && (
                  <p className="text-sm text-gray-500">
                    Create at least one theme first to add tasks.
                  </p>
                )}
              </form>
            </div>

            {/* Tasks List */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Your Tasks ({tasks.length})
              </h2>
              {tasks.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No tasks yet. Create your first task above!
                </p>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task) => {
                    const theme = themes.find(t => t.id === task.themeId);
                    return (
                      <div key={task.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          {theme && (
                            <div
                              className="w-4 h-4 rounded-full border border-gray-200"
                              style={{ backgroundColor: theme.color }}
                            />
                          )}
                          <div>
                            <h3 className="font-medium text-gray-900">{task.name}</h3>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span>{theme?.name || 'Unknown Theme'}</span>
                              <span className="capitalize">Priority: {task.priority}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={task.status}
                            onChange={(e) => handleTaskStatusChange(task.id, e.target.value as TaskStatus)}
                            className="text-sm border border-gray-200 rounded px-2 py-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="in progress">In Progress</option>
                            <option value="done">Done</option>
                            <option value="blocked">Blocked</option>
                            <option value="postponed">Postponed</option>
                            <option value="next">Next</option>
                          </select>
                          <button
                            onClick={() => {
                              deleteTask(task.id);
                              showStatus('info', `Task "${task.name}" deleted`);
                            }}
                            className="text-red-600 hover:text-red-700 font-medium text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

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
