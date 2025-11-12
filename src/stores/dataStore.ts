import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { AppData } from '../types/data';
import { useTaskStore } from './taskStore';
import { useThemeStore } from './themeStore';
import { useAuthStore } from './authStore';
import { initializeFileHandle } from '../utils/fileSystem';

interface DataStore {
  isLoaded: boolean;
  lastSaved: number;
  hasUnsavedChanges: boolean;

  // Actions
  loadData: () => Promise<void>;
  loadDataFromNewFile: () => Promise<void>;
  saveData: () => Promise<void>;
  exportData: () => AppData;
  importData: (data: AppData) => void;
  clearAllData: () => void;

  // Auto-save management
  startAutoSave: () => void;
  stopAutoSave: () => void;
}

let autoSaveTimer: number;
const AUTO_SAVE_INTERVAL = 30000; // 30 seconds

export const useDataStore = create<DataStore>()(
  subscribeWithSelector((set, get) => ({
    isLoaded: false,
    lastSaved: 0,
    hasUnsavedChanges: false,

    loadData: async () => {
      try {
        // Try to restore file handle from previous session
        await initializeFileHandle();

        const authStore = useAuthStore.getState();
        const loadedData = await authStore.loadAppData();

        if (loadedData) {
          get().importData(loadedData);
          set({
            isLoaded: true,
            lastSaved: Date.now(),
            hasUnsavedChanges: false,
          });
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        // Initialize with empty data if load fails
        get().clearAllData();
        set({ isLoaded: true });
      }
    },

    loadDataFromNewFile: async () => {
      try {
        const authStore = useAuthStore.getState();
        const loadedData = await authStore.loadAppDataFromNewFile();

        if (loadedData) {
          get().importData(loadedData);
          set({
            isLoaded: true,
            lastSaved: Date.now(),
            hasUnsavedChanges: false,
          });
        }
      } catch (error) {
        console.error('Failed to load data from new file:', error);
        throw error;
      }
    },

    saveData: async () => {
      try {
        const data = get().exportData();
        const authStore = useAuthStore.getState();
        await authStore.saveAppData(data);

        set({
          lastSaved: Date.now(),
          hasUnsavedChanges: false,
        });
      } catch (error) {
        console.error('Failed to save data:', error);
        throw error;
      }
    },

    exportData: (): AppData => {
      const taskStore = useTaskStore.getState();
      const themeStore = useThemeStore.getState();

      return {
        version: '1.0',
        tasks: taskStore.getAllTasks(),
        themes: themeStore.getAllThemes(),
        lastModified: Date.now(),
      };
    },

    importData: (data: AppData) => {
      const taskStore = useTaskStore.getState();
      const themeStore = useThemeStore.getState();

      // Clear existing data
      taskStore.tasks = [];
      themeStore.themes = [];

      // Import new data
      data.themes.forEach(theme => {
        themeStore.themes.push(theme);
      });

      data.tasks.forEach(task => {
        taskStore.tasks.push(task);
      });

      // Force re-render of stores
      useTaskStore.setState({ tasks: [...data.tasks] });
      useThemeStore.setState({ themes: [...data.themes] });
    },

    clearAllData: () => {
      useTaskStore.setState({ tasks: [] });
      useThemeStore.setState({ themes: [] });
      set({
        isLoaded: false,
        lastSaved: 0,
        hasUnsavedChanges: false,
      });
    },

    startAutoSave: () => {
      get().stopAutoSave();

      autoSaveTimer = window.setInterval(async () => {
        const state = get();
        if (state.hasUnsavedChanges && state.isLoaded) {
          try {
            await state.saveData();
            console.log('Auto-saved data successfully');
          } catch (error) {
            console.warn('Auto-save failed:', error);
          }
        }
      }, AUTO_SAVE_INTERVAL);
    },

    stopAutoSave: () => {
      if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
      }
    },
  }))
);

// Subscribe to changes in task and theme stores to mark data as unsaved
useTaskStore.subscribe(() => {
  const dataStore = useDataStore.getState();
  if (dataStore.isLoaded) {
    useDataStore.setState({ hasUnsavedChanges: true });
  }
});

useThemeStore.subscribe(() => {
  const dataStore = useDataStore.getState();
  if (dataStore.isLoaded) {
    useDataStore.setState({ hasUnsavedChanges: true });
  }
});