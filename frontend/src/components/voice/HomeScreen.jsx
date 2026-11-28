import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, Keyboard, Send, RotateCcw, Sparkles, ArrowUpRight, FileText, Compass, Volume2, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSpeech } from '../../hooks/useSpeech';
import { sendChat } from '../../services/api';
import ConversationView from '../conversation/ConversationView';

function WaveformBars() {
  return (
    <div className="flex items-center gap-1 h-7" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div key={i} className="wave-bar" style={{ animationDelay: `${(i - 1) * 0.1}s` }} />
      ))}
    </div>
  );
}

function VoiceOrb({ voiceState, onClick, size = 'md', t }) {
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';

  const label = {
    idle: t('बोलने के लिए माइक दबाएं', 'Tap to speak'),
    listening: t('सुन रहा है... रोकने के लिए दबाएं', 'Listening... tap to stop'),
    processing: t('समझ रहा है...', 'Thinking...'),
    responding: t('जवाब दे रहा है...', 'Speaking...'),
  }[voiceState] || t('बोलने के लिए माइक दबाएं', 'Tap to speak');

  const btnSize = size === 'lg' ? 'w-24 h-24' : 'w-14 h-14';
  const iconSize = size === 'lg' ? 'w-9 h-9' : 'w-6 h-6';
  const ringSize = size === 'lg' ? 'w-28 h-28' : 'w-16 h-16';

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative flex items-center justify-center">
        {isListening && (
          <>
            <div className={`pulse-ring ${ringSize} border-2 border-rose-400/60`} style={{ animationDelay: '0s' }} />
            <div className={`pulse-ring ${ringSize} border-2 border-rose-300/40`} style={{ animationDelay: '0.6s' }} />
          </>
        )}
        {voiceState === 'idle' && size === 'lg' && (
          <div className="absolute w-28 h-28 rounded-full bg-indigo-500/10 blur-xl pointer-events-none" />
        )}
        <button
          onClick={onClick}
          disabled={isProcessing}
          className={`relative z-10 ${btnSize} rounded-full text-white flex items-center justify-center
            transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-75
            focus:outline-none focus:ring-4 focus:ring-indigo-500/30 shadow-lg ${
              isListening
                ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/30'
                : isProcessing
                ? 'bg-slate-800 shadow-slate-800/20'
                : 'bg-gradient-to-br from-indigo-600 to-violet-600 shadow-indigo-600/30'
            }`}
          aria-label={label}
          aria-pressed={isListening}
        >
          {isListening ? (
            <Square className={`${size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'} fill-current`} />
          ) : isProcessing ? (
            <Loader2 className={`${iconSize} animate-spin`} />
          ) : (
            <Mic className={iconSize} />
          )}
        </button>
      </div>
      <span
        className={`text-xs font-medium tracking-tight ${
          isListening ? 'text-rose-600 font-semibold' : 'text-slate-500'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export default function HomeScreen() {
  const {
    language, t, addMessage, voiceState, setVoiceState,
    setShowNoticeScanner, conversation,
    clearConversation, setActiveTab, setUserProfile,
    ttsEnabled,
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
          `क्षमा करें, कुछ तकनीकी समस्या आई। कृपया दोबारा प्रयास करें। (${err.message})`,
          `Sorry, something went wrong. Please try again. (${err.message})`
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
        setSttError(t(
          'आपका ब्राउज़र वॉइस इनपुट सपोर्ट नहीं करता। कृपया Chrome/Edge इस्तेमाल करें या नीचे टाइप करें।',
          'Voice input requires Chrome or Edge. You can type your message below.'
        ));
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
    speakIfEnabled(t(
      'कृपया सही जानकारी बोलकर या लिखकर बताएं।',
      'Please tell me or type the corrected details.'
    ));
  };

  const hasConversation = conversation.length > 0;

  const livePrompts = [
    {
      title: t('विधवा पेंशन पात्रता', 'Widow Pension Check'),
      query: language === 'hi'
        ? 'मेरी उम्र 62 साल है, मैं सातारा में रहती हूँ, मेरे पति नहीं हैं'
        : 'I am 62 years old, living in Satara, my husband passed away',
    },
    {
      title: t('किसान सहायता योजना', 'Farmer Welfare Schemes'),
      query: language === 'hi'
        ? 'मैं नाशिक का किसान हूँ, मेरे पास 2 एकड़ जमीन है'
        : 'I am a farmer in Nashik with 2 acres of land',
    },
  ];

  // ── EMPTY STATE: AIRY AI VOICE WORKSPACE ────────────────────────────────────
  if (!hasConversation) {
    return (
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center space-y-8">
          {/* Pill Badge + Hero Copy */}
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {t('वॉइस-फर्स्ट नागरिक सेवा', 'Voice-First Public Services')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t('बोलकर सरकारी योजनाएं जानें', 'Access civic schemes just by speaking')}
            </h2>
            <p className="text-sm sm:text-base text-slate-500 max-w-lg mx-auto leading-relaxed">
              {t(
                'कोई लंबा फॉर्म नहीं, कोई जटिल वेबसाइट नहीं। हिंदी या अंग्रेजी में अपनी बात कहें।',
                'Skip the paperwork and complex portals. Speak naturally in Hindi, Hinglish, or English.'
              )}
            </p>
          </div>

          {/* Center Voice Orb */}
          <div className="py-2 flex flex-col items-center gap-4 w-full">
            {sttError && (
              <div className="w-full max-w-md bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 text-xs text-rose-700">
                {sttError}
              </div>
            )}

            {isListening && (
              <div className="flex flex-col items-center gap-2 animate-fade-in">
                <WaveformBars />
                {transcript && (
                  <p className="bg-white border border-slate-200 shadow-sm rounded-xl px-4 py-2 text-sm text-slate-800 font-medium max-w-md">
                    “{transcript}”
                  </p>
                )}
              </div>
            )}

            <VoiceOrb voiceState={voiceState} onClick={handleMicClick} size="lg" t={t} />

            {/* Subtle Type Fallback */}
            {!showKeyboard ? (
              <button
                onClick={() => {
                  setShowKeyboard(true);
                  setTimeout(() => inputRef.current?.focus(), 100);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-600 transition-colors"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>{t('लिखकर पूछें', 'Type instead')}</span>
              </button>
            ) : (
              <div className="w-full max-w-lg flex gap-2 animate-fade-in">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                  placeholder={t('अपना सवाल लिखें...', 'Type your question...')}
                  className="input-field flex-1"
                  disabled={voiceState === 'processing'}
                />
                <button
                  onClick={() => handleSendText()}
                  disabled={!inputText.trim() || voiceState === 'processing'}
                  className="btn-primary px-4"
                  aria-label={t('भेजें', 'Send')}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Starter Prompts + Quick Tools */}
          <div className="w-full space-y-3 pt-2">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t('बोलकर आज़माएं या क्लिक करें', 'Try saying or tap an example')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {livePrompts.map((item, i) => (
                <button
                  key={i}
                  onClick={() => handleSendText(item.query)}
                  disabled={voiceState !== 'idle'}
                  className="group bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-md rounded-2xl p-4 transition-all flex flex-col justify-between gap-2 disabled:opacity-50"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-semibold text-indigo-600">{item.title}</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">“{item.query}”</p>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setShowNoticeScanner(true)}
                className="btn-secondary text-xs py-2 px-4 rounded-full"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t('सरकारी नोटिस समझें', 'Explain a Notice')}</span>
              </button>
              <button
                onClick={() => setActiveTab('discover')}
                className="btn-secondary text-xs py-2 px-4 rounded-full"
              >
                <Compass className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t('सभी योजनाएं देखें', 'Browse All Schemes')}</span>
              </button>
            </div>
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

      {/* Floating Voice Command Dock */}
      <div className="px-4 pb-4 pt-2 flex-shrink-0">
        <div className="max-w-2xl mx-auto bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-2xl shadow-lg px-4 py-3 space-y-2.5">
          {sttError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 text-xs text-rose-700">
              {sttError}
            </div>
          )}

          {isListening && (
            <div className="flex flex-col items-center gap-1 animate-fade-in">
              <WaveformBars />
              {transcript && (
                <p className="text-xs text-slate-700 font-medium text-center">“{transcript}”</p>
              )}
            </div>
          )}

          {isSpeaking && (
            <div className="flex items-center justify-center gap-2 text-xs text-indigo-600 font-medium">
              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
              <span>{t('बोल रहा है...', 'Speaking...')}</span>
              <button onClick={cancelSpeech} className="underline text-slate-500 hover:text-slate-700 ml-1">
                {t('रोकें', 'Stop')}
              </button>
            </div>
          )}

          {showKeyboard && (
            <div className="flex gap-2 animate-fade-in">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                placeholder={t('संदेश लिखें...', 'Type a message...')}
                className="input-field flex-1"
                disabled={voiceState === 'processing'}
              />
              <button
                onClick={() => handleSendText()}
                disabled={!inputText.trim() || voiceState === 'processing'}
                className="btn-primary px-4"
                aria-label={t('भेजें', 'Send')}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              onClick={clearConversation}
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors"
              title={t('नई बातचीत', 'New conversation')}
              aria-label={t('नई बातचीत', 'New conversation')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <VoiceOrb voiceState={voiceState} onClick={handleMicClick} size="md" t={t} />

            <button
              onClick={() => {
                setShowKeyboard((v) => !v);
                if (!showKeyboard) setTimeout(() => inputRef.current?.focus(), 100);
              }}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                showKeyboard ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
              title={t('कीबोर्ड', 'Toggle keyboard')}
              aria-label={t('कीबोर्ड', 'Toggle keyboard')}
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
