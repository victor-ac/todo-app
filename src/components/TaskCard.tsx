import { Calendar, Clock, Eye, AlertTriangle, CheckCircle2, Edit2, Trash2 } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import type { Task, TaskStatus, TaskPriority } from '../types/data';
import { parseUrlsWithNames } from '../utils/textUtils';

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

  const getPriorityTextStyle = (priority: TaskPriority) => {
    switch (priority) {
      case 'top':
        return 'text-red-700'; // Darker red for better distinction from high
      case 'high':
        return 'text-orange-500'; // More distinct orange
      case 'medium':
        return 'text-blue-600'; // Always blue, regardless of view
      case 'low':
        return 'text-gray-500';
      default:
        return 'text-gray-500';
    }
  };

  const getPriorityDisplay = (priority: TaskPriority) => {
    switch (priority) {
      case 'top':
        return 'Top';
      case 'high':
        return 'High';
      case 'medium':
        return 'Medium';
      case 'low':
        return 'Low';
      default:
        return 'Low';
    }
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow w-full max-w-full overflow-hidden">
      <div className="flex items-start justify-between min-w-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 min-w-0">
            {/* Priority indicator - subtle text-only approach, now first */}
            <span className={`text-xs ${viewType === 'ongoing' ? 'font-normal' : 'font-medium'} flex-shrink-0 ${getPriorityTextStyle(task.priority)}`}>
              {getPriorityDisplay(task.priority)}
            </span>

            {/* Theme pill - now second, with max width to prevent overflow */}
            {showTheme && theme && (
              <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full border flex-shrink-0 max-w-[120px] ${
                viewType === 'ongoing'
                  ? 'text-xs font-medium text-gray-800 border-gray-300'
                  : 'text-xs text-gray-600 border-gray-200'
              }`} style={{ backgroundColor: `${theme.color}20` }}>
                <div
                  className={`${viewType === 'ongoing' ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full flex-shrink-0`}
                  style={{ backgroundColor: theme.color }}
                />
                <span className="truncate">{theme.name}</span>
              </div>
            )}

            {/* Status badge positioned after theme - hidden in ongoing view */}
            {viewType !== 'ongoing' && (
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.color} flex-shrink-0`}>
                <statusConfig.icon className="w-3 h-3" />
                <span className="capitalize">{task.status}</span>
              </div>
            )}

            <h3 className="font-medium text-gray-900 truncate text-sm min-w-0 flex-1">{task.name}</h3>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-3 flex-shrink-0">
          {/* References with link formatting - now rendering individual pills */}
          {task.references && parseUrlsWithNames(task.references).map((link, index) => {
            const IconComponent = link.icon;
            return (
              <a
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={link.url}
                className="flex items-center gap-1 px-2 py-1 bg-gray-50 rounded text-xs text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors flex-shrink-0"
              >
                <IconComponent className="w-3 h-3 text-gray-400 flex-shrink-0" />
                <span className="whitespace-nowrap">{link.displayName}</span>
              </a>
            );
          })}

          {/* Status dropdown */}
          <div className="relative z-10 flex-shrink-0">
            <select
              value={task.status}
              onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
              onMouseDown={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 relative z-20 cursor-pointer w-[110px]"
            >
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="next">Next</option>
              <option value="blocked">Blocked</option>
              <option value="postponed">Postponed</option>
              <option value="done">Done</option>
            </select>
          </div>

          {/* Edit button - show when onEditClick is provided */}
          {onEditClick && (
            <div className="relative z-10 flex-shrink-0">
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

          {/* Delete button - show in backlog and consolidated views */}
          {(viewType === 'backlog' || viewType === 'consolidated') && (
            <div className="relative z-10 flex-shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteClick(task.id, task.name);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors relative z-20"
                title="Delete task"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}