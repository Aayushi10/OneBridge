import React from 'react';
import { FileText, User, Volume2, VolumeX, Sparkles, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export default function AppHeader() {
  const {
    language, setLanguage,
    ttsEnabled, setTtsEnabled,
    setShowNoticeScanner,
    setShowProfileModal,
    userProfile,
  } = useApp();

  const { canInstall, promptInstall } = usePWAInstall();

  const hasProfile = userProfile && Object.values(userProfile || {}).some(Boolean);

  return (
    <header className="md:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center gap-3 z-30" role="banner">
      {/* Logo */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white flex-shrink-0 shadow-sm">
          <Sparkles className="w-4 h-4" />
        </div>
        <span className="font-bold text-slate-900 text-base tracking-tight">OneBridge</span>
      </div>

      {/* Controls — icon-only except lang toggle */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {/* Install App */}
        {canInstall && (
          <button
            onClick={promptInstall}
            className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center transition-colors hover:bg-indigo-100"
            aria-label="Install App"
            title="Install App"
          >
            <Download className="w-4 h-4" />
          </button>
        )}
        {/* TTS */}
        <button
          onClick={() => setTtsEnabled(v => !v)}
          className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
            ttsEnabled ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-50 border-slate-200 text-slate-400'
          }`}
          aria-label={ttsEnabled ? 'Mute' : 'Unmute'}
        >
          {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Language */}
        <div
          className="flex items-center bg-slate-100 p-0.5 rounded-lg h-9 gap-0.5"
          role="group"
          aria-label="Language"
        >
          <button
            onClick={() => setLanguage('hi')}
            aria-pressed={language === 'hi'}
            className={`px-2 h-8 rounded-md text-xs font-semibold transition-all ${
              language === 'hi'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            हिं
          </button>
          <button
            onClick={() => setLanguage('en')}
            aria-pressed={language === 'en'}
            className={`px-2 h-8 rounded-md text-xs font-semibold transition-all ${
              language === 'en'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            EN
          </button>
        </div>

        {/* Notice */}
        <button
          onClick={() => setShowNoticeScanner(true)}
          className="w-9 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors"
          aria-label="Scan Notice"
        >
          <FileText className="w-4 h-4" />
        </button>

        {/* Profile */}
        <button
          onClick={() => setShowProfileModal(true)}
          className="relative w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center justify-center transition-colors"
          aria-label="Profile"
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
