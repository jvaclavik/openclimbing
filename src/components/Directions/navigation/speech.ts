import { intl } from '../../../services/intl';

export const stopSpeaking = () => {
  window.speechSynthesis?.cancel();
};

export const speak = (text: string) => {
  if (!window.speechSynthesis || !text) return;
  stopSpeaking(); // an outdated instruction is worse than none
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = intl.lang || 'en';
  window.speechSynthesis.speak(utterance);
};
