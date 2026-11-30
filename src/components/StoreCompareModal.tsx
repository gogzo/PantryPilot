import { useEffect } from 'react';
import { X } from 'lucide-react';
import { BasketSummary, ShoppingMode } from '../types/pantry';

interface StoreCompareModalProps {
  open: boolean;
  maxDistanceMeters: number;
  shoppingMode: ShoppingMode;
  basket: BasketSummary;
  onChangeShoppingMode: (mode: ShoppingMode) => void;
  onExpandRadius: () => void;
  onClose: () => void;
}

export function StoreCompareModal({
  open,
  maxDistanceMeters,
  shoppingMode,
  basket,
  onChangeShoppingMode,
  onExpandRadius,
  onClose,
}: StoreCompareModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#241E1A]/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-stores-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto bg-[#FFFFFF] rounded-t-2xl sm:rounded-2xl border border-[#EBE3D5] shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <h2 id="compare-stores-title" className="font-display text-xl font-bold text-[#241E1A]">
              Stores within {maxDistanceMeters}m
            </h2>
            <p className="text-xs text-[#6E655F]">
              Sorted by lowest total basket price for this week&apos;s groceries.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close store comparison"
            className="w-9 h-9 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shopping Mode Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-2xl">
          <button
            type="button"
            onClick={() => onChangeShoppingMode('1-stop')}
            aria-pressed={shoppingMode === '1-stop'}
            className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors text-center ${
              shoppingMode === '1-stop'
                ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs border border-[#EBE3D5]'
                : 'text-[#6E655F] hover:text-[#241E1A]'
            }`}
          >
            1-Stop Shop
          </button>
          <button
            type="button"
            onClick={() => onChangeShoppingMode('split')}
            aria-pressed={shoppingMode === 'split'}
            className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors text-center ${
              shoppingMode === 'split'
                ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs border border-[#EBE3D5]'
                : 'text-[#6E655F] hover:text-[#241E1A]'
            }`}
          >
            Split across 2 stores for lowest price
          </button>
        </div>

        {basket.outOfRangeFallback && (
          <p className="text-xs text-[#6E655F] bg-[#FBF8F3] border border-[#EBE3D5] rounded-xl px-3.5 py-2.5">
            No store is within {maxDistanceMeters}m, so the closest option is shown.{' '}
            <button
              type="button"
              onClick={onExpandRadius}
              className="text-[#D95D39] font-semibold underline"
            >
              Expand to 800m
            </button>
          </p>
        )}

        <ul className="divide-y divide-[#EBE3D5] border border-[#EBE3D5] rounded-2xl overflow-hidden">
          {basket.storeComparisons.map((comp) => (
            <li
              key={comp.store.id}
              className="px-4 py-3.5 flex items-center justify-between gap-4 bg-[#FFFFFF]"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#241E1A] truncate">
                    {comp.store.name}
                  </span>
                  {comp.isBestValue && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF1EC] text-[11px] font-semibold text-[#D95D39] whitespace-nowrap">
                      Cheapest
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#6E655F] tabular-nums">
                  {comp.store.distanceMeters}m away · {comp.store.walkMinutes} min walk
                </div>
              </div>

              <span className="tabular-nums text-sm font-bold text-[#241E1A] shrink-0">
                ${comp.totalPrice.toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
