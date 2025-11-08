import React from 'react';
import { Search, Filter, SortAsc, SortDesc, Calendar, Clock, Eye, AlertTriangle, CheckCircle2, type LucideIcon } from 'lucide-react';
import type { TaskStatus, TaskPriority, Theme } from '../types/data';

// Status badge configuration (same as TaskCard)
const STATUS_CONFIG: Record<TaskStatus, { icon: LucideIcon; color: string; bg: string }> = {
  'pending': { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  'in progress': { icon: AlertTriangle, color: 'text-blue-600', bg: 'bg-blue-100' },
  'done': { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  'blocked': { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  'waiting': { icon: Calendar, color: 'text-gray-600', bg: 'bg-gray-100' },
  'next': { icon: Eye, color: 'text-purple-600', bg: 'bg-purple-100' },
};

// Priority badge styles (same as TaskCard)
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

export type SortField = 'name' | 'status' | 'priority' | 'createdAt' | 'updatedAt' | 'theme';
export type SortDirection = 'asc' | 'desc';

export interface FilterOptions {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  themeId?: string[];
}

interface SearchControlsProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortFieldChange: (field: SortField) => void;
  onSortToggle: () => void;
  filters: FilterOptions;
  onFilterToggle: (type: keyof FilterOptions, value: string) => void;
  onClearFilters: () => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  themes: Theme[];
  isSimplified?: boolean; // For ongoing tab
  availableSortFields?: SortField[]; // Custom sort fields for different views
}

export const SearchControls: React.FC<SearchControlsProps> = ({
  searchQuery,
  onSearchChange,
  sortField,
  sortDirection,
  onSortFieldChange,
  onSortToggle,
  filters,
  onFilterToggle,
  onClearFilters,
  showFilters,
  onToggleFilters,
  themes,
  isSimplified = false,
  availableSortFields = ['priority', 'status', 'name', 'theme', 'updatedAt', 'createdAt']
}) => {
  // Check if any filters are applied
  const hasActiveFilters = !!(filters.status?.length || filters.priority?.length || filters.themeId?.length);

  return (
    <div className="space-y-4">
      {isSimplified ? (
        // Simplified controls for ongoing tab
        <div className="flex items-center justify-center gap-4">
          <select
            value={sortField}
            onChange={(e) => onSortFieldChange(e.target.value as SortField)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
            style={{ minWidth: '165px' }}
          >
            {availableSortFields.map(field => (
              <option key={field} value={field}>
                Sort by {field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')}
              </option>
            ))}
          </select>

          <button
            onClick={onSortToggle}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {sortDirection === 'asc' ?
              <SortAsc className="w-4 h-4" /> :
              <SortDesc className="w-4 h-4" />
            }
          </button>

          <button
            onClick={onToggleFilters}
            className={`relative p-2 border rounded-lg transition-colors ${
              showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' :
              hasActiveFilters ? 'bg-orange-50 border-orange-200 text-orange-600' :
              'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Filter className="w-4 h-4" />
            {hasActiveFilters && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full"></div>
            )}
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
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          {/* Sort Controls */}
          <div className="flex items-center gap-2">
            <select
              value={sortField}
              onChange={(e) => onSortFieldChange(e.target.value as SortField)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
              style={{ minWidth: '165px' }}
            >
              {availableSortFields.map(field => (
                <option key={field} value={field}>
                  Sort by {field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')}
                </option>
              ))}
            </select>

            <button
              onClick={onSortToggle}
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {sortDirection === 'asc' ?
                <SortAsc className="w-4 h-4" /> :
                <SortDesc className="w-4 h-4" />
              }
            </button>

            <button
              onClick={onToggleFilters}
              className={`relative p-2 border rounded-lg transition-colors ${
                showFilters ? 'bg-blue-50 border-blue-200 text-blue-600' :
                hasActiveFilters ? 'bg-orange-50 border-orange-200 text-orange-600' :
                'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              {hasActiveFilters && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full"></div>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      {showFilters && (
        <div className="pt-4 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Status Filter */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Status</h4>
              <div className="space-y-1">
                {(['pending', 'in progress', 'next', 'blocked', 'waiting', 'done'] as TaskStatus[]).map(status => {
                  const StatusIcon = STATUS_CONFIG[status].icon;
                  return (
                    <label key={status} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.status?.includes(status) || false}
                        onChange={() => onFilterToggle('status', status)}
                        className="rounded border-gray-300"
                      />
                      <span className={`text-sm capitalize ${STATUS_CONFIG[status].color} ${STATUS_CONFIG[status].bg} px-2 py-1 rounded-full flex items-center gap-1`}>
                        <StatusIcon className="w-3 h-3" />
                        {status}
                      </span>
                    </label>
                  );
                })}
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
                      onChange={() => onFilterToggle('priority', priority)}
                      className="rounded border-gray-300"
                    />
                    <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium border ${getPriorityBadgeStyle(priority)} min-w-[3.5rem]`}>
                      {priority.toUpperCase()}
                    </span>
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
                      onChange={() => onFilterToggle('themeId', theme.id)}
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
              onClick={onClearFilters}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Clear all filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
};