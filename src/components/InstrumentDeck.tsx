import React from 'react';
import {
  Activity,
  Compass,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BreathProtocol,
  DuoPostureMode,
  MotionTelemetry,
  SoundscapeProfile,
  SoundscapeSettings,
} from '../types/breath';
import { formatCadenceRatio, getTargetBpm } from '../data/protocols';

interface InstrumentDeckProps {
  protocol: BreathProtocol;
  allProtocols: BreathProtocol[];
  onSelectProtocol: (protocol: BreathProtocol) => void;
  durationMinutes: number;
  onChangeDuration: (minutes: number) => void;
  isActive: boolean;
  isPaused: boolean;
  onStart: () => void;
  onTogglePause: () => void;
  onStop: () => void;
  telemetry: MotionTelemetry;
  liveCoherence: number | null;
  postureMode: DuoPostureMode;
  onRequestHardware: () => void;
  onCalibrateZero: () => void;
  soundSettings: SoundscapeSettings;
  onUpdateSound: (patch: Partial<SoundscapeSettings>) => void;
  micActive: boolean;
  micError: string | null;
}

const DURATIONS = [3, 5, 10, 15];
const SOUND_PROFILES: { id: SoundscapeProfile; label: string }[] = [
  { id: 'harmonic', label: 'Harmonic' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'chimes', label: 'Chimes' },
  { id: 'silent', label: 'Silent' },
];

export const InstrumentDeck: React.FC<InstrumentDeckProps> = ({
  protocol,
  allProtocols,
  onSelectProtocol,
  durationMinutes,
  onChangeDuration,
  isActive,
  isPaused,
  onStart,
  onTogglePause,
  onStop,
  telemetry,
  liveCoherence,
  postureMode,
  onRequestHardware,
  onCalibrateZero,
  soundSettings,
  onUpdateSound,
  micActive,
  micError,
}) => {
  // Build SVG waveform points from rolling chest-expansion telemetry
  const svgW = 360;
  const svgH = 68;
  const pts = telemetry.waveform
    .map((val, idx) => {
      const x = (idx / Math.max(1, telemetry.waveform.length - 1)) * svgW;
      const y = svgH / 2 - val * (svgH * 0.38);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const targetBpm = getTargetBpm(protocol);
  const sensorLabel = telemetry.hardwareActive
    ? 'Live Hardware Accelerometer'
    : telemetry.simulationMode
      ? 'Simulated Motion Input'
      : 'Timer Only';

  return (
    <section
      aria-label="Lower Instrument Deck"
      className="rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-5 sm:p-6 flex flex-col justify-between gap-6"
    >
      {/* Top Row: Primary Session Controls + Cadence Quick Select */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {postureMode === 'duo-90'
                ? 'Lower Tactile Deck'
                : postureMode === 'chest-rest'
                  ? 'Chest Sensor Console'
                  : 'Instrument Controls'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatCadenceRatio(protocol)}s</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Target {targetBpm} BPM</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label htmlFor="deck-protocol-select" className="sr-only">
              Breathwork protocol
            </label>
            <select
              id="deck-protocol-select"
              value={protocol.id}
              onChange={(e) => {
                const found = allProtocols.find((p) => p.id === e.target.value);
                if (found) onSelectProtocol(found);
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#192028] px-3.5 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38A39A]"
            >
              {allProtocols.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Session duration"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]"
            >
              {DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isActive}
                  onClick={() => onChangeDuration(mins)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    durationMinutes === mins
                      ? 'bg-white dark:bg-[#222B35] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Transport Action Buttons (44px+ touch ergonomics) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isActive ? (
            <button
              type="button"
              onClick={onStart}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211] text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Start Session
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#1A222A] hover:bg-slate-100 dark:hover:bg-[#222C36] text-slate-900 dark:text-slate-100 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Pause
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onStop}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-950 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Finish
              </button>
            </>
          )}
        </div>
      </div>

      {/* Middle Row: Live Accelerometer Waveform & Diaphragm Biofeedback */}
      <div className="border-t border-slate-200/70 dark:border-white/[0.07] pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Waveform Oscillograph */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#1E7A72] dark:text-[#38A39A]" aria-hidden="true" />
              Diaphragm Motion Wave
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {sensorLabel}
            </span>
          </div>

          <div className="relative h-[74px] w-full rounded-xl bg-slate-50 dark:bg-[#0D1115] border border-slate-200/70 dark:border-white/[0.06] overflow-hidden px-2 py-1">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              preserveAspectRatio="none"
              className="w-full h-full"
              role="img"
              aria-label="Live chest-rise accelerometer waveform"
            >
              <line
                x1="0"
                y1={svgH / 2}
                x2={svgW}
                y2={svgH / 2}
                stroke="currentColor"
                className="text-slate-300 dark:text-white/10"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <polyline
                fill="none"
                stroke="currentColor"
                className="text-[#1E7A72] dark:text-[#4BB8AE]"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={pts}
              />
            </svg>
          </div>
        </div>

        {/* Live Biofeedback Metrics + Hardware Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Live Rate</div>
              <div className="mt-0.5 font-mono-tabular text-lg font-medium text-slate-900 dark:text-slate-100">
                {telemetry.measuredBpm !== null ? `${telemetry.measuredBpm}` : '—'}
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">bpm</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Sync</div>
              <div className="mt-0.5 font-mono-tabular text-lg font-medium text-slate-900 dark:text-slate-100">
                {liveCoherence !== null ? `${liveCoherence}%` : '—'}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Stillness</div>
              <div className="mt-0.5 font-mono-tabular text-lg font-medium text-slate-900 dark:text-slate-100">
                {telemetry.steadiness}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!telemetry.hardwareActive && (
              <button
                type="button"
                onClick={onRequestHardware}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#192028] hover:bg-slate-100 dark:hover:bg-[#222C36] text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#1E7A72] dark:text-[#38A39A]" aria-hidden="true" />
                Enable iPhone Sensors
              </button>
            )}

            <button
              type="button"
              onClick={onCalibrateZero}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/12 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Zero Chest Tilt
            </button>
          </div>

          {telemetry.permissionError && (
            <p className="text-xs text-amber-700 dark:text-amber-400 leading-snug">
              {telemetry.permissionError}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Row: Acoustic Pacing & Microphone Exhale Sensing */}
      <div className="border-t border-slate-200/70 dark:border-white/[0.07] pt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Soundscape profile"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]"
          >
            {SOUND_PROFILES.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onUpdateSound({ profile: sp.id })}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  soundSettings.profile === sp.id
                    ? 'bg-white dark:bg-[#222B35] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {soundSettings.profile === 'silent' || soundSettings.volume <= 0.01 ? (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            )}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={soundSettings.volume}
              onChange={(e) => onUpdateSound({ volume: Number(e.target.value) })}
              aria-label="Soundscape volume"
              className="w-20 sm:w-24 accent-[#1E7A72] dark:accent-[#38A39A] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateSound({ phaseChimes: !soundSettings.phaseChimes })}
            aria-pressed={soundSettings.phaseChimes}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              soundSettings.phaseChimes
                ? 'border-[#1E7A72]/40 dark:border-[#38A39A]/40 bg-[#1E7A72]/10 dark:bg-[#38A39A]/15 text-[#175F59] dark:text-[#6AD1C7]'
                : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Phase Chimes {soundSettings.phaseChimes ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSound({ binauralBeat: !soundSettings.binauralBeat })}
            aria-pressed={soundSettings.binauralBeat}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              soundSettings.binauralBeat
                ? 'border-[#1E7A72]/40 dark:border-[#38A39A]/40 bg-[#1E7A72]/10 dark:bg-[#38A39A]/15 text-[#175F59] dark:text-[#6AD1C7]'
                : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            6 Hz Theta {soundSettings.binauralBeat ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSound({ micExhaleSense: !soundSettings.micExhaleSense })}
            aria-pressed={soundSettings.micExhaleSense}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              micActive
                ? 'border-[#1E7A72]/40 dark:border-[#38A39A]/40 bg-[#1E7A72]/10 dark:bg-[#38A39A]/15 text-[#175F59] dark:text-[#6AD1C7]'
                : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {micActive ? (
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Mic Exhale {micActive ? 'Listening' : 'Off'}
          </button>
        </div>
      </div>

      {micError && (
        <p className="text-xs text-amber-700 dark:text-amber-400 -mt-3">
          Microphone notice: {micError}
        </p>
      )}
    </section>
  );
};
