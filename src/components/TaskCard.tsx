import { Calendar, Clock, Eye, AlertTriangle, CheckCircle2, Edit2 } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import type { Task, TaskStatus, TaskPriority } from '../types/data';
import { formatTextWithLinks, getPrimaryNotesIcon } from '../utils/textUtils';

// Status badge configuration
const STATUS_CONFIG = {
  'pending': { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  'in progress': { icon: AlertTriangle, color: 'text-blue-600', bg: 'bg-blue-100' },
  'done': { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  'blocked': { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  'postponed': { icon: Calendar, color: 'text-gray-600', bg: 'bg-gray-100' },
  'next': { icon: Eye, color: 'text-purple-600', bg: 'bg-purple-100' },
};

interface TaskCardProps {
  task: Task;
  showTheme?: boolean;
  viewType?: 'backlog' | 'consolidated' | 'ongoing';
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onDeleteClick: (taskId: string, taskName: string) => void;
  onEditClick?: (task: Task) => void;
}

export function TaskCard({
  task,
  showTheme = true,
  viewType = 'consolidated',
  onStatusChange,
  onDeleteClick,
  onEditClick
}: TaskCardProps) {
  const { getTheme } = useThemeStore();
  const theme = getTheme(task.themeId);
  const statusConfig = STATUS_CONFIG[task.status];

  // Priority badge styles with consistent width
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

  return (
    <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {/* Priority badge with fixed width for alignment */}
            <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-medium border ${getPriorityBadgeStyle(task.priority)} flex-shrink-0 min-w-[3.5rem]`}>
              {task.priority.toUpperCase()}
            </span>

            {/* Status badge positioned right after priority - hidden in ongoing view */}
            {viewType !== 'ongoing' && (
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.color} flex-shrink-0`}>
                <statusConfig.icon className="w-3 h-3" />
                <span className="capitalize">{task.status}</span>
              </div>
            )}

            <h3 className="font-medium text-gray-900 truncate text-sm">{task.name}</h3>
          </div>

          {/* Theme info */}
          {showTheme && theme && (
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div
                className="w-2.5 h-2.5 rounded-full border border-gray-300"
                style={{ backgroundColor: theme.color }}
              />
              <span>{theme.name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 ml-3 flex-shrink-0">
          {/* References with link formatting - positioned before status dropdown */}
          {task.references && (
            <div className="flex items-center gap-1 px-2 py-1 bg-gray-50 rounded text-xs text-gray-700 border border-gray-200 max-w-xs">
              {(() => {
                const IconComponent = getPrimaryNotesIcon(task.references);
                return <IconComponent className="w-3 h-3 text-gray-400 flex-shrink-0" />;
              })()}
              <div className="truncate">{formatTextWithLinks(task.references)}</div>
            </div>
          )}

          {/* Status dropdown */}
          <div className="relative z-10">
            <select
              value={task.status}
              onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
              onMouseDown={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 relative z-20 cursor-pointer"
              style={{ minWidth: '110px' }}
            >
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="next">Next</option>
              <option value="blocked">Blocked</option>
              <option value="postponed">Postponed</option>
              <option value="done">Done</option>
            </select>
          </div>

          {/* Edit button - only show in ongoing view */}
          {viewType === 'ongoing' && onEditClick && (
            <div className="relative z-10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditClick(task);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-50 transition-colors relative z-20"
                title="Edit task"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Only show delete button if not in ongoing view */}
          {viewType !== 'ongoing' && (
            <div className="relative z-10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteClick(task.id, task.name);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="text-red-500 hover:text-red-700 text-xs font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors relative z-20"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}