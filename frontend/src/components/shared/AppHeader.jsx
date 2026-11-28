import React from 'react';
import { Volume2, VolumeX, FileText, User, Sparkles, Languages } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function AppHeader() {
  const {
    language, setLanguage,
    setShowNoticeScanner,
    setShowProfileModal,
    userProfile,
    ttsEnabled, setTtsEnabled,
    t,
  } = useApp();

  const hasProfile = Object.values(userProfile || {}).some(Boolean);

  return (
    <header className="md:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center gap-3 z-30" role="banner">
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white flex-shrink-0 shadow-sm">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <span className="font-bold text-slate-900 text-base tracking-tight leading-none block">OneBridge</span>
          <p className="text-slate-500 text-[11px] leading-none mt-0.5 truncate">
            {t('वॉइस नागरिक सहायक', 'Voice Civic AI')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          onClick={() => setTtsEnabled((v) => !v)}
          className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
            ttsEnabled
              ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
              : 'bg-slate-50 border-slate-200 text-slate-400'
          }`}
          aria-label={ttsEnabled ? 'Mute voice replies' : 'Enable voice replies'}
        >
          {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          onClick={() => setLanguage((l) => (l === 'hi' ? 'en' : 'hi'))}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 h-9 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
          aria-label="Toggle language"
        >
          <Languages className="w-3.5 h-3.5 text-indigo-600" />
          <span>{language === 'hi' ? 'EN' : 'हिं'}</span>
        </button>

        <button
          onClick={() => setShowNoticeScanner(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 h-9 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          aria-label={t('नोटिस स्कैन करें', 'Scan Notice')}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t('नोटिस', 'Notice')}</span>
        </button>

        <button
          onClick={() => setShowProfileModal(true)}
          className="relative w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center justify-center transition-colors"
          aria-label={t('नागरिक प्रोफ़ाइल', 'Citizen Profile')}
        >
          <User className="w-4 h-4" />
          {hasProfile && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full" />
          )}
        </button>
      </div>
    </header>
  );
}
