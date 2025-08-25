import type { LucideIcon } from 'lucide-react';
import type { ViewType } from '../stores/viewStore';

export interface NavigationItem {
  id: ViewType;
  name: string;
  icon: LucideIcon;
  description: string;
}

interface NavigationTabsProps {
  items: NavigationItem[];
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

export function NavigationTabs({ items, currentView, onViewChange }: NavigationTabsProps) {
  return (
    <div className="flex justify-center mb-8">
      <div className="bg-white/90 backdrop-blur-sm rounded-t-2xl shadow-lg border border-white/20 border-b-0">
        <div className="flex">
          {items.map((item, index) => {
            const isActive = currentView === item.id;
            const isFirst = index === 0;
            const isLast = index === items.length - 1;

            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`relative group flex flex-col items-center gap-1 px-6 py-4 font-medium transition-all border-b-2 ${
                  isActive
                    ? 'bg-white text-blue-600 border-blue-600 shadow-sm z-10'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50 border-transparent hover:border-gray-200'
                } ${isFirst ? 'rounded-tl-2xl' : ''} ${isLast ? 'rounded-tr-2xl' : ''}`}
              >
                {/* Tab separator */}
                {!isFirst && !isActive && (
                  <div className="absolute left-0 top-3 bottom-3 w-px bg-gray-200 group-hover:bg-gray-300" />
                )}

                {/* Icon and Title Row */}
                <div className="flex items-center gap-2">
                  <item.icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'}`} />
                  <span className="text-sm font-semibold">{item.name}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}