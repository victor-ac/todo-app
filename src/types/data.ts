// Core data types for the Todo App

export type TaskStatus = 'pending' | 'in progress' | 'done' | 'blocked' | 'postponed' | 'next';
export type TaskPriority = 'low' | 'medium' | 'high' | 'top';

export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  priority: TaskPriority;
  references: string;
  themeId: string;
  createdAt: number;
  updatedAt: number;
}

export interface Theme {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: number;
  updatedAt: number;
}

// Create task payload (without auto-generated fields)
export interface CreateTaskData {
  name: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  references?: string;
  themeId: string;
}

// Update task payload (partial updates)
export interface UpdateTaskData {
  name?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  references?: string;
  themeId?: string;
}

// Create theme payload
export interface CreateThemeData {
  name: string;
  description?: string;
  color?: string;
}

// Update theme payload
export interface UpdateThemeData {
  name?: string;
  description?: string;
  color?: string;
}

// App data structure for persistence
export interface AppData {
  version: string;
  tasks: Task[];
  themes: Theme[];
  lastModified: number;
}