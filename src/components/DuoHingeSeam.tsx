import React from 'react';
import { DuoPostureMode } from '../types/breath';

interface DuoHingeSeamProps {
  postureMode: DuoPostureMode;
  postureAngle: number;
  hardwareActive: boolean;
  dualScreenHardwareDetected: boolean;
  onSelectPosture: (mode: DuoPostureMode, snapAngle: number) => void;
  onScrubAngle: (angle: number) => void;
}

const POSTURE_OPTIONS: { mode: DuoPostureMode; label: string; angle: number }[] = [
  { mode: 'chest-rest', label: 'Chest 0°', angle: 8 },
  { mode: 'duo-90', label: 'Duo Fold 90°', angle: 90 },
  { mode: 'book-180', label: 'Dual Book 180°', angle: 180 },
];

export const DuoHingeSeam: React.FC<DuoHingeSeamProps> = ({
  postureMode,
  postureAngle,
  hardwareActive,
  dualScreenHardwareDetected,
  onSelectPosture,
  onScrubAngle,
}) => {
  return (
    <div className="relative py-2.5 px-1">
      {/* Subtle metallic fold hinge line */}
      <div className="hinge-seam h-px w-full mb-3" aria-hidden="true" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Left: Quiet unboxed fold telemetry */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-800 dark:text-slate-200">
            Hinge Posture
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-slate-900 dark:text-slate-100">
            {postureAngle}°
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {dualScreenHardwareDetected
              ? 'Native Dual-Screen Span'
              : hardwareActive
                ? 'Live Gyroscope Angle'
                : 'Interactive Fold Layout'}
          </span>
        </div>

        {/* Center/Right: Interactive Posture Segmented Control + Angle Slider */}
        <div className="flex flex-wrap items-center gap-3">
          {!hardwareActive && (
            <label className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">Fold angle</span>
              <input
                type="range"
                min={0}
                max={180}
                step={1}
                value={postureAngle}
                onChange={(e) => onScrubAngle(Number(e.target.value))}
                aria-label="Simulate iPhone Duo fold angle from 0 to 180 degrees"
                className="w-24 accent-[#1E7A72] dark:accent-[#38A39A] cursor-pointer"
              />
            </label>
          )}

          <div
            role="group"
            aria-label="Device posture layout"
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06]"
          >
            {POSTURE_OPTIONS.map((opt) => {
              const selected = postureMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onSelectPosture(opt.mode, opt.angle)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-white dark:bg-[#1E262E] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="hinge-seam h-px w-full mt-3" aria-hidden="true" />
    </div>
  );
};
