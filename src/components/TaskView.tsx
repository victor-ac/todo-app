import React, { useState, useMemo } from 'react';
import { Search, XCircle, Plus } from 'lucide-react';
import { useTaskStore } from '../stores/taskStore';
import { useThemeStore } from '../stores/themeStore';
import { TaskCard } from './TaskCard';
import { SearchControls, type SortField, type SortDirection, type FilterOptions } from './SearchControls';
import type { Task, TaskStatus } from '../types/data';

interface TaskViewProps {
  viewType: 'themes' | 'consolidated' | 'ongoing';
  onAddTaskForTheme?: (themeId: string) => void;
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

export const TaskView: React.FC<TaskViewProps> = ({ viewType, onAddTaskForTheme }) => {
  const { tasks, updateTask, deleteTask } = useTaskStore();
  const { themes, getTheme } = useThemeStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('priority');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filters, setFilters] = useState<FilterOptions>({});
  const [showFilters, setShowFilters] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ taskId: string; taskName: string } | null>(null);

  // Add toggle for showing completed tasks in theme view
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filteredTasks = tasks;

    // Apply search query - now includes references with null check
    if (searchQuery) {
      filteredTasks = filteredTasks.filter(task =>
        task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.references && task.references.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filter out completed tasks in theme view when toggle is OFF
    if (viewType === 'themes' && !showCompletedTasks) {
      filteredTasks = filteredTasks.filter(task => task.status !== 'done');
    }

    // Apply filters
    if (filters.status) {
      filteredTasks = filteredTasks.filter(task => filters.status!.includes(task.status));
    }
    if (filters.priority) {
      filteredTasks = filteredTasks.filter(task => filters.priority!.includes(task.priority));
    }
    if (filters.themeId) {
      filteredTasks = filteredTasks.filter(task => filters.themeId!.includes(task.themeId));
    }

    // Apply view-specific filtering and sorting
    if (viewType === 'ongoing') {
      // Filter to only in progress and next tasks
      filteredTasks = filteredTasks.filter(task => ['in progress', 'next'].includes(task.status));

      // Sort with proper status grouping: ALL in progress first, then ALL next
      const inProgressTasks = filteredTasks.filter(task => task.status === 'in progress');
      const nextTasks = filteredTasks.filter(task => task.status === 'next');

      const sortTasksByField = (tasks: Task[]) => {
        return [...tasks].sort((a, b) => {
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
      };

      // Return ALL in progress tasks first, then ALL next tasks, each group sorted by the selected field
      filteredTasks = [
        ...sortTasksByField(inProgressTasks),
        ...sortTasksByField(nextTasks)
      ];
    } else {
      // For other views, apply normal sorting
      filteredTasks = [...filteredTasks].sort((a, b) => {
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
    }

    return filteredTasks;
  }, [tasks, searchQuery, filters, sortField, sortDirection, viewType, getTheme, showCompletedTasks]);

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

    // Sort tasks within each theme group - done tasks at the end when toggle is ON
    const sortedGroups = Array.from(groups.values()).map(group => ({
      ...group,
      tasks: group.tasks.sort((a, b) => {
        // If show completed toggle is ON, put done tasks at the end
        if (showCompletedTasks) {
          if (a.status === 'done' && b.status !== 'done') return 1;
          if (a.status !== 'done' && b.status === 'done') return -1;
        }

        // Then apply normal sorting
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
          default:
            return 0;
        }

        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      })
    }));

    return sortedGroups.sort((a, b) => {
      if (!a.theme && !b.theme) return 0;
      if (!a.theme) return 1;
      if (!b.theme) return -1;
      return a.theme.name.localeCompare(b.theme.name);
    });
  }, [filteredAndSortedTasks, viewType, getTheme, showCompletedTasks, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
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

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    updateTask(taskId, { status: newStatus });
  };

  return (
    <div className="space-y-6">
      {/* Search and Controls */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <SearchControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortField={sortField}
            sortDirection={sortDirection}
            onSortFieldChange={setSortField}
            onSortToggle={() => handleSort(sortField)}
            filters={filters}
            onFilterToggle={toggleFilter}
            onClearFilters={clearFilters}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters(!showFilters)}
            themes={themes}
            isSimplified={viewType === 'ongoing'}
            availableSortFields={viewType === 'ongoing' ? ['priority', 'status'] : ['priority', 'status', 'name', 'theme', 'updatedAt', 'createdAt']}
          />
        </div>

        {/* Show Completed Toggle - Only for theme view, in same line */}
        {viewType === 'themes' && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-sm font-medium text-gray-700">Show completed</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={showCompletedTasks}
                onChange={(e) => setShowCompletedTasks(e.target.checked)}
                className="sr-only peer"
              />
              <div className={`relative w-11 h-6 rounded-full peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 transition-colors ${
                showCompletedTasks ? 'bg-blue-600' : 'bg-gray-200'
              }`}>
                <div className={`absolute top-[2px] left-[2px] bg-white w-5 h-5 rounded-full transition-transform ${
                  showCompletedTasks ? 'translate-x-5' : 'translate-x-0'
                }`}></div>
              </div>
            </label>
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
            Create your first task to get started
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {viewType === 'themes' && groupedTasks ? (
            // Theme-grouped view
            groupedTasks.map(({ theme, tasks: themeTasks }) => (
              <div key={theme?.id || 'no-theme'} className="space-y-4">
                <div className="flex items-center justify-between">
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

                  {/* Add Task button for this theme */}
                  {theme && onAddTaskForTheme && (
                    <button
                      onClick={() => onAddTaskForTheme(theme.id)}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors border border-green-200 hover:border-green-300"
                    >
                      <Plus className="w-4 h-4" />
                      Add Task
                    </button>
                  )}
                </div>
                <div className="grid gap-3">
                  {themeTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      showTheme={false}
                      viewType={viewType}
                      onStatusChange={handleStatusChange}
                      onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                    />
                  ))}
                </div>
              </div>
            ))
          ) : viewType === 'ongoing' ? (
            // Ongoing view with status grouping and separator
            (() => {
              const inProgressTasks = filteredAndSortedTasks.filter(task => task.status === 'in progress');
              const nextTasks = filteredAndSortedTasks.filter(task => task.status === 'next');

              return (
                <>
                  {/* In Progress Tasks */}
                  {inProgressTasks.length > 0 && (
                    <div className="grid gap-3">
                      {inProgressTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          showTheme={true}
                          viewType={viewType}
                          onStatusChange={handleStatusChange}
                          onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                        />
                      ))}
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
                    <div className="grid gap-3">
                      {nextTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          showTheme={true}
                          viewType={viewType}
                          onStatusChange={handleStatusChange}
                          onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                        />
                      ))}
                    </div>
                  )}
                </>
              );
            })()
          ) : (
            // List view for other cases
            <div className="grid gap-3">
              {filteredAndSortedTasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  showTheme={viewType !== 'themes'}
                  viewType={viewType}
                  onStatusChange={handleStatusChange}
                  onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      {viewType === 'consolidated' && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {filteredAndSortedTasks.length} task{filteredAndSortedTasks.length !== 1 ? 's' : ''}
          </div>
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