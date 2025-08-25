import React, { useState, useMemo } from 'react';
import { Search, Filter, SortAsc, SortDesc, Calendar, Flag, CheckCircle, Circle, Clock, XCircle, Pause, ArrowRight, Eye, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTaskStore } from '../stores/taskStore';
import { useThemeStore } from '../stores/themeStore';
import type { Task, TaskStatus, TaskPriority } from '../types/data';

interface TaskViewProps {
  viewType: 'themes' | 'consolidated' | 'ongoing';
}

type SortField = 'name' | 'status' | 'priority' | 'createdAt' | 'updatedAt' | 'theme';
type SortDirection = 'asc' | 'desc';

interface FilterOptions {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  themeId?: string[];
  searchQuery?: string;
}

const PRIORITY_ORDER = { top: 4, high: 3, medium: 2, low: 1 };
const STATUS_ORDER = {
  'in progress': 6,
  next: 5,
  pending: 4,
  blocked: 3,
  postponed: 2,
  done: 1
};

// Status badge configuration matching TaskManagement component
const STATUS_CONFIG = {
  'pending': { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  'in progress': { icon: AlertTriangle, color: 'text-blue-600', bg: 'bg-blue-100' },
  'done': { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  'blocked': { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  'postponed': { icon: Calendar, color: 'text-gray-600', bg: 'bg-gray-100' },
  'next': { icon: Eye, color: 'text-purple-600', bg: 'bg-purple-100' },
};

const STATUS_ICONS = {
  pending: Circle,
  'in progress': Clock,
  done: CheckCircle,
  blocked: XCircle,
  postponed: Pause,
  next: ArrowRight,
};

const STATUS_COLORS = {
  pending: 'text-gray-500',
  'in progress': 'text-blue-500',
  done: 'text-green-500',
  blocked: 'text-red-500',
  postponed: 'text-yellow-500',
  next: 'text-purple-500',
};

const PRIORITY_COLORS = {
  low: 'text-gray-400',
  medium: 'text-blue-400',
  high: 'text-orange-400',
  top: 'text-red-500',
};

export const TaskView: React.FC<TaskViewProps> = ({ viewType }) => {
  const { tasks, updateTask, deleteTask } = useTaskStore();
  const { themes, getTheme } = useThemeStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('priority');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filters, setFilters] = useState<FilterOptions>({});
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ taskId: string; taskName: string } | null>(null);

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filteredTasks = tasks;

    // Apply view-specific filtering
    if (viewType === 'ongoing') {
      filteredTasks = tasks.filter(task => task.status === 'in progress');
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filteredTasks = filteredTasks.filter(task =>
        task.name.toLowerCase().includes(query) ||
        task.notes.toLowerCase().includes(query) ||
        getTheme(task.themeId)?.name.toLowerCase().includes(query)
      );
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      filteredTasks = filteredTasks.filter(task => filters.status!.includes(task.status));
    }

    // Apply priority filter
    if (filters.priority && filters.priority.length > 0) {
      filteredTasks = filteredTasks.filter(task => filters.priority!.includes(task.priority));
    }

    // Apply theme filter
    if (filters.themeId && filters.themeId.length > 0) {
      filteredTasks = filteredTasks.filter(task => filters.themeId!.includes(task.themeId));
    }

    // Sort tasks
    const sortedTasks = [...filteredTasks].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'status':
          aValue = STATUS_ORDER[a.status];
          bValue = STATUS_ORDER[b.status];
          break;
        case 'priority':
          aValue = PRIORITY_ORDER[a.priority];
          bValue = PRIORITY_ORDER[b.priority];
          break;
        case 'createdAt':
          aValue = a.createdAt;
          bValue = b.createdAt;
          break;
        case 'updatedAt':
          aValue = a.updatedAt;
          bValue = b.updatedAt;
          break;
        case 'theme':
          aValue = getTheme(a.themeId)?.name.toLowerCase() || '';
          bValue = getTheme(b.themeId)?.name.toLowerCase() || '';
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sortedTasks;
  }, [tasks, searchQuery, sortField, sortDirection, filters, viewType, getTheme]);

  // Group tasks by theme for theme view
  const groupedTasks = useMemo(() => {
    if (viewType !== 'themes') return null;

    const groups = new Map<string, { theme: any; tasks: Task[] }>();

    filteredAndSortedTasks.forEach(task => {
      const theme = getTheme(task.themeId);
      if (!groups.has(task.themeId)) {
        groups.set(task.themeId, { theme, tasks: [] });
      }
      groups.get(task.themeId)!.tasks.push(task);
    });

    return Array.from(groups.values()).sort((a, b) => {
      if (!a.theme && !b.theme) return 0;
      if (!a.theme) return 1;
      if (!b.theme) return -1;
      return a.theme.name.localeCompare(b.theme.name);
    });
  }, [filteredAndSortedTasks, viewType, getTheme]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    updateTask(taskId, { status: newStatus });
  };

  const toggleFilter = (type: keyof FilterOptions, value: string) => {
    setFilters(prev => {
      const currentValues = prev[type] as string[] || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter(v => v !== value)
        : [...currentValues, value];

      return {
        ...prev,
        [type]: newValues.length > 0 ? newValues : undefined
      };
    });
  };

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const getViewTitle = () => {
    switch (viewType) {
      case 'themes': return 'Tasks by Theme';
      case 'consolidated': return 'All Tasks';
      case 'ongoing': return 'Ongoing Tasks';
      default: return 'Tasks';
    }
  };

  const TaskCard: React.FC<{ task: Task; showTheme?: boolean }> = ({ task, showTheme = true }) => {
    const theme = getTheme(task.themeId);
    const statusConfig = STATUS_CONFIG[task.status];

    // Priority badge styles with consistent width
    const getPriorityBadgeStyle = (priority: TaskPriority) => {
      switch (priority) {
        case 'top':
          return 'bg-red-100 text-red-800 border-red-200';
        case 'high':
          return 'bg-orange-100 text-orange-800 border-orange-200';
        case 'medium':
          return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'low':
          return 'bg-gray-100 text-gray-600 border-gray-200';
        default:
          return 'bg-gray-100 text-gray-600 border-gray-200';
      }
    };

    return (
      <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {/* Priority badge with fixed width for alignment */}
              <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium border ${getPriorityBadgeStyle(task.priority)} flex-shrink-0 min-w-[3.5rem]`}>
                {task.priority.toUpperCase()}
              </span>

              {/* Status badge positioned right after priority */}
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.color} flex-shrink-0`}>
                <statusConfig.icon className="w-3 h-3" />
                <span className="capitalize">{task.status}</span>
              </div>

              <h3 className="font-medium text-gray-900 truncate text-sm">{task.name}</h3>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-500">
              {showTheme && theme && (
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-2.5 h-2.5 rounded-full border border-gray-300"
                    style={{ backgroundColor: theme.color }}
                  />
                  <span>{theme.name}</span>
                </div>
              )}
              {task.notes && (
                <span className="truncate max-w-xs">{task.notes}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 ml-3 flex-shrink-0">
            {/* Status dropdown */}
            <div className="relative z-10">
              <select
                value={task.status}
                onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                onMouseDown={(e) => e.stopPropagation()}
                onFocus={(e) => e.stopPropagation()}
                className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 relative z-20 cursor-pointer"
                style={{ minWidth: '110px' }}
              >
                <option value="pending">Pending</option>
                <option value="in progress">In Progress</option>
                <option value="next">Next</option>
                <option value="blocked">Blocked</option>
                <option value="postponed">Postponed</option>
                <option value="done">Done</option>
              </select>
            </div>

            {/* Only show delete button if not in ongoing view */}
            {viewType !== 'ongoing' && (
              <div className="relative z-10">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteConfirmation({ taskId: task.id, taskName: task.name });
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="text-red-500 hover:text-red-700 text-xs font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors relative z-20"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{getViewTitle()}</h1>
        <div className="text-sm text-gray-500">
          {filteredAndSortedTasks.length} task{filteredAndSortedTasks.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Search and Controls */}
      <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl p-4 shadow-sm">
        {viewType === 'ongoing' ? (
          // Simplified controls for ongoing tab - no search, only priority/status sort and filters
          <div className="flex items-center justify-center gap-4">
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as SortField)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
              style={{ minWidth: '165px' }}
            >
              <option value="priority">Sort by Priority</option>
              <option value="status">Sort by Status</option>
            </select>

            <button
              onClick={() => handleSort(sortField)}
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {sortDirection === 'asc' ?
                <SortAsc className="w-4 h-4" /> :
                <SortDesc className="w-4 h-4" />
              }
            </button>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 border rounded-lg transition-colors ${
                showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
            </button>
          </div>
        ) : (
          // Full controls for other tabs
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search tasks, notes, or themes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Sort Controls */}
            <div className="flex items-center gap-2">
              <select
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
                style={{ minWidth: '165px' }}
              >
                <option value="priority">Sort by Priority</option>
                <option value="status">Sort by Status</option>
                <option value="name">Sort by Name</option>
                <option value="theme">Sort by Theme</option>
                <option value="updatedAt">Sort by Updated</option>
                <option value="createdAt">Sort by Created</option>
              </select>

              <button
                onClick={() => handleSort(sortField)}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {sortDirection === 'asc' ?
                  <SortAsc className="w-4 h-4" /> :
                  <SortDesc className="w-4 h-4" />
                }
              </button>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 border rounded-lg transition-colors ${
                  showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Filter className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Status Filter */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Status</h4>
                <div className="space-y-1">
                  {(['pending', 'in progress', 'next', 'blocked', 'postponed', 'done'] as TaskStatus[]).map(status => (
                    <label key={status} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.status?.includes(status) || false}
                        onChange={() => toggleFilter('status', status)}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm capitalize">{status}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Priority Filter */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Priority</h4>
                <div className="space-y-1">
                  {(['top', 'high', 'medium', 'low'] as TaskPriority[]).map(priority => (
                    <label key={priority} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.priority?.includes(priority) || false}
                        onChange={() => toggleFilter('priority', priority)}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm capitalize">{priority}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Theme Filter */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Theme</h4>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {themes.map(theme => (
                    <label key={theme.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.themeId?.includes(theme.id) || false}
                        onChange={() => toggleFilter('themeId', theme.id)}
                        className="rounded border-gray-300"
                      />
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full border border-gray-300"
                          style={{ backgroundColor: theme.color }}
                        />
                        <span className="text-sm">{theme.name}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={clearFilters}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      {filteredAndSortedTasks.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Search className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks found</h3>
          <p className="text-gray-500">
            {searchQuery || Object.keys(filters).length > 0
              ? 'Try adjusting your search or filters'
              : 'Create your first task to get started'
            }
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {viewType === 'themes' && groupedTasks ? (
            // Theme-grouped view
            groupedTasks.map(({ theme, tasks: themeTasks }) => (
              <div key={theme?.id || 'no-theme'} className="space-y-4">
                <div className="flex items-center gap-3">
                  {theme ? (
                    <>
                      <div
                        className="w-6 h-6 rounded-lg border border-gray-300"
                        style={{ backgroundColor: theme.color }}
                      />
                      <h2 className="text-lg font-semibold text-gray-900">{theme.name}</h2>
                    </>
                  ) : (
                    <h2 className="text-lg font-semibold text-gray-500">Unknown Theme</h2>
                  )}
                  <span className="text-sm text-gray-500">({themeTasks.length})</span>
                </div>
                <div className="grid gap-3">
                  {themeTasks.map(task => (
                    <TaskCard key={task.id} task={task} showTheme={false} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            // List view
            <div className="grid gap-3">
              {filteredAndSortedTasks.map(task => (
                <TaskCard key={task.id} task={task} showTheme={viewType !== 'themes'} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmation && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <XCircle className="w-6 h-6 text-red-600" />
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
    </div>
  );
};