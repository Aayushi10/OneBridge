import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, Keyboard, Send, RotateCcw, Loader2, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSpeech } from '../../hooks/useSpeech';
import { sendChat } from '../../services/api';
import ConversationView from '../conversation/ConversationView';

// ── Animated waveform bars ──────────────────────────────────────────────────
function WaveformBars({ active }) {
  return (
    <div className="flex items-end gap-[3px] h-8" aria-hidden="true">
      {[0.6, 1, 0.75, 1.1, 0.5, 0.9, 0.65, 1.0, 0.7].map((scale, i) => (
        <div
          key={i}
          className={`w-[3px] rounded-full transition-all ${active ? 'bg-rose-400' : 'bg-indigo-300'}`}
          style={{
            height: active ? `${scale * 28}px` : '6px',
            animation: active ? `wavePulse 0.8s ease-in-out ${i * 0.09}s infinite alternate` : 'none',
          }}
        />
      ))}
    </div>
  );
}

// ── Giant Voice Orb ─────────────────────────────────────────────────────────
function VoiceOrb({ voiceState, onClick }) {
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';
  const isResponding = voiceState === 'responding';

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Outermost ambient glow */}
      <div
        className={`absolute rounded-full transition-all duration-700 ${
          isListening
            ? 'w-56 h-56 bg-rose-500/10 blur-2xl'
            : isResponding
            ? 'w-56 h-56 bg-violet-500/10 blur-2xl'
            : 'w-48 h-48 bg-indigo-500/8 blur-2xl'
        }`}
      />

      {/* Pulse rings — listening */}
      {isListening && (
        <>
          <div className="pulse-ring w-44 h-44 border border-rose-400/40" style={{ animationDelay: '0s' }} />
          <div className="pulse-ring w-44 h-44 border border-rose-300/25" style={{ animationDelay: '0.5s' }} />
          <div className="pulse-ring w-44 h-44 border border-rose-200/15" style={{ animationDelay: '1s' }} />
        </>
      )}

      {/* Idle breathing ring */}
      {!isListening && !isProcessing && (
        <div className="absolute w-36 h-36 rounded-full bg-indigo-500/5 border border-indigo-400/15 animate-pulse" />
      )}

      {/* Orb button */}
      <button
        onClick={onClick}
        disabled={isProcessing}
        aria-label={
          isListening ? 'Stop listening' : isProcessing ? 'Processing' : 'Tap to speak'
        }
        className={`relative z-10 w-32 h-32 rounded-full text-white flex items-center justify-center
          transition-all duration-300 hover:scale-105 active:scale-95 disabled:opacity-70
          focus:outline-none focus:ring-4 focus:ring-indigo-400/30 shadow-2xl ${
            isListening
              ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/40'
              : isProcessing
              ? 'bg-slate-700 shadow-slate-700/20'
              : isResponding
              ? 'bg-gradient-to-br from-violet-600 to-purple-600 shadow-violet-600/40'
              : 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-600/40'
          }`}
      >
        {isListening ? (
          <Square className="w-10 h-10 fill-current" />
        ) : isProcessing ? (
          <Loader2 className="w-10 h-10 animate-spin" />
        ) : isResponding ? (
          <Volume2 className="w-10 h-10" />
        ) : (
          <Mic className="w-12 h-12" />
        )}
      </button>
    </div>
  );
}

// ── Quick prompt chip (icon only + 1 word) ─────────────────────────────────
const QUICK_PROMPTS = [
  { emoji: '👩', labelHi: 'विधवा', labelEn: 'Widow', queryHi: 'मेरी उम्र 62 साल है, मैं सातारा में रहती हूँ, मेरे पति नहीं हैं', queryEn: 'I am 62 years old, living in Satara, my husband passed away' },
  { emoji: '🌾', labelHi: 'किसान', labelEn: 'Farmer', queryHi: 'मैं नाशिक का किसान हूँ, 2 एकड़ जमीन है', queryEn: 'I am a farmer in Nashik with 2 acres of land' },
  { emoji: '🏠', labelHi: 'आवास', labelEn: 'Housing', queryHi: 'मुझे घर बनाने के लिए सरकारी मदद चाहिए', queryEn: 'I need government help to build a house' },
  { emoji: '👶', labelHi: 'बच्चा', labelEn: 'Child', queryHi: 'मेरे बच्चे की पढ़ाई के लिए स्कॉलरशिप चाहिए', queryEn: 'I need scholarship for my child\'s education' },
];

// ── Main HomeScreen ─────────────────────────────────────────────────────────
export default function HomeScreen() {
  const {
    language, t, addMessage, voiceState, setVoiceState,
    setShowNoticeScanner, conversation,
    clearConversation, setUserProfile,
    ttsEnabled, setTtsEnabled,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [sessionId] = useState(() => `ob-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [sttError, setSttError] = useState(null);
  const conversationEndRef = useRef(null);
  const inputRef = useRef(null);

  const {
    startListening, stopListening, isListening, transcript,
    speak, cancelSpeech, isSpeaking, error: speechError, isSupported,
  } = useSpeech({ language });

  const speakIfEnabled = useCallback((text) => {
    if (ttsEnabled && text) speak(text);
  }, [ttsEnabled, speak]);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  useEffect(() => {
    if (isListening) setVoiceState('listening');
  }, [isListening, setVoiceState]);

  useEffect(() => {
    if (!isListening && transcript && voiceState === 'listening') {
      handleSendText(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening, transcript]);

  useEffect(() => {
    if (speechError) setSttError(speechError);
  }, [speechError]);

  const handleSendText = useCallback(async (textOverride) => {
    const msg = (typeof textOverride === 'string' ? textOverride : inputText).trim();
    if (!msg) return;
    setInputText('');
    setSttError(null);
    setVoiceState('processing');
    addMessage({ type: 'user', text: msg });

    try {
      const data = await sendChat({ sessionId, transcript: msg, language });
      const mergedProfile = { ...(data.extracted_profile || {}), ...(data.confirmed_profile || {}) };
      setUserProfile({
        age: mergedProfile.age,
        district: mergedProfile.district,
        maritalStatus: mergedProfile.marital_status,
        occupation: mergedProfile.occupation,
        annualIncome: mergedProfile.annual_income,
        landholding: mergedProfile.landholding,
        gender: mergedProfile.gender,
        bplCard: mergedProfile.bpl_card,
      });

      setVoiceState('responding');

      if (data.reply_text) {
        addMessage({
          type: 'assistant',
          text: data.reply_text,
          extractedProfile: data.extracted_profile
            ? {
                age: data.extracted_profile.age,
                district: data.extracted_profile.district,
                maritalStatus: data.extracted_profile.marital_status,
                occupation: data.extracted_profile.occupation,
                landholding: data.extracted_profile.landholding,
              }
            : null,
        });
      }

      if (data.needs_confirmation && data.confirmation_prompt) {
        addMessage({ type: 'confirmation', text: data.confirmation_prompt });
        speakIfEnabled(data.confirmation_prompt);
      }

      if (data.matched_schemes?.length > 0) {
        addMessage({
          type: 'assistant',
          text: '',
          schemes: data.matched_schemes.map((s) => s.scheme_id),
          schemesData: data.matched_schemes,
        });
      }

      if (data.next_question && !data.needs_confirmation) {
        addMessage({ type: 'assistant', text: data.next_question });
        speakIfEnabled(`${data.reply_text || ''} ${data.next_question}`.trim());
      } else if (data.reply_text && !data.needs_confirmation) {
        speakIfEnabled(data.reply_text);
      }
    } catch (err) {
      addMessage({
        type: 'assistant',
        text: t(
          `क्षमा करें, कुछ समस्या आई। (${err.message})`,
          `Error: ${err.message}`
        ),
      });
    } finally {
      setVoiceState('idle');
    }
  }, [inputText, sessionId, language, addMessage, setVoiceState, setUserProfile, speakIfEnabled, t]);

  const handleMicClick = () => {
    cancelSpeech();
    if (voiceState === 'idle') {
      if (!isSupported.stt) {
        setSttError(t('Chrome/Edge में खोलें', 'Open in Chrome or Edge'));
        setShowKeyboard(true);
        return;
      }
      setSttError(null);
      startListening();
    } else if (voiceState === 'listening') {
      stopListening();
    }
  };

  const handleConfirmProfileMessage = () => {
    handleSendText(language === 'hi' ? 'हाँ, सही है' : 'Yes, correct');
  };

  const handleEditProfile = () => {
    setShowKeyboard(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const hasConversation = conversation.length > 0;

  // ── EMPTY STATE — full-viewport orb stage ─────────────────────────────────
  if (!hasConversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-between px-4 py-6 overflow-y-auto">
        {/* Top spacer + status bar */}
        <div className="w-full flex justify-end">
          <button
            onClick={() => setTtsEnabled(v => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              ttsEnabled ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 bg-slate-100'
            }`}
            aria-label={ttsEnabled ? 'Mute' : 'Unmute'}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Center — the Orb is everything */}
        <div className="flex flex-col items-center gap-6 flex-1 justify-center w-full">
          {/* Live transcript while listening */}
          <div className="h-10 flex items-center justify-center">
            {isListening ? (
              <div className="flex flex-col items-center gap-2 animate-fade-in">
                <WaveformBars active={true} />
                {transcript && (
                  <p className="text-sm text-slate-700 font-medium text-center max-w-xs">"{transcript}"</p>
                )}
              </div>
            ) : voiceState === 'processing' ? (
              <WaveformBars active={false} />
            ) : voiceState === 'responding' && isSpeaking ? (
              <div className="flex items-center gap-2">
                <WaveformBars active={true} />
                <button onClick={cancelSpeech} className="ml-2 text-slate-400 hover:text-rose-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : null}
          </div>

          {/* Error */}
          {sttError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-2 text-xs text-rose-700 max-w-xs text-center">
              {sttError}
            </div>
          )}

          {/* THE ORB */}
          <VoiceOrb voiceState={voiceState} onClick={handleMicClick} />

          {/* Keyboard fallback — tiny, below orb */}
          {showKeyboard ? (
            <div className="w-full max-w-sm flex gap-2 animate-fade-in">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                placeholder={t('लिखें...', 'Type...')}
                className="input-field flex-1 text-sm"
                disabled={voiceState === 'processing'}
                autoFocus
              />
              <button
                onClick={() => handleSendText()}
                disabled={!inputText.trim() || voiceState === 'processing'}
                className="btn-primary px-3"
                aria-label={t('भेजें', 'Send')}
              >
                <Send className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowKeyboard(false)}
                className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => { setShowKeyboard(true); setTimeout(() => inputRef.current?.focus(), 100); }}
              className="text-slate-400 hover:text-indigo-500 transition-colors"
              aria-label={t('कीबोर्ड', 'Type instead')}
            >
              <Keyboard className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Bottom — quick prompt chips, single row */}
        <div className="w-full max-w-sm">
          <div className="flex justify-center gap-3 flex-wrap">
            {QUICK_PROMPTS.map((p, i) => (
              <button
                key={i}
                onClick={() => handleSendText(language === 'hi' ? p.queryHi : p.queryEn)}
                disabled={voiceState !== 'idle'}
                className="flex flex-col items-center gap-1 group disabled:opacity-50 transition-opacity"
              >
                <span className="text-2xl">{p.emoji}</span>
                <span className="text-[11px] font-medium text-slate-500 group-hover:text-indigo-600 transition-colors">
                  {language === 'hi' ? p.labelHi : p.labelEn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── ACTIVE CONVERSATION STATE ───────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto scheme-scroll">
        <div className="max-w-3xl mx-auto w-full pb-4">
          <ConversationView
            onConfirmMessage={handleConfirmProfileMessage}
            onProfileEdit={handleEditProfile}
            onReplay={(txt) => speak(txt)}
          />
          <div ref={conversationEndRef} />
        </div>
      </div>

      {/* Compact floating dock */}
      <div className="px-4 pb-4 pt-2 flex-shrink-0">
        <div className="max-w-2xl mx-auto">
          {/* Error */}
          {sttError && (
            <div className="mb-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 text-xs text-rose-700 text-center">
              {sttError}
            </div>
          )}

          {/* Transcript / speaking indicator */}
          {isListening && (
            <div className="mb-2 flex flex-col items-center gap-1 animate-fade-in">
              <WaveformBars active={true} />
              {transcript && <p className="text-xs text-slate-600 text-center">"{transcript}"</p>}
            </div>
          )}

          {isSpeaking && (
            <div className="mb-2 flex items-center justify-center gap-2">
              <WaveformBars active={true} />
              <button onClick={cancelSpeech} className="text-slate-400 hover:text-rose-500 transition-colors ml-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Keyboard input */}
          {showKeyboard && (
            <div className="mb-2 flex gap-2 animate-fade-in">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                placeholder={t('लिखें...', 'Type...')}
                className="input-field flex-1 text-sm"
                disabled={voiceState === 'processing'}
              />
              <button
                onClick={() => handleSendText()}
                disabled={!inputText.trim() || voiceState === 'processing'}
                className="btn-primary px-3"
                aria-label={t('भेजें', 'Send')}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dock row: reset | ORB | keyboard */}
          <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-lg px-5 py-3 flex items-center justify-between">
            <button
              onClick={clearConversation}
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors"
              aria-label={t('नई बातचीत', 'New')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Smaller orb in conversation mode */}
            <div className="relative flex items-center justify-center">
              {isListening && (
                <>
                  <div className="pulse-ring w-16 h-16 border border-rose-400/40" style={{ animationDelay: '0s' }} />
                  <div className="pulse-ring w-16 h-16 border border-rose-300/25" style={{ animationDelay: '0.5s' }} />
                </>
              )}
              <button
                onClick={handleMicClick}
                disabled={voiceState === 'processing'}
                aria-label={isListening ? t('रोकें', 'Stop') : t('बोलें', 'Speak')}
                className={`relative z-10 w-14 h-14 rounded-full text-white flex items-center justify-center
                  transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-70
                  focus:outline-none focus:ring-4 focus:ring-indigo-400/30 shadow-lg ${
                    isListening
                      ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/40'
                      : voiceState === 'processing'
                      ? 'bg-slate-700'
                      : 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-600/30'
                  }`}
              >
                {isListening ? (
                  <Square className="w-5 h-5 fill-current" />
                ) : voiceState === 'processing' ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Mic className="w-6 h-6" />
                )}
              </button>
            </div>

            <button
              onClick={() => {
                setShowKeyboard(v => !v);
                if (!showKeyboard) setTimeout(() => inputRef.current?.focus(), 100);
              }}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                showKeyboard ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
              }`}
              aria-label={t('कीबोर्ड', 'Keyboard')}
              aria-pressed={showKeyboard}
            >
              <Keyboard className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
