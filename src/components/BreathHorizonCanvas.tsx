import React, { useEffect, useRef } from 'react';
import { BreathPhaseStep, DuoPostureMode } from '../types/breath';

interface BreathHorizonCanvasProps {
  breathLevel: number; // 0..1 target lung volume
  chestExpansion: number; // 0..1 live accelerometer chest rise
  showSensorEcho: boolean;
  exhaleEnergy: number; // 0..1 microphone exhale level
  tiltGamma: number; // left-right tilt degrees
  currentPhase: BreathPhaseStep;
  phaseRemainingSec: number;
  phaseProgress: number;
  isActive: boolean;
  isPaused: boolean;
  cyclesCompleted: number;
  elapsedSec: number;
  totalTargetSec: number;
  protocolName: string;
  postureMode: DuoPostureMode;
  isDark: boolean;
  onPrimaryAction: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const BreathHorizonCanvas: React.FC<BreathHorizonCanvasProps> = ({
  breathLevel,
  chestExpansion,
  showSensorEcho,
  exhaleEnergy,
  tiltGamma,
  currentPhase,
  phaseRemainingSec,
  phaseProgress,
  isActive,
  isPaused,
  cyclesCompleted,
  elapsedSec,
  totalTargetSec,
  protocolName,
  postureMode,
  isDark,
  onPrimaryAction,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Store animated props in a ref so the canvas loop runs continuously at 60fps without re-mounting
  const stateRef = useRef({
    breathLevel,
    chestExpansion,
    showSensorEcho,
    exhaleEnergy,
    tiltGamma,
    phaseKind: currentPhase.kind,
    phaseProgress,
    isActive,
    isPaused,
    isDark,
  });

  stateRef.current = {
    breathLevel,
    chestExpansion,
    showSensorEcho,
    exhaleEnergy,
    tiltGamma,
    phaseKind: currentPhase.kind,
    phaseProgress,
    isActive,
    isPaused,
    isDark,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let smoothLevel = stateRef.current.breathLevel;
    let smoothChest = stateRef.current.chestExpansion;
    let smoothGamma = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const render = (timeMs: number) => {
      const s = stateRef.current;
      const t = timeMs / 1000;

      // Idle calm breathing preview when not active
      const targetLevel = s.isActive ? s.breathLevel : 0.34 + 0.16 * Math.sin(t * 0.7);
      smoothLevel += (targetLevel - smoothLevel) * 0.12;
      smoothChest += (s.chestExpansion - smoothChest) * 0.12;
      smoothGamma += (Math.max(-22, Math.min(22, s.tiltGamma)) - smoothGamma) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.48;
      const minDim = Math.min(width, height);
      const baseRadius = minDim * 0.175;
      const maxExpand = minDim * 0.195;
      const currentRadius = baseRadius + smoothLevel * maxExpand;

      // Phase color interpolation (muted mineral palette)
      let accentRgb = s.isDark ? [56, 163, 154] : [30, 122, 114]; // Mineral Eucalyptus (Inhale)
      if (s.phaseKind === 'hold-in' || s.phaseKind === 'hold-out') {
        accentRgb = s.isDark ? [200, 155, 110] : [166, 118, 68]; // Warm Sand (Hold)
      } else if (s.phaseKind === 'exhale') {
        accentRgb = s.isDark ? [118, 162, 184] : [62, 112, 138]; // Cool Mist Slate (Exhale)
      }
      const [r, g, b] = accentRgb;

      // 1. Atmospheric ambient halo
      const haloGrad = ctx.createRadialGradient(cx, cy, currentRadius * 0.15, cx, cy, currentRadius * 1.95);
      haloGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${s.isDark ? 0.22 : 0.16})`);
      haloGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${s.isDark ? 0.06 : 0.04})`);
      haloGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, currentRadius * 1.95, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subtle gyroscope-responsive horizon line (tilts gently with device gamma)
      ctx.save();
      ctx.translate(cx, height * 0.84);
      ctx.rotate((smoothGamma * Math.PI) / 180 * 0.35);
      const waveAmp = 4 + smoothLevel * 7 + s.exhaleEnergy * 16;
      for (let layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        const span = width * 0.44;
        for (let x = -span; x <= span; x += 6) {
          const norm = x / span;
          const envelope = Math.cos(norm * Math.PI * 0.5);
          const y =
            Math.sin(x * 0.018 + t * (1.2 + layer * 0.45) + layer * 1.4) *
            waveAmp *
            envelope *
            envelope;
          if (x === -span) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${layer === 0 ? 0.28 : 0.13})`;
        ctx.lineWidth = layer === 0 ? 1.3 : 1;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Sculptural organic breathing petals (5 subtly phased concentric contours)
      const contourCount = 5;
      for (let i = contourCount - 1; i >= 0; i--) {
        const layerRatio = i / (contourCount - 1);
        const layerRadius = currentRadius * (0.72 + layerRatio * 0.44);
        const wobbleAmp = (2.2 + smoothLevel * 4.5 + s.exhaleEnergy * 8) * (0.55 + layerRatio * 0.5);

        ctx.beginPath();
        const points = 96;
        for (let p = 0; p <= points; p++) {
          const angle = (p / points) * Math.PI * 2;
          const organic =
            Math.sin(angle * 3 + t * 0.55 + i * 0.9) * wobbleAmp +
            Math.cos(angle * 5 - t * 0.38 + i * 1.3) * (wobbleAmp * 0.45);
          const rad = layerRadius + organic;
          const px = cx + Math.cos(angle) * rad;
          const py = cy + Math.sin(angle) * rad;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        const fillAlpha = s.isDark
          ? 0.045 + (1 - layerRatio) * 0.075
          : 0.035 + (1 - layerRatio) * 0.065;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${fillAlpha})`;
        ctx.fill();

        const strokeAlpha = s.isDark
          ? 0.12 + (1 - layerRatio) * 0.34
          : 0.16 + (1 - layerRatio) * 0.36;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${strokeAlpha})`;
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.stroke();
      }

      // 4. Precision outer phase progress arc
      const trackRadius = baseRadius + maxExpand + 18;
      ctx.beginPath();
      ctx.arc(cx, cy, trackRadius, 0, Math.PI * 2);
      ctx.strokeStyle = s.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(20,24,29,0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (s.isActive) {
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * s.phaseProgress;
        ctx.beginPath();
        ctx.arc(cx, cy, trackRadius, startAngle, endAngle);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.85)`;
        ctx.lineWidth = 2.25;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 5. Real-time Accelerometer Chest-Rise Echo Ring
      if (s.showSensorEcho) {
        const chestRadius = baseRadius + smoothChest * maxExpand;
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, chestRadius, 0, Math.PI * 2);
        ctx.strokeStyle = s.isDark ? 'rgba(238, 242, 240, 0.48)' : 'rgba(20, 24, 29, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const remainingTotal = Math.max(0, totalTargetSec - elapsedSec);
  const isCompactHeight = postureMode === 'duo-90';

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#11161B] transition-colors ${
        isCompactHeight
          ? 'min-h-[340px] h-[44vh] sm:h-[46vh] lg:h-[48vh]'
          : 'min-h-[420px] h-full'
      }`}
    >
      {/* Procedural 60fps Breath Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        aria-hidden="true"
      />

      {/* Top quiet unboxed context strip (Zero pills) */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-5 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
            {protocolName}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">
            {postureMode === 'duo-90'
              ? 'Upper Horizon'
              : postureMode === 'chest-rest'
                ? 'Chest-Rest Guidance'
                : 'Visual Horizon'}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono-tabular whitespace-nowrap shrink-0">
          <span>{cyclesCompleted} cycles</span>
          <span aria-hidden="true">·</span>
          <span>{formatClock(isActive ? remainingTotal : totalTargetSec)}</span>
        </div>
      </div>

      {/* Central Phase Typography Anchor */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
        <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-medium tracking-tight text-slate-900 dark:text-[#F2F5F3]">
          {isActive ? (isPaused ? 'Paused' : currentPhase.label) : 'Ready to Breathe'}
        </h2>

        {isActive ? (
          <>
            <p className="mt-2 font-mono-tabular text-xl sm:text-2xl font-medium text-[#1E7A72] dark:text-[#5BC4BA]">
              {phaseRemainingSec.toFixed(1)}s
            </p>
            <p className="mt-2 max-w-xs text-sm text-slate-600 dark:text-slate-300/90 leading-relaxed">
              {currentPhase.cue}
            </p>
          </>
        ) : (
          <div className="mt-3 flex flex-col items-center gap-4 pointer-events-auto">
            <p className="max-w-sm text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {postureMode === 'duo-90'
                ? 'Fold your iPhone Duo to 90° on a flat surface. Rest your eyes on this upper horizon while controlling cadence below.'
                : postureMode === 'chest-rest'
                  ? 'Place your device gently on your sternum or upper abdomen to measure diaphragmatic rise with the accelerometer.'
                  : 'Follow the luminous expansion ring at a quiet, unhurried pace.'}
            </p>
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211] text-sm font-semibold tracking-tight transition-colors cursor-pointer whitespace-nowrap"
            >
              Begin Session
            </button>
          </div>
        )}
      </div>

      {/* Bottom subtle sensor echo legend (unboxed inline typography) */}
      <div className="pointer-events-none absolute bottom-4 inset-x-6 z-10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {showSensorEcho
            ? 'Dashed ring: live chest expansion'
            : 'Timer-guided expansion'}
        </span>
        {exhaleEnergy > 0.12 && (
          <span className="font-mono-tabular text-[#1E7A72] dark:text-[#5BC4BA]">
            Exhale ripple detected
          </span>
        )}
      </div>
    </div>
  );
};
