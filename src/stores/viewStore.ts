import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ViewType = 'themes' | 'consolidated' | 'ongoing' | 'management';

interface ViewState {
  currentView: ViewType;

  // Actions
  setView: (view: ViewType) => void;

  // New Task dialog state
  showCreateTaskDialog: boolean;
  preselectedThemeId: string | null;
  openCreateTaskDialog: (themeId?: string) => void;
  closeCreateTaskDialog: () => void;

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

export const useViewStore = create<ViewState>()(
  persist(
    (set) => ({
      currentView: 'themes',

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