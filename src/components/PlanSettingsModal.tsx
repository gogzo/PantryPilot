import { useEffect } from 'react';
import { X } from 'lucide-react';
import { PlannerPreferences } from '../types/pantry';
import { PlanSetupForm } from './PlanSetupForm';

interface PlanSettingsModalProps {
  open: boolean;
  preferences: PlannerPreferences;
  hasActivePlan: boolean;
  isGenerating: boolean;
  onChangePreferences: (next: PlannerPreferences) => void;
  onGeneratePlan: () => void;
  onLoadSamplePlan: () => void;
  onClose: () => void;
}

export function PlanSettingsModal({
  open,
  preferences,
  hasActivePlan,
  isGenerating,
  onChangePreferences,
  onGeneratePlan,
  onLoadSamplePlan,
  onClose,
}: PlanSettingsModalProps) {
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
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-settings-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full overflow-y-auto bg-[#FFFFFF] border-l border-[#EBE3D5] shadow-2xl p-6 flex flex-col justify-between gap-6"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EBE3D5]">
            <h2 id="plan-settings-title" className="font-display text-xl font-bold text-[#241E1A]">
              Plan Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close plan settings"
              className="w-9 h-9 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <PlanSetupForm
            preferences={preferences}
            onChangePreferences={onChangePreferences}
            primaryLabel={hasActivePlan ? 'Regenerate Meal Plan' : 'Create Meal Plan'}
            isGenerating={isGenerating}
            onSubmitPrimary={() => {
              onClose();
              onGeneratePlan();
            }}
            secondaryAction={{
              label: hasActivePlan ? 'Reset to sample week' : 'Preview sample week',
              onClick: () => {
                onClose();
                onLoadSamplePlan();
              },
            }}
          />
        </div>

        <p className="text-xs text-[#6E655F] leading-relaxed">
          Budget, household size, and store distance update your grocery list automatically. Regenerate anytime to cook up a fresh week.
        </p>
      </div>
    </div>
  );
}
