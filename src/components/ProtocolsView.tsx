import React, { useState } from 'react';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { BreathProtocol, DuoPostureMode } from '../types/breath';
import { formatCadenceRatio, getCycleDurationSec, getTargetBpm } from '../data/protocols';

interface ProtocolsViewProps {
  protocols: BreathProtocol[];
  activeProtocolId: string;
  onSelectAndPractice: (protocol: BreathProtocol, autoPosture?: DuoPostureMode) => void;
  onSaveCustomProtocol: (custom: BreathProtocol) => void;
}

const POSTURE_LABEL: Record<DuoPostureMode, string> = {
  'duo-90': '90° Duo Tabletop',
  'chest-rest': 'Chest-Rest Sensor',
  'book-180': '180° Dual Book',
};

export const ProtocolsView: React.FC<ProtocolsViewProps> = ({
  protocols,
  activeProtocolId,
  onSelectAndPractice,
  onSaveCustomProtocol,
}) => {
  const [filter, setFilter] = useState<'All' | BreathProtocol['category']>('All');

  // Custom cadence state
  const [customInhale, setCustomInhale] = useState(4.5);
  const [customHoldIn, setCustomHoldIn] = useState(2);
  const [customExhale, setCustomExhale] = useState(6);
  const [customHoldOut, setCustomHoldOut] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(5);

  const categories: ('All' | BreathProtocol['category'])[] = [
    'All',
    'Balance',
    'Focus',
    'Calm',
    'Recovery',
    'Energy',
  ];

  const visibleProtocols =
    filter === 'All' ? protocols : protocols.filter((p) => p.category === filter);

  const customCycleSec = customInhale + customHoldIn + customExhale + customHoldOut;
  const customBpm = customCycleSec > 0 ? (60 / customCycleSec).toFixed(1) : '0.0';

  const handleLaunchCustom = () => {
    const phases: BreathProtocol['phases'] = [
      { kind: 'inhale', label: 'Inhale', cue: 'Draw air smoothly into the lower ribs', durationSec: customInhale },
    ];
    if (customHoldIn > 0) {
      phases.push({ kind: 'hold-in', label: 'Hold', cue: 'Rest gently at full expansion', durationSec: customHoldIn });
    }
    phases.push({ kind: 'exhale', label: 'Exhale', cue: 'Release steadily without tension', durationSec: customExhale });
    if (customHoldOut > 0) {
      phases.push({ kind: 'hold-out', label: 'Rest', cue: 'Pause softly before the next breath', durationSec: customHoldOut });
    }

    const custom: BreathProtocol = {
      id: 'custom-cadence',
      name: 'Custom Cadence',
      category: 'Custom',
      tagline: `Tailored ${customInhale}-${customHoldIn}-${customExhale}-${customHoldOut} rhythm`,
      description: 'Your personal breath ratio tuned for comfort and autonomic balance.',
      recommendedPosture: 'duo-90',
      defaultMinutes: customMinutes,
      phases,
    };

    onSaveCustomProtocol(custom);
    onSelectAndPractice(custom);
  };

  return (
    <div className="space-y-10">
      {/* Header & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-900 dark:text-[#F2F5F3]">
            Breathwork Protocols
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Evidence-based respiratory cadences paired with ideal iPhone Duo postures—whether folded at 90° on your desk or resting gently on your sternum.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter protocols by goal"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.06] self-start md:self-auto"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === cat
                  ? 'bg-white dark:bg-[#1E262E] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Curated Protocol Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleProtocols.map((p) => {
          const isSelected = p.id === activeProtocolId;
          const bpm = getTargetBpm(p);
          const cycleSec = getCycleDurationSec(p);
          return (
            <article
              key={p.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between transition-colors ${
                isSelected
                  ? 'border-[#1E7A72] dark:border-[#38A39A] bg-white dark:bg-[#141B21]'
                  : 'border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] hover:border-slate-300 dark:hover:border-white/15'
              }`}
            >
              <div>
                {/* Quiet unboxed metadata line */}
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-[#1E7A72] dark:text-[#5BC4BA]">
                    {p.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{POSTURE_LABEL[p.recommendedPosture]}</span>
                </div>

                <h2 className="mt-2 font-display text-xl font-medium text-slate-900 dark:text-slate-100">
                  {p.name}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {p.description}
                </p>

                {/* Phase breakdown strip */}
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.06] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Cadence (sec)</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-medium text-slate-900 dark:text-slate-100">
                      {formatCadenceRatio(p)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Cycle & Rate</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-medium text-slate-900 dark:text-slate-100">
                      {cycleSec.toFixed(1)}s · {bpm} bpm
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectAndPractice(p, p.recommendedPosture)}
                  className={`min-h-[44px] w-full px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211]'
                      : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.07] dark:hover:bg-white/[0.12] text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {isSelected ? 'Open in Studio' : 'Practice Cadence'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Custom Cadence Builder */}
      <section className="rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E7A72] dark:text-[#38A39A]" aria-hidden="true" />
              <span>Custom Rhythm Builder</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-medium text-slate-900 dark:text-slate-100">
              Compose Your Own Cadence
            </h2>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Cycle Length</div>
              <div className="font-mono-tabular text-lg font-medium text-slate-900 dark:text-slate-100">
                {customCycleSec.toFixed(1)}s
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Target Rate</div>
              <div className="font-mono-tabular text-lg font-medium text-[#1E7A72] dark:text-[#5BC4BA]">
                {customBpm} bpm
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {[
            { label: 'Inhale', value: customInhale, set: setCustomInhale, min: 2, max: 10 },
            { label: 'Hold Full', value: customHoldIn, set: setCustomHoldIn, min: 0, max: 10 },
            { label: 'Exhale', value: customExhale, set: setCustomExhale, min: 2, max: 12 },
            { label: 'Hold Empty', value: customHoldOut, set: setCustomHoldOut, min: 0, max: 8 },
            { label: 'Minutes', value: customMinutes, set: setCustomMinutes, min: 1, max: 20, step: 1, unit: 'm' },
          ].map((ctrl) => (
            <div key={ctrl.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-700 dark:text-slate-300">
                  {ctrl.label}
                </label>
                <span className="font-mono-tabular text-slate-900 dark:text-slate-100">
                  {ctrl.value}
                  {ctrl.unit ?? 's'}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step ?? 0.5}
                value={ctrl.value}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-[#1E7A72] dark:accent-[#38A39A] cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleLaunchCustom}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            Load Custom Cadence
          </button>
        </div>
      </section>
    </div>
  );
};
