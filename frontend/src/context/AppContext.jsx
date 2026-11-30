import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('ob_language');
      return saved === 'en' || saved === 'hi' ? saved : 'hi';
    } catch {
      return 'hi';
    }
  }); // 'hi' | 'en'

  useEffect(() => {
    try {
      localStorage.setItem('ob_language', language);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);
  const [activeTab, setActiveTab] = useState('home');
  const [conversation, setConversation] = useState([]);
  const [userProfile, setUserProfile] = useState({});
  const [profileConfirmed, setProfileConfirmed] = useState(false);
  const [voiceState, setVoiceState] = useState('idle'); // idle | listening | processing | responding
  const [showNoticeScanner, setShowNoticeScanner] = useState(false);
  const [showSchemeDetail, setShowSchemeDetail] = useState(null);
  const [showServiceDetail, setShowServiceDetail] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  // Persisted state
  const [savedSchemes, setSavedSchemes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ob_saved_schemes') || '[]'); } catch { return []; }
  });
  const [checklist, setChecklist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ob_checklist') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    localStorage.setItem('ob_saved_schemes', JSON.stringify(savedSchemes));
  }, [savedSchemes]);

  useEffect(() => {
    localStorage.setItem('ob_checklist', JSON.stringify(checklist));
  }, [checklist]);

  const saveScheme = (schemeId) => {
    setSavedSchemes(prev => prev.includes(schemeId) ? prev : [...prev, schemeId]);
  };

  const unsaveScheme = (schemeId) => {
    setSavedSchemes(prev => prev.filter(id => id !== schemeId));
  };

  const toggleDoc = (schemeId, docName) => {
    setChecklist(prev => {
      const schemeChecks = prev[schemeId] || {};
      return { ...prev, [schemeId]: { ...schemeChecks, [docName]: !schemeChecks[docName] } };
    });
  };

  const addMessage = (msg) => {
    setConversation(prev => [...prev, { ...msg, id: Date.now() + Math.random(), time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) }]);
  };

  const upsertConfirmation = (text) => {
    setConversation(prev => {
      const idx = prev.findIndex(m => m.type === 'confirmation' && !m.confirmed);
      const entry = {
        type: 'confirmation',
        text,
        confirmed: false,
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], text };
        return next;
      }
      return [...prev, entry];
    });
  };

  const markConfirmationsDone = () => {
    setConversation(prev =>
      prev.map(m => (m.type === 'confirmation' && !m.confirmed ? { ...m, confirmed: true } : m))
    );
  };

  const updateProfile = (updates) => {
    setUserProfile(prev => ({ ...prev, ...updates }));
  };

  const confirmProfile = () => {
    setProfileConfirmed(true);
  };

  const clearConversation = () => {
    if (window.confirm(language === 'hi' ? 'क्या आप बातचीत साफ करना चाहते हैं?' : 'Clear the conversation?')) {
      setConversation([]);
      setUserProfile({});
      setProfileConfirmed(false);
      setVoiceState('idle');
    }
  };

  const t = (hi, en) => language === 'hi' ? hi : en;

  return (
    <AppContext.Provider value={{
      language, setLanguage, t,
      activeTab, setActiveTab,
      conversation, addMessage, upsertConfirmation, markConfirmationsDone, clearConversation,
      userProfile, updateProfile, profileConfirmed, confirmProfile, setUserProfile,
      voiceState, setVoiceState,
      showNoticeScanner, setShowNoticeScanner,
      showSchemeDetail, setShowSchemeDetail,
      showServiceDetail, setShowServiceDetail,
      showProfileModal, setShowProfileModal,
      ttsEnabled, setTtsEnabled,
      savedSchemes, saveScheme, unsaveScheme,
      checklist, toggleDoc,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
