import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { schemes, schemeCategories, governmentServices } from '../../data/mockData';

function ServiceCard({ service, onClick }) {
  const { t } = useApp();
  return (
    <button onClick={() => onClick(service)}
      className={`card-hover text-left border-2 ${service.color} p-4 w-full`}>
      <div className="flex items-start gap-3">
        <span className="text-3xl flex-shrink-0">{service.icon}</span>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-800 text-sm leading-tight">{t(service.nameHindi, service.name)}</h3>
          <p className="text-gray-500 text-xs mt-1 line-clamp-2">{t(service.descriptionHindi, service.description)}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs bg-white/80 border border-gray-200 px-2 py-0.5 rounded-full text-gray-600">{service.fee}</span>
            <span className="text-xs text-gray-400">{t('वैधता:', 'Valid:')} {service.validFor}</span>
          </div>
        </div>
        <span className="text-gray-400 flex-shrink-0">›</span>
      </div>
    </button>
  );
}

function ServiceDetailModal({ service, onClose }) {
  const { t } = useApp();
  if (!service) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-xl max-h-[90vh] bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden flex flex-col">
        <div className="bg-primary text-white p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-3xl">{service.icon}</span>
              <h2 className="font-bold text-lg mt-1">{t(service.nameHindi, service.name)}</h2>
              <p className="text-blue-200 text-sm">{service.department}</p>
            </div>
            <button onClick={onClose} className="text-white/70 hover:text-white text-2xl" aria-label="Close">×</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scheme-scroll">
          <p className="text-gray-700 leading-relaxed text-sm">{t(service.descriptionHindi, service.description)}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 font-medium mb-1">{t('शुल्क', 'Fee')}</p>
              <p className="font-bold text-primary text-sm">{service.fee}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500 font-medium mb-1">{t('वैधता', 'Valid For')}</p>
              <p className="font-bold text-primary text-sm">{service.validFor}</p>
            </div>
          </div>
          <div>
            <h3 className="font-bold text-gray-700 text-sm uppercase tracking-wide mb-2">{t('पात्रता', 'Eligibility')}</h3>
            <p className="text-gray-700 text-sm bg-green-50 border border-green-100 rounded-xl p-3">{service.eligibility}</p>
          </div>
          <div>
            <h3 className="font-bold text-gray-700 text-sm uppercase tracking-wide mb-2">{t('आवश्यक दस्तावेज़', 'Required Documents')}</h3>
            <ul className="space-y-1.5">
              {service.documents.map((doc, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
                  <span className="w-5 h-5 bg-blue-100 text-primary rounded-full text-xs flex items-center justify-center font-bold">{i+1}</span>
                  {doc}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-gray-700 text-sm uppercase tracking-wide mb-2">{t('आवेदन प्रक्रिया', 'Application Procedure')}</h3>
            <ol className="space-y-2">
              {service.procedure.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="w-6 h-6 bg-primary text-white rounded-full text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5">{i+1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <a href={service.officialLink} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            🌐 {t('आधिकारिक पोर्टल', 'Official Portal')}
          </a>
          <p className="disclaimer">ℹ️ {t('यह जानकारी प्रदर्शन उद्देश्य के लिए है। कृपया आधिकारिक विभाग से पुष्टि करें।',
            'This is for demonstration. Verify with the official department before applying.')}</p>
        </div>
      </div>
    </div>
  );
}

export default function DiscoverScreen() {
  const { t, setShowSchemeDetail } = useApp();
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('schemes'); // schemes | services
  const [selectedService, setSelectedService] = useState(null);

  const filteredSchemes = schemes.filter(s => {
    const matchesCategory = activeCategory === 'all' || s.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || s.name.toLowerCase().includes(q) || s.nameHindi.includes(q)
      || s.tags.some(tag => tag.includes(q)) || s.shortDescription.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const filteredServices = governmentServices.filter(s => {
    const q = searchQuery.toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || s.nameHindi.includes(q)
      || s.description.toLowerCase().includes(q);
  });

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="px-4 pt-4 pb-3 bg-white border-b border-gray-100 space-y-3">
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input type="search" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('योजना या सेवा खोजें...', 'Search schemes or services...')}
            className="input-field pl-10 py-2.5 text-sm"
            aria-label={t('खोज', 'Search')} />
        </div>
        {/* Schemes / Services toggle */}
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('schemes')}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === 'schemes' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            📋 {t('योजनाएं', 'Schemes')}
          </button>
          <button onClick={() => setActiveTab('services')}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === 'services' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            🏛️ {t('सेवाएं', 'Services')}
          </button>
        </div>
      </div>

      {activeTab === 'schemes' && (
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Category pills */}
          <div className="px-4 py-3 overflow-x-auto scrollbar-hide flex gap-2 flex-shrink-0">
            {schemeCategories.map(cat => (
              <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  activeCategory === cat.id
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}>
                <span>{cat.icon}</span>
                <span>{t(cat.labelHindi, cat.label)}</span>
              </button>
            ))}
          </div>

          {/* Scheme list */}
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3 scheme-scroll">
            {filteredSchemes.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-4xl mb-3">🔍</p>
                <p className="text-gray-500 font-medium">{t('कोई योजना नहीं मिली', 'No schemes found')}</p>
                <p className="text-gray-400 text-sm mt-1">{t('दूसरे शब्दों से खोजें', 'Try different search terms')}</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-gray-400 font-medium">
                  {filteredSchemes.length} {t('योजनाएं', 'schemes')} {searchQuery ? `"${searchQuery}" ${t('के लिए', 'for')}` : ''}
                </p>
                {filteredSchemes.map(scheme => (
                  <button key={scheme.id} onClick={() => setShowSchemeDetail(scheme.id)}
                    className="card-hover w-full text-left p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                            {schemeCategories.find(c => c.id === scheme.category)?.icon} {t(schemeCategories.find(c=>c.id===scheme.category)?.labelHindi, schemeCategories.find(c=>c.id===scheme.category)?.label)}
                          </span>
                        </div>
                        <h3 className="font-semibold text-primary text-sm leading-tight">{t(scheme.nameHindi, scheme.name)}</h3>
                        <p className="text-gray-500 text-xs mt-1">{t(scheme.shortDescriptionHindi, scheme.shortDescription)}</p>
                        <p className="text-green-700 font-semibold text-xs mt-1.5">💰 {scheme.benefit}</p>
                      </div>
                      <span className="text-gray-400 text-lg flex-shrink-0">›</span>
                    </div>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scheme-scroll">
          {filteredServices.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🔍</p>
              <p className="text-gray-500 font-medium">{t('कोई सेवा नहीं मिली', 'No services found')}</p>
            </div>
          ) : (
            filteredServices.map(service => (
              <ServiceCard key={service.id} service={service} onClick={setSelectedService} />
            ))
          )}
        </div>
      )}

      {selectedService && <ServiceDetailModal service={selectedService} onClose={() => setSelectedService(null)} />}
    </div>
  );
}
