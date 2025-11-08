import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SortField, SortDirection, FilterOptions } from '../components/SearchControls';

export type ViewType = 'backlog' | 'consolidated' | 'ongoing' | 'management';

// Define filter state types
type BaseFilters = {
  searchQuery: string;
  sortField: SortField;
  sortDirection: SortDirection;
  filters: FilterOptions;
  showFilters: boolean;
};

type BacklogFilters = BaseFilters & {
  showCompletedTasks: boolean;
};

type OtherFilters = BaseFilters & {
  showCompletedTasks?: boolean;
};

interface FilterState {
  // Filter states for each view
  backlogFilters: BacklogFilters;
  consolidatedFilters: OtherFilters;
  ongoingFilters: OtherFilters;

  // Actions to update filters
  updateBacklogFilters: (updates: Partial<BacklogFilters>) => void;
  updateConsolidatedFilters: (updates: Partial<OtherFilters>) => void;
  updateOngoingFilters: (updates: Partial<OtherFilters>) => void;

  // Reset functions
  resetBacklogFiltersToDefault: () => void;

  // Helper to get current filters for a view
  getFiltersForView: (viewType: ViewType) => BaseFilters | BacklogFilters;
}

interface ViewState {
  currentView: ViewType;

  // Actions
  setView: (view: ViewType) => void;

  // New Task dialog state
  showCreateTaskDialog: boolean;
  preselectedThemeId: string | null;
  openCreateTaskDialog: (themeId?: string) => void;
  closeCreateTaskDialog: () => void;

  // Edit Task dialog state
  showEditTaskDialog: boolean;
  editingTaskId: string | null;
  openEditTaskDialog: (taskId: string) => void;
  closeEditTaskDialog: () => void;

  // New/Edit Theme dialog state
  showThemeDialog: boolean;
  editingThemeId: string | null;
  openCreateThemeDialog: () => void;
  openEditThemeDialog: (themeId: string) => void;
  closeThemeDialog: () => void;

  // View-specific preferences
  preferences: {
    defaultSortField: string;
    defaultSortDirection: 'asc' | 'desc';
    showCompletedTasks: boolean;
    compactMode: boolean;
  };

  updatePreference: <K extends keyof ViewState['preferences']>(
    key: K,
    value: ViewState['preferences'][K]
  ) => void;
}

// Create the filter store
export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      // Initial filter states
      backlogFilters: {
        searchQuery: '',
        sortField: 'priority',
        sortDirection: 'desc',
        filters: {
          status: ['pending', 'blocked', 'postponed']
        },
        showFilters: false,
        showCompletedTasks: false,
      },
      consolidatedFilters: {
        searchQuery: '',
        sortField: 'createdAt',
        sortDirection: 'desc',
        filters: {},
        showFilters: false,
      },
      ongoingFilters: {
        searchQuery: '',
        sortField: 'priority',
        sortDirection: 'desc',
        filters: {},
        showFilters: false,
      },

      // Actions
      updateBacklogFilters: (updates) =>
        set((state) => ({
          backlogFilters: { ...state.backlogFilters, ...updates },
        })),

      updateConsolidatedFilters: (updates) =>
        set((state) => ({
          consolidatedFilters: { ...state.consolidatedFilters, ...updates },
        })),

      updateOngoingFilters: (updates) =>
        set((state) => ({
          ongoingFilters: { ...state.ongoingFilters, ...updates },
        })),

      resetBacklogFiltersToDefault: () =>
        set((state) => ({
          backlogFilters: {
            ...state.backlogFilters,
            filters: {
              ...state.backlogFilters.filters,
              status: ['pending', 'blocked', 'postponed']
            }
          },
        })),

      getFiltersForView: (viewType) => {
        const state = get();
        switch (viewType) {
          case 'backlog': {
            // If no status filters are set for backlog view, apply default ones
            const backlogFilters = state.backlogFilters;
            if (!backlogFilters.filters.status || backlogFilters.filters.status.length === 0) {
              return {
                ...backlogFilters,
                filters: {
                  ...backlogFilters.filters,
                  status: ['pending', 'blocked', 'postponed']
                }
              };
            }
            return backlogFilters;
          }
          case 'consolidated':
            return state.consolidatedFilters;
          case 'ongoing':
            return state.ongoingFilters;
          default:
            return state.consolidatedFilters;
        }
      },
    }),
    {
      name: 'todo-filter-store',
    }
  )
);

export const useViewStore = create<ViewState>()(
  persist(
    (set) => ({
      currentView: 'backlog',

      preferences: {
        defaultSortField: 'priority',
        defaultSortDirection: 'desc',
        showCompletedTasks: false,
        compactMode: false,
      },

      setView: (view: ViewType) => {
        set({ currentView: view });
      },

      updatePreference: (key, value) => {
        set((state) => ({
          preferences: {
            ...state.preferences,
            [key]: value,
          },
        }));
      },

      showCreateTaskDialog: false,
      preselectedThemeId: null,

      openCreateTaskDialog: (themeId) => {
        set({
          showCreateTaskDialog: true,
          preselectedThemeId: themeId || null,
        });
      },

      closeCreateTaskDialog: () => {
        set({
          showCreateTaskDialog: false,
          preselectedThemeId: null,
        });
      },

      showEditTaskDialog: false,
      editingTaskId: null,

      openEditTaskDialog: (taskId) => {
        set({
          showEditTaskDialog: true,
          editingTaskId: taskId,
        });
      },

      closeEditTaskDialog: () => {
        set({
          showEditTaskDialog: false,
          editingTaskId: null,
        });
      },

      showThemeDialog: false,
      editingThemeId: null,

      openCreateThemeDialog: () => {
        set({ showThemeDialog: true, editingThemeId: null });
      },

      openEditThemeDialog: (themeId) => {
        set({
          showThemeDialog: true,
          editingThemeId: themeId,
        });
      },

      closeThemeDialog: () => {
        set({
          showThemeDialog: false,
          editingThemeId: null,
        });
      },
    }),
    {
      name: 'todo-view-store',
      partialize: (state) => ({
        currentView: state.currentView,
        preferences: state.preferences,
      }),
    }
  )
);