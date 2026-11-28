import React from 'react';
import { useApp } from '../../context/AppContext';
import { schemes } from '../../data/mockData';

/**
 * SchemeCard accepts either:
 *   - schemeId (string) + looks up from mockData
 *   - schemeData (object from backend API) for live scheme objects
 */
export default function SchemeCard({ schemeId, schemeData, compact = false, onView }) {
  const { saveScheme, unsaveScheme, savedSchemes, setShowSchemeDetail, t } = useApp();

  // Try to build a normalised scheme object from either source
  let scheme = null;
  if (schemeData) {
    // Backend API shape → normalise to frontend shape
    scheme = {
      id: schemeData.scheme_id,
      name: schemeData.name,
      nameHindi: schemeData.name_hindi,
      benefit: schemeData.benefit,
      category: schemeData.department?.toLowerCase().includes('farmer') ? 'farmers'
               : schemeData.department?.toLowerCase().includes('health') ? 'health'
               : schemeData.department?.toLowerCase().includes('women') ? 'women'
               : 'pension',
      eligibility: schemeData.eligibility_summary || [],
      whyQualify: schemeData.why_qualify,
      documents: schemeData.documents || [],
      applicationProcedure: schemeData.application_procedure || [],
      officialLink: schemeData.application_link,
      department: schemeData.department,
      lastVerified: schemeData.last_verified,
    };
  } else if (schemeId) {
    scheme = schemes.find(s => s.id === schemeId) || null;
  }

  if (!scheme) return null;
  const id = scheme.id || schemeId;
  const isSaved = savedSchemes.includes(id);

  const categoryColors = {
    pension: 'bg-blue-100 text-blue-700',
    women: 'bg-pink-100 text-pink-700',
    farmers: 'bg-green-100 text-green-700',
    health: 'bg-red-100 text-red-700',
    housing: 'bg-orange-100 text-orange-700',
    ration: 'bg-yellow-100 text-yellow-700',
    education: 'bg-purple-100 text-purple-700',
  };

  const categoryLabel = {
    pension: t('पेंशन', 'Pension'),
    women: t('महिला', 'Women'),
    farmers: t('किसान', 'Farmers'),
    health: t('स्वास्थ्य', 'Health'),
    housing: t('आवास', 'Housing'),
    ration: t('राशन', 'Ration'),
    education: t('शिक्षा', 'Education'),
  };

  if (compact) {
    return (
      <div className="card border-l-4 border-l-primary flex items-start gap-3 cursor-pointer hover:shadow-md transition-shadow"
        onClick={() => setShowSchemeDetail(id)}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryColors[scheme.category] || 'bg-gray-100 text-gray-600'}`}>
              {categoryLabel[scheme.category] || scheme.category}
            </span>
          </div>
          <h3 className="font-semibold text-primary text-sm leading-tight">{t(scheme.nameHindi, scheme.name)}</h3>
          <p className="text-gray-600 text-xs mt-1">{scheme.benefit}</p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); isSaved ? unsaveScheme(id) : saveScheme(id); }}
          className={`p-2 rounded-lg flex-shrink-0 ${isSaved ? 'text-accent bg-orange-50' : 'text-gray-400 hover:text-accent hover:bg-orange-50'} transition-colors`}
          aria-label={isSaved ? 'Remove from saved' : 'Save scheme'}>
          {isSaved ? '🔖' : '📌'}
        </button>
      </div>
    );
  }

  return (
    <div className="card animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap gap-2 mb-2">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${categoryColors[scheme.category] || 'bg-gray-100 text-gray-600'}`}>
              {categoryLabel[scheme.category] || scheme.category}
            </span>
            <span className="badge-eligibility">
              ⚠️ {t('संभावित पात्रता — गारंटी नहीं', 'Potential Eligibility — Not Guaranteed')}
            </span>
          </div>
          <h3 className="font-bold text-primary text-base leading-tight">{t(scheme.nameHindi, scheme.name)}</h3>
        </div>
        <button
          onClick={() => isSaved ? unsaveScheme(id) : saveScheme(id)}
          className={`p-2.5 rounded-xl flex-shrink-0 transition-colors ${isSaved ? 'bg-orange-100 text-accent' : 'bg-gray-100 text-gray-500 hover:bg-orange-50 hover:text-accent'}`}
          aria-label={isSaved ? 'Remove saved' : 'Save scheme'}>
          {isSaved ? '🔖' : '📌'}
        </button>
      </div>

      {/* Benefit */}
      <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-3">
        <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1">{t('लाभ', 'Benefit')}</p>
        <p className="text-green-800 font-semibold text-sm">{scheme.benefit}</p>
      </div>

      {/* Why qualify */}
      {scheme.whyQualify && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-3">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">
            {t('आप क्यों पात्र हो सकते हैं', 'Why You May Qualify')}
          </p>
          <p className="text-blue-800 text-sm">{scheme.whyQualify}</p>
        </div>
      )}

      {/* Key eligibility */}
      <div className="mb-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{t('मुख्य पात्रता', 'Key Eligibility')}</p>
        <ul className="space-y-1">
          {scheme.eligibility.slice(0, 3).map((e, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
              <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
              <span>{e}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
        <button
          onClick={() => setShowSchemeDetail(id)}
          className="btn-primary flex-1 py-2 text-sm">
          {t('पूरी जानकारी देखें', 'View Full Details')}
        </button>
        <button
          onClick={() => { saveScheme(id); setShowSchemeDetail(id); }}
          className="btn-secondary flex-1 py-2 text-sm">
          {t('दस्तावेज़ चेकलिस्ट', 'Document Checklist')}
        </button>
      </div>

      <p className="text-xs text-gray-400 mt-2 text-right">
        {t('अंतिम सत्यापन:', 'Last verified:')} {scheme.lastVerified}
      </p>
    </div>
  );
}
