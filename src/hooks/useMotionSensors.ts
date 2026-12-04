import { useCallback, useEffect, useRef, useState } from 'react';
import { DuoPostureMode, MotionTelemetry } from '../types/breath';

interface DeviceMotionEventiOS extends DeviceMotionEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface ViewportWithSegments {
  segments?: DOMRect[];
}

const WAVEFORM_LENGTH = 110;

function classifyPosture(angle: number): DuoPostureMode {
  if (angle <= 32) return 'chest-rest';
  if (angle >= 145) return 'book-180';
  return 'duo-90';
}

export function useMotionSensors(
  targetBreathLevel: number,
  isSessionActive: boolean,
  manualPostureAngle: number | null
) {
  const [hardwareActive, setHardwareActive] = useState(false);
  const [simulationMode, setSimulationMode] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [dualScreenHardwareDetected, setDualScreenHardwareDetected] = useState(false);

  const hardwareSupported =
    typeof window !== 'undefined' &&
    ('DeviceMotionEvent' in window || 'DeviceOrientationEvent' in window);

  const requiresPermission =
    typeof window !== 'undefined' &&
    (typeof (window.DeviceMotionEvent as unknown as DeviceMotionEventiOS)?.requestPermission === 'function' ||
      typeof (window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS)?.requestPermission === 'function');

  // Internal DSP filter refs
  const baselineBetaRef = useRef<number>(0);
  const baselineZRef = useRef<number>(9.81);
  const smoothedChestRef = useRef<number>(0.35);
  const slowBaselineChestRef = useRef<number>(0);
  const jitterEmaRef = useRef<number>(0);
  const peakTimestampsRef = useRef<number[]>([]);
  const lastSampleValRef = useRef<number>(0);
  const risingRef = useRef<boolean>(true);
  const rawSensorRef = useRef({
    ax: 0,
    ay: 0,
    az: 9.81,
    beta: 88,
    gamma: 0,
    hasReceivedEvent: false,
  });

  const targetLevelRef = useRef(targetBreathLevel);
  targetLevelRef.current = targetBreathLevel;

  const isSessionActiveRef = useRef(isSessionActive);
  isSessionActiveRef.current = isSessionActive;

  const manualAngleRef = useRef(manualPostureAngle);
  manualAngleRef.current = manualPostureAngle;

  const [telemetry, setTelemetry] = useState<MotionTelemetry>({
    hardwareActive: false,
    hardwareSupported,
    requiresPermission,
    permissionError: null,
    simulationMode: true,
    ax: 0,
    ay: 0,
    az: 9.81,
    beta: 90,
    gamma: 0,
    postureAngle: 90,
    detectedPosture: 'duo-90',
    chestExpansion: 0.3,
    measuredBpm: null,
    steadiness: 96,
    waveform: new Array(WAVEFORM_LENGTH).fill(0),
    dualScreenHardwareDetected: false,
  });

  // Detect real dual-screen / foldable hardware via CSS media queries & Viewport Segments API
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkSegments = () => {
      const vp = (window as unknown as { viewport?: ViewportWithSegments }).viewport;
      const hasJsSegments = Boolean(vp?.segments && vp.segments.length > 1);
      const hasVertCss = window.matchMedia?.('(vertical-viewport-segments: 2)').matches ?? false;
      const hasHorizCss = window.matchMedia?.('(horizontal-viewport-segments: 2)').matches ?? false;
      setDualScreenHardwareDetected(hasJsSegments || hasVertCss || hasHorizCss);
    };
    checkSegments();
    window.addEventListener('resize', checkSegments);
    return () => window.removeEventListener('resize', checkSegments);
  }, []);

  const calibrateZero = useCallback(() => {
    baselineBetaRef.current = rawSensorRef.current.beta;
    baselineZRef.current = rawSensorRef.current.az;
    slowBaselineChestRef.current = 0;
    peakTimestampsRef.current = [];
  }, []);

  const requestHardwareAccess = useCallback(async () => {
    setPermissionError(null);
    if (!hardwareSupported) {
      setPermissionError('Motion sensors are not exposed by this browser. Simulated sensor mode remains available.');
      return false;
    }

    try {
      const DME = window.DeviceMotionEvent as unknown as DeviceMotionEventiOS;
      const DOE = window.DeviceOrientationEvent as unknown as DeviceOrientationEventiOS;

      if (typeof DME?.requestPermission === 'function') {
        const res = await DME.requestPermission();
        if (res !== 'granted') {
          setPermissionError('Motion permission was declined in iOS Settings. Re-enable Motion & Orientation Access for Safari.');
          return false;
        }
      }
      if (typeof DOE?.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') {
          setPermissionError('Orientation permission was declined.');
          return false;
        }
      }

      setHardwareActive(true);
      setSimulationMode(false);
      // Reset calibration shortly after first packets arrive
      window.setTimeout(() => {
        calibrateZero();
      }, 350);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to access motion sensors on this device.';
      setPermissionError(message);
      return false;
    }
  }, [calibrateZero, hardwareSupported]);

  const toggleSimulationMode = useCallback((enable: boolean) => {
    setSimulationMode(enable);
    if (enable) {
      setHardwareActive(false);
      setPermissionError(null);
    }
  }, []);

  // Attach real DeviceMotion & DeviceOrientation listeners when active
  useEffect(() => {
    if (!hardwareActive) return;

    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity ?? e.acceleration;
      if (!acc) return;
      const ax = acc.x ?? 0;
      const ay = acc.y ?? 0;
      const az = acc.z ?? 9.81;

      const prevZ = rawSensorRef.current.az;
      const delta = Math.abs(az - prevZ) + Math.abs(ax - rawSensorRef.current.ax);
      jitterEmaRef.current = jitterEmaRef.current * 0.92 + delta * 0.08;

      rawSensorRef.current.ax = ax;
      rawSensorRef.current.ay = ay;
      rawSensorRef.current.az = az;
      rawSensorRef.current.hasReceivedEvent = true;
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta !== null) rawSensorRef.current.beta = e.beta;
      if (e.gamma !== null) rawSensorRef.current.gamma = e.gamma;
      rawSensorRef.current.hasReceivedEvent = true;
    };

    window.addEventListener('devicemotion', handleMotion, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [hardwareActive]);

  // 20 Hz DSP & telemetry update loop
  useEffect(() => {
    const startTime = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const elapsedSec = (now - startTime) / 1000;

      let ax = 0;
      let ay = 0;
      let az = 9.81;
      let beta = manualAngleRef.current ?? 90;
      let gamma = 0;
      let chestNorm = 0.5;
      let steadiness = 96;

      if (hardwareActive && rawSensorRef.current.hasReceivedEvent) {
        ax = rawSensorRef.current.ax;
        ay = rawSensorRef.current.ay;
        az = rawSensorRef.current.az;
        beta = rawSensorRef.current.beta;
        gamma = rawSensorRef.current.gamma;

        // Diaphragmatic breathing creates 1.5°–6° micro-tilt in beta plus ~0.08–0.35 m/s² Z micro-lift
        const betaDelta = beta - baselineBetaRef.current;
        const zDelta = az - baselineZRef.current;
        const combinedSignal = betaDelta * 0.14 + zDelta * 1.4;

        // Slow high-pass drift removal
        slowBaselineChestRef.current = slowBaselineChestRef.current * 0.992 + combinedSignal * 0.008;
        const acSignal = combinedSignal - slowBaselineChestRef.current;

        // Low-pass smoothing into 0..1 lung expansion range
        const mapped = Math.max(0, Math.min(1, 0.5 + acSignal * 0.55));
        smoothedChestRef.current = smoothedChestRef.current * 0.82 + mapped * 0.18;
        chestNorm = smoothedChestRef.current;

        steadiness = Math.max(20, Math.min(100, Math.round(100 - jitterEmaRef.current * 24)));
      } else if (simulationMode) {
        // Realistic organic diaphragm response following the breath pacer with slight human phase lag & micro-drift
        const baseTarget = isSessionActiveRef.current
          ? targetLevelRef.current
          : 0.5 + 0.42 * Math.sin(elapsedSec * 0.57); // calm ~5.5 BPM idle wave

        const humanMicroDrift = Math.sin(elapsedSec * 1.9) * 0.025 + Math.cos(elapsedSec * 0.37) * 0.03;
        const desired = Math.max(0.04, Math.min(0.98, baseTarget + humanMicroDrift));
        smoothedChestRef.current = smoothedChestRef.current * 0.86 + desired * 0.14;
        chestNorm = smoothedChestRef.current;

        const targetAngle = manualAngleRef.current ?? 90;
        const chestMicroTilt = (chestNorm - 0.5) * 3.8;
        beta = targetAngle + chestMicroTilt;
        gamma = Math.sin(elapsedSec * 0.4) * 1.1;

        const rad = (beta * Math.PI) / 180;
        ax = Number((Math.sin((gamma * Math.PI) / 180) * 9.81).toFixed(3));
        ay = Number((Math.sin(rad) * 9.81).toFixed(3));
        az = Number((Math.cos(rad) * 9.81 + (chestNorm - 0.5) * 0.18).toFixed(3));
        steadiness = Math.round(95 + Math.sin(elapsedSec * 0.6) * 3);
      }

      // Peak detection for live BPM estimation
      const prevVal = lastSampleValRef.current;
      if (risingRef.current && chestNorm < prevVal - 0.008 && prevVal > 0.62) {
        risingRef.current = false;
        const peaks = peakTimestampsRef.current;
        if (peaks.length === 0 || now - peaks[peaks.length - 1] > 2800) {
          peaks.push(now);
          if (peaks.length > 6) peaks.shift();
        }
      } else if (!risingRef.current && chestNorm > prevVal + 0.008 && prevVal < 0.4) {
        risingRef.current = true;
      }
      lastSampleValRef.current = chestNorm;

      let measuredBpm: number | null = null;
      const peaks = peakTimestampsRef.current;
      if (peaks.length >= 2) {
        const spanMs = peaks[peaks.length - 1] - peaks[0];
        const intervals = peaks.length - 1;
        if (spanMs > 0) {
          const avgCycleSec = spanMs / intervals / 1000;
          const bpm = 60 / avgCycleSec;
          if (bpm >= 2.5 && bpm <= 28) {
            measuredBpm = Number(bpm.toFixed(1));
          }
        }
      }

      const clampedAngle =
        manualAngleRef.current !== null && !hardwareActive
          ? manualAngleRef.current
          : Math.max(0, Math.min(180, Math.abs(beta)));

      setTelemetry((prev) => {
        const nextWave = prev.waveform.length >= WAVEFORM_LENGTH
          ? [...prev.waveform.slice(1), (chestNorm - 0.5) * 2]
          : [...prev.waveform, (chestNorm - 0.5) * 2];

        return {
          hardwareActive,
          hardwareSupported,
          requiresPermission,
          permissionError,
          simulationMode,
          ax,
          ay,
          az,
          beta: Number(beta.toFixed(1)),
          gamma: Number(gamma.toFixed(1)),
          postureAngle: Number(clampedAngle.toFixed(0)),
          detectedPosture: classifyPosture(clampedAngle),
          chestExpansion: chestNorm,
          measuredBpm,
          steadiness,
          waveform: nextWave,
          dualScreenHardwareDetected,
        };
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [
    dualScreenHardwareDetected,
    hardwareActive,
    hardwareSupported,
    permissionError,
    requiresPermission,
    simulationMode,
  ]);

  return {
    telemetry,
    requestHardwareAccess,
    toggleSimulationMode,
    calibrateZero,
  };
}
