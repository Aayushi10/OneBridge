import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { useSpeech } from '../../hooks/useSpeech';
import { sendChat } from '../../services/api';
import { demoConversations } from '../../data/mockData';
import ConversationView from '../conversation/ConversationView';

// ── Waveform animation shown while listening ──────────────────────────────────
function WaveformBars() {
  return (
    <div className="flex items-center gap-1.5 h-10" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div key={i} className="wave-bar" style={{ animationDelay: `${(i - 1) * 0.1}s` }} />
      ))}
    </div>
  );
}

// ── Mic button ────────────────────────────────────────────────────────────────
function MicButton({ voiceState, onClick }) {
  const stateConfig = {
    idle:       { label: 'टैप करें और बोलें', labelEn: 'Tap to Speak',     bg: 'bg-primary',      ring: 'ring-primary/30',      icon: '🎤' },
    listening:  { label: 'सुन रही हूँ...',      labelEn: 'Listening...',      bg: 'bg-red-500',      ring: 'ring-red-400/40',      icon: '🎙️' },
    processing: { label: 'समझ रही हूँ...',      labelEn: 'Processing...',     bg: 'bg-orange-500',   ring: 'ring-orange-400/40',   icon: '⏳' },
    responding: { label: 'जवाब दे रही हूँ...', labelEn: 'Responding...',     bg: 'bg-green-600',    ring: 'ring-green-400/40',    icon: '💬' },
  };
  const cfg = stateConfig[voiceState] || stateConfig.idle;

  return (
    <div className="relative flex items-center justify-center">
      {voiceState === 'listening' && (
        <>
          <div className="pulse-ring w-28 h-28 border-4 border-red-400 opacity-30" style={{ animationDelay: '0s' }} />
          <div className="pulse-ring w-28 h-28 border-4 border-red-300 opacity-20" style={{ animationDelay: '0.5s' }} />
        </>
      )}
      <button
        onClick={onClick}
        disabled={voiceState === 'processing'}
        className={`relative z-10 w-24 h-24 rounded-full ${cfg.bg} text-white text-4xl
          shadow-xl ring-4 ${cfg.ring} transition-all duration-300
          hover:scale-105 active:scale-95 disabled:opacity-70
          focus:outline-none focus:ring-8 focus:ring-blue-200`}
        aria-label={cfg.labelEn}
        aria-pressed={voiceState === 'listening'}
      >
        <span className="text-4xl">{cfg.icon}</span>
      </button>
    </div>
  );
}

// ── Main HomeScreen ───────────────────────────────────────────────────────────
export default function HomeScreen() {
  const {
    language, t, addMessage, voiceState, setVoiceState,
    confirmProfile, setShowNoticeScanner, conversation,
    clearConversation, setActiveTab, setUserProfile,
  } = useApp();

  const [inputText, setInputText]   = useState('');
  const [sessionId]                 = useState(() => `ob-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [sttError, setSttError]     = useState(null);
  const conversationEndRef          = useRef(null);

  const { startListening, stopListening, isListening, transcript, speak, isSpeaking, error: speechError, isSupported } = useSpeech({ language });

  // Auto-scroll conversation
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  // Keep voiceState in sync with STT state
  useEffect(() => {
    if (isListening) setVoiceState('listening');
  }, [isListening, setVoiceState]);

  // When STT finishes (isListening flips to false) and we have a transcript, send it
  useEffect(() => {
    if (!isListening && transcript && voiceState === 'listening') {
      handleSendText(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening, transcript]);

  // Bubble up speech errors
  useEffect(() => {
    if (speechError) setSttError(speechError);
  }, [speechError]);

  // ── Send text/voice turn to backend ────────────────────────────────────────
  const handleSendText = useCallback(async (text) => {
    const msg = (text || inputText).trim();
    if (!msg) return;
    setInputText('');
    setSttError(null);
    setVoiceState('processing');

    addMessage({ type: 'user', text: msg });

    try {
      const data = await sendChat({ sessionId, transcript: msg, language });

      // Sync profile into app context
      if (data.confirmed_profile) {
        const cp = data.confirmed_profile;
        setUserProfile({
          age:          cp.age,
          district:     cp.district,
          maritalStatus: cp.marital_status,
          occupation:   cp.occupation,
          annualIncome: cp.annual_income,
          landholding:  cp.landholding,
          gender:       cp.gender,
          bplCard:      cp.bpl_card,
        });
      }

      setVoiceState('responding');

      // 1. Assistant text bubble
      if (data.reply_text) {
        addMessage({
          type: 'assistant',
          text: data.reply_text,
          extractedProfile: data.extracted_profile
            ? {
                age:          data.extracted_profile.age,
                district:     data.extracted_profile.district,
                maritalStatus: data.extracted_profile.marital_status,
                occupation:   data.extracted_profile.occupation,
                landholding:  data.extracted_profile.landholding,
              }
            : null,
        });
      }

      // 2. Confirmation bubble
      if (data.needs_confirmation && data.confirmation_prompt) {
        addMessage({ type: 'confirmation', text: data.confirmation_prompt });
        speak(data.confirmation_prompt);
      }

      // 3. Scheme cards
      if (data.matched_schemes?.length > 0) {
        addMessage({
          type: 'assistant',
          text: '', // text already given above
          schemes: data.matched_schemes.map((s) => s.scheme_id),
          schemesData: data.matched_schemes,
        });
      }

      // 4. Follow-up question (spoken)
      if (data.next_question && !data.needs_confirmation) {
        addMessage({ type: 'assistant', text: data.next_question });
        speak(data.next_question);
      } else if (data.reply_text && !data.needs_confirmation) {
        speak(data.reply_text);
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
  }, [inputText, sessionId, language, addMessage, setVoiceState, setUserProfile, speak, t]);

  // ── Mic button click ────────────────────────────────────────────────────────
  const handleMicClick = () => {
    if (voiceState === 'idle') {
      if (!isSupported.stt) {
        setSttError(t(
          'आपका ब्राउज़र वॉइस इनपुट को सपोर्ट नहीं करता। कृपया Chrome या Edge इस्तेमाल करें।',
          'Your browser does not support voice input. Please use Chrome or Edge.'
        ));
        return;
      }
      setSttError(null);
      startListening();
    } else if (voiceState === 'listening') {
      stopListening();
    }
  };

  // ── Demo flows (use scripted mock data, not live backend) ──────────────────
  const simulateDemo = async (demoKey) => {
    const demo = demoConversations[demoKey];
    if (!demo) return;
    setVoiceState('listening');
    await new Promise((r) => setTimeout(r, 800));
    setVoiceState('processing');
    for (const msg of demo.messages) {
      await new Promise((r) => setTimeout(r, 1200));
      addMessage(msg);
    }
    setVoiceState('idle');
  };

  const hasConversation = conversation.length > 0;

  const quickActions = [
    { icon: '🔍', label: t('सरकारी योजनाएं', 'Government Schemes'),    action: () => setActiveTab('discover') },
    { icon: '🏛️', label: t('सरकारी सेवाएं', 'Government Services'),   action: () => setActiveTab('discover') },
    { icon: '📄', label: t('नोटिस समझें', 'Understand Notice'),          action: () => setShowNoticeScanner(true) },
    { icon: '📋', label: t('दस्तावेज़ खोजें', 'Find Documents'),         action: () => setActiveTab('services') },
  ];

  const demoButtons = [
    {
      emoji: '👩‍🦳',
      label: t('विधवा पेंशन — सातारा', 'Widow Pension — Satara'),
      subtitle: t('"मेरी उम्र 62 साल है, पति नहीं हैं..."', '"Meri umar 62 saal hai..."'),
      action: () => simulateDemo('widowPension'),
      color: 'border-purple-200 bg-purple-50 hover:bg-purple-100',
    },
    {
      emoji: '🌾',
      label: t('किसान योजना — नाशिक', 'Farmer Scheme — Nashik'),
      subtitle: t('"मैं नाशिक का किसान हूँ, 2 एकड़..."', '"Main Nashik ka kisan hoon..."'),
      action: () => simulateDemo('farmerQuery'),
      color: 'border-green-200 bg-green-50 hover:bg-green-100',
    },
    {
      emoji: '📮',
      label: t('पेंशन अस्वीकृति नोटिस', 'Pension Rejection Notice'),
      subtitle: t('सरकारी नोटिस की भाषा समझें', 'Understand a government notice'),
      action: () => setShowNoticeScanner(true),
      color: 'border-orange-200 bg-orange-50 hover:bg-orange-100',
    },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Conversation or Welcome */}
      {hasConversation ? (
        <div className="flex-1 overflow-hidden flex flex-col">
          <ConversationView />
          <div ref={conversationEndRef} />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
          {/* Welcome card */}
          <div className="card bg-gradient-to-br from-primary to-blue-800 text-white">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">🏛️</div>
              <div>
                <h2 className="font-bold text-lg leading-tight">
                  {t('नमस्कार! मैं OneBridge हूँ।', 'Namaskar! I am OneBridge.')}
                </h2>
                <p className="text-blue-200 text-sm mt-0.5">
                  {t('महाराष्ट्र सरकारी सेवा सहायक', 'Maharashtra Civic Services Assistant')}
                </p>
              </div>
            </div>
            <p className="text-blue-100 text-sm leading-relaxed">
              {t(
                'अपनी समस्या बताइए — आपको किस सरकारी योजना या सेवा के बारे में जानकारी चाहिए?',
                'Tell me your concern — which government scheme or service do you want to know about?'
              )}
            </p>
          </div>

          {/* Voice support hint */}
          {!isSupported.stt && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-xs text-yellow-800">
              ⚠️ {t(
                'आपका ब्राउज़र वॉइस इनपुट सपोर्ट नहीं करता। कृपया Chrome या Edge इस्तेमाल करें।',
                'Your browser does not support voice input. Please use Chrome or Edge.'
              )}
            </div>
          )}

          {/* Quick Actions */}
          <div>
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3 px-1">
              {t('त्वरित सहायता', 'Quick Actions')}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action, i) => (
                <button key={i} onClick={action.action} className="card-hover text-left p-4 flex flex-col gap-2">
                  <span className="text-2xl">{action.icon}</span>
                  <span className="font-semibold text-primary text-sm leading-tight">{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Demo Buttons */}
          <div>
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3 px-1">
              {t('नमूना प्रश्न देखें', 'Try a Sample Query')}
            </h3>
            <div className="space-y-2.5">
              {demoButtons.map((demo, i) => (
                <button
                  key={i} onClick={demo.action} disabled={voiceState !== 'idle'}
                  className={`w-full border-2 rounded-2xl p-4 text-left transition-all duration-200 disabled:opacity-50 ${demo.color}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl flex-shrink-0">{demo.emoji}</span>
                    <div>
                      <p className="font-semibold text-gray-800 text-sm">{demo.label}</p>
                      <p className="text-gray-500 text-xs mt-0.5 italic">{demo.subtitle}</p>
                    </div>
                    <span className="ml-auto text-gray-400">▶</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Voice & Input Area */}
      <div className="bg-white border-t border-gray-100 px-4 pb-2 pt-4 space-y-3">
        {/* STT error */}
        {sttError && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-700 animate-fade-in">
            ⚠️ {sttError}
          </div>
        )}

        {/* Live interim transcript while listening */}
        {isListening && transcript && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 text-sm text-blue-800 italic animate-fade-in">
            🎙️ {transcript}
          </div>
        )}

        {/* State indicator */}
        {voiceState !== 'idle' && (
          <div className="flex items-center justify-center gap-3 py-1 animate-fade-in">
            {voiceState === 'listening' && <WaveformBars />}
            <span className="text-sm font-medium text-gray-500">
              {voiceState === 'listening'  && t('सुन रही हूँ...', 'Listening...')}
              {voiceState === 'processing' && (
                <span className="flex items-center gap-2">
                  <span className="inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  {t('समझ रही हूँ...', 'Processing...')}
                </span>
              )}
              {voiceState === 'responding' && t('जवाब दे रही हूँ...', 'Responding...')}
            </span>
          </div>
        )}

        {/* Speaking indicator */}
        {isSpeaking && (
          <div className="flex items-center justify-center gap-2 text-xs text-green-700 animate-fade-in">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            {t('बोल रही हूँ...', 'Speaking...')}
          </div>
        )}

        {/* Mic + Text Input row */}
        <div className="flex items-center gap-3">
          <MicButton voiceState={voiceState} onClick={handleMicClick} />
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                placeholder={t('या यहाँ टाइप करें...', 'Or type here...')}
                className="input-field flex-1 py-2.5 text-sm"
                aria-label={t('संदेश टाइप करें', 'Type a message')}
                disabled={voiceState === 'processing'}
              />
              <button
                onClick={() => handleSendText()}
                disabled={!inputText.trim() || voiceState === 'processing'}
                className="bg-primary text-white px-4 py-2.5 rounded-xl disabled:opacity-50 hover:bg-blue-900 transition-colors"
                aria-label={t('भेजें', 'Send')}
              >
                ➤
              </button>
            </div>
            {hasConversation && (
              <button
                onClick={clearConversation}
                className="text-xs text-gray-400 hover:text-red-500 transition-colors text-left"
              >
                🗑️ {t('बातचीत साफ करें', 'Clear conversation')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
