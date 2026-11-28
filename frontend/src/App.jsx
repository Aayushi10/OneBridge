import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/shared/Sidebar';
import AppHeader from './components/shared/AppHeader';
import BottomNav from './components/shared/BottomNav';
import CitizenProfileModal from './components/shared/CitizenProfileModal';
import HomeScreen from './components/voice/HomeScreen';
import DiscoverScreen from './components/discover/DiscoverScreen';
import MyServicesScreen from './components/myservices/MyServicesScreen';
import NoticeScannerModal from './components/notice/NoticeScannerModal';
import SchemeDetailModal from './components/schemes/SchemeDetailModal';

const pageTitles = {
  home: { hi: 'वॉइस सहायक', en: 'Voice Assistant' },
  discover: { hi: 'योजनाएं और सेवाएं', en: 'Discover Schemes & Services' },
  services: { hi: 'मेरी सहेजी गई सेवाएं', en: 'My Saved Services' },
};

function AppContent() {
  const { activeTab, showNoticeScanner, showSchemeDetail, showProfileModal, language, voiceState, t } = useApp();

  const renderScreen = () => {
    switch (activeTab) {
      case 'home': return <HomeScreen />;
      case 'discover': return <DiscoverScreen />;
      case 'services': return <MyServicesScreen />;
      default: return <HomeScreen />;
    }
  };

  const title = pageTitles[activeTab] || pageTitles.home;

  const statusBadge = {
    idle: { label: t('तैयार', 'Ready'), cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
    listening: { label: t('सुन रहा है...', 'Listening...'), cls: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500 animate-pulse' },
    processing: { label: t('सोच रहा है...', 'Thinking...'), cls: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-500 animate-pulse' },
    responding: { label: t('बोल रहा है...', 'Speaking...'), cls: 'bg-sky-50 text-sky-700 border-sky-200/80', dot: 'bg-sky-500 animate-pulse' },
  }[voiceState] || { label: t('तैयार', 'Ready'), cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' };

  return (
    <div className="flex h-screen w-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile Header */}
        <AppHeader />

        {/* Desktop Top Bar */}
        <div className="hidden md:flex items-center justify-between px-8 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 flex-shrink-0">
          <h1 className="font-semibold text-slate-900 text-base">
            {language === 'hi' ? title.hi : title.en}
          </h1>
          <span className={`inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full border ${statusBadge.cls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            {statusBadge.label}
          </span>
        </div>

        {/* Main Screen */}
        <main
          className="flex-1 overflow-hidden flex flex-col page-enter"
          key={activeTab}
          role="main"
          aria-label={language === 'hi' ? title.hi : title.en}
        >
          {renderScreen()}
        </main>

        {/* Mobile Bottom Nav */}
        <BottomNav />
      </div>

      {/* Modals */}
      {showNoticeScanner && <NoticeScannerModal />}
      {showSchemeDetail && <SchemeDetailModal />}
      {showProfileModal && <CitizenProfileModal />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
