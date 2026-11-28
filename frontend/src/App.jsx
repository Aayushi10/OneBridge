import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AppHeader from './components/shared/AppHeader';
import BottomNav from './components/shared/BottomNav';
import HomeScreen from './components/voice/HomeScreen';
import DiscoverScreen from './components/discover/DiscoverScreen';
import MyServicesScreen from './components/myservices/MyServicesScreen';
import NoticeScannerModal from './components/notice/NoticeScannerModal';
import SchemeDetailModal from './components/schemes/SchemeDetailModal';

const pageTitles = {
  home: { hi: 'सहायक', en: 'Assistant' },
  discover: { hi: 'खोजें', en: 'Discover' },
  services: { hi: 'मेरी सेवाएं', en: 'My Services' },
};

function AppContent() {
  const { activeTab, showNoticeScanner, showSchemeDetail, language, t } = useApp();

  const renderScreen = () => {
    switch (activeTab) {
      case 'home': return <HomeScreen />;
      case 'discover': return <DiscoverScreen />;
      case 'services': return <MyServicesScreen />;
      default: return <HomeScreen />;
    }
  };

  const title = pageTitles[activeTab] || pageTitles.home;

  return (
    <div className="flex flex-col h-screen max-h-screen bg-background overflow-hidden">
      {/* App Header */}
      <AppHeader />

      {/* Page Title Bar */}
      <div className="bg-white border-b border-gray-100 px-4 py-2.5 flex items-center gap-2">
        <h1 className="font-bold text-primary text-base">{language === 'hi' ? title.hi : title.en}</h1>
        {activeTab === 'home' && (
          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium ml-auto">
            ● {t('ऑनलाइन', 'Online')}
          </span>
        )}
      </div>

      {/* Main content area */}
      <main className="flex-1 overflow-hidden flex flex-col page-enter" key={activeTab}
        role="main" aria-label={language === 'hi' ? title.hi : title.en}>
        {renderScreen()}
      </main>

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Modals (portals) */}
      {showNoticeScanner && <NoticeScannerModal />}
      {showSchemeDetail && <SchemeDetailModal />}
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
