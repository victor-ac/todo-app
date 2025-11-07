import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Search, XCircle, Plus, X } from 'lucide-react';
import { useTaskStore } from '../stores/taskStore';
import { useThemeStore } from '../stores/themeStore';
import { useFilterStore } from '../stores/viewStore';
import { TaskCard } from './TaskCard';
import { SearchControls, type SortField, type FilterOptions } from './SearchControls';
import type { Task, TaskStatus, TaskPriority } from '../types/data';

interface TaskViewProps {
  viewType: 'backlog' | 'consolidated' | 'ongoing';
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

  // Use persistent filter store instead of local state
  const {
    updateBacklogFilters,
    updateConsolidatedFilters,
    updateOngoingFilters,
    getFiltersForView
  } = useFilterStore();

  const [deleteConfirmation, setDeleteConfirmation] = useState<{ taskId: string; taskName: string } | null>(null);

  // Edit state for ongoing view
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskReferences, setEditTaskReferences] = useState('');
  const [editTaskThemeId, setEditTaskThemeId] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState<TaskPriority>('medium');

  // Get current filter state and update function based on view type
  const currentFilters = getFiltersForView(viewType);
  const updateCurrentFilters = useMemo(() => {
    switch (viewType) {
      case 'backlog':
        return updateBacklogFilters;
      case 'consolidated':
        return updateConsolidatedFilters;
      case 'ongoing':
        return updateOngoingFilters;
      default:
        return updateConsolidatedFilters;
    }
  }, [viewType, updateBacklogFilters, updateConsolidatedFilters, updateOngoingFilters]);

  // Type guard to check if current filters have showCompletedTasks
  const hasShowCompletedTasks = useCallback((filters: typeof currentFilters): filters is typeof currentFilters & { showCompletedTasks: boolean } => {
    return 'showCompletedTasks' in filters;
  }, []);

  // Synchronize "show completed" toggle with status filters
  useEffect(() => {
    if (viewType === 'backlog' && hasShowCompletedTasks(currentFilters)) {
      const statusFilters = currentFilters.filters.status || [];
      const hasDoneFilter = statusFilters.includes('done');

      // If the toggle state doesn't match the filter state, update the toggle
      if (currentFilters.showCompletedTasks !== hasDoneFilter) {
        updateCurrentFilters({ showCompletedTasks: hasDoneFilter });
      }
    }
  }, [currentFilters.filters.status, viewType, hasShowCompletedTasks, currentFilters, updateCurrentFilters]);

  // Add keyboard event listeners for closing modals with Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (editingTask) {
          setEditingTask(null);
        } else if (deleteConfirmation) {
          setDeleteConfirmation(null);
        }
      }
    };

    if (editingTask || deleteConfirmation) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [editingTask, deleteConfirmation]);

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filteredTasks = tasks;

    // Apply search query - now includes references with null check
    if (currentFilters.searchQuery) {
      filteredTasks = filteredTasks.filter(task =>
        task.name.toLowerCase().includes(currentFilters.searchQuery.toLowerCase()) ||
        (task.references && task.references.toLowerCase().includes(currentFilters.searchQuery.toLowerCase()))
      );
    }

    // Filter out completed tasks in theme view when toggle is OFF
    if (viewType === 'backlog' && hasShowCompletedTasks(currentFilters) && !currentFilters.showCompletedTasks) {
      filteredTasks = filteredTasks.filter(task => task.status !== 'done');
    }

    // Apply filters
    if (currentFilters.filters.status) {
      filteredTasks = filteredTasks.filter(task => currentFilters.filters.status!.includes(task.status));
    }
    if (currentFilters.filters.priority) {
      filteredTasks = filteredTasks.filter(task => currentFilters.filters.priority!.includes(task.priority));
    }
    if (currentFilters.filters.themeId) {
      filteredTasks = filteredTasks.filter(task => currentFilters.filters.themeId!.includes(task.themeId));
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
          let aValue: string | number, bValue: string | number;
          let aSecondary: string | number | undefined, bSecondary: string | number | undefined;

          // Primary sort field
          switch (currentFilters.sortField) {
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
              // Secondary sort by priority when sorting by theme
              aSecondary = PRIORITY_ORDER[a.priority];
              bSecondary = PRIORITY_ORDER[b.priority];
              break;
            default:
              aValue = 0;
              bValue = 0;
          }

          // Compare primary values
          const primaryComparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;

          if (primaryComparison !== 0) {
            return currentFilters.sortDirection === 'asc' ? primaryComparison : -primaryComparison;
          }

          // If primary values are equal and we have secondary sort (theme), compare secondary values
          if (currentFilters.sortField === 'theme' && aSecondary !== undefined && bSecondary !== undefined) {
            const secondaryComparison = aSecondary < bSecondary ? -1 : aSecondary > bSecondary ? 1 : 0;
            return -secondaryComparison; // Invert to get high to low priority ordering
          }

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
        let aValue: string | number, bValue: string | number;

        switch (currentFilters.sortField) {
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

        if (aValue < bValue) return currentFilters.sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return currentFilters.sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filteredTasks;
  }, [tasks, currentFilters, viewType, getTheme, hasShowCompletedTasks]);

  // Group tasks by theme for theme view
  const groupedTasks = useMemo(() => {
    if (viewType !== 'backlog') return null;

    const groups = new Map<string, { theme: ReturnType<typeof getTheme>; tasks: Task[] }>();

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
        if (hasShowCompletedTasks(currentFilters) && currentFilters.showCompletedTasks) {
          if (a.status === 'done' && b.status !== 'done') return 1;
          if (a.status !== 'done' && b.status === 'done') return -1;
        }

        // Then apply normal sorting
        let aValue: string | number, bValue: string | number;

        switch (currentFilters.sortField) {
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

        if (aValue < bValue) return currentFilters.sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return currentFilters.sortDirection === 'asc' ? 1 : -1;
        return 0;
      })
    }));

    return sortedGroups.sort((a, b) => {
      if (!a.theme && !b.theme) return 0;
      if (!a.theme) return 1;
      if (!b.theme) return -1;
      return a.theme.name.localeCompare(b.theme.name);
    });
  }, [filteredAndSortedTasks, viewType, getTheme, currentFilters, hasShowCompletedTasks]);

  const handleSort = (field: SortField) => {
    if (currentFilters.sortField === field) {
      updateCurrentFilters({ sortDirection: currentFilters.sortDirection === 'asc' ? 'desc' : 'asc' });
    } else {
      updateCurrentFilters({ sortField: field, sortDirection: 'desc' });
    }
  };

  const toggleFilter = (type: keyof FilterOptions, value: string) => {
    const currentTypeFilters = currentFilters.filters[type] || [];
    const isCurrentlySelected = currentTypeFilters.includes(value as never);

    updateCurrentFilters({
      filters: {
        ...currentFilters.filters,
        [type]: isCurrentlySelected
          ? currentTypeFilters.filter(v => v !== value)
          : [...currentTypeFilters, value]
      }
    });
  };

  const clearFilters = () => {
    updateCurrentFilters({
      searchQuery: '',
      filters: {}
    });
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    updateTask(taskId, { status: newStatus });
  };

  // Edit handlers
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setEditTaskName(task.name);
    setEditTaskReferences(task.references || '');
    setEditTaskThemeId(task.themeId);
    setEditTaskPriority(task.priority);
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTaskName.trim() || !editTaskThemeId) return;

    try {
      updateTask(editingTask.id, {
        name: editTaskName.trim(),
        references: (editTaskReferences || '').trim(),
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

  return (
    <div className="space-y-6">
      {/* Search and Controls */}
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <SearchControls
            searchQuery={currentFilters.searchQuery}
            onSearchChange={searchQuery => updateCurrentFilters({ searchQuery })}
            sortField={currentFilters.sortField}
            sortDirection={currentFilters.sortDirection}
            onSortFieldChange={sortField => updateCurrentFilters({ sortField })}
            onSortToggle={() => handleSort(currentFilters.sortField)}
            filters={currentFilters.filters}
            onFilterToggle={toggleFilter}
            onClearFilters={clearFilters}
            showFilters={currentFilters.showFilters}
            onToggleFilters={() => updateCurrentFilters({ showFilters: !currentFilters.showFilters })}
            themes={themes}
            isSimplified={viewType === 'ongoing'}
            availableSortFields={viewType === 'ongoing' ? ['priority', 'theme'] : ['priority', 'status', 'name', 'theme', 'updatedAt', 'createdAt']}
          />
        </div>

        {/* Show Completed Toggle - Only for theme view, in same line */}
        {viewType === 'backlog' && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-sm font-medium text-gray-700">Show completed</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={hasShowCompletedTasks(currentFilters) && currentFilters.showCompletedTasks}
                onChange={(e) => {
                  const showCompleted = e.target.checked;
                  const currentStatusFilters = currentFilters.filters.status || [];

                  // Update the showCompletedTasks toggle
                  updateCurrentFilters({
                    showCompletedTasks: showCompleted,
                    // Also update the status filters to include/exclude "done"
                    filters: {
                      ...currentFilters.filters,
                      status: showCompleted
                        ? [...currentStatusFilters.filter(s => s !== 'done'), 'done'] // Add "done" if not already present
                        : currentStatusFilters.filter(s => s !== 'done') // Remove "done"
                    }
                  });
                }}
                className="sr-only peer"
              />
              <div className={`relative w-11 h-6 rounded-full peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 transition-colors ${
                hasShowCompletedTasks(currentFilters) && currentFilters.showCompletedTasks ? 'bg-blue-600' : 'bg-gray-200'
              }`}>
                <div className={`absolute top-[2px] left-[2px] bg-white w-5 h-5 rounded-full transition-transform ${
                  hasShowCompletedTasks(currentFilters) && currentFilters.showCompletedTasks ? 'translate-x-5' : 'translate-x-0'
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
          {viewType === 'backlog' && groupedTasks ? (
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
                      onEditClick={handleEditTask}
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
                    <div className="space-y-3">
                      <h2 className="text-lg font-semibold text-blue-600">
                        In Progress
                      </h2>
                      <div className="grid gap-3">
                        {inProgressTasks.map(task => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            showTheme={true}
                            viewType={viewType}
                            onStatusChange={handleStatusChange}
                            onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                            onEditClick={handleEditTask}
                          />
                        ))}
                      </div>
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
                    <div className="space-y-3">
                      <h2 className="text-lg font-semibold text-purple-600">
                        Next
                      </h2>
                      <div className="grid gap-3">
                        {nextTasks.map(task => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            showTheme={true}
                            viewType={viewType}
                            onStatusChange={handleStatusChange}
                            onDeleteClick={(taskId, taskName) => setDeleteConfirmation({ taskId, taskName })}
                            onEditClick={handleEditTask}
                          />
                        ))}
                      </div>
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
                  showTheme={viewType !== 'backlog'}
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
    </div>
  );
};