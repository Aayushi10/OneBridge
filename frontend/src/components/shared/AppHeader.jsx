import React from 'react';
import { useApp } from '../../context/AppContext';

export default function AppHeader() {
  const { language, setLanguage, setShowNoticeScanner, t } = useApp();

  return (
    <header className="bg-primary text-white px-4 py-3 flex items-center gap-3 shadow-md z-30" role="banner">
      {/* Logo + Brand */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
          <span className="text-lg font-black text-white">OB</span>
        </div>
        <div className="min-w-0">
          <span className="font-black text-lg tracking-tight leading-none">OneBridge</span>
          <p className="text-blue-200 text-xs leading-none mt-0.5 truncate">
            {t('नागरिक सेवा सहायक', 'Civic Services Assistant')}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Language Toggle */}
        <button
          onClick={() => setLanguage(l => l === 'hi' ? 'en' : 'hi')}
          className="bg-white/15 hover:bg-white/25 transition-colors px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1 border border-white/20"
          aria-label="Toggle language">
          <span className="text-base">{language === 'hi' ? '🇮🇳' : '🇬🇧'}</span>
          <span>{language === 'hi' ? 'EN' : 'हिं'}</span>
        </button>

        {/* Scan Notice */}
        <button
          onClick={() => setShowNoticeScanner(true)}
          className="bg-accent hover:bg-orange-600 transition-colors px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5"
          aria-label={t('नोटिस स्कैन करें', 'Scan Notice')}>
          <span>📄</span>
          <span className="hidden xs:inline">{t('नोटिस', 'Scan')}</span>
        </button>

        {/* Profile */}
        <button
          className="w-8 h-8 bg-white/15 hover:bg-white/25 rounded-full flex items-center justify-center transition-colors"
          aria-label={t('प्रोफ़ाइल', 'Profile')}>
          👤
        </button>
      </div>
    </header>
  );
}
