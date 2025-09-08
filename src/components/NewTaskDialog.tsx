import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import { useTaskStore } from '../stores/taskStore';
import type { CreateTaskData, TaskPriority } from '../types/data';

interface NewTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedThemeId?: string | null;
  onSuccess?: () => void;
}

export const NewTaskDialog: React.FC<NewTaskDialogProps> = ({
  isOpen,
  onClose,
  preselectedThemeId,
  onSuccess
}) => {
  const { themes } = useThemeStore();
  const { createTask } = useTaskStore();

  // Task form state
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskReferences, setNewTaskReferences] = useState('');
  const [selectedThemeId, setSelectedThemeId] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');

  // Handle preselected theme when dialog opens
  useEffect(() => {
    if (isOpen && preselectedThemeId) {
      setSelectedThemeId(preselectedThemeId);
    } else if (isOpen && !preselectedThemeId) {
      // Reset form when opening without preselection
      setNewTaskName('');
      setNewTaskReferences('');
      setSelectedThemeId('');
      setTaskPriority('medium');
    }
  }, [isOpen, preselectedThemeId]);

  // Add keyboard event listeners for closing modal with Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim() || !selectedThemeId) return;

    try {
      const taskData: CreateTaskData = {
        name: newTaskName.trim(),
        references: newTaskReferences.trim(),
        themeId: selectedThemeId,
        priority: taskPriority,
        status: 'pending',
      };

      createTask(taskData);
      setNewTaskName('');
      setNewTaskReferences('');
      setSelectedThemeId('');
      setTaskPriority('medium');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 p-4"
      onClick={onClose}
    >
      <div
        className="fixed top-24 left-1/2 transform -translate-x-1/2 bg-white rounded-2xl shadow-xl border border-white/20 p-6 w-full max-w-md max-h-[calc(100vh-8rem)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Create New Task</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Task Name *
            </label>
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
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
              value={newTaskReferences}
              onChange={(e) => setNewTaskReferences(e.target.value)}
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
              value={selectedThemeId}
              onChange={(e) => setSelectedThemeId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select a theme...</option>
              {themes
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((theme) => (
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
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="top">Top</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {themes.length === 0 && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                You need to create at least one theme before adding tasks.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={themes.length === 0}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};