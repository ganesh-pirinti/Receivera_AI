import { useState } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import type { WorkspaceSettings } from '../types/receivra';

interface SettingsScreenProps {
  settings: WorkspaceSettings;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
  onRestartGuidedDemo: () => void;
  onResetDemoData: () => void;
}

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onRestartGuidedDemo,
  onResetDemoData,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">Settings</h1>
        <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
          Configure workspace display preferences, guided demo, and local storage persistence.
        </p>
      </div>

      {/* Display Contrast */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#F5F2E9]">Workspace Appearance</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ themeContrast: 'charcoal' })}
            className={`p-4 rounded-[4px] border text-left cursor-pointer ${
              settings.themeContrast === 'charcoal'
                ? 'border-[#D4AF37] bg-[#3B3424]/40'
                : 'border-white/10 bg-[#101318]'
            }`}
          >
            <p className="text-xs font-semibold text-[#F5F2E9]">Cinematic Charcoal (#101318)</p>
            <p className="text-[11px] text-[#9FA4AC] mt-1">Standard obsidian workspace contrast.</p>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ themeContrast: 'elevated' })}
            className={`p-4 rounded-[4px] border text-left cursor-pointer ${
              settings.themeContrast === 'elevated'
                ? 'border-[#D4AF37] bg-[#3B3424]/40'
                : 'border-white/10 bg-[#101318]'
            }`}
          >
            <p className="text-xs font-semibold text-[#F5F2E9]">Elevated Graphite (#161A20)</p>
            <p className="text-[11px] text-[#9FA4AC] mt-1">Higher contrast for bright projectors.</p>
          </button>
        </div>
      </div>

      {/* Guided Demo & Reset */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2E9]">Guided Judge Walkthrough</h2>
            <p className="text-xs text-[#9FA4AC] mt-0.5">
              Launch the 11-step interactive demonstration from the beginning.
            </p>
          </div>
          <button
            type="button"
            onClick={onRestartGuidedDemo}
            className="border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-semibold px-4 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Play className="w-3.5 h-3.5" />
            Start Guided Demo
          </button>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2E9]">Reset Demonstration Data</h2>
            <p className="text-xs text-[#9FA4AC] mt-0.5">
              Restores all 11 sample transactions, activity logs, and notifications to defaults.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="border border-white/20 text-[#F5F2E9] hover:border-[#D4AF37] text-xs font-semibold px-4 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="gold-gradient text-[#101318] font-semibold text-xs px-3.5 py-2 rounded-[4px] cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-[#9FA4AC] hover:text-[#F5F2E9] px-2 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
