import { useCallback, useEffect, useRef, useState } from 'react';
import { BreathPhaseKind, SoundscapeSettings } from '../types/breath';

export function useBreathAudio(
  settings: SoundscapeSettings,
  isSessionActive: boolean,
  breathLevel: number,
  currentPhaseKind: BreathPhaseKind
) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const harmonicFilterRef = useRef<BiquadFilterNode | null>(null);
  const harmonicGainRef = useRef<GainNode | null>(null);
  const oceanFilterRef = useRef<BiquadFilterNode | null>(null);
  const oceanGainRef = useRef<GainNode | null>(null);
  const binauralGainRef = useRef<GainNode | null>(null);
  const lastPhaseRef = useRef<BreathPhaseKind | null>(null);

  // Microphone acoustic exhale sensing state
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [exhaleEnergy, setExhaleEnergy] = useState(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);

  const ensureAudioGraph = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      masterGainRef.current = master;

      // 1. Warm Harmonic Drone (C3, G3, D4 soft sine/triangle cluster)
      const harmonicFilter = ctx.createBiquadFilter();
      harmonicFilter.type = 'lowpass';
      harmonicFilter.frequency.value = 260;
      harmonicFilter.Q.value = 0.7;

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.value = 0;

      const freqs = [130.81, 196.0, 293.66];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = idx === 0 ? 0.24 : idx === 1 ? 0.12 : 0.06;
        osc.connect(voiceGain);
        voiceGain.connect(harmonicFilter);
        osc.start();
      });

      harmonicFilter.connect(harmonicGain);
      harmonicGain.connect(master);
      harmonicFilterRef.current = harmonicFilter;
      harmonicGainRef.current = harmonicGain;

      // 2. Soft Pink Noise Ocean Breath Bed
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const oceanFilter = ctx.createBiquadFilter();
      oceanFilter.type = 'bandpass';
      oceanFilter.frequency.value = 340;
      oceanFilter.Q.value = 0.65;

      const oceanGain = ctx.createGain();
      oceanGain.gain.value = 0;

      noiseSource.connect(oceanFilter);
      oceanFilter.connect(oceanGain);
      oceanGain.connect(master);
      noiseSource.start();

      oceanFilterRef.current = oceanFilter;
      oceanGainRef.current = oceanGain;

      // 3. Gentle 6 Hz Theta Binaural Beat (174 Hz L / 180 Hz R)
      const binauralGain = ctx.createGain();
      binauralGain.gain.value = 0;

      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.frequency.value = 174;
      oscR.frequency.value = 180;

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.8;
        panR.pan.value = 0.8;
        oscL.connect(panL).connect(binauralGain);
        oscR.connect(panR).connect(binauralGain);
      } else {
        oscL.connect(binauralGain);
        oscR.connect(binauralGain);
      }

      binauralGain.connect(master);
      oscL.start();
      oscR.start();
      binauralGainRef.current = binauralGain;
    }

    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const triggerChime = useCallback(
    (kind: BreathPhaseKind) => {
      if (!settings.phaseChimes || settings.profile === 'silent' || settings.volume <= 0.01) return;
      const ctx = ensureAudioGraph();
      const master = masterGainRef.current;
      if (!ctx || !master) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      // Gentle pentatonic tones per phase
      const freqMap: Record<BreathPhaseKind, number> = {
        inhale: 392.0, // G4
        'inhale-topup': 440.0, // A4
        'hold-in': 523.25, // C5
        exhale: 329.63, // E4
        'hold-out': 261.63, // C4
      };

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqMap[kind], now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.18 * settings.volume, now + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

      osc.connect(env);
      env.connect(master);
      osc.start(now);
      osc.stop(now + 1.65);
    },
    [ensureAudioGraph, settings.phaseChimes, settings.profile, settings.volume]
  );

  // Trigger phase chime on phase changes during an active session
  useEffect(() => {
    if (!isSessionActive) {
      lastPhaseRef.current = null;
      return;
    }
    if (lastPhaseRef.current !== currentPhaseKind) {
      lastPhaseRef.current = currentPhaseKind;
      triggerChime(currentPhaseKind);
    }
  }, [currentPhaseKind, isSessionActive, triggerChime]);

  // Modulate continuous drone / ocean bed smoothly with breathLevel
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!isSessionActive || settings.profile === 'silent') {
      if (ctx && masterGainRef.current) {
        masterGainRef.current.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
      }
      return;
    }

    const activeCtx = ensureAudioGraph();
    if (!activeCtx || !masterGainRef.current) return;
    const now = activeCtx.currentTime;

    masterGainRef.current.gain.setTargetAtTime(Math.max(0.0001, settings.volume * 0.65), now, 0.2);

    if (harmonicGainRef.current && harmonicFilterRef.current) {
      const wantHarmonic = settings.profile === 'harmonic';
      harmonicGainRef.current.gain.setTargetAtTime(wantHarmonic ? 0.35 + breathLevel * 0.45 : 0.0001, now, 0.18);
      harmonicFilterRef.current.frequency.setTargetAtTime(190 + breathLevel * 540, now, 0.16);
    }

    if (oceanGainRef.current && oceanFilterRef.current) {
      const wantOcean = settings.profile === 'ocean';
      oceanGainRef.current.gain.setTargetAtTime(wantOcean ? 0.35 + breathLevel * 0.55 : 0.0001, now, 0.2);
      oceanFilterRef.current.frequency.setTargetAtTime(220 + breathLevel * 480, now, 0.18);
    }

    if (binauralGainRef.current) {
      binauralGainRef.current.gain.setTargetAtTime(settings.binauralBeat ? 0.08 : 0.0001, now, 0.3);
    }
  }, [breathLevel, ensureAudioGraph, isSessionActive, settings.binauralBeat, settings.profile, settings.volume]);

  // Optional real Microphone Exhale Sensing
  useEffect(() => {
    let rafId = 0;
    let cancelled = false;

    const stopMic = () => {
      if (rafId) cancelAnimationFrame(rafId);
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      micAnalyserRef.current = null;
      setMicActive(false);
      setExhaleEnergy(0);
    };

    if (!settings.micExhaleSense) {
      stopMic();
      setMicError(null);
      return;
    }

    const startMic = async () => {
      try {
        setMicError(null);
        if (!navigator.mediaDevices?.getUserMedia) {
          setMicError('Microphone API unavailable in this browser.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const ctx = ensureAudioGraph();
        if (!ctx) return;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.85;
        source.connect(analyser);

        micStreamRef.current = stream;
        micAnalyserRef.current = analyser;
        setMicActive(true);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const poll = () => {
          if (!micAnalyserRef.current) return;
          micAnalyserRef.current.getByteFrequencyData(data);
          // Breath exhale energy sits mostly in mid-high air bins
          let sum = 0;
          const startBin = 6;
          const endBin = Math.min(data.length, 48);
          for (let i = startBin; i < endBin; i++) sum += data[i];
          const avg = sum / Math.max(1, endBin - startBin);
          const normalized = Math.max(0, Math.min(1, (avg - 14) / 75));
          setExhaleEnergy((prev) => prev * 0.78 + normalized * 0.22);
          rafId = requestAnimationFrame(poll);
        };
        rafId = requestAnimationFrame(poll);
      } catch (err) {
        setMicError(err instanceof Error ? err.message : 'Microphone permission denied.');
        setMicActive(false);
      }
    };

    startMic();

    return () => {
      cancelled = true;
      stopMic();
    };
  }, [ensureAudioGraph, settings.micExhaleSense]);

  // Cleanup audio context on unmount
  useEffect(() => {
    return () => {
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  return {
    micActive,
    micError,
    exhaleEnergy,
    unlockAudio: ensureAudioGraph,
  };
}
