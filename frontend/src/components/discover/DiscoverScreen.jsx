import React, { useState } from 'react';
import { Search, ChevronRight, Layers, Building2, ExternalLink, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { schemes, schemeCategories, governmentServices } from '../../data/mockData';

function ServiceCard({ service, onClick }) {
  const { t } = useApp();
  return (
    <button
      onClick={() => onClick(service)}
      className="card-hover text-left p-4 w-full flex items-start gap-3.5 group"
    >
      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
        <Building2 className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition-colors">
          {t(service.nameHindi, service.name)}
        </h3>
        <p className="text-slate-500 text-xs mt-1 line-clamp-2">{t(service.descriptionHindi, service.description)}</p>
        <div className="flex items-center gap-2 mt-2.5">
          <span className="text-[11px] bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded-md">{service.fee}</span>
          <span className="text-[11px] text-slate-400">{t('वैधता:', 'Valid:')} {service.validFor}</span>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 flex-shrink-0 mt-1 transition-colors" />
    </button>
  );
}

function ServiceDetailModal({ service, onClose }) {
  const { t } = useApp();
  if (!service) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-xl max-h-[90vh] bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="bg-slate-900 text-white p-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-lg">{t(service.nameHindi, service.name)}</h2>
            <p className="text-slate-400 text-xs mt-0.5">{service.department}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scheme-scroll">
          <p className="text-slate-700 leading-relaxed text-sm">{t(service.descriptionHindi, service.description)}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <p className="text-xs text-slate-500 font-medium mb-0.5">{t('शुल्क', 'Fee')}</p>
              <p className="font-bold text-slate-900 text-sm">{service.fee}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <p className="text-xs text-slate-500 font-medium mb-0.5">{t('वैधता', 'Valid For')}</p>
              <p className="font-bold text-slate-900 text-sm">{service.validFor}</p>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-xs uppercase tracking-wider mb-2">{t('पात्रता', 'Eligibility')}</h3>
            <p className="text-emerald-900 text-sm bg-emerald-50 border border-emerald-200 rounded-xl p-3">{service.eligibility}</p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-xs uppercase tracking-wider mb-2">{t('आवश्यक दस्तावेज़', 'Required Documents')}</h3>
            <ul className="space-y-2">
              {service.documents.map((doc, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <span className="w-5 h-5 bg-indigo-50 text-indigo-600 rounded-full text-xs flex items-center justify-center font-semibold">{i + 1}</span>
                  {doc}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-xs uppercase tracking-wider mb-2">{t('आवेदन प्रक्रिया', 'Application Procedure')}</h3>
            <ol className="space-y-2">
              {service.procedure.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <span className="w-5 h-5 bg-indigo-600 text-white rounded-full text-xs flex items-center justify-center font-semibold flex-shrink-0 mt-0.5">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <a href={service.officialLink} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            <span>{t('आधिकारिक पोर्टल', 'Official Portal')}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function DiscoverScreen() {
  const { t, setShowSchemeDetail } = useApp();
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('schemes');
  const [selectedService, setSelectedService] = useState(null);

  const filteredSchemes = schemes.filter((s) => {
    const matchesCategory = activeCategory === 'all' || s.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nameHindi.includes(q) ||
      s.tags.some((tag) => tag.includes(q)) ||
      s.shortDescription.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const filteredServices = governmentServices.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nameHindi.includes(q) ||
      s.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Search + Segmented Toggle */}
      <div className="px-4 md:px-8 pt-4 pb-3 bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('योजना या सेवा खोजें...', 'Search schemes or services...')}
              className="input-field pl-10"
              aria-label={t('खोज', 'Search')}
            />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('schemes')}
              className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'schemes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{t('योजनाएं', 'Schemes')}</span>
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'services' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{t('सेवाएं', 'Services')}</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'schemes' && (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="px-4 md:px-8 py-3 overflow-x-auto scrollbar-hide flex-shrink-0">
            <div className="max-w-5xl mx-auto flex gap-2">
              {schemeCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    activeCategory === cat.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {t(cat.labelHindi, cat.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 md:px-8 pb-6 scheme-scroll">
            <div className="max-w-5xl mx-auto">
              {filteredSchemes.length === 0 ? (
                <div className="text-center py-16">
                  <Search className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-600 font-medium text-sm">{t('कोई योजना नहीं मिली', 'No schemes found')}</p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-400 font-medium mb-3">
                    {filteredSchemes.length} {t('योजनाएं उपलब्ध', 'schemes available')}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredSchemes.map((scheme) => {
                      const cat = schemeCategories.find((c) => c.id === scheme.category);
                      return (
                        <button
                          key={scheme.id}
                          onClick={() => setShowSchemeDetail(scheme.id)}
                          className="card-hover text-left p-4 flex flex-col justify-between gap-3 group"
                        >
                          <div>
                            <span className="inline-block text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-full font-medium mb-2">
                              {t(cat?.labelHindi, cat?.label)}
                            </span>
                            <h3 className="font-semibold text-slate-900 text-sm leading-snug group-hover:text-indigo-600 transition-colors">
                              {t(scheme.nameHindi, scheme.name)}
                            </h3>
                            <p className="text-slate-500 text-xs mt-1.5 line-clamp-2">
                              {t(scheme.shortDescriptionHindi, scheme.shortDescription)}
                            </p>
                          </div>
                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="text-emerald-700 font-semibold text-xs truncate">{scheme.benefit}</span>
                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 flex-shrink-0" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-5 scheme-scroll">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredServices.map((service) => (
              <ServiceCard key={service.id} service={service} onClick={setSelectedService} />
            ))}
          </div>
        </div>
      )}

      {selectedService && <ServiceDetailModal service={selectedService} onClose={() => setSelectedService(null)} />}
    </div>
  );
}
