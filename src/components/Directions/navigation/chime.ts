const FREQUENCY = 784; // G5
const VOLUME = 0.2;
const ATTACK = 0.02;
const DURATION = 0.6;

let context: AudioContext | undefined;

/** Browsers allow the sound only when this is first called by a click. */
export const unlockChime = () => {
  if (!window.AudioContext) return undefined;
  context ??= new AudioContext();
  // iOS suspends it also later, eg. by a phone call
  return context.state === 'running' ? Promise.resolve() : context.resume();
};

/** One soft beep, which fades out. */
export const playChime = async () => {
  try {
    await unlockChime();
  } catch {
    return; // not allowed, the navigation works without it
  }
  if (!context) return;

  const start = context.currentTime;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(VOLUME, start + ATTACK);
  gain.gain.exponentialRampToValueAtTime(0.001, start + DURATION);
  gain.connect(context.destination);

  const oscillator = context.createOscillator();
  oscillator.frequency.value = FREQUENCY;
  oscillator.connect(gain);
  oscillator.start(start);
  oscillator.stop(start + DURATION);
};
