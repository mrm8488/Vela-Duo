import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DuoPostureMode, RecordedSession } from '../types/breath';

interface JournalViewProps {
  sessions: RecordedSession[];
  onDeleteSession: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onStartPractice: () => void;
}

const POSTURE_NAME: Record<DuoPostureMode, string> = {
  'duo-90': '90° Tabletop',
  'chest-rest': 'Chest-Rest',
  'book-180': 'Dual Book',
};

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  if (mins === 0) return `${rem}s`;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}

export const JournalView: React.FC<JournalViewProps> = ({
  sessions,
  onDeleteSession,
  onUpdateNote,
  onStartPractice,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const totalMinutes = Math.round(
    sessions.reduce((acc, s) => acc + s.durationSec, 0) / 60
  );
  const totalCycles = sessions.reduce((acc, s) => acc + s.cyclesCompleted, 0);
  const coherenceSessions = sessions.filter((s) => s.avgCoherence !== null);
  const avgCoherence =
    coherenceSessions.length > 0
      ? Math.round(
          coherenceSessions.reduce((acc, s) => acc + (s.avgCoherence ?? 0), 0) /
            coherenceSessions.length
        )
      : null;

  const beginEdit = (s: RecordedSession) => {
    setEditingId(s.id);
    setDraftNote(s.note ?? '');
  };

  const commitEdit = (id: string) => {
    onUpdateNote(id, draftNote.trim());
    setEditingId(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-slate-900 dark:text-[#F2F5F3]">
            Practice Journal
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Your completed sessions are stored privately on this device. Sessions longer than 15 seconds are logged automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartPractice}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211] text-sm font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          New Session
        </button>
      </div>

      {/* 4-column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Completed Sessions', value: `${sessions.length}` },
          { label: 'Total Practice', value: `${totalMinutes} min` },
          { label: 'Breath Cycles', value: `${totalCycles}` },
          { label: 'Average Rhythm Sync', value: avgCoherence !== null ? `${avgCoherence}%` : '—' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-5"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
            <div className="mt-1.5 font-mono-tabular text-2xl font-medium text-slate-900 dark:text-slate-100">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Recorded Sessions List or Clean Empty State */}
      {sessions.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] p-10 text-center">
          <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">
            No sessions recorded yet
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Begin a breathwork session in 90° Duo Tabletop or Chest-Rest mode to log your cycles, breath rate, and quiet reflections here.
          </p>
          <button
            type="button"
            onClick={onStartPractice}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            Return to Breathe Studio
          </button>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#12171C] divide-y divide-slate-200/70 dark:divide-white/[0.07]">
          {sessions.map((s) => {
            const dateLabel = new Date(s.completedAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            });
            const isEditing = editingId === s.id;

            return (
              <div key={s.id} className="p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-medium text-slate-900 dark:text-slate-100">
                      {s.protocolName}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{dateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{POSTURE_NAME[s.postureMode]}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {s.sensorSource === 'hardware'
                          ? 'Hardware Accelerometer'
                          : s.sensorSource === 'simulated'
                            ? 'Simulated Motion'
                            : 'Timer Guided'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono-tabular text-slate-700 dark:text-slate-300">
                    <span>{formatDuration(s.durationSec)}</span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-white/15">
                      /
                    </span>
                    <span>{s.cyclesCompleted} cycles</span>
                    {s.avgCoherence !== null && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 dark:text-white/15">
                          /
                        </span>
                        <span className="text-[#1E7A72] dark:text-[#5BC4BA]">
                          {s.avgCoherence}% sync
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSession(s.id)}
                      aria-label={`Delete ${s.protocolName} session`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Quiet inline reflection note */}
                {isEditing ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      placeholder="How did your nervous system feel afterward?"
                      className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#0D1115] px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38A39A]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitEdit(s.id)}
                        className="min-h-[40px] px-4 rounded-xl bg-[#1E7A72] dark:bg-[#38A39A] text-white dark:text-[#081211] text-xs font-semibold cursor-pointer"
                      >
                        Save Note
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[40px] px-3 rounded-xl text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-slate-600 dark:text-slate-400 italic">
                      {s.note ? `“${s.note}”` : 'No reflection note added.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => beginEdit(s)}
                      className="text-xs font-medium text-[#1E7A72] dark:text-[#5BC4BA] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {s.note ? 'Edit note' : 'Add note'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
