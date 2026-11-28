import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { schemes } from '../../data/mockData';

function ApplicationSummaryCard({ scheme, profile, checklist }) {
  const { t } = useApp();
  const schemeChecklist = checklist[scheme.id] || {};
  const doneCount = scheme.documents.filter(d => schemeChecklist[d]).length;

  const summaryText = `OneBridge — Application Summary
==============================
Scheme: ${scheme.name}
-------------------------------
Citizen Profile:
${profile.age ? `Age: ${profile.age}` : ''}
${profile.district ? `District: ${profile.district}` : ''}
${profile.maritalStatus ? `Marital Status: ${profile.maritalStatus}` : ''}
${profile.occupation ? `Occupation: ${profile.occupation}` : ''}
${profile.landholding ? `Land Holding: ${profile.landholding}` : ''}
-------------------------------
Documents Checklist:
${scheme.documents.map(d => `${schemeChecklist[d] ? '[✓]' : '[ ]'} ${d}`).join('\n')}
-------------------------------
Progress: ${doneCount}/${scheme.documents.length} documents ready
Dept: ${scheme.department}
Link: ${scheme.officialLink}
-------------------------------
NOTE: Please carry originals & photocopies to the office.
Show this summary at Maha-e-Seva Kendra / CSC.
(Demo data — verify eligibility with official department)`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(summaryText);
    alert(t('सारांश कॉपी हो गया!', 'Summary copied!'));
  };
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: 'OneBridge Application Summary', text: summaryText });
    } else {
      handleCopy();
    }
  };

  return (
    <div className="card border-2 border-blue-200 mt-3">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">📋</span>
        <h3 className="font-bold text-primary text-sm">{t('आवेदन सारांश', 'Application Summary')}</h3>
        <span className="ml-auto text-xs text-gray-400">Maha-e-Seva Kendra</span>
      </div>
      <div className="bg-gray-50 rounded-xl p-3 text-xs font-mono text-gray-700 leading-relaxed whitespace-pre-line mb-3 max-h-40 overflow-y-auto">
        {summaryText}
      </div>
      <div className="flex gap-2">
        <button onClick={handleCopy} className="btn-secondary flex-1 py-2 text-sm">📋 {t('कॉपी', 'Copy')}</button>
        <button onClick={handleShare} className="btn-primary flex-1 py-2 text-sm">🔗 {t('शेयर', 'Share')}</button>
      </div>
    </div>
  );
}

function SavedSchemeItem({ schemeId }) {
  const { unsaveScheme, toggleDoc, checklist, setShowSchemeDetail, t, userProfile } = useApp();
  const scheme = schemes.find(s => s.id === schemeId);
  if (!scheme) return null;
  const schemeChecklist = checklist[schemeId] || {};
  const doneCount = scheme.documents.filter(d => schemeChecklist[d]).length;
  const progress = scheme.documents.length ? Math.round((doneCount / scheme.documents.length) * 100) : 0;
  const [expanded, setExpanded] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  return (
    <div className="card">
      {/* Scheme header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-primary text-sm leading-tight">{t(scheme.nameHindi, scheme.name)}</h3>
          <p className="text-gray-500 text-xs mt-0.5">{scheme.department}</p>
        </div>
        <button onClick={() => { if (window.confirm(t('क्या आप इस योजना को हटाना चाहते हैं?', 'Remove this scheme?'))) unsaveScheme(schemeId); }}
          className="text-gray-300 hover:text-red-400 transition-colors p-1 flex-shrink-0" aria-label="Remove scheme">
          🗑️
        </button>
      </div>

      {/* Progress */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{t('दस्तावेज़ तैयारी', 'Document Progress')}</span>
          <span className={`font-semibold ${progress === 100 ? 'text-green-600' : 'text-primary'}`}>{doneCount}/{scheme.documents.length} ({progress}%)</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5">
          <div className={`h-2.5 rounded-full transition-all duration-500 ${progress === 100 ? 'bg-success' : 'bg-primary'}`}
            style={{ width: `${progress}%` }} />
        </div>
        {progress === 100 && (
          <p className="text-green-600 text-xs font-semibold mt-1">✓ {t('सभी दस्तावेज़ तैयार हैं!', 'All documents ready!')}</p>
        )}
      </div>

      {/* Expand checklist */}
      <button onClick={() => setExpanded(!expanded)}
        className="w-full text-left text-xs font-semibold text-primary flex items-center justify-between py-1">
        <span>📋 {t('दस्तावेज़ चेकलिस्ट', 'Document Checklist')}</span>
        <span className={`transition-transform ${expanded ? 'rotate-180' : ''}`}>▼</span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-1.5 animate-fade-in">
          {scheme.documents.map((doc, i) => (
            <label key={i} className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${schemeChecklist[doc] ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
              <input type="checkbox" checked={!!schemeChecklist[doc]} onChange={() => toggleDoc(schemeId, doc)}
                className="w-5 h-5 accent-green-600 rounded flex-shrink-0" />
              <span className={`text-xs ${schemeChecklist[doc] ? 'line-through text-gray-400' : 'text-gray-800'}`}>{doc}</span>
              {schemeChecklist[doc] && <span className="ml-auto text-green-600 text-xs">✓</span>}
            </label>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
        <button onClick={() => setShowSchemeDetail(schemeId)} className="btn-secondary flex-1 py-2 text-xs">
          👁️ {t('विवरण', 'Details')}
        </button>
        <button onClick={() => setShowSummary(!showSummary)} className="btn-primary flex-1 py-2 text-xs">
          📄 {t('सारांश', 'Summary')}
        </button>
      </div>

      {showSummary && <ApplicationSummaryCard scheme={scheme} profile={userProfile} checklist={checklist} />}
    </div>
  );
}

export default function MyServicesScreen() {
  const { savedSchemes, t, setActiveTab } = useApp();

  if (savedSchemes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="text-6xl mb-5">📂</div>
        <h2 className="text-xl font-bold text-primary mb-2">{t('कोई सहेजी गई योजना नहीं', 'No Saved Schemes')}</h2>
        <p className="text-gray-500 text-sm leading-relaxed mb-6">
          {t(
            'आपने अभी तक कोई योजना सहेजी नहीं है। होम स्क्रीन पर नमूना प्रश्न देखें या Discover में योजनाएं खोजें।',
            'You haven\'t saved any schemes yet. Try a sample query on Home or browse schemes in Discover.'
          )}
        </p>
        <button onClick={() => setActiveTab('home')} className="btn-primary">
          🏠 {t('होम पर जाएं', 'Go to Home')}
        </button>
        <button onClick={() => setActiveTab('discover')} className="btn-secondary mt-3">
          🔍 {t('योजनाएं खोजें', 'Discover Schemes')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scheme-scroll">
      {/* Summary banner */}
      <div className="bg-gradient-to-r from-primary to-blue-700 text-white rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🗂️</span>
          <div>
            <p className="font-bold">{savedSchemes.length} {t('योजनाएं सहेजी गई', 'Schemes Saved')}</p>
            <p className="text-blue-200 text-xs mt-0.5">
              {t('दस्तावेज़ तैयार करें और आवेदन करें', 'Prepare documents & apply')}
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide px-1">
        {t('सहेजी गई योजनाएं', 'Saved Schemes')}
      </p>

      {savedSchemes.map(id => <SavedSchemeItem key={id} schemeId={id} />)}

      <div className="disclaimer pb-2">
        📌 {t(
          'यह जानकारी केवल प्रदर्शन उद्देश्य के लिए है। सरकारी योजनाओं के लिए पात्रता की पुष्टि संबंधित विभाग से करें।',
          'This information is for demonstration only. Verify eligibility for government schemes with the official department.'
        )}
      </div>
    </div>
  );
}
