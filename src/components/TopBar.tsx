import { UtensilsCrossed, ShoppingBag, Refrigerator, Sprout, SlidersHorizontal } from 'lucide-react';
import { TabId } from '../types/pantry';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenSettings: () => void;
}

const TABS: Array<{ id: TabId; label: string; icon: typeof UtensilsCrossed }> = [
  { id: 'meals', label: 'Meals', icon: UtensilsCrossed },
  { id: 'groceries', label: 'Groceries', icon: ShoppingBag },
  { id: 'fridge', label: 'My Fridge', icon: Refrigerator },
];

export function TopBar({ activeTab, onSelectTab, onOpenSettings }: TopBarProps) {
  const activeLabel = TABS.find((t) => t.id === activeTab)?.label ?? 'Meals';

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#EBE3D5]">
        <div className="max-w-[700px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: App logo on desktop, simple page title on mobile */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#D95D39] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sprout className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="hidden sm:inline font-display text-lg font-bold tracking-tight text-[#241E1A] whitespace-nowrap">
              PantryPilot
            </span>
            <span className="sm:hidden font-display text-lg font-bold tracking-tight text-[#241E1A] whitespace-nowrap">
              {activeLabel}
            </span>
          </div>

          {/* Center: 3-tab pill switcher (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center p-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-full"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[40px] px-4 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                      : 'text-[#6E655F] hover:text-[#241E1A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Single Plan Settings button */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-[#241E1A] bg-[#FFFFFF] border border-[#EBE3D5] hover:bg-[#FBF8F3] rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6E655F]" aria-hidden="true" />
            <span>Plan Settings</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom 3-Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 h-15 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#EBE3D5] grid grid-cols-3 items-center px-2"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                active ? 'text-[#D95D39]' : 'text-[#6E655F] hover:text-[#241E1A]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
