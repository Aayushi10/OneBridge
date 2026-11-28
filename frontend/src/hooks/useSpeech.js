/**
 * useSpeech — Browser-native STT (SpeechRecognition) + TTS (SpeechSynthesis)
 *
 * STT:  Web Speech API's SpeechRecognition / webkitSpeechRecognition
 * TTS:  window.speechSynthesis with an auto-selected Hindi or English voice
 *
 * Usage:
 *   const { startListening, stopListening, speak, cancelSpeech,
 *           isListening, isSpeaking, transcript, error, isSupported } = useSpeech({ language });
 */
import { useState, useRef, useCallback, useEffect } from 'react';

// Which Web Speech API lang code to use per UI language
const LANG_CODE = {
  hi: 'hi-IN',
  en: 'en-IN',
};

export function useSpeech({ language = 'hi' } = {}) {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // ── Browser support ───────────────────────────────────────────────────────
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const isSTTSupported = !!SpeechRecognition;
  const isTTSSupported = !!synthRef.current;
  const isSupported = { stt: isSTTSupported, tts: isTTSSupported };

  // ── Clean up on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      synthRef.current?.cancel();
    };
  }, []);

  // ── STT — start listening ─────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (!isSTTSupported) {
      setError('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    setError(null);
    setTranscript('');

    const rec = new SpeechRecognition();
    rec.lang = LANG_CODE[language] || 'hi-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => setIsListening(true);

    rec.onresult = (e) => {
      let interim = '';
      let final = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      setTranscript(final || interim);
    };

    rec.onerror = (e) => {
      setError(e.error === 'no-speech' ? 'No speech detected. Please try again.' : `STT error: ${e.error}`);
      setIsListening(false);
    };

    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    rec.start();
  }, [isSTTSupported, language, SpeechRecognition]);

  // ── STT — stop listening ──────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // ── TTS — speak text ──────────────────────────────────────────────────────
  const speak = useCallback(
    (text, { onEnd } = {}) => {
      if (!isTTSSupported || !text) return;
      synthRef.current.cancel(); // stop any current speech first

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = LANG_CODE[language] || 'hi-IN';
      utter.rate = 0.95;
      utter.pitch = 1.05;

      // Try to pick a matching voice
      const voices = synthRef.current.getVoices();
      const targetLang = LANG_CODE[language] || 'hi-IN';
      const best =
        voices.find((v) => v.lang === targetLang) ||
        voices.find((v) => v.lang.startsWith(targetLang.split('-')[0])) ||
        null;
      if (best) utter.voice = best;

      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => {
        setIsSpeaking(false);
        onEnd?.();
      };
      utter.onerror = () => setIsSpeaking(false);

      synthRef.current.speak(utter);
    },
    [isTTSSupported, language]
  );

  const cancelSpeech = useCallback(() => {
    synthRef.current?.cancel();
    setIsSpeaking(false);
  }, []);

  return {
    // STT
    startListening,
    stopListening,
    isListening,
    transcript,
    // TTS
    speak,
    cancelSpeech,
    isSpeaking,
    // State
    error,
    isSupported,
  };
}
