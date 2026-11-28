import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { schemes } from '../../data/mockData';

export default function SchemeDetailModal() {
  const { showSchemeDetail, setShowSchemeDetail, saveScheme, unsaveScheme, savedSchemes, toggleDoc, checklist, setActiveTab, t } = useApp();
  const [activeSection, setActiveSection] = useState('overview');

  const scheme = schemes.find(s => s.id === showSchemeDetail);
  if (!scheme) return null;

  const isSaved = savedSchemes.includes(scheme.id);
  const schemeChecklist = checklist[scheme.id] || {};
  const doneCount = scheme.documents.filter(d => schemeChecklist[d]).length;

  const sections = [
    { id: 'overview', label: t('अवलोकन', 'Overview') },
    { id: 'eligibility', label: t('पात्रता', 'Eligibility') },
    { id: 'documents', label: t('दस्तावेज़', 'Documents') },
    { id: 'apply', label: t('आवेदन', 'Apply') },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowSchemeDetail(null)} />
      <div className="relative w-full sm:max-w-2xl max-h-[90vh] bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="bg-primary text-white p-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full text-white/90 font-medium">
                {t('संभावित पात्रता — गारंटी नहीं', 'Potential Eligibility — Not Guaranteed')}
              </span>
              <h2 className="font-bold text-lg mt-2 leading-tight">{t(scheme.nameHindi, scheme.name)}</h2>
              <p className="text-blue-200 text-sm mt-1">{scheme.department}</p>
            </div>
            <button onClick={() => setShowSchemeDetail(null)} className="text-white/80 hover:text-white p-1 flex-shrink-0 text-2xl leading-none" aria-label="Close">×</button>
          </div>
          {/* Benefit highlight */}
          <div className="mt-3 bg-white/15 rounded-xl px-4 py-2.5 flex items-center gap-2">
            <span className="text-2xl">💰</span>
            <span className="font-bold text-white">{scheme.benefit}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-white px-4">
          {sections.map(s => (
            <button key={s.id} onClick={() => setActiveSection(s.id)}
              className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeSection === s.id ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {s.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 scheme-scroll">
          {activeSection === 'overview' && (
            <>
              <p className="text-gray-700 leading-relaxed">{t(scheme.shortDescriptionHindi, scheme.shortDescription)}</p>
              {scheme.whyQualify && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-1">{t('आप क्यों पात्र हो सकते हैं', 'Why You May Qualify')}</p>
                  <p className="text-blue-800 text-sm">{scheme.whyQualify}</p>
                </div>
              )}
              <div className="disclaimer">
                ℹ️ {t('यह जानकारी प्रदर्शन उद्देश्य के लिए है। आधिकारिक पुष्टि के लिए संबंधित विभाग से संपर्क करें।',
                  'This information is for demonstration purposes. Please verify with the official department before applying.')}
              </div>
            </>
          )}
          {activeSection === 'eligibility' && (
            <ul className="space-y-3">
              {scheme.eligibility.map((item, i) => (
                <li key={i} className="flex items-start gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
                  <span className="text-green-600 font-bold flex-shrink-0 mt-0.5">✓</span>
                  <span className="text-gray-800 text-sm">{item}</span>
                </li>
              ))}
            </ul>
          )}
          {activeSection === 'documents' && (
            <>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-gray-700">{t('आवश्यक दस्तावेज़', 'Required Documents')}</p>
                <span className="text-xs text-gray-500">{doneCount}/{scheme.documents.length} {t('तैयार', 'ready')}</span>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                <div className="bg-success h-2 rounded-full transition-all duration-500"
                  style={{ width: `${scheme.documents.length ? (doneCount / scheme.documents.length) * 100 : 0}%` }} />
              </div>
              <div className="space-y-2">
                {scheme.documents.map((doc, i) => (
                  <label key={i} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${schemeChecklist[doc] ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                    <input type="checkbox" checked={!!schemeChecklist[doc]} onChange={() => toggleDoc(scheme.id, doc)}
                      className="w-5 h-5 accent-green-600 rounded flex-shrink-0" />
                    <span className={`text-sm ${schemeChecklist[doc] ? 'line-through text-gray-400' : 'text-gray-800'}`}>{doc}</span>
                    {schemeChecklist[doc] && <span className="ml-auto text-green-600 text-xs font-medium">✓ {t('प्राप्त', 'Collected')}</span>}
                  </label>
                ))}
              </div>
              {!isSaved && (
                <button onClick={() => saveScheme(scheme.id)} className="btn-accent w-full mt-3 py-3">
                  💾 {t('योजना सेव करें और प्रगति ट्रैक करें', 'Save Scheme & Track Progress')}
                </button>
              )}
              {isSaved && (
                <button onClick={() => setActiveTab('services')} className="btn-secondary w-full mt-3 py-3">
                  📋 {t('मेरी सेवाओं में देखें', 'View in My Services')}
                </button>
              )}
            </>
          )}
          {activeSection === 'apply' && (
            <>
              <ol className="space-y-3">
                {scheme.applicationProcedure.map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    <p className="text-gray-800 text-sm pt-1">{step}</p>
                  </li>
                ))}
              </ol>
              <div className="border-t border-gray-100 pt-4 mt-2">
                <a href={scheme.officialLink} target="_blank" rel="noopener noreferrer"
                  className="btn-primary w-full text-sm">
                  🌐 {t('आधिकारिक वेबसाइट पर जाएं', 'Visit Official Website')}
                </a>
              </div>
              <p className="text-xs text-gray-400 text-center">{t('अंतिम सत्यापन:', 'Last verified:')} {scheme.lastVerified}</p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex gap-3">
          <button onClick={() => isSaved ? unsaveScheme(scheme.id) : saveScheme(scheme.id)}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 ${isSaved ? 'bg-orange-100 text-accent border border-orange-200' : 'bg-primary text-white'}`}>
            {isSaved ? `🔖 ${t('सेव किया गया', 'Saved')}` : `📌 ${t('सेव करें', 'Save Scheme')}`}
          </button>
          <button onClick={() => setShowSchemeDetail(null)} className="btn-secondary flex-1 py-3 text-sm">
            {t('बंद करें', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
