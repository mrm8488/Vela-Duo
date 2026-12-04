import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Compass, Moon, Sliders, Sun, Wind } from 'lucide-react';
import { PRESET_PROTOCOLS } from './data/protocols';
import {
  ActiveTab,
  BreathProtocol,
  DuoPostureMode,
  SoundscapeSettings,
} from './types/breath';
import { useMotionSensors } from './hooks/useMotionSensors';
import { useBreathAudio } from './hooks/useBreathAudio';
import { useBreathSession } from './hooks/useBreathSession';
import { BreathHorizonCanvas } from './components/BreathHorizonCanvas';
import { DuoHingeSeam } from './components/DuoHingeSeam';
import { InstrumentDeck } from './components/InstrumentDeck';
import { ProtocolsView } from './components/ProtocolsView';
import { SensorsLabView } from './components/SensorsLabView';
import { JournalView } from './components/JournalView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('breathe');
  const [isDark, setIsDark] = useState(true);
  const [protocols, setProtocols] = useState<BreathProtocol[]>(PRESET_PROTOCOLS);
  const [selectedProtocol, setSelectedProtocol] = useState<BreathProtocol>(PRESET_PROTOCOLS[0]);
  const [durationMinutes, setDurationMinutes] = useState<number>(PRESET_PROTOCOLS[0].defaultMinutes);

  // Posture mode & manual fold angle (null lets live gyroscope drive posture when hardware is active)
  const [postureMode, setPostureMode] = useState<DuoPostureMode>('duo-90');
  const [manualAngle, setManualAngle] = useState<number | null>(90);

  const [soundSettings, setSoundSettings] = useState<SoundscapeSettings>({
    profile: 'harmonic',
    volume: 0.55,
    phaseChimes: true,
    binauralBeat: false,
    micExhaleSense: false,
  });

  // Keep <html> dark class synced with theme toggle
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Bridge breathLevel between session & motion simulator cleanly via state
  const [mirrorBreathLevel, setMirrorBreathLevel] = useState(0.25);
  const [mirrorSessionActive, setMirrorSessionActive] = useState(false);

  const {
    telemetry,
    requestHardwareAccess,
    toggleSimulationMode,
    calibrateZero,
  } = useMotionSensors(mirrorBreathLevel, mirrorSessionActive, manualAngle);

  const sensorSource: 'hardware' | 'simulated' | 'timer' = telemetry.hardwareActive
    ? 'hardware'
    : telemetry.simulationMode
      ? 'simulated'
      : 'timer';

  const session = useBreathSession(
    selectedProtocol,
    durationMinutes,
    postureMode,
    telemetry.chestExpansion,
    telemetry.measuredBpm,
    sensorSource
  );

  // Sync session state back into the motion simulator ref
  useEffect(() => {
    setMirrorBreathLevel(session.breathLevel);
    setMirrorSessionActive(session.isActive && !session.isPaused);
  }, [session.breathLevel, session.isActive, session.isPaused]);

  // Automatically adapt layout when real hardware accelerometer/gyroscope crosses posture thresholds
  useEffect(() => {
    if (telemetry.hardwareActive) {
      setPostureMode(telemetry.detectedPosture);
    }
  }, [telemetry.detectedPosture, telemetry.hardwareActive]);

  const { micActive, micError, exhaleEnergy, unlockAudio } = useBreathAudio(
    soundSettings,
    session.isActive && !session.isPaused,
    session.breathLevel,
    session.currentPhase.kind
  );

  const handleStartSession = useCallback(() => {
    unlockAudio();
    if (activeTab !== 'breathe') setActiveTab('breathe');
    session.startSession();
  }, [activeTab, session, unlockAudio]);

  const handleSelectPosture = useCallback((mode: DuoPostureMode, snapAngle: number) => {
    setPostureMode(mode);
    setManualAngle(snapAngle);
  }, []);

  const handleScrubAngle = useCallback((angle: number) => {
    setManualAngle(angle);
    if (angle <= 32) setPostureMode('chest-rest');
    else if (angle >= 145) setPostureMode('book-180');
    else setPostureMode('duo-90');
  }, []);

  const handleSelectProtocol = useCallback((protocol: BreathProtocol, autoPosture?: DuoPostureMode) => {
    setSelectedProtocol(protocol);
    setDurationMinutes(protocol.defaultMinutes);
    if (autoPosture && !telemetry.hardwareActive) {
      setPostureMode(autoPosture);
      setManualAngle(autoPosture === 'chest-rest' ? 8 : autoPosture === 'book-180' ? 180 : 90);
    }
  }, [telemetry.hardwareActive]);

  const handleSaveCustomProtocol = useCallback((custom: BreathProtocol) => {
    setProtocols((prev) => {
      const exists = prev.some((p) => p.id === custom.id);
      return exists ? prev.map((p) => (p.id === custom.id ? custom : p)) : [...prev, custom];
    });
  }, []);

  const handleUpdateSound = useCallback((patch: Partial<SoundscapeSettings>) => {
    unlockAudio();
    setSoundSettings((prev) => ({ ...prev, ...patch }));
  }, [unlockAudio]);

  const navItems: { id: ActiveTab; label: string; icon: typeof Wind }[] = [
    { id: 'breathe', label: 'Breathe', icon: Wind },
    { id: 'protocols', label: 'Protocols', icon: Sliders },
    { id: 'sensors', label: 'Sensors', icon: Compass },
    { id: 'journal', label: 'Journal', icon: BookOpen },
  ];

  const isSideBySide = postureMode === 'book-180';

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F7F5] dark:bg-[#0B0E11] text-[#14181D] dark:text-[#EEF2F0] transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-slate-200/80 dark:border-white/[0.07] bg-[#F6F7F5]/90 dark:bg-[#0B0E11]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('breathe')}
            className="font-display text-xl font-medium tracking-tight text-slate-900 dark:text-[#F4F7F5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vela Duo
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links (desktop/tablet) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1E7A72] dark:border-[#38A39A] text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={session.isActive ? session.stopSession : handleStartSession}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                session.isActive
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:opacity-90'
                  : 'bg-[#1E7A72] hover:bg-[#17645D] dark:bg-[#38A39A] dark:hover:bg-[#2F8F87] text-white dark:text-[#081211]'
              }`}
            >
              {session.isActive ? 'Finish Session' : 'Start Session'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 md:pb-10">
        {/* Calm Post-Session Completion Notice */}
        {session.completedBanner && (
          <div className="mb-5 rounded-2xl border border-[#1E7A72]/30 dark:border-[#38A39A]/30 bg-white dark:bg-[#12191E] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-slate-700 dark:text-slate-200">
              <span className="font-display font-medium text-slate-900 dark:text-white">
                Session saved
              </span>
              <span className="mx-2 text-slate-400" aria-hidden="true">
                ·
              </span>
              <span>
                {session.completedBanner.protocolName} ({Math.round(session.completedBanner.durationSec)}s,{' '}
                {session.completedBanner.cyclesCompleted} cycles
                {session.completedBanner.avgCoherence !== null
                  ? `, ${session.completedBanner.avgCoherence}% rhythm sync`
                  : ''}
                )
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  session.dismissCompletedBanner();
                  setActiveTab('journal');
                }}
                className="text-xs font-semibold text-[#1E7A72] dark:text-[#5BC4BA] hover:underline cursor-pointer"
              >
                Open Journal
              </button>
              <button
                type="button"
                onClick={session.dismissCompletedBanner}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* VIEW 1: BREATHE DUO STUDIO */}
        {activeTab === 'breathe' && (
          <div className="space-y-4">
            {isSideBySide ? (
              <>
                <DuoHingeSeam
                  postureMode={postureMode}
                  postureAngle={telemetry.postureAngle}
                  hardwareActive={telemetry.hardwareActive}
                  dualScreenHardwareDetected={telemetry.dualScreenHardwareDetected}
                  onSelectPosture={handleSelectPosture}
                  onScrubAngle={handleScrubAngle}
                />
                <div className="duo-horizontal-fold-container grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-7 flex">
                    <BreathHorizonCanvas
                      breathLevel={session.breathLevel}
                      chestExpansion={telemetry.chestExpansion}
                      showSensorEcho={sensorSource !== 'timer'}
                      exhaleEnergy={exhaleEnergy}
                      tiltGamma={telemetry.gamma}
                      currentPhase={session.currentPhase}
                      phaseRemainingSec={session.phaseRemainingSec}
                      phaseProgress={session.phaseProgress}
                      isActive={session.isActive}
                      isPaused={session.isPaused}
                      cyclesCompleted={session.cyclesCompleted}
                      elapsedSec={session.elapsedSec}
                      totalTargetSec={session.totalTargetSec}
                      protocolName={selectedProtocol.name}
                      postureMode={postureMode}
                      isDark={isDark}
                      onPrimaryAction={handleStartSession}
                    />
                  </div>
                  <div className="lg:col-span-5 flex flex-col">
                    <InstrumentDeck
                      protocol={selectedProtocol}
                      allProtocols={protocols}
                      onSelectProtocol={(p) => handleSelectProtocol(p)}
                      durationMinutes={durationMinutes}
                      onChangeDuration={setDurationMinutes}
                      isActive={session.isActive}
                      isPaused={session.isPaused}
                      onStart={handleStartSession}
                      onTogglePause={session.togglePause}
                      onStop={session.stopSession}
                      telemetry={telemetry}
                      liveCoherence={session.liveCoherence}
                      postureMode={postureMode}
                      onRequestHardware={requestHardwareAccess}
                      onCalibrateZero={calibrateZero}
                      soundSettings={soundSettings}
                      onUpdateSound={handleUpdateSound}
                      micActive={micActive}
                      micError={micError}
                    />
                  </div>
                </div>
              </>
            ) : (
              /* 90° Duo Tabletop Fold (Upper Visual Horizon + Hinge Seam + Lower Tactile Deck) & Chest-Rest */
              <div className="duo-vertical-fold-container flex flex-col gap-3">
                <BreathHorizonCanvas
                  breathLevel={session.breathLevel}
                  chestExpansion={telemetry.chestExpansion}
                  showSensorEcho={sensorSource !== 'timer'}
                  exhaleEnergy={exhaleEnergy}
                  tiltGamma={telemetry.gamma}
                  currentPhase={session.currentPhase}
                  phaseRemainingSec={session.phaseRemainingSec}
                  phaseProgress={session.phaseProgress}
                  isActive={session.isActive}
                  isPaused={session.isPaused}
                  cyclesCompleted={session.cyclesCompleted}
                  elapsedSec={session.elapsedSec}
                  totalTargetSec={session.totalTargetSec}
                  protocolName={selectedProtocol.name}
                  postureMode={postureMode}
                  isDark={isDark}
                  onPrimaryAction={handleStartSession}
                />

                <DuoHingeSeam
                  postureMode={postureMode}
                  postureAngle={telemetry.postureAngle}
                  hardwareActive={telemetry.hardwareActive}
                  dualScreenHardwareDetected={telemetry.dualScreenHardwareDetected}
                  onSelectPosture={handleSelectPosture}
                  onScrubAngle={handleScrubAngle}
                />

                <InstrumentDeck
                  protocol={selectedProtocol}
                  allProtocols={protocols}
                  onSelectProtocol={(p) => handleSelectProtocol(p)}
                  durationMinutes={durationMinutes}
                  onChangeDuration={setDurationMinutes}
                  isActive={session.isActive}
                  isPaused={session.isPaused}
                  onStart={handleStartSession}
                  onTogglePause={session.togglePause}
                  onStop={session.stopSession}
                  telemetry={telemetry}
                  liveCoherence={session.liveCoherence}
                  postureMode={postureMode}
                  onRequestHardware={requestHardwareAccess}
                  onCalibrateZero={calibrateZero}
                  soundSettings={soundSettings}
                  onUpdateSound={handleUpdateSound}
                  micActive={micActive}
                  micError={micError}
                />
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: PROTOCOLS LIBRARY & CUSTOM CADENCE BUILDER */}
        {activeTab === 'protocols' && (
          <ProtocolsView
            protocols={protocols}
            activeProtocolId={selectedProtocol.id}
            onSelectAndPractice={(p, autoPosture) => {
              handleSelectProtocol(p, autoPosture);
              setActiveTab('breathe');
            }}
            onSaveCustomProtocol={handleSaveCustomProtocol}
          />
        )}

        {/* VIEW 3: IPHONE DUO SENSORS & CALIBRATION LAB */}
        {activeTab === 'sensors' && (
          <SensorsLabView
            telemetry={telemetry}
            postureMode={postureMode}
            onSelectPosture={handleSelectPosture}
            onScrubAngle={handleScrubAngle}
            onRequestHardware={requestHardwareAccess}
            onToggleSimulation={toggleSimulationMode}
            onCalibrateZero={calibrateZero}
            micActive={micActive}
            micExhaleSense={soundSettings.micExhaleSense}
            exhaleEnergy={exhaleEnergy}
            onToggleMic={() =>
              handleUpdateSound({ micExhaleSense: !soundSettings.micExhaleSense })
            }
          />
        )}

        {/* VIEW 4: PRACTICE JOURNAL */}
        {activeTab === 'journal' && (
          <JournalView
            sessions={session.sessions}
            onDeleteSession={session.deleteSession}
            onUpdateNote={session.updateSessionNote}
            onStartPractice={() => setActiveTab('breathe')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer with Theme Toggle */}
      <footer className="hidden md:block border-t border-slate-200/70 dark:border-white/[0.06] py-5">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Vela Duo</span>
            <span aria-hidden="true">·</span>
            <span>Dual-pane 90° breathwork & motion acoustics</span>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                Daylight Theme
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                Obsidian Theme
              </>
            )}
          </button>
        </div>
      </footer>

      {/* Compact Mobile Thumb-Zone Tab Bar (respects 15% mobile sticky height cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F6F7F5]/95 dark:bg-[#0B0E11]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14 px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1E7A72] dark:text-[#5BC4BA]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-[19px] h-[19px]" aria-hidden="true" />
            ) : (
              <Moon className="w-[19px] h-[19px]" aria-hidden="true" />
            )}
            <span className="text-[10px] font-medium tracking-tight">
              {isDark ? 'Light' : 'Dark'}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
