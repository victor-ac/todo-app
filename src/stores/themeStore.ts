import { create } from 'zustand';
import type { Theme, CreateThemeData, UpdateThemeData } from '../types/data';

// Predefined color palette for themes
export const THEME_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#F97316', // Orange
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#EC4899', // Pink
  '#6B7280', // Gray
];

interface ThemeStore {
  themes: Theme[];

  // Actions
  createTheme: (data: CreateThemeData) => Theme;
  updateTheme: (id: string, data: UpdateThemeData) => Theme | null;
  deleteTheme: (id: string) => boolean;
  getTheme: (id: string) => Theme | undefined;
  getAllThemes: () => Theme[];

  // Utility methods
  getThemeColor: (id: string) => string;
  generateId: () => string;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  themes: [],

  createTheme: (data: CreateThemeData) => {
    const now = Date.now();
    const newTheme: Theme = {
      id: get().generateId(),
      name: data.name,
      description: data.description || '',
      color: data.color || THEME_COLORS[0],
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      themes: [...state.themes, newTheme],
    }));

    return newTheme;
  },

  updateTheme: (id: string, data: UpdateThemeData) => {
    let updatedTheme: Theme | null = null;

    set((state) => ({
      themes: state.themes.map((theme) => {
        if (theme.id === id) {
          updatedTheme = {
            ...theme,
            ...data,
            updatedAt: Date.now(),
          };
          return updatedTheme;
        }
        return theme;
      }),
    }));

    return updatedTheme;
  },

  deleteTheme: (id: string) => {
    let deleted = false;

    set((state) => {
      const initialLength = state.themes.length;
      const newThemes = state.themes.filter((theme) => theme.id !== id);
      deleted = newThemes.length < initialLength;

      return { themes: newThemes };
    });

    return deleted;
  },

  getTheme: (id: string) => {
    return get().themes.find((theme) => theme.id === id);
  },

  getAllThemes: () => {
    return get().themes;
  },

  getThemeColor: (id: string) => {
    const theme = get().getTheme(id);
    return theme?.color || THEME_COLORS[0];
  },

  generateId: () => {
    return `theme_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },
}));