import React from 'react';
import { useApp } from '../../context/AppContext';

export default function CitizenProfileModal() {
  const { userProfile, profileConfirmed, setShowProfileModal, setActiveTab, clearConversation, t } = useApp();

  const fields = [
    { key: 'age', label: t('उम्र', 'Age'), icon: '🎂' },
    { key: 'district', label: t('जिला', 'District'), icon: '📍' },
    { key: 'gender', label: t('लिंग', 'Gender'), icon: '🧑' },
    { key: 'maritalStatus', label: t('वैवाहिक स्थिति', 'Marital Status'), icon: '💍' },
    { key: 'occupation', label: t('पेशा', 'Occupation'), icon: '💼' },
    { key: 'landholding', label: t('भूमि', 'Landholding'), icon: '🌾' },
    { key: 'annualIncome', label: t('वार्षिक आय', 'Annual Income'), icon: '💰' },
    { key: 'bplCard', label: t('BPL कार्ड', 'BPL Card'), icon: '🪪' },
  ];

  const filledFields = fields.filter(f => userProfile?.[f.key]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowProfileModal(false)} />
      <div className="relative w-full sm:max-w-md bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden shadow-2xl animate-slide-up">
        <div className="bg-primary text-white p-5 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-xl">👤</div>
          <div className="flex-1">
            <h2 className="font-bold text-base">{t('आपकी नागरिक प्रोफ़ाइल', 'Your Citizen Profile')}</h2>
            <p className="text-blue-200 text-xs">
              {profileConfirmed
                ? t('✓ बातचीत से सत्यापित', '✓ Confirmed from conversation')
                : t('बातचीत के दौरान अपने आप भरी जाती है', 'Auto-filled as you speak')}
            </p>
          </div>
          <button
            onClick={() => setShowProfileModal(false)}
            className="text-white/80 hover:text-white text-2xl leading-none p-1"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-4">
          {filledFields.length === 0 ? (
            <div className="text-center py-6 space-y-3">
              <div className="text-4xl">🎙️</div>
              <p className="text-sm text-gray-600">
                {t(
                  'अभी कोई जानकारी दर्ज नहीं है। माइक दबाकर अपनी उम्र, जिला और जरूरत बताएं।',
                  'No details captured yet. Tap the mic and share your age, district, and what you need.'
                )}
              </p>
              <button
                onClick={() => { setShowProfileModal(false); setActiveTab('home'); }}
                className="btn-primary w-full text-sm py-2.5"
              >
                🎤 {t('बोलकर शुरू करें', 'Start Speaking')}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {filledFields.map(f => (
                  <div key={f.key} className="bg-blue-50/70 border border-blue-100 rounded-xl p-3">
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <span>{f.icon}</span>
                      <span>{f.label}</span>
                    </p>
                    <p className="font-semibold text-primary text-sm mt-0.5">{userProfile[f.key]}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => { setShowProfileModal(false); setActiveTab('home'); }}
                  className="btn-primary flex-1 text-sm py-2.5"
                >
                  🎤 {t('जानकारी अपडेट करें', 'Update by Voice')}
                </button>
                <button
                  onClick={() => { setShowProfileModal(false); clearConversation(); }}
                  className="px-4 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors"
                >
                  {t('रीसेट', 'Reset')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
