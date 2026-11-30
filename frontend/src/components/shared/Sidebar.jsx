import React from 'react';
import { Mic, Compass, BookmarkCheck, FileText, Volume2, VolumeX, UserCheck, Sparkles, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export default function Sidebar() {
  const {
    activeTab, setActiveTab,
    savedSchemes,
    language, setLanguage,
    ttsEnabled, setTtsEnabled,
    setShowNoticeScanner,
    setShowProfileModal,
    userProfile,
    profileConfirmed,
    t,
  } = useApp();

  const { canInstall, promptInstall } = usePWAInstall();

  const navItems = [
    { id: 'home', icon: Mic, labelHi: 'बोलें', labelEn: 'Talk' },
    { id: 'discover', icon: Compass, labelHi: 'खोजें', labelEn: 'Search' },
    { id: 'services', icon: BookmarkCheck, labelHi: 'सेवाएं', labelEn: 'Saved', badge: savedSchemes.length },
  ];

  const profileEntries = [
    { key: 'age', label: t('उम्र', 'Age') },
    { key: 'district', label: t('जिला', 'District') },
    { key: 'occupation', label: t('पेशा', 'Work') },
    { key: 'maritalStatus', label: t('स्थिति', 'Status') },
    { key: 'landholding', label: t('भूमि', 'Land') },
  ].filter((f) => userProfile?.[f.key]);

  return (
    <aside className="hidden md:flex md:w-64 flex-col bg-white border-r border-slate-200/80 h-screen select-none">
      {/* Brand — logo + wordmark only */}
      <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm flex-shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <span className="font-bold text-slate-900 text-base tracking-tight">OneBridge</span>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span className="flex-1 text-left">{language === 'hi' ? item.labelHi : item.labelEn}</span>
              {item.badge > 0 && (
                <span className="bg-indigo-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Notice scanner */}
        <div className="pt-1">
          <button
            onClick={() => setShowNoticeScanner(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all border border-dashed border-slate-200"
          >
            <FileText className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <span className="flex-1 text-left">{t('नोटिस', 'Notice')}</span>
          </button>
        </div>
      </nav>

      {/* Bottom controls */}
      <div className="px-4 py-4 border-t border-slate-100 space-y-3">
        {/* Profile card — chips only */}
        <div
          onClick={() => setShowProfileModal(true)}
          className="bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 rounded-2xl p-3 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between mb-2">
            <UserCheck className={`w-4 h-4 ${profileConfirmed ? 'text-emerald-500' : 'text-slate-400'}`} />
            {profileConfirmed && (
              <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                ✓
              </span>
            )}
          </div>
          {profileEntries.length === 0 ? (
            <p className="text-xs text-slate-400">{t('प्रोफ़ाइल नहीं', 'No profile yet')}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {profileEntries.map((e) => (
                <span key={e.key} className="chip text-[11px]">
                  {e.label}: <span className="font-semibold">{String(userProfile[e.key])}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Language + TTS row */}
        <div className="flex gap-2">
          <div
            className="flex-1 flex items-center bg-slate-100 p-1 rounded-xl gap-1"
            role="group"
            aria-label="Language"
          >
            <button
              onClick={() => setLanguage('hi')}
              aria-pressed={language === 'hi'}
              className={`flex-1 h-7 rounded-lg text-xs font-semibold transition-all ${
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
              className={`flex-1 h-7 rounded-lg text-xs font-semibold transition-all ${
                language === 'en'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              EN
            </button>
          </div>
          <button
            onClick={() => setTtsEnabled(v => !v)}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              ttsEnabled ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' : 'bg-slate-100 text-slate-400'
            }`}
            aria-label={ttsEnabled ? 'Mute' : 'Unmute'}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Install App */}
        {canInstall && (
          <button
            onClick={promptInstall}
            className="w-full flex items-center justify-center gap-2 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('ऐप इंस्टॉल करें', 'Install App')}</span>
          </button>
        )}
      </div>
    </aside>
  );
}
