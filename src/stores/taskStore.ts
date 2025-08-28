import { create } from 'zustand';
import type { Task, CreateTaskData, UpdateTaskData, TaskStatus, TaskPriority } from '../types/data';

interface TaskStore {
  tasks: Task[];

  // Actions
  createTask: (data: CreateTaskData) => Task;
  updateTask: (id: string, data: UpdateTaskData) => Task | null;
  deleteTask: (id: string) => boolean;
  getTask: (id: string) => Task | undefined;
  getAllTasks: () => Task[];

  // Query methods
  getTasksByTheme: (themeId: string) => Task[];
  getTasksByStatus: (status: TaskStatus) => Task[];
  getTasksByPriority: (priority: TaskPriority) => Task[];
  getInProgressTasks: () => Task[];

  // Bulk operations
  deleteTasksByTheme: (themeId: string) => number;
  updateTasksTheme: (oldThemeId: string, newThemeId: string) => number;

  // Utility methods
  generateId: () => string;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],

  createTask: (data: CreateTaskData) => {
    const now = Date.now();
    const newTask: Task = {
      id: get().generateId(),
      name: data.name,
      status: data.status || 'pending',
      priority: data.priority || 'medium',
      references: data.references || '',
      themeId: data.themeId,
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      tasks: [...state.tasks, newTask],
    }));

    return newTask;
  },

  updateTask: (id: string, data: UpdateTaskData) => {
    let updatedTask: Task | null = null;

    set((state) => ({
      tasks: state.tasks.map((task) => {
        if (task.id === id) {
          updatedTask = {
            ...task,
            ...data,
            updatedAt: Date.now(),
          };
          return updatedTask;
        }
        return task;
      }),
    }));

    return updatedTask;
  },

  deleteTask: (id: string) => {
    let deleted = false;

    set((state) => {
      const initialLength = state.tasks.length;
      const newTasks = state.tasks.filter((task) => task.id !== id);
      deleted = newTasks.length < initialLength;

      return { tasks: newTasks };
    });

    return deleted;
  },

  getTask: (id: string) => {
    return get().tasks.find((task) => task.id === id);
  },

  getAllTasks: () => {
    return get().tasks;
  },

  getTasksByTheme: (themeId: string) => {
    return get().tasks.filter((task) => task.themeId === themeId);
  },

  getTasksByStatus: (status: TaskStatus) => {
    return get().tasks.filter((task) => task.status === status);
  },

  getTasksByPriority: (priority: TaskPriority) => {
    return get().tasks.filter((task) => task.priority === priority);
  },

  getInProgressTasks: () => {
    return get().tasks.filter((task) => task.status === 'in progress');
  },

  deleteTasksByTheme: (themeId: string) => {
    let deletedCount = 0;

    set((state) => {
      const newTasks = state.tasks.filter((task) => {
        if (task.themeId === themeId) {
          deletedCount++;
          return false;
        }
        return true;
      });

      return { tasks: newTasks };
    });

    return deletedCount;
  },

  updateTasksTheme: (oldThemeId: string, newThemeId: string) => {
    let updatedCount = 0;

    set((state) => ({
      tasks: state.tasks.map((task) => {
        if (task.themeId === oldThemeId) {
          updatedCount++;
          return {
            ...task,
            themeId: newThemeId,
            updatedAt: Date.now(),
          };
        }
        return task;
      }),
    }));

    return updatedCount;
  },

  generateId: () => {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },
}));