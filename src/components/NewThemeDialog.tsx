import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import type { CreateThemeData } from '../types/data';

interface NewThemeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const NewThemeDialog: React.FC<NewThemeDialogProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { themes, createTheme } = useThemeStore();

  // Theme form state
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeColor, setNewThemeColor] = useState('#3B82F6');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setNewThemeName('');
      setNewThemeColor('#3B82F6');
    }
  }, [isOpen]);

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

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThemeName.trim() || !newThemeColor) return;

    try {
      const themeData: CreateThemeData = {
        name: newThemeName.trim(),
        color: newThemeColor,
      };

      createTheme(themeData);
      setNewThemeName('');
      setNewThemeColor('#3B82F6');
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to create theme:', error);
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
          <h3 className="text-xl font-semibold text-gray-900">Create New Theme</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreateTheme} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Theme Name *
            </label>
            <input
              type="text"
              value={newThemeName}
              onChange={(e) => setNewThemeName(e.target.value)}
              placeholder="Enter theme name..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Color *
            </label>

            <div className="flex items-center gap-2">
              {/* Color picker */}
              <input
                type="color"
                value={newThemeColor}
                onChange={(e) => setNewThemeColor(e.target.value)}
                className="w-7 h-7 border border-gray-200 rounded-md cursor-pointer flex-shrink-0"
              />

              {/* Hex input */}
              <input
                type="text"
                value={newThemeColor}
                onChange={(e) => setNewThemeColor(e.target.value)}
                placeholder="#3B82F6"
                className="w-20 px-2 py-1.5 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm flex-shrink-0"
                pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
              />

              {/* Suggested Colors */}
              {(() => {
                const usedColors = themes.map(theme => theme.color.toLowerCase());
                const allColors = [
                  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316',
                  '#06B6D4', '#84CC16', '#EC4899', '#6B7280', '#1F2937', '#7C3AED',
                  '#DC2626', '#059669', '#D97706', '#7C2D12', '#BE185D', '#4338CA',
                  '#065F46', '#92400E', '#5B21B6', '#B45309', '#9333EA', '#0F766E'
                ];
                const availableColors = allColors.filter(color => !usedColors.includes(color.toLowerCase()));
                const suggestedColors = availableColors.slice(0, 6);

                return suggestedColors.length > 0 && (
                  <div className="flex gap-1">
                    {suggestedColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewThemeColor(color)}
                        className={`w-7 h-7 rounded-md border-2 transition-all hover:scale-110 flex-shrink-0 ${
                          newThemeColor === color ? 'border-gray-900 scale-110' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>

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
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Theme
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
