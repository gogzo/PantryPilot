import { useRef, useState } from 'react';
import { Camera, X, AlertCircle } from 'lucide-react';
import { EngineMode, PantryItem } from '../types/pantry';
import { scanPantryPhoto } from '../services/api';

interface FridgeScreenProps {
  pantryItems: PantryItem[];
  onAddItem: (item: Omit<PantryItem, 'id'>) => void;
  onAddScannedItems: (items: PantryItem[]) => void;
  onEngineModeChange: (mode: EngineMode) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onToggleUseSoon: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function FridgeScreen({
  pantryItems,
  onAddItem,
  onAddScannedItems,
  onEngineModeChange,
  onUpdateQuantity,
  onToggleUseSoon,
  onDeleteItem,
  onNotify,
}: FridgeScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [itemInput, setItemInput] = useState('');
  const [qtyInput, setQtyInput] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = itemInput.trim();
    if (!raw) {
      setFormError('Enter an item name and press Enter.');
      return;
    }

    // Allow natural "Avocados 3" or separate stepper qty
    let parsedName = raw;
    let parsedQty = Math.max(1, Math.round(qtyInput || 1));
    const trailingQtyMatch = raw.match(/^(.+?)\s+(\d+)$/);
    if (trailingQtyMatch && qtyInput === 1) {
      parsedName = trailingQtyMatch[1].trim();
      parsedQty = Math.max(1, Number(trailingQtyMatch[2]));
    }

    setFormError(null);
    onAddItem({
      name: parsedName,
      quantity: parsedQty,
      unit: 'item',
      category: 'Fridge',
      useSoon: false,
    });
    setItemInput('');
    setQtyInput(1);
    onNotify('success', `Added ${parsedName} to My Fridge.`);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setScanError(null);

    if (!file.type.startsWith('image/')) {
      setScanError('Please upload a JPEG, PNG, or WebP photo.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setScanError('Could not read that image.');
    };
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setScanError('Could not read that image.');
        return;
      }

      setIsScanning(true);
      try {
        const { items: detected, engineMode } = await scanPantryPhoto(
          dataUrl,
          file.type || 'image/jpeg',
          pantryItems,
        );
        onEngineModeChange(engineMode);
        if (detected.length === 0) {
          onNotify('info', 'No food items detected in that image.');
        } else {
          onAddScannedItems(detected);
          onNotify('success', `Added ${detected.length} scanned items to My Fridge.`);
        }
      } finally {
        setIsScanning(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const sortedItems = [...pantryItems].sort((a, b) => {
    if (a.useSoon !== b.useSoon) return a.useSoon ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-[14px]">
      {/* Warm Conversational Intro */}
      <div className="space-y-0.5 px-1">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#241E1A]">
          Already in your kitchen
        </h1>
        <p className="text-sm text-[#6E655F]">
          Mark items to use soon and we&apos;ll prioritize them in your next meal plan.
        </p>
      </div>

      {/* Unified Pill-Shaped Quick-Add + Scan Bar */}
      <section aria-label="Add or scan fridge items" className="space-y-2">
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="flex items-center gap-1.5 bg-[#FFFFFF] border border-[#EBE3D5] rounded-full p-1.5 focus-within:ring-2 focus-within:ring-[#D95D39]/25 focus-within:border-[#D95D39] shadow-[0_4px_20px_rgba(36,30,26,0.04)]"
        >
          <input
            aria-label="Add fridge item name"
            type="text"
            placeholder="Add item..."
            value={itemInput}
            onChange={(e) => {
              setItemInput(e.target.value);
              if (formError) setFormError(null);
            }}
            className="flex-1 min-w-0 min-h-[40px] pl-3.5 pr-1 text-sm text-[#241E1A] placeholder:text-[#9E938B] bg-transparent focus:outline-none"
          />

          {/* Compact inline quantity stepper */}
          <div
            aria-label="New item quantity"
            className="flex items-center rounded-full bg-[#F7F2E9] shrink-0"
          >
            <button
              type="button"
              onClick={() => setQtyInput((q) => Math.max(1, q - 1))}
              aria-label="Decrease new item quantity"
              className="w-8 sm:w-9 min-h-[40px] flex items-center justify-center text-sm font-medium text-[#241E1A] hover:text-[#D95D39] rounded-full transition-colors"
            >
              -
            </button>
            <span className="w-5 text-center tabular-nums text-xs font-semibold text-[#241E1A]">
              {qtyInput}
            </span>
            <button
              type="button"
              onClick={() => setQtyInput((q) => Math.min(99, q + 1))}
              aria-label="Increase new item quantity"
              className="w-8 sm:w-9 min-h-[40px] flex items-center justify-center text-sm font-medium text-[#241E1A] hover:text-[#D95D39] rounded-full transition-colors"
            >
              +
            </button>
          </div>

          <button
            type="submit"
            aria-label="Add item"
            className="min-h-[40px] px-3.5 bg-[#241E1A] hover:bg-[#3A312B] text-white text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            Add
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
            aria-label="Scan photo"
            className="min-h-[40px] px-3.5 bg-[#D95D39] hover:bg-[#C24E2C] disabled:opacity-60 text-white text-xs font-semibold rounded-full inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>{isScanning ? 'Scanning...' : 'Scan'}</span>
          </button>
        </form>

        {formError && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C] pl-3">
            {formError}
          </p>
        )}

        {scanError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 bg-[#FFFFFF] border border-[#EBE3D5] rounded-2xl px-4 py-2.5 text-xs text-[#B91C1C]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{scanError}</span>
            </div>
            <button
              type="button"
              onClick={() => setScanError(null)}
              className="min-h-[40px] px-2 text-[#6E655F] hover:text-[#241E1A]"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Calm Skeleton while scanning */}
      {isScanning && (
        <div className="warm-card rounded-2xl p-4 space-y-3 animate-pulse">
          <div className="h-4 w-48 bg-[#F7F2E9] rounded-full" />
          <div className="h-10 bg-[#FBF8F3] rounded-xl" />
          <div className="h-10 bg-[#FBF8F3] rounded-xl" />
        </div>
      )}

      {/* Clean Inventory Rows */}
      {sortedItems.length === 0 ? (
        <section className="warm-card rounded-2xl p-8 text-center space-y-1.5">
          <h2 className="font-display text-lg font-bold text-[#241E1A]">Your kitchen is empty</h2>
          <p className="text-sm text-[#6E655F]">
            Type an item above or tap Scan to add ingredients from a photo.
          </p>
        </section>
      ) : (
        <section
          aria-label="Fridge inventory"
          className="warm-card rounded-2xl divide-y divide-[#EBE3D5] overflow-hidden"
        >
          {sortedItems.map((item) => (
            <div
              key={item.id}
              className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-3"
            >
              <span className="text-sm font-medium text-[#241E1A] truncate min-w-0 flex-1">
                {item.name}
              </span>

              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {/* - qty + stepper */}
                <div className="flex items-center border border-[#EBE3D5] rounded-full bg-[#F7F2E9]">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, -1)}
                    aria-label={`Decrease ${item.name} quantity`}
                    className="w-8 sm:w-9 min-h-[40px] flex items-center justify-center text-sm font-medium text-[#241E1A] hover:text-[#D95D39] rounded-full transition-colors"
                  >
                    -
                  </button>
                  <span className="w-5 text-center tabular-nums text-xs font-semibold text-[#241E1A]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, 1)}
                    aria-label={`Increase ${item.name} quantity`}
                    className="w-8 sm:w-9 min-h-[40px] flex items-center justify-center text-sm font-medium text-[#241E1A] hover:text-[#D95D39] rounded-full transition-colors"
                  >
                    +
                  </button>
                </div>

                {/* Subtle Use soon toggle pill */}
                <button
                  type="button"
                  onClick={() => onToggleUseSoon(item.id)}
                  aria-pressed={item.useSoon}
                  aria-label={`Toggle use soon for ${item.name}`}
                  className={`min-h-[40px] px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                    item.useSoon
                      ? 'bg-[#FDF6EC] border-[#D98A2B]/40 text-[#B46914]'
                      : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A]'
                  }`}
                >
                  Use soon
                </button>

                {/* Quiet × remove button */}
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="w-10 h-10 flex items-center justify-center rounded-full text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

