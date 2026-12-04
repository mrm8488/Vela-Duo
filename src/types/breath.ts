export type BreathPhaseKind = 'inhale' | 'inhale-topup' | 'hold-in' | 'exhale' | 'hold-out';

export interface BreathPhaseStep {
  kind: BreathPhaseKind;
  label: string;
  cue: string;
  durationSec: number;
}

export interface BreathProtocol {
  id: string;
  name: string;
  category: 'Balance' | 'Calm' | 'Focus' | 'Recovery' | 'Energy' | 'Custom';
  tagline: string;
  description: string;
  recommendedPosture: DuoPostureMode;
  defaultMinutes: number;
  phases: BreathPhaseStep[];
}

export type DuoPostureMode = 'duo-90' | 'book-180' | 'chest-rest';

export type SoundscapeProfile = 'harmonic' | 'ocean' | 'chimes' | 'silent';

export interface SoundscapeSettings {
  profile: SoundscapeProfile;
  volume: number; // 0 to 1
  phaseChimes: boolean;
  binauralBeat: boolean;
  micExhaleSense: boolean;
}

export interface MotionTelemetry {
  /** Whether physical hardware DeviceMotion/Orientation permission is active */
  hardwareActive: boolean;
  /** Whether hardware sensors are supported by this browser/device */
  hardwareSupported: boolean;
  /** Whether iOS explicit permission prompt is required */
  requiresPermission: boolean;
  /** Permission status message if declined or unavailable */
  permissionError: string | null;
  /** Whether simulation mode is driving the motion signal */
  simulationMode: boolean;
  /** Raw acceleration including/excluding gravity (m/s^2) */
  ax: number;
  ay: number;
  az: number;
  /** Device orientation angles in degrees */
  beta: number; // front-back tilt (-180 to 180)
  gamma: number; // left-right tilt (-90 to 90)
  /** Estimated fold / stand posture angle (0 = flat on chest, 90 = tabletop Duo L-fold, 180 = open flat) */
  postureAngle: number;
  /** Detected physical posture label */
  detectedPosture: DuoPostureMode;
  /** Filtered diaphragmatic chest expansion normalized 0..1 */
  chestExpansion: number;
  /** Estimated live breathing rate in breaths per minute (null until enough cycles) */
  measuredBpm: number | null;
  /** Postural steadiness score 0..100 (100 = calm stillness) */
  steadiness: number;
  /** Rolling waveform samples of chest expansion (-1..1) for live oscillograph */
  waveform: number[];
  /** Whether native CSS/JS dual-screen viewport segments were detected */
  dualScreenHardwareDetected: boolean;
}

export interface RecordedSession {
  id: string;
  completedAt: string;
  protocolId: string;
  protocolName: string;
  durationSec: number;
  cyclesCompleted: number;
  avgCoherence: number | null;
  avgBpm: number | null;
  postureMode: DuoPostureMode;
  sensorSource: 'hardware' | 'simulated' | 'timer';
  note?: string;
}

export type ActiveTab = 'breathe' | 'protocols' | 'sensors' | 'journal';
