import { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  Eye,
  List,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  BarChart3,
  Grid3X3,
  Layers,
  Edit2,
  X,
  Trash2
} from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import { useTaskStore } from '../stores/taskStore';
import { useViewStore } from '../stores/viewStore';
import { NewTaskDialog } from './NewTaskDialog';
import type { TaskStatus, TaskPriority, Task, Theme } from '../types/data';

type ViewType = 'all' | 'by-theme' | 'ongoing' | 'analytics';
type SortOption = 'name' | 'priority' | 'status' | 'created' | 'updated';
type FilterOption = 'all' | 'pending' | 'in progress' | 'done' | 'blocked' | 'postponed' | 'next';

const STATUS_CONFIG = {
  'pending': { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  'in progress': { icon: AlertTriangle, color: 'text-blue-600', bg: 'bg-blue-100' },
  'done': { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  'blocked': { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  'postponed': { icon: Calendar, color: 'text-gray-600', bg: 'bg-gray-100' },
  'next': { icon: Eye, color: 'text-purple-600', bg: 'bg-purple-100' },
};

const PRIORITY_ORDER = { 'top': 4, 'high': 3, 'medium': 2, 'low': 1 };

export function TaskManagement() {
  const { themes } = useThemeStore();
  const { tasks, updateTask, deleteTask, getTasksByTheme } = useTaskStore();
  const { showCreateTaskDialog, preselectedThemeId, closeCreateTaskDialog, openCreateTaskDialog } = useViewStore();

  const [currentView, setCurrentView] = useState<ViewType>('all');

  // Separate filter states for each view
  const [allTasksFilters, setAllTasksFilters] = useState({
    searchQuery: '',
    sortBy: 'created' as SortOption,
    filterBy: 'all' as FilterOption,
    selectedThemeFilter: 'all'
  });

  const [ongoingFilters, setOngoingFilters] = useState({
    searchQuery: '',
    sortBy: 'created' as SortOption,
    selectedThemeFilter: 'all'
  });

  const [themeViewFilters, setThemeViewFilters] = useState({
    searchQuery: '',
    sortBy: 'created' as SortOption,
    filterBy: 'all' as FilterOption,
    showCompletedTasks: false
  });

  // Edit state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskReferences, setEditTaskReferences] = useState('');
  const [editTaskThemeId, setEditTaskThemeId] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState<TaskPriority>('medium');
  const [editThemeName, setEditThemeName] = useState('');
  const [editThemeColor, setEditThemeColor] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ taskId: string; taskName: string } | null>(null);

  // New theme creation state
  const [showCreateThemeDialog, setShowCreateThemeDialog] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeColor, setNewThemeColor] = useState('#3B82F6');

  // Add keyboard event listeners for closing modals with Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showCreateTaskDialog) {
          closeCreateTaskDialog();
        } else if (editingTask) {
          setEditingTask(null);
        } else if (editingTheme) {
          setEditingTheme(null);
        } else if (showCreateThemeDialog) {
          setShowCreateThemeDialog(false);
        } else if (deleteConfirmation) {
          setDeleteConfirmation(null);
        }
      }
    };

    if (showCreateTaskDialog || editingTask || editingTheme || showCreateThemeDialog || deleteConfirmation) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [showCreateTaskDialog, editingTask, editingTheme, showCreateThemeDialog, deleteConfirmation, closeCreateTaskDialog]);

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    const filtered = tasks.filter(task => {
      // Text search - now includes references with null check
      if (allTasksFilters.searchQuery && !(
        task.name.toLowerCase().includes(allTasksFilters.searchQuery.toLowerCase()) ||
        (task.references && task.references.toLowerCase().includes(allTasksFilters.searchQuery.toLowerCase()))
      )) {
        return false;
      }

      // Status filter
      if (allTasksFilters.filterBy !== 'all' && task.status !== allTasksFilters.filterBy) {
        return false;
      }

      // Theme filter
      if (allTasksFilters.selectedThemeFilter !== 'all' && task.themeId !== allTasksFilters.selectedThemeFilter) {
        return false;
      }

      return true;
    });

    // Sort tasks
    filtered.sort((a, b) => {
      switch (allTasksFilters.sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'priority':
          return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
        case 'status':
          return a.status.localeCompare(b.status);
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'updated':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        default:
          return 0;
      }
    });

    return filtered;
  }, [tasks, allTasksFilters]);

  // Get ongoing tasks (in progress and next, with proper status grouping)
  const ongoingTasks = useMemo(() => {
    const inProgressTasks = tasks.filter(task => task.status === 'in progress');
    const nextTasks = tasks.filter(task => task.status === 'next');

    // Sort each group by the selected sort option
    const sortTasks = (tasksToSort: Task[]) => {
      return [...tasksToSort].sort((a, b) => {
        switch (ongoingFilters.sortBy) {
          case 'name':
            return a.name.localeCompare(b.name);
          case 'priority':
            return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
          case 'status':
            return a.status.localeCompare(b.status);
          case 'created':
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case 'updated':
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
          default:
            return 0;
        }
      });
    };

    // Return ALL in progress tasks first, then ALL next tasks
    return [
      ...sortTasks(inProgressTasks),
      ...sortTasks(nextTasks)
    ];
  }, [tasks, ongoingFilters]);

  // Analytics data
  const analytics = useMemo(() => {
    const statusCounts = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<TaskStatus, number>);

    const priorityCounts = tasks.reduce((acc, task) => {
      acc[task.priority] = (acc[task.priority] || 0) + 1;
      return acc;
    }, {} as Record<TaskPriority, number>);

    const themeCounts = tasks.reduce((acc, task) => {
      const theme = themes.find(t => t.id === task.themeId);
      const themeName = theme?.name || 'Unknown';
      acc[themeName] = (acc[themeName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const completionRate = tasks.length > 0 ? (statusCounts.done || 0) / tasks.length * 100 : 0;

    return { statusCounts, priorityCounts, themeCounts, completionRate };
  }, [tasks, themes]);

  // Edit handlers
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setEditTaskName(task.name);
    setEditTaskReferences(task.references || ''); // Provide empty string fallback
    setEditTaskThemeId(task.themeId);
    setEditTaskPriority(task.priority);
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTaskName.trim() || !editTaskThemeId) return;

    try {
      updateTask(editingTask.id, {
        name: editTaskName.trim(),
        references: (editTaskReferences || '').trim(), // Safe trim with fallback
        themeId: editTaskThemeId,
        priority: editTaskPriority,
      });
      setEditingTask(null);
      setEditTaskName('');
      setEditTaskReferences('');
      setEditTaskThemeId('');
      setEditTaskPriority('medium');
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const handleEditTheme = (theme: Theme) => {
    setEditingTheme(theme);
    setEditThemeName(theme.name);
    setEditThemeColor(theme.color);
  };

  const handleUpdateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTheme || !editThemeName.trim() || !editThemeColor) return;

    try {
      // We need to add updateTheme method to themeStore
      const { updateTheme } = useThemeStore.getState();
      updateTheme(editingTheme.id, {
        name: editThemeName.trim(),
        color: editThemeColor,
      });
      setEditingTheme(null);
      setEditThemeName('');
      setEditThemeColor('');
    } catch (error) {
      console.error('Failed to update theme:', error);
    }
  };

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThemeName.trim() || !newThemeColor) return;

    try {
      const { createTheme } = useThemeStore.getState();
      createTheme({
        name: newThemeName.trim(),
        color: newThemeColor,
      });
      setShowCreateThemeDialog(false);
      setNewThemeName('');
      setNewThemeColor('#3B82F6');
    } catch (error) {
      console.error('Failed to create theme:', error);
    }
  };

  const renderTaskCard = (task: Task) => {
    const theme = themes.find(t => t.id === task.themeId);
    const StatusIcon = STATUS_CONFIG[task.status].icon;

    return (
      <div key={task.id} className="bg-white/80 backdrop-blur-sm border border-white/20 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 flex-1">
            {theme && (
              <div
                className="w-4 h-4 rounded-full border border-white shadow-sm flex-shrink-0"
                style={{ backgroundColor: theme.color }}
              />
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-900 truncate">{task.name}</h3>
              <p className="text-sm text-gray-500">{theme?.name || 'Unknown Theme'}</p>
            </div>
          </div>
          <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${STATUS_CONFIG[task.status].bg} ${STATUS_CONFIG[task.status].color}`}>
            <StatusIcon className="w-3 h-3" />
            <span className="capitalize">{task.status}</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              task.priority === 'top' ? 'bg-red-100 text-red-700' :
              task.priority === 'high' ? 'bg-orange-100 text-orange-700' :
              task.priority === 'medium' ? 'bg-blue-100 text-blue-700' :
              'bg-gray-100 text-gray-700'
            }`}>
              {task.priority.toUpperCase()}
            </span>
            <span className="text-gray-500">
              {new Date(task.createdAt).toLocaleDateString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={task.status}
              onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
              style={{ minWidth: '110px' }}
            >
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="done">Done</option>
              <option value="blocked">Blocked</option>
              <option value="postponed">Postponed</option>
              <option value="next">Next</option>
            </select>
            <button
              onClick={() => handleEditTask(task)}
              className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs px-2 py-1 rounded hover:bg-blue-50 transition-colors"
            >
              <Edit2 className="w-3 h-3" />
              Edit
            </button>
            <button
              onClick={() => setDeleteConfirmation({ taskId: task.id, taskName: task.name })}
              className="flex items-center gap-1 text-red-600 hover:text-red-700 text-xs px-2 py-1 rounded hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* View Navigation */}
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCurrentView('all')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'all'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white/80 text-gray-700 hover:bg-white border border-white/20'
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
            All Tasks ({filteredAndSortedTasks.length})
          </button>
          <button
            onClick={() => setCurrentView('by-theme')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'by-theme'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white/80 text-gray-700 hover:bg-white border border-white/20'
            }`}
          >
            <Layers className="w-4 h-4" />
            By Theme
          </button>
          <button
            onClick={() => setCurrentView('ongoing')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'ongoing'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white/80 text-gray-700 hover:bg-white border border-white/20'
            }`}
          >
            <Clock className="w-4 h-4" />
            Ongoing ({ongoingTasks.length})
          </button>
          <button
            onClick={() => setCurrentView('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              currentView === 'analytics'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white/80 text-gray-700 hover:bg-white border border-white/20'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Analytics
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openCreateTaskDialog()}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
          <button
            onClick={() => setShowCreateThemeDialog(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            <Plus className="w-4 h-4" />
            New Theme
          </button>
        </div>
      </div>

      {/* Filters and Search (for task views) */}
      {currentView !== 'analytics' && (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={
                  currentView === 'all' ? allTasksFilters.searchQuery :
                  currentView === 'ongoing' ? ongoingFilters.searchQuery :
                  themeViewFilters.searchQuery
                }
                onChange={(e) => {
                  if (currentView === 'all') {
                    setAllTasksFilters({ ...allTasksFilters, searchQuery: e.target.value });
                  } else if (currentView === 'ongoing') {
                    setOngoingFilters({ ...ongoingFilters, searchQuery: e.target.value });
                  } else if (currentView === 'by-theme') {
                    setThemeViewFilters({ ...themeViewFilters, searchQuery: e.target.value });
                  }
                }}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter - Only for All Tasks and Backlog */}
            {currentView !== 'ongoing' && (
              <select
                value={currentView === 'all' ? allTasksFilters.filterBy : themeViewFilters.filterBy}
                onChange={(e) => {
                  if (currentView === 'all') {
                    setAllTasksFilters({ ...allTasksFilters, filterBy: e.target.value as FilterOption });
                  } else if (currentView === 'by-theme') {
                    setThemeViewFilters({ ...themeViewFilters, filterBy: e.target.value as FilterOption });
                  }
                }}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="in progress">In Progress</option>
                <option value="done">Done</option>
                <option value="blocked">Blocked</option>
                <option value="postponed">Postponed</option>
                <option value="next">Next</option>
              </select>
            )}

            {/* Theme Filter - Only for All Tasks and Ongoing */}
            {currentView !== 'by-theme' && (
              <select
                value={currentView === 'all' ? allTasksFilters.selectedThemeFilter : ongoingFilters.selectedThemeFilter}
                onChange={(e) => {
                  if (currentView === 'all') {
                    setAllTasksFilters({ ...allTasksFilters, selectedThemeFilter: e.target.value });
                  } else if (currentView === 'ongoing') {
                    setOngoingFilters({ ...ongoingFilters, selectedThemeFilter: e.target.value });
                  }
                }}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Themes</option>
                {themes.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </select>
            )}

            {/* Sort */}
            <select
              value={
                currentView === 'all' ? allTasksFilters.sortBy :
                currentView === 'ongoing' ? ongoingFilters.sortBy :
                themeViewFilters.sortBy
              }
              onChange={(e) => {
                if (currentView === 'all') {
                  setAllTasksFilters({ ...allTasksFilters, sortBy: e.target.value as SortOption });
                } else if (currentView === 'ongoing') {
                  setOngoingFilters({ ...ongoingFilters, sortBy: e.target.value as SortOption });
                } else if (currentView === 'by-theme') {
                  setThemeViewFilters({ ...themeViewFilters, sortBy: e.target.value as SortOption });
                }
              }}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              style={{ minWidth: '165px' }}
            >
              <option value="created">Sort by Created</option>
              <option value="updated">Sort by Updated</option>
              <option value="name">Sort by Name</option>
              <option value="priority">Sort by Priority</option>
              <option value="status">Sort by Status</option>
            </select>
          </div>
        </div>
      )}

      {/* Content based on current view */}
      {currentView === 'all' && (
        <div className="space-y-4">
          {filteredAndSortedTasks.length === 0 ? (
            <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-xl border border-white/20">
              <List className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {allTasksFilters.searchQuery || allTasksFilters.filterBy !== 'all' || allTasksFilters.selectedThemeFilter !== 'all'
                  ? 'No tasks match your filters'
                  : 'No tasks yet'
                }
              </h3>
              <p className="text-gray-500">
                {allTasksFilters.searchQuery || allTasksFilters.filterBy !== 'all' || allTasksFilters.selectedThemeFilter !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Create your first task to get started'
                }
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredAndSortedTasks.map(renderTaskCard)}
            </div>
          )}
        </div>
      )}

      {currentView === 'by-theme' && (
        <div className="space-y-6">
          {themes.length === 0 ? (
            <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-xl border border-white/20">
              <Layers className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No themes yet</h3>
              <p className="text-gray-500">Create themes first to organize your tasks</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="showCompletedTasks"
                  checked={themeViewFilters.showCompletedTasks}
                  onChange={() => setThemeViewFilters({ ...themeViewFilters, showCompletedTasks: !themeViewFilters.showCompletedTasks })}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="showCompletedTasks" className="text-sm text-gray-700">
                  Show Completed Tasks
                </label>
              </div>
              {themes.map((theme) => {
                const themeTasks = getTasksByTheme(theme.id).filter(task => {
                  if (themeViewFilters.searchQuery && !(
                    task.name.toLowerCase().includes(themeViewFilters.searchQuery.toLowerCase()) ||
                    (task.references && task.references.toLowerCase().includes(themeViewFilters.searchQuery.toLowerCase()))
                  )) {
                    return false;
                  }
                  if (themeViewFilters.filterBy !== 'all' && task.status !== themeViewFilters.filterBy) {
                    return false;
                  }
                  if (!themeViewFilters.showCompletedTasks && task.status === 'done') {
                    return false;
                  }
                  return true;
                });

                return (
                  <div key={theme.id} className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-6 h-6 rounded-lg border-2 border-white shadow-sm"
                          style={{ backgroundColor: theme.color }}
                        />
                        <h3 className="text-lg font-semibold text-gray-900">{theme.name}</h3>
                        <span className="text-sm text-gray-500">({themeTasks.length} tasks)</span>
                      </div>
                      <button
                        onClick={() => handleEditTheme(theme)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm px-3 py-1 rounded hover:bg-blue-50 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit Theme
                      </button>
                    </div>

                    {themeTasks.length === 0 ? (
                      <p className="text-gray-500 py-4">No tasks in this theme</p>
                    ) : (
                      <div className="grid gap-3">
                        {themeTasks.map(renderTaskCard)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {currentView === 'ongoing' && (
        <div className="space-y-4">
          {ongoingTasks.length === 0 ? (
            <div className="text-center py-12 bg-white/80 backdrop-blur-sm rounded-xl border border-white/20">
              <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
              <p className="text-gray-500">No ongoing tasks at the moment</p>
            </div>
          ) : (
            <div className="space-y-4">
              {(() => {
                const filteredOngoingTasks = ongoingTasks.filter(task => {
                  if (ongoingFilters.searchQuery && !(
                    task.name.toLowerCase().includes(ongoingFilters.searchQuery.toLowerCase()) ||
                    (task.references && task.references.toLowerCase().includes(ongoingFilters.searchQuery.toLowerCase()))
                  )) {
                    return false;
                  }
                  if (ongoingFilters.selectedThemeFilter !== 'all' && task.themeId !== ongoingFilters.selectedThemeFilter) {
                    return false;
                  }
                  return true;
                });

                const inProgressTasks = filteredOngoingTasks.filter(task => task.status === 'in progress');
                const nextTasks = filteredOngoingTasks.filter(task => task.status === 'next');

                return (
                  <>
                    {/* In Progress Tasks */}
                    {inProgressTasks.length > 0 && (
                      <div className="grid gap-4">
                        {inProgressTasks.map(renderTaskCard)}
                      </div>
                    )}

                    {/* Separator between In Progress and Next tasks */}
                    {inProgressTasks.length > 0 && nextTasks.length > 0 && (
                      <div className="flex items-center justify-center my-6">
                        <div className="h-px bg-gray-600" style={{ width: '450px' }}></div>
                      </div>
                    )}

                    {/* Next Tasks */}
                    {nextTasks.length > 0 && (
                      <div className="grid gap-4">
                        {nextTasks.map(renderTaskCard)}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {currentView === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Overview Stats */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Total Tasks</h3>
              <p className="text-3xl font-bold text-gray-900">{tasks.length}</p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Completion Rate</h3>
              <p className="text-3xl font-bold text-green-600">{analytics.completionRate.toFixed(1)}%</p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Active Themes</h3>
              <p className="text-3xl font-bold text-blue-600">{themes.length}</p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Ongoing Tasks</h3>
              <p className="text-3xl font-bold text-orange-600">{ongoingTasks.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Distribution */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Distribution</h3>
              <div className="space-y-3">
                {Object.entries(analytics.statusCounts).map(([status, count]) => {
                  const StatusIcon = STATUS_CONFIG[status as TaskStatus].icon;
                  const percentage = tasks.length > 0 ? (count / tasks.length * 100).toFixed(1) : '0';

                  return (
                    <div key={status} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${STATUS_CONFIG[status as TaskStatus].bg} ${STATUS_CONFIG[status as TaskStatus].color}`}>
                          <StatusIcon className="w-3 h-3" />
                          <span className="capitalize">{status}</span>
                        </div>
                        <span className="text-sm text-gray-600">{count} tasks</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Priority Distribution */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Priority Distribution</h3>
              <div className="space-y-3">
                {Object.entries(analytics.priorityCounts).map(([priority, count]) => {
                  const percentage = tasks.length > 0 ? (count / tasks.length * 100).toFixed(1) : '0';

                  return (
                    <div key={priority} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          priority === 'top' ? 'bg-red-100 text-red-700' :
                          priority === 'high' ? 'bg-orange-100 text-orange-700' :
                          priority === 'medium' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {priority.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-600">{count} tasks</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Theme Distribution */}
            <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-white/20 p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tasks by Theme</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(analytics.themeCounts).map(([themeName, count]) => {
                  const theme = themes.find(t => t.name === themeName);
                  const percentage = tasks.length > 0 ? (count / tasks.length * 100).toFixed(1) : '0';

                  return (
                    <div key={themeName} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {theme && (
                          <div
                            className="w-4 h-4 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: theme.color }}
                          />
                        )}
                        <div>
                          <span className="text-sm font-medium text-gray-900">{themeName}</span>
                          <p className="text-xs text-gray-600">{count} tasks</p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {showCreateTaskDialog && (
        <NewTaskDialog
          isOpen={showCreateTaskDialog}
          onClose={closeCreateTaskDialog}
          preselectedThemeId={preselectedThemeId}
        />
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setEditingTask(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Edit Task</h3>
              <button
                onClick={() => setEditingTask(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task Name *
                </label>
                <input
                  type="text"
                  value={editTaskName}
                  onChange={(e) => setEditTaskName(e.target.value)}
                  placeholder="Enter task name..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  References
                </label>
                <textarea
                  value={editTaskReferences}
                  onChange={(e) => setEditTaskReferences(e.target.value)}
                  placeholder="Add links and references..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme *
                </label>
                <select
                  value={editTaskThemeId}
                  onChange={(e) => setEditTaskThemeId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  value={editTaskPriority}
                  onChange={(e) => setEditTaskPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="top">Top</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Update Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Theme Modal */}
      {editingTheme && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setEditingTheme(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Edit Theme</h3>
              <button
                onClick={() => setEditingTheme(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTheme} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme Name *
                </label>
                <input
                  type="text"
                  value={editThemeName}
                  onChange={(e) => setEditThemeName(e.target.value)}
                  placeholder="Enter theme name..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color *
                </label>

                <div className="flex items-center gap-2">
                  {/* Color picker */}
                  <input
                    type="color"
                    value={newThemeColor}
                    onChange={(e) => setNewThemeColor(e.target.value)}
                    className="w-7 h-7 border border-gray-200 rounded-md cursor-pointer flex-shrink-0"
                  />

                  {/* Hex input */}
                  <input
                    type="text"
                    value={newThemeColor}
                    onChange={(e) => setNewThemeColor(e.target.value)}
                    placeholder="#3B82F6"
                    className="w-20 px-2 py-1.5 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm flex-shrink-0"
                    pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                  />

                  {/* Suggested Colors */}
                  {(() => {
                    const usedColors = themes.map(theme => theme.color.toLowerCase());
                    const allColors = [
                      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316',
                      '#06B6D4', '#84CC16', '#EC4899', '#6B7280', '#1F2937', '#7C3AED',
                      '#DC2626', '#059669', '#D97706', '#7C2D12', '#BE185D', '#4338CA',
                      '#065F46', '#92400E', '#5B21B6', '#B45309', '#9333EA', '#0F766E'
                    ];
                    const availableColors = allColors.filter(color => !usedColors.includes(color.toLowerCase()));
                    const suggestedColors = availableColors.slice(0, 6);

                    return suggestedColors.length > 0 && (
                      <div className="flex gap-1">
                        {suggestedColors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setNewThemeColor(color)}
                            className={`w-7 h-7 rounded-md border-2 transition-all hover:scale-110 flex-shrink-0 ${
                              newThemeColor === color ? 'border-gray-900 scale-110' : 'border-gray-200'
                            }`}
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTheme(null)}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Update Theme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmation && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setDeleteConfirmation(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Task</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete "<span className="font-medium">{deleteConfirmation.taskName}</span>"? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmation(null)}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    deleteTask(deleteConfirmation.taskId);
                    setDeleteConfirmation(null);
                  }}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Theme Modal */}
      {showCreateThemeDialog && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowCreateThemeDialog(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Create New Theme</h3>
              <button
                onClick={() => setShowCreateThemeDialog(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTheme} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme Name *
                </label>
                <input
                  type="text"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  placeholder="Enter theme name..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color *
                </label>

                <div className="flex items-center gap-2">
                  {/* Color picker */}
                  <input
                    type="color"
                    value={newThemeColor}
                    onChange={(e) => setNewThemeColor(e.target.value)}
                    className="w-7 h-7 border border-gray-200 rounded-md cursor-pointer flex-shrink-0"
                  />

                  {/* Hex input */}
                  <input
                    type="text"
                    value={newThemeColor}
                    onChange={(e) => setNewThemeColor(e.target.value)}
                    placeholder="#3B82F6"
                    className="w-20 px-2 py-1.5 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm flex-shrink-0"
                    pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                  />

                  {/* Suggested Colors */}
                  {(() => {
                    const usedColors = themes.map(theme => theme.color.toLowerCase());
                    const allColors = [
                      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316',
                      '#06B6D4', '#84CC16', '#EC4899', '#6B7280', '#1F2937', '#7C3AED',
                      '#DC2626', '#059669', '#D97706', '#7C2D12', '#BE185D', '#4338CA',
                      '#065F46', '#92400E', '#5B21B6', '#B45309', '#9333EA', '#0F766E'
                    ];
                    const availableColors = allColors.filter(color => !usedColors.includes(color.toLowerCase()));
                    const suggestedColors = availableColors.slice(0, 6);

                    return suggestedColors.length > 0 && (
                      <div className="flex gap-1">
                        {suggestedColors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setNewThemeColor(color)}
                            className={`w-7 h-7 rounded-md border-2 transition-all hover:scale-110 flex-shrink-0 ${
                              newThemeColor === color ? 'border-gray-900 scale-110' : 'border-gray-200'
                            }`}
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateThemeDialog(false)}
                  className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Theme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}