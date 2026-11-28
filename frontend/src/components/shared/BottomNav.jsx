import React from 'react';
import { useApp } from '../../context/AppContext';

const tabs = [
  { id: 'home', icon: '🎙️', label: 'सहायक', labelEn: 'Assistant' },
  { id: 'discover', icon: '🔍', label: 'खोजें', labelEn: 'Discover' },
  { id: 'services', icon: '🗂️', label: 'मेरी सेवाएं', labelEn: 'My Services' },
];

export default function BottomNav() {
  const { activeTab, setActiveTab, savedSchemes, t } = useApp();

  return (
    <nav className="bg-white border-t border-gray-100 px-2 py-2 safe-bottom shadow-[0_-4px_12px_rgba(0,0,0,0.06)] z-30"
      role="navigation" aria-label={t('मुख्य नेविगेशन', 'Main navigation')}>
      <div className="flex justify-around max-w-lg mx-auto">
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`nav-item relative ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`}
              aria-current={isActive ? 'page' : undefined}
              aria-label={t(tab.label, tab.labelEn)}>
              <span className={`text-2xl transition-transform ${isActive ? 'scale-110' : ''}`}>{tab.icon}</span>
              <span className={`text-xs font-medium leading-tight text-center max-w-[64px] ${isActive ? 'text-primary' : 'text-gray-400'}`}>
                {t(tab.label, tab.labelEn)}
              </span>
              {/* Badge for My Services */}
              {tab.id === 'services' && savedSchemes.length > 0 && (
                <span className="absolute top-1 right-2 w-5 h-5 bg-accent text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {savedSchemes.length}
                </span>
              )}
              {/* Active indicator */}
              {isActive && (
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-1 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
