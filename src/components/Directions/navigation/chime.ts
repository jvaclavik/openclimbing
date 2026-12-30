const FREQUENCY = 784; // G5
const VOLUME = 0.2;
const ATTACK = 0.02;
const DURATION = 0.6;
/** seconds between the beginnings of repeated beeps */
const INTERVAL = 0.45;

let context: AudioContext | undefined;

/** Browsers allow the sound only when this is first called by a click. */
export const unlockChime = () => {
  if (!window.AudioContext) return undefined;
  context ??= new AudioContext();
  // iOS suspends it also later, eg. by a phone call
  return context.state === 'running' ? Promise.resolve() : context.resume();
};

/** One soft beep, which fades out. */
const beep = (audio: AudioContext, start: number) => {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(VOLUME, start + ATTACK);
  gain.gain.exponentialRampToValueAtTime(0.001, start + DURATION);
  gain.connect(audio.destination);

  const oscillator = audio.createOscillator();
  oscillator.frequency.value = FREQUENCY;
  oscillator.connect(gain);
  oscillator.start(start);
  oscillator.stop(start + DURATION);
};

export const playChime = async (count = 1) => {
  try {
    await unlockChime();
  } catch {
    return; // not allowed, the navigation works without it
  }
  if (!context) return;

  const start = context.currentTime;
  for (let i = 0; i < count; i++) beep(context, start + i * INTERVAL);
};
