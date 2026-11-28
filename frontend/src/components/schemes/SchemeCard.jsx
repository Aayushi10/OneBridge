import React from 'react';
import { Bookmark, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { schemes } from '../../data/mockData';

export default function SchemeCard({ schemeId, schemeData, compact = false }) {
  const { saveScheme, unsaveScheme, savedSchemes, setShowSchemeDetail, t } = useApp();

  let scheme = null;
  if (schemeData) {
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
    scheme = schemes.find((s) => s.id === schemeId) || null;
  }

  if (!scheme) return null;
  const id = scheme.id || schemeId;
  const isSaved = savedSchemes.includes(id);

  const categoryColors = {
    pension: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    women: 'bg-pink-50 text-pink-700 border-pink-100',
    farmers: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    health: 'bg-rose-50 text-rose-700 border-rose-100',
    housing: 'bg-amber-50 text-amber-700 border-amber-100',
    ration: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    education: 'bg-violet-50 text-violet-700 border-violet-100',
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
      <div
        onClick={() => setShowSchemeDetail(id)}
        className="group bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 flex items-start gap-3 cursor-pointer hover:shadow-md transition-all"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${categoryColors[scheme.category] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {categoryLabel[scheme.category] || scheme.category}
            </span>
            <span className="text-[11px] text-emerald-700 font-semibold">{scheme.benefit}</span>
          </div>
          <h3 className="font-semibold text-slate-900 text-sm leading-snug group-hover:text-indigo-700 transition-colors">
            {t(scheme.nameHindi, scheme.name)}
          </h3>
          {scheme.whyQualify && (
            <p className="text-slate-500 text-xs mt-1 line-clamp-2">{scheme.whyQualify}</p>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            isSaved ? unsaveScheme(id) : saveScheme(id);
          }}
          className={`p-2 rounded-xl flex-shrink-0 transition-colors ${
            isSaved ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:text-indigo-600 hover:bg-slate-50'
          }`}
          aria-label={isSaved ? 'Remove from saved' : 'Save scheme'}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>
    );
  }

  return (
    <div className="card animate-fade-in">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap gap-2 mb-2">
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${categoryColors[scheme.category] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {categoryLabel[scheme.category] || scheme.category}
            </span>
            <span className="badge-eligibility">
              <AlertTriangle className="w-3 h-3" />
              {t('संभावित पात्रता', 'Potential Eligibility')}
            </span>
          </div>
          <h3 className="font-bold text-slate-900 text-base leading-tight">{t(scheme.nameHindi, scheme.name)}</h3>
        </div>
        <button
          onClick={() => (isSaved ? unsaveScheme(id) : saveScheme(id))}
          className={`p-2.5 rounded-xl flex-shrink-0 transition-colors ${
            isSaved ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400 hover:text-indigo-600'
          }`}
          aria-label={isSaved ? 'Remove saved' : 'Save scheme'}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 mb-3">
        <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide mb-0.5">{t('लाभ', 'Benefit')}</p>
        <p className="text-emerald-900 font-semibold text-sm">{scheme.benefit}</p>
      </div>

      {scheme.whyQualify && (
        <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 mb-3">
          <p className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wide mb-0.5">
            {t('आप क्यों पात्र हो सकते हैं', 'Why You May Qualify')}
          </p>
          <p className="text-indigo-900 text-sm">{scheme.whyQualify}</p>
        </div>
      )}

      <div className="mb-4">
        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">{t('मुख्य पात्रता', 'Key Eligibility')}</p>
        <ul className="space-y-1.5">
          {scheme.eligibility.slice(0, 3).map((e, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
              <span>{e}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex gap-2.5 pt-3 border-t border-slate-100">
        <button onClick={() => setShowSchemeDetail(id)} className="btn-primary flex-1 text-xs">
          <span>{t('पूरी जानकारी', 'View Details')}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            saveScheme(id);
            setShowSchemeDetail(id);
          }}
          className="btn-secondary flex-1 text-xs"
        >
          {t('दस्तावेज़ सूची', 'Checklist')}
        </button>
      </div>
    </div>
  );
}
