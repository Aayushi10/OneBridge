import React from 'react';
import { Mic, Compass, BookmarkCheck, FileText, Volume2, VolumeX, Languages, UserCheck, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';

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

  const navItems = [
    { id: 'home', icon: Mic, label: t('आवाज़ सहायक', 'Voice Assistant') },
    { id: 'discover', icon: Compass, label: t('योजनाएं खोजें', 'Discover Schemes') },
    { id: 'services', icon: BookmarkCheck, label: t('मेरी सेवाएं', 'My Services'), badge: savedSchemes.length },
  ];

  const profileEntries = [
    { key: 'age', label: t('उम्र', 'Age') },
    { key: 'district', label: t('जिला', 'District') },
    { key: 'occupation', label: t('पेशा', 'Occupation') },
    { key: 'maritalStatus', label: t('स्थिति', 'Status') },
    { key: 'landholding', label: t('भूमि', 'Land') },
  ].filter((f) => userProfile?.[f.key]);

  return (
    <aside className="hidden md:flex md:w-72 flex-col bg-white border-r border-slate-200/80 h-screen select-none">
      {/* Brand */}
      <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-slate-900 text-base tracking-tight block leading-none">OneBridge</span>
          <span className="text-[11px] text-slate-500 font-medium mt-1 block">
            {t('वॉइस नागरिक सहायक', 'Voice Civic AI')}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1">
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
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge > 0 && (
                <span className="bg-indigo-600 text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-2">
          <button
            onClick={() => setShowNoticeScanner(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all border border-dashed border-slate-200"
          >
            <FileText className="w-4 h-4 text-indigo-500" />
            <span className="flex-1 text-left">{t('सरकारी नोटिस समझें', 'Explain a Notice')}</span>
          </button>
        </div>
      </nav>

      {/* Live Citizen Context Card */}
      <div className="px-4 py-3 mt-auto">
        <div
          onClick={() => setShowProfileModal(true)}
          className="bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 rounded-2xl p-3.5 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>{t('नागरिक प्रोफ़ाइल', 'Citizen Context')}</span>
            </div>
            {profileConfirmed && (
              <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                {t('सत्यापित', 'Verified')}
              </span>
            )}
          </div>
          {profileEntries.length === 0 ? (
            <p className="text-xs text-slate-400 leading-relaxed">
              {t('बोलने पर आपकी जानकारी यहाँ दिखेगी।', 'Details extracted from your voice appear here.')}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {profileEntries.map((f) => (
                <span key={f.key} className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                  {f.label}: <span className="text-indigo-600 font-semibold">{userProfile[f.key]}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Settings Bar */}
      <div className="p-3 border-t border-slate-100 flex items-center gap-2">
        <button
          onClick={() => setLanguage((l) => (l === 'hi' ? 'en' : 'hi'))}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors"
        >
          <Languages className="w-3.5 h-3.5 text-indigo-600" />
          <span>{language === 'hi' ? 'हिंदी → EN' : 'English → हिं'}</span>
        </button>

        <button
          onClick={() => setTtsEnabled((v) => !v)}
          className={`p-2 rounded-xl border transition-colors ${
            ttsEnabled
              ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
              : 'bg-slate-50 border-slate-200 text-slate-400'
          }`}
          title={ttsEnabled ? t('आवाज़ चालू है', 'Voice replies on') : t('आवाज़ बंद है', 'Voice replies muted')}
          aria-label="Toggle voice replies"
        >
          {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
