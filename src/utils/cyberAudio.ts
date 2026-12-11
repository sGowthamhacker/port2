// Subtle Web Audio API cyber-tactile sound synthesizer (no external audio assets required)

const SOUND_STORAGE_KEY = 'app_soundEnabled';

let audioCtx: AudioContext | null = null;
let lastChannelTime: Record<string, number> = {};

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !isSoundEnabled()) return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function canPlayChannel(channel: string, cooldownMs = 32): boolean {
  const now = performance.now();
  const prev = lastChannelTime[channel] || 0;
  if (now - prev < cooldownMs) return false;
  lastChannelTime[channel] = now;
  return true;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    startFreq: number;
    endFreq?: number;
    gain: number;
    duration: number;
    delay?: number;
    filterFreq?: number;
    filterType?: BiquadFilterType;
  }
) {
  const t0 = ctx.currentTime + (opts.delay || 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(Math.max(40, opts.startFreq), t0);
  if (opts.endFreq && opts.endFreq !== opts.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, opts.endFreq),
      t0 + opts.duration
    );
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + Math.min(0.004, opts.duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);

  if (opts.filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.filterFreq, t0);
    filter.Q.setValueAtTime(1.4, t0);
    osc.connect(filter);
    filter.connect(amp);
  } else {
    osc.connect(amp);
  }

  amp.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + opts.duration + 0.01);
}

/** Crisp, subtle cyber switch click for UI buttons and navigation */
export function playCyberClick(): void {
  if (!canPlayChannel('click', 35)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  scheduleTone(ctx, {
    type: 'triangle',
    startFreq: 1480,
    endFreq: 560,
    gain: 0.036,
    duration: 0.022,
    filterFreq: 1600,
    filterType: 'highpass',
  });
  scheduleTone(ctx, {
    type: 'sine',
    startFreq: 2500,
    endFreq: 1700,
    gain: 0.016,
    duration: 0.014,
  });
}

/** Precision mechanical/cyber cog ratchet ticks for Settings gear rotation */
export function playGearRotateSound(kind: 'hover' | 'click' = 'click'): void {
  if (!canPlayChannel(`gear-${kind}`, kind === 'hover' ? 140 : 80)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (kind === 'hover') {
    // 3 ultra-light micro-cog ticks matching the 90° smooth spin
    const freqs = [780, 940, 1120];
    freqs.forEach((f, idx) => {
      scheduleTone(ctx, {
        type: 'triangle',
        startFreq: f,
        endFreq: f * 0.72,
        gain: 0.018,
        duration: 0.018,
        delay: idx * 0.034,
        filterFreq: 1100,
        filterType: 'highpass',
      });
    });
    return;
  }

  // 180° click turn: 5 rapid precision ratchet ticks + soft servo settle
  const freqs = [720, 860, 1020, 1180, 1340];
  freqs.forEach((f, idx) => {
    scheduleTone(ctx, {
      type: 'triangle',
      startFreq: f,
      endFreq: f * 0.75,
      gain: 0.026,
      duration: 0.02,
      delay: idx * 0.026,
      filterFreq: 950,
      filterType: 'highpass',
    });
  });
  scheduleTone(ctx, {
    type: 'sine',
    startFreq: 540,
    endFreq: 380,
    gain: 0.022,
    duration: 0.045,
    delay: 0.14,
  });
}

/** Tactile cyber chime when arming or disarming the top-right keychain */
export function playKeychainArmSound(armed: boolean): void {
  if (!canPlayChannel('keychain-arm', 50)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (armed) {
    scheduleTone(ctx, {
      type: 'sine',
      startFreq: 740,
      endFreq: 1180,
      gain: 0.034,
      duration: 0.055,
    });
    scheduleTone(ctx, {
      type: 'triangle',
      startFreq: 1950,
      endFreq: 2350,
      gain: 0.014,
      duration: 0.03,
      delay: 0.02,
    });
  } else {
    scheduleTone(ctx, {
      type: 'sine',
      startFreq: 960,
      endFreq: 540,
      gain: 0.028,
      duration: 0.05,
    });
  }
}

/** Metallic split-ring lift sound when starting to drag the keychain key */
export function playKeychainPickupSound(): void {
  if (!canPlayChannel('keychain-pickup', 80)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  scheduleTone(ctx, {
    type: 'triangle',
    startFreq: 1320,
    endFreq: 1840,
    gain: 0.032,
    duration: 0.045,
  });
  scheduleTone(ctx, {
    type: 'sine',
    startFreq: 3200,
    endFreq: 2600,
    gain: 0.015,
    duration: 0.04,
    delay: 0.01,
  });
}

/** Target lock-on ping when dragged key hovers onto a locked finding */
export function playKeychainTargetLockSound(): void {
  if (!canPlayChannel('keychain-target', 75)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  scheduleTone(ctx, {
    type: 'sine',
    startFreq: 880,
    endFreq: 1320,
    gain: 0.036,
    duration: 0.055,
  });
  scheduleTone(ctx, {
    type: 'sine',
    startFreq: 1760,
    endFreq: 1760,
    gain: 0.018,
    duration: 0.045,
    delay: 0.025,
  });
}

/** Release sound: cyber chime on locked target drop, or subtle elastic cord snap-back */
export function playKeychainReleaseSound(opts: {
  hitTarget: boolean;
  isLongDrag: boolean;
}): void {
  if (!canPlayChannel('keychain-release', 60)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (opts.hitTarget) {
    // Crisp cyber access-prompt triad
    scheduleTone(ctx, { type: 'sine', startFreq: 740, gain: 0.034, duration: 0.06, delay: 0 });
    scheduleTone(ctx, { type: 'sine', startFreq: 1108, gain: 0.032, duration: 0.065, delay: 0.035 });
    scheduleTone(ctx, { type: 'sine', startFreq: 1480, gain: 0.028, duration: 0.09, delay: 0.07 });
    return;
  }

  // Elastic cord recoil bounce tone proportional to pull length
  const baseGain = opts.isLongDrag ? 0.035 : 0.022;
  scheduleTone(ctx, {
    type: 'sine',
    startFreq: opts.isLongDrag ? 240 : 320,
    endFreq: opts.isLongDrag ? 480 : 420,
    gain: baseGain,
    duration: opts.isLongDrag ? 0.095 : 0.055,
  });
  if (opts.isLongDrag) {
    scheduleTone(ctx, {
      type: 'triangle',
      startFreq: 1450,
      endFreq: 1120,
      gain: 0.014,
      duration: 0.045,
      delay: 0.065,
    });
  }
}

/** Subtle confirmation chime for verification / request completion */
export function playCyberSuccessSound(): void {
  if (!canPlayChannel('success', 120)) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  scheduleTone(ctx, { type: 'sine', startFreq: 660, gain: 0.032, duration: 0.07, delay: 0 });
  scheduleTone(ctx, { type: 'sine', startFreq: 990, gain: 0.036, duration: 0.11, delay: 0.055 });
}

/** Attaches global delegated click listener for all interactive buttons */
export function installGlobalCyberClickAudio(): () => void {
  if (typeof document === 'undefined') return () => {};

  const handleClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const interactive = target.closest(
      'button, [role="button"], a[data-cyber-click="true"]'
    ) as HTMLElement | null;
    if (!interactive) return;

    if ((interactive as HTMLButtonElement).disabled) return;
    const mode = interactive.dataset.cyberSound;
    if (mode === 'custom' || mode === 'none') return;

    playCyberClick();
  };

  document.addEventListener('click', handleClick, true);
  return () => document.removeEventListener('click', handleClick, true);
}
