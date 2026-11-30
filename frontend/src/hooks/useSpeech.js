/**
 * useSpeech — Browser-native STT (SpeechRecognition) + TTS (SpeechSynthesis)
 *
 * STT:  Web Speech API's SpeechRecognition / webkitSpeechRecognition
 * TTS:  window.speechSynthesis with an auto-selected Hindi (hi-IN) or English (en-IN) voice
 *
 * Handles silence, timeouts, microphone permission errors, and unsupported browsers gracefully.
 */
import { useState, useRef, useCallback, useEffect } from 'react';

const LANG_CODE = {
  hi: 'hi-IN',
  en: 'en-IN',
};

const LISTEN_TIMEOUT_MS = 12000;

function formatSttError(errorCode, language) {
  const isHi = language === 'hi';
  switch (errorCode) {
    case 'no-speech':
      return isHi
        ? 'कोई आवाज़ नहीं सुनाई दी। कृपया "पुनः प्रयास" दबाकर स्पष्ट बोलें।'
        : 'No speech detected. Please tap Retry and speak clearly.';
    case 'not-allowed':
    case 'service-not-allowed':
      return isHi
        ? 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग में माइक की अनुमति दें या नीचे टाइप करें।'
        : 'Microphone permission denied. Please allow mic access in browser settings or type below.';
    case 'audio-capture':
      return isHi
        ? 'कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक जोड़ें या नीचे टाइप करें।'
        : 'No microphone found. Please connect a microphone or type below.';
    case 'network':
      return isHi
        ? 'स्पीच सेवा से कनेक्ट नहीं हो सका। कृपया पुनः प्रयास करें या टाइप करें।'
        : 'Speech service network error. Please retry or use text input.';
    case 'timeout':
      return isHi
        ? 'सुनने का समय समाप्त हो गया। कृपया पुनः प्रयास करें।'
        : 'Listening timed out due to silence. Please tap Retry and try again.';
    default:
      return isHi
        ? `आवाज़ पहचान में समस्या (${errorCode})। कृपया पुनः प्रयास करें या टाइप करें।`
        : `Speech recognition error (${errorCode}). Please retry or type below.`;
  }
}

export function useSpeech({ language = 'hi' } = {}) {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);

  const recognitionRef = useRef(null);
  const timeoutRef = useRef(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;
  const isSTTSupported = !!SpeechRecognition;
  const isTTSSupported = !!synthRef.current;
  const isSupported = { stt: isSTTSupported, tts: isTTSSupported };

  const clearListenTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Pre-warm voices list (Chrome loads voices asynchronously)
  useEffect(() => {
    const synth = synthRef.current;
    if (!synth) return;
    const noop = () => synth.getVoices();
    noop();
    synth.addEventListener?.('voiceschanged', noop);
    return () => synth.removeEventListener?.('voiceschanged', noop);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      clearListenTimeout();
      recognitionRef.current?.abort();
      synthRef.current?.cancel();
    };
  }, [clearListenTimeout]);

  // Stop active listening and clear stale transcript if language switches
  useEffect(() => {
    if (isListening) {
      clearListenTimeout();
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    setTranscript('');
    setError(null);
    setErrorCode(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const clearError = useCallback(() => {
    setError(null);
    setErrorCode(null);
  }, []);

  // ── STT — start listening ─────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (!isSTTSupported) {
      setErrorCode('unsupported');
      setError(
        language === 'hi'
          ? 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया Chrome/Edge खोलें या नीचे टाइप करें।'
          : 'Voice input is not supported in this browser. Open in Chrome/Edge or use text input below.'
      );
      return;
    }

    clearListenTimeout();
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore if already stopped
    }

    setError(null);
    setErrorCode(null);
    setTranscript('');

    const rec = new SpeechRecognition();
    rec.lang = LANG_CODE[language] || 'hi-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let receivedSpeech = false;

    const resetSilenceTimer = () => {
      clearListenTimeout();
      timeoutRef.current = setTimeout(() => {
        if (!receivedSpeech) {
          setErrorCode('timeout');
          setError(formatSttError('timeout', language));
        }
        try {
          rec.stop();
        } catch {
          setIsListening(false);
        }
      }, LISTEN_TIMEOUT_MS);
    };

    rec.onstart = () => {
      setIsListening(true);
      resetSilenceTimer();
    };

    rec.onresult = (e) => {
      receivedSpeech = true;
      resetSilenceTimer();
      let interim = '';
      let final = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += text;
        else interim += text;
      }
      setTranscript(final || interim);
    };

    rec.onerror = (e) => {
      clearListenTimeout();
      if (e.error !== 'aborted') {
        setErrorCode(e.error);
        setError(formatSttError(e.error, language));
      }
      setIsListening(false);
    };

    rec.onend = () => {
      clearListenTimeout();
      setIsListening(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      clearListenTimeout();
      setErrorCode('start-failed');
      setError(formatSttError(err?.name || 'start-failed', language));
      setIsListening(false);
    }
  }, [isSTTSupported, language, SpeechRecognition, clearListenTimeout]);

  // ── STT — stop listening ──────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    clearListenTimeout();
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, [clearListenTimeout]);

  // ── TTS — speak text ──────────────────────────────────────────────────────
  const speak = useCallback(
    (text, { onEnd } = {}) => {
      if (!isTTSSupported || !text) return;
      synthRef.current.cancel();

      const utter = new SpeechSynthesisUtterance(text);
      const targetLang = LANG_CODE[language] || 'hi-IN';
      utter.lang = targetLang;
      utter.rate = 0.95;
      utter.pitch = 1.05;

      const voices = synthRef.current.getVoices();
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
    langCode: LANG_CODE[language] || 'hi-IN',
    // TTS
    speak,
    cancelSpeech,
    isSpeaking,
    // State
    error,
    errorCode,
    clearError,
    isSupported,
  };
}
