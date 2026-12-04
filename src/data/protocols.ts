import { BreathProtocol } from '../types/breath';

export const PRESET_PROTOCOLS: BreathProtocol[] = [
  {
    id: 'coherent-resonance',
    name: 'Coherent Resonance',
    category: 'Balance',
    tagline: '5.5 breaths per minute for heart-rate variability alignment',
    description:
      'An equal, unhurried rhythm that synchronizes respiratory sinus arrhythmia with baroreceptor reflexes. Ideal in 90° Tabletop mode or resting gently on the diaphragm.',
    recommendedPosture: 'duo-90',
    defaultMinutes: 5,
    phases: [
      { kind: 'inhale', label: 'Inhale', cue: 'Draw air softly into the lower ribs', durationSec: 5.5 },
      { kind: 'exhale', label: 'Exhale', cue: 'Release smoothly without effort', durationSec: 5.5 },
    ],
  },
  {
    id: 'box-focus',
    name: 'Box Clarity',
    category: 'Focus',
    tagline: 'Equal four-phase square cadence for calm alertness',
    description:
      'Used to steady the autonomic nervous system before deep work or high-focus decisions. The 90° upper horizon illuminates each square edge while the lower deck tracks stillness.',
    recommendedPosture: 'duo-90',
    defaultMinutes: 4,
    phases: [
      { kind: 'inhale', label: 'Inhale', cue: 'Steady nasal breath in', durationSec: 4 },
      { kind: 'hold-in', label: 'Hold', cue: 'Soften shoulders at full volume', durationSec: 4 },
      { kind: 'exhale', label: 'Exhale', cue: 'Controlled, even release', durationSec: 4 },
      { kind: 'hold-out', label: 'Rest', cue: 'Quiet pause before the next cycle', durationSec: 4 },
    ],
  },
  {
    id: 'physiological-sigh',
    name: 'Physiological Sigh',
    category: 'Recovery',
    tagline: 'Double nasal inhale followed by an extended exhale',
    description:
      'Re-inflates collapsed alveoli with a brief top-up breath before a long parasympathetic exhale. Rapidly lowers acute sympathetic arousal in as little as two minutes.',
    recommendedPosture: 'chest-rest',
    defaultMinutes: 3,
    phases: [
      { kind: 'inhale', label: 'Inhale', cue: 'Deep breath through the nose', durationSec: 2.8 },
      { kind: 'inhale-topup', label: 'Top-up', cue: 'Short second sip of air to full capacity', durationSec: 1.2 },
      { kind: 'exhale', label: 'Long Exhale', cue: 'Slow, audible sigh out through the mouth', durationSec: 6.5 },
    ],
  },
  {
    id: 'parasympathetic-478',
    name: '4-7-8 Downshift',
    category: 'Calm',
    tagline: 'Extended hold and slow exhalation for evening stillness',
    description:
      'Shifts dominance toward the vagus nerve with a 2:1 exhale-to-inhale ratio. Pairs naturally with Chest-Rest mode and eyes-closed phase chimes.',
    recommendedPosture: 'chest-rest',
    defaultMinutes: 6,
    phases: [
      { kind: 'inhale', label: 'Inhale', cue: 'Quiet breath through the nose', durationSec: 4 },
      { kind: 'hold-in', label: 'Hold', cue: 'Rest peacefully in stillness', durationSec: 7 },
      { kind: 'exhale', label: 'Exhale', cue: 'Long, unhurried release', durationSec: 8 },
    ],
  },
  {
    id: 'morning-cadence',
    name: 'Crisp Awakening',
    category: 'Energy',
    tagline: 'Inhale-weighted cadence for clean daytime alertness',
    description:
      'A bright, gently uplifting pattern with slightly longer inhalations and brisk releases to clear morning inertia without over-ventilating.',
    recommendedPosture: 'book-180',
    defaultMinutes: 3,
    phases: [
      { kind: 'inhale', label: 'Inhale', cue: 'Bright, expansive fill through the nose', durationSec: 3.5 },
      { kind: 'hold-in', label: 'Pause', cue: 'Brief buoyant suspension', durationSec: 1 },
      { kind: 'exhale', label: 'Exhale', cue: 'Crisp, clean release', durationSec: 2.5 },
    ],
  },
];

export function getCycleDurationSec(protocol: BreathProtocol): number {
  return protocol.phases.reduce((sum, p) => sum + p.durationSec, 0);
}

export function getTargetBpm(protocol: BreathProtocol): number {
  const cycle = getCycleDurationSec(protocol);
  if (cycle <= 0) return 0;
  return Number((60 / cycle).toFixed(1));
}

export function formatCadenceRatio(protocol: BreathProtocol): string {
  return protocol.phases
    .map((p) => (Number.isInteger(p.durationSec) ? `${p.durationSec}` : `${p.durationSec.toFixed(1)}`))
    .join(' · ');
}
