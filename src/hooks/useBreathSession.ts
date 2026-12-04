import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BreathPhaseStep,
  BreathProtocol,
  DuoPostureMode,
  RecordedSession,
} from '../types/breath';

const STORAGE_KEY = 'vela_duo_sessions_v1';

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function loadSessions(): RecordedSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useBreathSession(
  protocol: BreathProtocol,
  durationMinutes: number,
  postureMode: DuoPostureMode,
  sensorChestExpansion: number,
  sensorMeasuredBpm: number | null,
  sensorSource: 'hardware' | 'simulated' | 'timer'
) {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0); // 0..1
  const [phaseRemainingSec, setPhaseRemainingSec] = useState(protocol.phases[0]?.durationSec ?? 4);
  const [breathLevel, setBreathLevel] = useState(0.18); // 0..1 lung expansion
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [liveCoherence, setLiveCoherence] = useState<number | null>(null);
  const [completedBanner, setCompletedBanner] = useState<RecordedSession | null>(null);
  const [sessions, setSessions] = useState<RecordedSession[]>(loadSessions);

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const rafRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const phaseElapsedRef = useRef<number>(0);
  const totalElapsedRef = useRef<number>(0);
  const phaseIndexRef = useRef<number>(0);
  const cyclesRef = useRef<number>(0);
  const coherenceSamplesRef = useRef<number[]>([]);
  const bpmSamplesRef = useRef<number[]>([]);

  const chestRef = useRef(sensorChestExpansion);
  chestRef.current = sensorChestExpansion;

  const bpmRef = useRef(sensorMeasuredBpm);
  bpmRef.current = sensorMeasuredBpm;

  const totalTargetSec = durationMinutes * 60;

  const saveSessionRecord = useCallback((record: RecordedSession) => {
    setSessions((prev) => {
      const next = [record, ...prev].slice(0, 60);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateSessionNote = useCallback((id: string, note: string) => {
    setSessions((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, note } : s));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const releaseWakeLock = useCallback(() => {
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
  }, []);

  const requestWakeLock = useCallback(() => {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => {
          // Wake lock not permitted in iframe/battery saver — fail gracefully
        });
    }
  }, []);

  const finalizeSession = useCallback(
    (actualDurationSec: number, actualCycles: number) => {
      releaseWakeLock();
      setIsActive(false);
      setIsPaused(false);
      if (actualDurationSec >= 15) {
        const samples = coherenceSamplesRef.current;
        const avgCoherence =
          samples.length > 0
            ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length)
            : null;
        const bpms = bpmSamplesRef.current;
        const avgBpm =
          bpms.length > 0
            ? Number((bpms.reduce((a, b) => a + b, 0) / bpms.length).toFixed(1))
            : null;

        const record: RecordedSession = {
          id: `sess_${Date.now()}`,
          completedAt: new Date().toISOString(),
          protocolId: protocol.id,
          protocolName: protocol.name,
          durationSec: Math.round(actualDurationSec),
          cyclesCompleted: actualCycles,
          avgCoherence,
          avgBpm,
          postureMode,
          sensorSource,
        };
        saveSessionRecord(record);
        setCompletedBanner(record);
      }
    },
    [postureMode, protocol.id, protocol.name, releaseWakeLock, saveSessionRecord, sensorSource]
  );

  const startSession = useCallback(() => {
    setCompletedBanner(null);
    phaseElapsedRef.current = 0;
    totalElapsedRef.current = 0;
    phaseIndexRef.current = 0;
    cyclesRef.current = 0;
    coherenceSamplesRef.current = [];
    bpmSamplesRef.current = [];
    setElapsedSec(0);
    setPhaseIndex(0);
    setPhaseProgress(0);
    setPhaseRemainingSec(protocol.phases[0]?.durationSec ?? 4);
    setCyclesCompleted(0);
    setLiveCoherence(null);
    setIsPaused(false);
    setIsActive(true);
    lastFrameRef.current = performance.now();
    requestWakeLock();
  }, [protocol.phases, requestWakeLock]);

  const stopSession = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    finalizeSession(totalElapsedRef.current, cyclesRef.current);
  }, [finalizeSession]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      if (prev) {
        lastFrameRef.current = performance.now();
      }
      return !prev;
    });
  }, []);

  // Reset phase preview when protocol changes while idle
  useEffect(() => {
    if (!isActive) {
      setPhaseIndex(0);
      setPhaseRemainingSec(protocol.phases[0]?.durationSec ?? 4);
      setPhaseProgress(0);
      setBreathLevel(0.22);
    }
  }, [isActive, protocol]);

  // Main 60fps animation & breath timing loop
  useEffect(() => {
    if (!isActive || isPaused) return;

    lastFrameRef.current = performance.now();
    let coherenceAccumTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      totalElapsedRef.current += dt;
      phaseElapsedRef.current += dt;
      coherenceAccumTimer += dt;

      if (totalElapsedRef.current >= totalTargetSec) {
        finalizeSession(totalTargetSec, cyclesRef.current);
        return;
      }

      const phases = protocol.phases;
      let idx = phaseIndexRef.current;
      let currentPhase: BreathPhaseStep = phases[idx] ?? phases[0];

      while (phaseElapsedRef.current >= currentPhase.durationSec) {
        phaseElapsedRef.current -= currentPhase.durationSec;
        idx += 1;
        if (idx >= phases.length) {
          idx = 0;
          cyclesRef.current += 1;
          setCyclesCompleted(cyclesRef.current);
        }
        phaseIndexRef.current = idx;
        currentPhase = phases[idx];
      }

      const progress = Math.max(0, Math.min(1, phaseElapsedRef.current / currentPhase.durationSec));
      const eased = easeInOutSine(progress);

      let level = 0.2;
      switch (currentPhase.kind) {
        case 'inhale': {
          // If followed by inhale-topup (Physiological Sigh), fill to 0.78 first
          const nextKind = phases[idx + 1]?.kind;
          const peak = nextKind === 'inhale-topup' ? 0.78 : 1.0;
          level = 0.08 + eased * (peak - 0.08);
          break;
        }
        case 'inhale-topup':
          level = 0.78 + eased * 0.22;
          break;
        case 'hold-in':
          level = 1.0;
          break;
        case 'exhale':
          level = 1.0 - eased * 0.92;
          break;
        case 'hold-out':
          level = 0.08;
          break;
      }

      // Compute sensor-to-guide coherence every 0.5s
      if (coherenceAccumTimer >= 0.5 && sensorSource !== 'timer') {
        coherenceAccumTimer = 0;
        const diff = Math.abs(level - chestRef.current);
        const instantSync = Math.max(25, Math.min(100, Math.round((1 - diff * 1.35) * 100)));
        coherenceSamplesRef.current.push(instantSync);
        if (bpmRef.current !== null) {
          bpmSamplesRef.current.push(bpmRef.current);
        }
        const recent = coherenceSamplesRef.current.slice(-10);
        const smoothCoherence = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
        setLiveCoherence(smoothCoherence);
      }

      setElapsedSec(totalElapsedRef.current);
      setPhaseIndex(idx);
      setPhaseProgress(progress);
      setPhaseRemainingSec(Math.max(0, currentPhase.durationSec - phaseElapsedRef.current));
      setBreathLevel(level);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [finalizeSession, isActive, isPaused, protocol.phases, sensorSource, totalTargetSec]);

  useEffect(() => {
    return () => releaseWakeLock();
  }, [releaseWakeLock]);

  const currentPhase: BreathPhaseStep = protocol.phases[phaseIndex] ?? protocol.phases[0];

  return {
    isActive,
    isPaused,
    elapsedSec,
    totalTargetSec,
    currentPhase,
    phaseIndex,
    phaseProgress,
    phaseRemainingSec,
    breathLevel,
    cyclesCompleted,
    liveCoherence,
    completedBanner,
    dismissCompletedBanner: () => setCompletedBanner(null),
    sessions,
    startSession,
    stopSession,
    togglePause,
    deleteSession,
    updateSessionNote,
  };
}
