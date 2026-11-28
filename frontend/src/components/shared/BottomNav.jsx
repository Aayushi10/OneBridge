import React from 'react';
import { Mic, Compass, BookmarkCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const tabs = [
  { id: 'home', icon: Mic, labelHi: 'बोलें', labelEn: 'Talk' },
  { id: 'discover', icon: Compass, labelHi: 'खोजें', labelEn: 'Search' },
  { id: 'services', icon: BookmarkCheck, labelHi: 'सेवाएं', labelEn: 'Saved' },
];

export default function BottomNav() {
  const { activeTab, setActiveTab, savedSchemes, language } = useApp();

  return (
    <nav
      className="md:hidden bg-white border-t border-slate-200 px-2 py-1.5 safe-bottom z-30"
      role="navigation"
    >
      <div className="flex justify-around max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center gap-1 px-5 py-1.5 rounded-xl transition-colors ${
                isActive ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-5 h-5" />
              <span className={`text-[10px] font-medium ${isActive ? 'font-semibold text-indigo-600' : 'text-slate-500'}`}>
                {language === 'hi' ? tab.labelHi : tab.labelEn}
              </span>
              {tab.id === 'services' && savedSchemes.length > 0 && (
                <span className="absolute top-0.5 right-2 w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {savedSchemes.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
