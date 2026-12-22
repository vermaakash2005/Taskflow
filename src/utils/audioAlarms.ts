import type { AlarmSoundId } from '../types/taskflow';

export interface AlarmSoundOption {
  id: AlarmSoundId;
  label: string;
  description: string;
}

export const ALARM_SOUND_OPTIONS: AlarmSoundOption[] = [
  { id: 'chime', label: 'Warm Chime', description: 'Two-note gentle harmonic chime' },
  { id: 'crystal', label: 'Crystal Bell', description: 'Clear high-register bell arpeggio' },
  { id: 'pulse', label: 'Soft Pulse', description: 'Calm rhythmic double pulse' },
  { id: 'gong', label: 'Focus Gong', description: 'Deep resonant singing bowl tone' },
  { id: 'digital', label: 'Digital Alert', description: 'Crisp three-tone productivity beep' },
];

let sharedAudioCtx: AudioContext | null = null;
let userHasInteracted = false;

export function markUserAudioInteraction(): void {
  userHasInteracted = true;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number
) {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.01, peakGain), start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/**
 * Plays synthesized Web Audio API alarm sound.
 * Respects browser autoplay rules: only plays if user has interacted or if `forcePreview` is true (triggered directly by button click).
 */
export function playAlarmSound(
  soundId: AlarmSoundId,
  volume: number = 0.65,
  forcePreview: boolean = false
): boolean {
  if (!forcePreview && !userHasInteracted) {
    return false;
  }
  const ctx = getAudioContext();
  if (!ctx) return false;

  const vol = Math.max(0.05, Math.min(1, volume)) * 0.35;

  try {
    switch (soundId) {
      case 'chime':
        playTone(ctx, 523.25, 0, 0.45, 'sine', vol);
        playTone(ctx, 659.25, 0.16, 0.6, 'sine', vol * 0.9);
        playTone(ctx, 783.99, 0.34, 0.75, 'triangle', vol * 0.7);
        break;
      case 'crystal':
        playTone(ctx, 880, 0, 0.35, 'sine', vol * 0.85);
        playTone(ctx, 1174.66, 0.12, 0.45, 'sine', vol * 0.8);
        playTone(ctx, 1318.51, 0.24, 0.65, 'sine', vol * 0.7);
        break;
      case 'pulse':
        playTone(ctx, 440, 0, 0.22, 'triangle', vol);
        playTone(ctx, 440, 0.3, 0.22, 'triangle', vol);
        playTone(ctx, 554.37, 0.6, 0.4, 'sine', vol * 0.9);
        break;
      case 'gong':
        playTone(ctx, 220, 0, 1.35, 'sine', vol);
        playTone(ctx, 329.63, 0.02, 1.0, 'sine', vol * 0.45);
        playTone(ctx, 440, 0.04, 0.85, 'triangle', vol * 0.25);
        break;
      case 'digital':
        playTone(ctx, 987.77, 0, 0.12, 'square', vol * 0.45);
        playTone(ctx, 987.77, 0.16, 0.12, 'square', vol * 0.45);
        playTone(ctx, 1318.51, 0.32, 0.26, 'square', vol * 0.5);
        break;
    }
    return true;
  } catch {
    return false;
  }
}

export function playCompletionTick(): void {
  if (!userHasInteracted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, 587.33, 0, 0.12, 'sine', 0.12);
    playTone(ctx, 880, 0.06, 0.18, 'sine', 0.1);
  } catch {
    // Ignore audio errors
  }
}
