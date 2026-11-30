import { useEffect } from 'react';
import { PackageCheck, X } from 'lucide-react';
import { isNoCookDay } from '../data/deliveryCatalog';
import { MealPlan, PaketCadence, PaketTimeSlot } from '../types/pantry';
import { PAKET_DAILY_BASE_FEE } from '../utils/optimizer';

interface PaketScheduleModalProps {
  open: boolean;
  mealPlan: MealPlan;
  deliveryWindow: PaketTimeSlot;
  cadence: PaketCadence;
  hasGroceries: boolean;
  onChangeWindow: (window: PaketTimeSlot) => void;
  onChangeCadence: (cadence: PaketCadence) => void;
  onClose: () => void;
}

const PAKET_WINDOWS: PaketTimeSlot[] = [
  '08:00–10:00',
  '12:00–14:00',
  '17:00–19:00',
  '19:00–21:00',
];

export function PaketScheduleModal({
  open,
  mealPlan,
  deliveryWindow,
  cadence,
  hasGroceries,
  onChangeWindow,
  onChangeCadence,
  onClose,
}: PaketScheduleModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const feeHalf = Number((PAKET_DAILY_BASE_FEE * 0.5).toFixed(2));
  const monWedHasCooking = mealPlan.days
    .slice(0, 3)
    .some((d) => !isNoCookDay(d.meals));
  const thuSunHasCooking = mealPlan.days
    .slice(3, 7)
    .some((d) => !isNoCookDay(d.meals));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="paket-schedule-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-[#FFFFFF] border border-[#EBE3D5] rounded-2xl shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EBE3D5]">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-[#EDF5F0] border border-[#DCEADF] flex items-center justify-center text-[#2E6F40] shrink-0"
            >
              <PackageCheck className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h2
                id="paket-schedule-title"
                className="font-display text-lg font-bold text-[#241E1A]"
              >
                Paket.mk Delivery Schedule
              </h2>
              <p className="text-xs text-[#6E655F]">
                Choose daily fresh drops or bundle 2x/week to save 50% on delivery.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close delivery schedule"
            className="w-10 h-10 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Option Cadence Pill Switch */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#6E655F]">
              Delivery Cadence
            </span>
            {cadence === 'two-per-week' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#2E6F40] text-[11px] font-semibold">
                Save 50% on delivery
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Paket.mk delivery cadence"
            className="grid grid-cols-2 p-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-2xl gap-1"
          >
            <button
              type="button"
              aria-pressed={cadence === 'fresh-daily'}
              onClick={() => onChangeCadence('fresh-daily')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-left transition-colors ${
                cadence === 'fresh-daily'
                  ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                  : 'text-[#6E655F] hover:text-[#241E1A]'
              }`}
            >
              <div className="text-xs font-semibold">Fresh Daily</div>
              <div className="text-[11px] text-[#6E655F] tabular-nums">
                {hasGroceries ? `$${PAKET_DAILY_BASE_FEE.toFixed(2)}/wk fee` : 'Active cook days'}
              </div>
            </button>

            <button
              type="button"
              aria-pressed={cadence === 'two-per-week'}
              onClick={() => onChangeCadence('two-per-week')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-left transition-colors ${
                cadence === 'two-per-week'
                  ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                  : 'text-[#6E655F] hover:text-[#241E1A]'
              }`}
            >
              <div className="text-xs font-semibold">2x/Week Fee-Saver</div>
              <div className="text-[11px] text-[#2E6F40] font-semibold tabular-nums">
                {hasGroceries ? `Mon & Thu · $${feeHalf.toFixed(2)}/wk` : 'Mon & Thu · 50% off'}
              </div>
            </button>
          </div>
        </div>

        {/* Time Window Picker */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold uppercase tracking-wide text-[#6E655F]">
            Drop Time Window
          </span>
          <div className="grid grid-cols-2 gap-2">
            {PAKET_WINDOWS.map((slot) => {
              const active = deliveryWindow === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeWindow(slot)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border tabular-nums transition-colors ${
                    active
                      ? 'bg-[#D95D39] border-[#D95D39] text-white'
                      : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#241E1A] hover:bg-[#FBF8F3]'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        {/* 7-Day Drop Preview */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wide text-[#6E655F]">
            7-Day Drop Preview
          </span>
          <ul className="divide-y divide-[#EBE3D5] rounded-2xl border border-[#EBE3D5] overflow-hidden bg-[#FBF8F3]/60">
            {mealPlan.days.map((dayObj, idx) => {
              const noCook = isNoCookDay(dayObj.meals);

              let statusText = '';
              let statusClass = 'text-[#2E6F40] font-semibold tabular-nums';

              if (cadence === 'two-per-week') {
                if (idx === 0) {
                  if (monWedHasCooking) {
                    statusText = `Mon Drop at ${deliveryWindow}`;
                  } else {
                    statusText = 'Skipped (No-Cook Mon–Wed)';
                    statusClass = 'text-[#B46914] font-medium';
                  }
                } else if (idx === 3) {
                  if (thuSunHasCooking) {
                    statusText = `Thu Drop at ${deliveryWindow}`;
                  } else {
                    statusText = 'Skipped (No-Cook Thu–Sun)';
                    statusClass = 'text-[#B46914] font-medium';
                  }
                } else if (noCook) {
                  statusText = 'Skipped (No-Cook Day)';
                  statusClass = 'text-[#B46914] font-medium';
                } else {
                  statusText = idx < 3 ? 'Included in Mon drop' : 'Included in Thu drop';
                  statusClass = 'text-[#6E655F] font-medium';
                }
              } else {
                if (noCook) {
                  statusText = 'Skipped (No-Cook Day)';
                  statusClass = 'text-[#B46914] font-medium';
                } else {
                  statusText = `Drop at ${deliveryWindow}`;
                }
              }

              return (
                <li
                  key={dayObj.day}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-semibold text-[#241E1A]">{dayObj.day}</span>
                  <span className={statusClass}>{statusText}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-full bg-[#241E1A] hover:bg-[#3A312B] text-white text-xs font-semibold transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
