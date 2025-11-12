import { CheckCircle, LogOut, FolderOpen, FilePlus, Download, FileText, Menu, Save } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useDataStore } from '../stores/dataStore';
import { useViewStore } from '../stores/viewStore';
import { useEffect, useState, useRef } from 'react';
import { getCurrentFileInfo, clearCurrentFile } from '../utils/fileSystem';

interface HeaderProps {
  onSave: () => void;
  onShowStatus?: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function Header({ onSave, onShowStatus }: HeaderProps) {
  const { hasUnsavedChanges, lastSaved, isLoaded } = useDataStore();
  const { setView } = useViewStore();
  const [fileName, setFileName] = useState<string | null>(null);
  const [isFileMenuOpen, setIsFileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateFileInfo = async () => {
      const fileInfo = await getCurrentFileInfo();
      setFileName(fileInfo.fileName);
    };

    updateFileInfo();
  }, [lastSaved, isLoaded]); // Add isLoaded as dependency

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsFileMenuOpen(false);
      }
    };

    if (isFileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isFileMenuOpen]);

  const formatLastSaved = (timestamp: number) => {
    if (timestamp === 0) return null;
    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const handleOpenFile = async () => {
    setIsFileMenuOpen(false);
    try {
      const dataStore = useDataStore.getState();

      // Load data from new file (will prompt for file selection)
      // The file handle is only updated if user successfully selects a file
      await dataStore.loadDataFromNewFile();

      // Update file info after successful load
      const fileInfo = await getCurrentFileInfo();
      setFileName(fileInfo.fileName);

      // Switch to Management tab if the file has no tasks
      const tasks = dataStore.exportData().tasks;
      if (tasks.length === 0) {
        setView('management');
      }
    } catch (_error) {
      // If user cancelled or file loading failed, nothing was changed
      console.warn('File open cancelled or failed');
    }
  };

  const handleNewFile = async () => {
    setIsFileMenuOpen(false);
    if (hasUnsavedChanges) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to create a new file?');
      if (!confirmed) return;
    }

    try {
      // Clear current file handle so next save will prompt for location
      await clearCurrentFile();
      // Clear data but keep isLoaded as true to avoid triggering loadData
      const dataStore = useDataStore.getState();
      dataStore.importData({
        version: '1.0',
        tasks: [],
        themes: [],
        lastModified: Date.now()
      });
      setFileName(null);

      // Switch to Management tab
      setView('management');

      // Show success notification
      onShowStatus?.('info', 'New board created! Start adding your tasks and then save them');
    } catch (error) {
      console.error('Failed to create new file:', error);
      onShowStatus?.('error', 'Failed to create new file');
    }
  };

  const handleExportCopy = () => {
    setIsFileMenuOpen(false);
    try {
      const data = useDataStore.getState().exportData();
      const jsonString = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName || 'tasks'}-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export file:', error);
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-sm border-b border-gray-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and App Name */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-900" style={{ fontFamily: "'JetBrains Mono', 'Courier New', monospace" }}>
              TODO APP
            </h1>
          </div>

          {/* Save Status and Sign Out */}
          <div className="flex items-center gap-4">
            {/* Save Status */}
            <span className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
              hasUnsavedChanges
                ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                : 'bg-green-100 text-green-800 border border-green-200'
            }`}>
              {hasUnsavedChanges ? (
                <>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                  Unsaved changes
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  All saved
                </>
              )}
            </span>

            {/* File Menu with Hamburger Icon */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setIsFileMenuOpen(!isFileMenuOpen)}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                title="File Menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              {/* Dropdown Menu */}
              {isFileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  {/* Current File Info Section */}
                  <div className="px-4 py-3 border-b border-gray-100">
                    <div className="text-xs font-semibold text-gray-500 uppercase mb-2">Current File</div>
                    <div className="flex items-center gap-2 text-sm">
                      <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate">
                          {fileName || 'No file selected'}
                        </div>
                        {lastSaved > 0 && formatLastSaved(lastSaved) && (
                          <div className="text-xs text-gray-500">
                            Saved {formatLastSaved(lastSaved)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Menu Actions */}
                  <div className="py-1">
                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                      onClick={handleOpenFile}
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>Open File...</span>
                      <span className="ml-auto text-xs text-gray-400">Ctrl+O</span>
                    </button>

                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                      onClick={handleNewFile}
                    >
                      <FilePlus className="w-4 h-4" />
                      <span>New File...</span>
                      <span className="ml-auto text-xs text-gray-400">Ctrl+N</span>
                    </button>

                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => {
                        setIsFileMenuOpen(false);
                        onSave();
                      }}
                      disabled={!hasUnsavedChanges}
                    >
                      <Save className="w-4 h-4" />
                      <span>Save</span>
                      <span className="ml-auto text-xs text-gray-400">Ctrl+S</span>
                    </button>

                    <div className="border-t border-gray-100 my-1"></div>

                    <button
                      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                      onClick={handleExportCopy}
                    >
                      <Download className="w-4 h-4" />
                      <span>Export a Copy...</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sign Out Button */}
            <button
              onClick={async () => {
                try {
                  await useAuthStore.getState().logout(false); // Don't clear file handle on logout
                } catch (error) {
                  console.error('Error during logout:', error);
                }
              }}
              className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}