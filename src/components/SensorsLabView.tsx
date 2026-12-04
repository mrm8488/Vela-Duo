import React from 'react';
import { Compass, Mic, RotateCcw, Smartphone } from 'lucide-react';
import { DuoPostureMode, MotionTelemetry } from '../types/breath';

interface SensorsLabViewProps {
  telemetry: MotionTelemetry;
  postureMode: DuoPostureMode;
  onSelectPosture: (mode: DuoPostureMode, snapAngle: number) => void;
  onScrubAngle: (angle: number) => void;
  onRequestHardware: () => void;
  onToggleSimulation: (enable: boolean) => void;
  onCalibrateZero: () => void;
  micActive: boolean;
  micExhaleSense: boolean;
  exhaleEnergy: number;
  onToggleMic: () => void;
}

export const SensorsLabView: React.FC<SensorsLabViewProps> = ({
  telemetry,
  postureMode,
  onSelectPosture,
  onScrubAngle,
  onRequestHardware,
  onToggleSimulation,
  onCalibrateZero,
  micActive,
  micExhaleSense,
  exhaleEnergy,
  onToggleMic,
}) => {
  // Compute SVG geometry for the hinged iPhone Duo diagram
  // Lower pane sits horizontal along the desk from hinge (150, 175) to right (265, 175)
  // Upper pane pivots from hinge (150, 175) by postureAngle (0° = closed/flat right, 90° = vertical up, 180° = flat left)
  const hingeX = 150;
  const hingeY = 178;
  const paneLen = 108;
  const rad = (telemetry.postureAngle * Math.PI) / 180;
  // At 0°: angle points right (0 rad) -> flat stack; at 90°: straight up (-PI/2); at 180°: flat left (-PI)
  const upperX = hingeX + Math.cos(-rad) * paneLen;
  const upperY = hingeY + Math.sin(-rad) * paneLen;

  // Arc path showing hinge angle
  const arcR = 34;
  const arcEndX = hingeX + Math.cos(-rad) * arcR;
  const arcEndY = hingeY + Math.sin(-rad) * arcR;
  const largeArc = telemetry.postureAngle > 180 ? 1 : 0;

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-900 dark:text-[#F2F5F3]">
          iPhone Duo Hardware & Sensors
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Vela Duo combines 90° dual-screen viewport geometry with your device accelerometer, gyroscope, and microphone to transform physical posture and chest rise into live respiratory guidance.
        </p>
      </div>

      {/* Main 2-column Hardware Visualizer + Live Sensor Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Hinged Duo Geometry Visualizer */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Live Fold & Tilt Geometry
            </span>
            <span className="font-mono-tabular">
              {telemetry.postureAngle}° · {postureMode === 'duo-90' ? 'Tabletop L-Fold' : postureMode === 'chest-rest' ? 'Flat Chest-Rest' : 'Open Dual Book'}
            </span>
          </div>

          <div className="my-4 flex items-center justify-center">
            <svg
              viewBox="0 0 320 220"
              className="w-full max-w-[420px] h-auto"
              role="img"
              aria-label={`iPhone Duo fold diagram at ${telemetry.postureAngle} degrees`}
            >
              {/* Resting surface line */}
              <line
                x1="28"
                y1="190"
                x2="292"
                y2="190"
                stroke="currentColor"
                className="text-slate-200 dark:text-white/10"
                strokeWidth="1.5"
              />

              {/* Subtle 90-degree reference guide */}
              <line
                x1={hingeX}
                y1={hingeY}
                x2={hingeX}
                y2={hingeY - paneLen - 10}
                stroke="currentColor"
                className="text-slate-300 dark:text-white/15"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <text
                x={hingeX + 6}
                y={hingeY - paneLen - 2}
                className="fill-slate-400 dark:fill-slate-500 text-[10px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                90° ideal
              </text>

              {/* Angle arc */}
              {telemetry.postureAngle > 5 && (
                <path
                  d={`M ${hingeX + arcR} ${hingeY} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`}
                  fill="none"
                  stroke="currentColor"
                  className="text-[#1E7A72] dark:text-[#38A39A]"
                  strokeWidth="1.5"
                />
              )}

              {/* Lower Horizontal Deck Pane */}
              <line
                x1={hingeX}
                y1={hingeY}
                x2={hingeX + paneLen}
                y2={hingeY}
                stroke="currentColor"
                className="text-slate-800 dark:text-slate-200"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Lower screen glow highlight */}
              <line
                x1={hingeX + 8}
                y1={hingeY - 4}
                x2={hingeX + paneLen - 8}
                y2={hingeY - 4}
                stroke="currentColor"
                className="text-[#1E7A72]/60 dark:text-[#38A39A]/70"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Upper Visual Horizon Pane */}
              <line
                x1={hingeX}
                y1={hingeY}
                x2={upperX}
                y2={upperY}
                stroke="currentColor"
                className="text-slate-900 dark:text-white"
                strokeWidth="7"
                strokeLinecap="round"
              />

              {/* Luminous breath glow radiating from upper pane */}
              <circle
                cx={(hingeX + upperX) / 2}
                cy={(hingeY + upperY) / 2}
                r={14 + telemetry.chestExpansion * 16}
                fill="currentColor"
                className="text-[#1E7A72]/15 dark:text-[#38A39A]/20"
              />

              {/* Hinge pivot */}
              <circle
                cx={hingeX}
                cy={hingeY}
                r="6"
                fill="currentColor"
                className="text-[#1E7A72] dark:text-[#38A39A]"
              />

              {/* Labels */}
              <text
                x={hingeX + paneLen * 0.5}
                y={hingeY + 28}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              >
                Lower Tactile Deck
              </text>
              <text
                x={upperX}
                y={Math.max(18, upperY - 14)}
                textAnchor="middle"
                className="fill-slate-700 dark:fill-slate-200 text-[11px] font-medium"
              >
                Upper Breath Horizon
              </text>
            </svg>
          </div>

          {/* Fold Angle Scrubber & Snap Presets */}
          <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.07] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="lab-angle-slider" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Test Fold Angle
              </label>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {telemetry.postureAngle}°
              </span>
            </div>
            <input
              id="lab-angle-slider"
              type="range"
              min={0}
              max={180}
              step={1}
              value={telemetry.postureAngle}
              onChange={(e) => onScrubAngle(Number(e.target.value))}
              className="w-full accent-[#1E7A72] dark:accent-[#38A39A] cursor-pointer"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectPosture('chest-rest', 8)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Snap 0° Chest-Rest
              </button>
              <button
                type="button"
                onClick={() => onSelectPosture('duo-90', 90)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Snap 90° Duo Tabletop
              </button>
              <button
                type="button"
                onClick={() => onSelectPosture('book-180', 180)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Snap 180° Dual Book
              </button>
            </div>
          </div>
        </div>

        {/* Right: Real Hardware Controls & Live 3-Axis Telemetry */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
                Sensor Input Pipeline
              </h2>
              <span className="text-xs font-mono-tabular text-[#1E7A72] dark:text-[#5BC4BA]">
                {telemetry.hardwareActive ? 'Hardware Live' : telemetry.simulationMode ? 'Simulated' : 'Off'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onRequestHardware}
                className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211] text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                {telemetry.hardwareActive ? 'Sensors Active' : 'Enable iPhone Sensors'}
              </button>

              <button
                type="button"
                onClick={() => onToggleSimulation(!telemetry.simulationMode)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/12 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
              >
                {telemetry.simulationMode ? 'Disable Simulator' : 'Use Simulator'}
              </button>
            </div>

            {telemetry.permissionError && (
              <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                {telemetry.permissionError}
              </p>
            )}
          </div>

          {/* 3-Axis Readout Table */}
          <div className="border-t border-slate-200/70 dark:border-white/[0.07] pt-5 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Accel X</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.ax.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Accel Y</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.ay.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Accel Z</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.az.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Pitch (β)</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.beta.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Roll (γ)</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.gamma.toFixed(1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Stillness</div>
                <div className="mt-0.5 font-mono-tabular text-base font-medium text-slate-900 dark:text-slate-100">
                  {telemetry.steadiness}%
                </div>
              </div>
            </div>

            {/* Diaphragm Expansion Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Filtered Chest Expansion</span>
                <span className="font-mono-tabular text-slate-900 dark:text-slate-100">
                  {Math.round(telemetry.chestExpansion * 100)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full bg-[#1E7A72] dark:bg-[#38A39A] transition-transform duration-75 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.02, telemetry.chestExpansion)})` }}
                />
              </div>
            </div>
          </div>

          {/* Calibration & Acoustic Exhale Sensing */}
          <div className="border-t border-slate-200/70 dark:border-white/[0.07] pt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onCalibrateZero}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-white/12 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Calibrate Zero-Point
            </button>

            <button
              type="button"
              onClick={onToggleMic}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                micActive
                  ? 'border-[#1E7A72] dark:border-[#38A39A] text-[#175F59] dark:text-[#6AD1C7] bg-[#1E7A72]/10 dark:bg-[#38A39A]/15'
                  : 'border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              {micExhaleSense
                ? `Mic Exhale (${Math.round(exhaleEnergy * 100)}%)`
                : 'Enable Mic Exhale'}
            </button>
          </div>
        </div>
      </div>

      {/* Ergonomic Placement Guide (3 Duo Postures) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            title: '01. 90° Duo Tabletop',
            summary: 'Fold at a right angle on a desk or yoga mat.',
            detail:
              'The upper screen stands vertically as a pure visual meditation horizon free of buttons, while the lower pane lies flat as an accessible tactile console.',
          },
          {
            title: '02. 0° Chest-Rest Biofeedback',
            summary: 'Rest flat on the sternum or upper abdomen.',
            detail:
              'Band-pass filtered Z-axis acceleration and pitch micro-tilt measure real diaphragmatic rise, calculating live breaths per minute and rhythm sync with eyes closed.',
          },
          {
            title: '03. 180° Dual-Pane Book',
            summary: 'Unfold completely across wide displays.',
            detail:
              'Automatically adapts to CSS Viewport Segments on dual-screen hardware and widescreen desktop monitors, placing the breathing horizon beside live telemetry.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-6"
          >
            <div className="flex items-center gap-2 text-xs text-[#1E7A72] dark:text-[#5BC4BA] font-medium">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.summary}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-medium text-slate-900 dark:text-slate-100">
              {item.title}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
