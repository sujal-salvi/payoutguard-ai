// frontend/src/lib/speech.ts - Web Speech API for Multilingual Voice Queries
import { SupportedLang } from '../i18n';

const BCP47_LANGUAGE_MAP: Record<SupportedLang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export interface SpeechRecognitionOptions {
  lang?: SupportedLang;
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (err: any) => void;
  onEnd?: () => void;
}

export function startSpeechRecognition({
  lang = 'en',
  onInterim,
  onFinal,
  onError,
  onEnd,
}: SpeechRecognitionOptions) {
  const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRecognitionClass) return null;

  try {
    const recognition = new SpeechRecognitionClass();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = BCP47_LANGUAGE_MAP[lang] || 'en-IN';

    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          if (onFinal) onFinal(event.results[i][0].transcript);
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      if (interim && onInterim) onInterim(interim);
    };

    if (onError) recognition.onerror = onError;
    if (onEnd) recognition.onend = onEnd;

    recognition.start();
    return recognition;
  } catch (err) {
    if (onError) onError(err);
    return null;
  }
}
