import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { sampleNoticeText } from '../../data/mockData';

const SAMPLE_ANALYSIS = {
  summary: 'आपकी विधवा पेंशन आवेदन इसलिए अस्वीकार की गई क्योंकि आपने पति का मृत्यु प्रमाण पत्र और BPL प्रमाण पत्र नहीं जमा किए।',
  summaryEn: 'Your widow pension application was rejected because the husband\'s death certificate and BPL certificate were not submitted.',
  deadline: '15 दिसंबर 2024',
  deadlineEn: '15 December 2024',
  actionSteps: [
    { hi: 'ग्राम पंचायत से पति का मृत्यु प्रमाण पत्र प्राप्त करें', en: 'Get the husband\'s death certificate from Gram Panchayat' },
    { hi: 'BPL प्रमाण पत्र का नवीनीकरण करवाएं', en: 'Get BPL certificate renewed from Talathi office' },
    { hi: 'तहसीलदार कार्यालय में अपील फॉर्म भरें', en: 'Fill the appeal form at the Tahsildar\'s office' },
    { hi: 'सभी दस्तावेज़ के साथ 15 दिसंबर से पहले जमा करें', en: 'Submit all documents before 15 December 2024' },
  ],
  checklistItems: [
    'Death Certificate (Husband)',
    'BPL Certificate (Renewed)',
    'Aadhaar Card',
    'Appeal Form (Pension Dept.)',
    'Passbook copy for DBT',
  ],
};

export default function NoticeScannerModal() {
  const { setShowNoticeScanner, t, saveScheme, toggleDoc, setActiveTab, language } = useApp();
  const [step, setStep] = useState('upload'); // upload | preview | analysis
  const [imagePreview, setImagePreview] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [addedToChecklist, setAddedToChecklist] = useState(false);
  const fileRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      alert(t('असमर्थित फ़ाइल प्रारूप। कृपया JPG, PNG या PDF अपलोड करें।', 'Unsupported format. Please upload JPG, PNG, or PDF.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => { setImagePreview(ev.target.result); setStep('preview'); };
    reader.readAsDataURL(file);
  };

  const loadSampleNotice = () => {
    setImagePreview('sample');
    setStep('preview');
  };

  const analyzeNotice = async () => {
    setIsAnalyzing(true);
    await new Promise(r => setTimeout(r, 2200));
    setAnalysis(SAMPLE_ANALYSIS);
    setIsAnalyzing(false);
    setStep('analysis');
  };

  const addToChecklist = () => {
    SAMPLE_ANALYSIS.checklistItems.forEach(item => {
      toggleDoc('widow-pension', item);
    });
    saveScheme('widow-pension');
    setAddedToChecklist(true);
  };

  const close = () => {
    setShowNoticeScanner(false);
    setStep('upload');
    setImagePreview(null);
    setAnalysis(null);
    setAddedToChecklist(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <div className="relative w-full sm:max-w-xl max-h-[92vh] bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="bg-primary text-white p-5 flex items-center gap-3">
          <span className="text-2xl">📄</span>
          <div className="flex-1">
            <h2 className="font-bold text-base">{t('नोटिस स्कैनर', 'Notice Scanner')}</h2>
            <p className="text-blue-200 text-xs">{t('सरकारी नोटिस की भाषा आसान हिंदी में', 'Understand government notices in simple language')}</p>
          </div>
          <button onClick={close} className="text-white/80 hover:text-white text-2xl p-1" aria-label="Close">×</button>
        </div>

        <div className="flex-1 overflow-y-auto scheme-scroll">
          {/* Step: Upload */}
          {step === 'upload' && (
            <div className="p-5 space-y-5">
              <div className="disclaimer">
                ℹ️ {t(
                  'यह सुविधा केवल प्रदर्शन उद्देश्य के लिए है। कोई वास्तविक AI प्रोसेसिंग नहीं होती। नमूना नोटिस विश्लेषण देखने के लिए "नमूना नोटिस लोड करें" दबाएं।',
                  'This feature is for demonstration only. No real AI processing occurs. Press "Load Sample Notice" to see a demonstration analysis.'
                )}
              </div>

              {/* Upload area */}
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-2xl p-10 text-center cursor-pointer hover:border-primary hover:bg-blue-50 transition-all">
                <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" aria-label="Upload notice image" />
                <div className="text-5xl mb-3">📸</div>
                <p className="font-semibold text-gray-700">{t('नोटिस की फोटो अपलोड करें', 'Upload a photo of the notice')}</p>
                <p className="text-gray-400 text-sm mt-1">JPG, PNG, PDF</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-sm text-gray-400">{t('या', 'or')}</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              <button onClick={loadSampleNotice}
                className="btn-accent w-full py-4 text-base">
                📋 {t('नमूना पेंशन अस्वीकृति नोटिस लोड करें', 'Load Sample Pension Rejection Notice')}
              </button>
            </div>
          )}

          {/* Step: Preview */}
          {step === 'preview' && (
            <div className="p-5 space-y-5">
              {/* Notice preview */}
              {imagePreview === 'sample' ? (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 font-mono text-xs leading-relaxed text-gray-700 max-h-72 overflow-y-auto">
                  <div className="text-center font-bold text-primary mb-3 not-italic text-sm">{sampleNoticeText.title}</div>
                  <div className="text-xs text-gray-500 mb-1">
                    <span>क्रमांक: {sampleNoticeText.refNo}</span> &nbsp;|&nbsp;
                    <span>दिनांक: {sampleNoticeText.date}</span>
                  </div>
                  <div className="font-bold mb-3">विषय: {sampleNoticeText.subject}</div>
                  <div className="whitespace-pre-line">{sampleNoticeText.content}</div>
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden border border-gray-200">
                  <img src={imagePreview} alt="Uploaded notice" className="w-full object-contain max-h-72" />
                </div>
              )}

              <button onClick={analyzeNotice} disabled={isAnalyzing}
                className="btn-primary w-full py-4 text-base disabled:opacity-70">
                {isAnalyzing ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {t('विश्लेषण हो रहा है...', 'Analyzing...')}
                  </span>
                ) : (
                  `🔍 ${t('इस नोटिस को समझाएं', 'Explain This Notice')}`
                )}
              </button>

              <button onClick={() => setStep('upload')} className="btn-secondary w-full text-sm">
                ← {t('वापस जाएं', 'Go Back')}
              </button>
            </div>
          )}

          {/* Step: Analysis */}
          {step === 'analysis' && analysis && (
            <div className="p-5 space-y-4 animate-fade-in">
              {/* Summary */}
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="text-xs font-bold text-blue-700 uppercase tracking-wide mb-2">📋 {t('सरल सारांश', 'Simple Summary')}</p>
                <p className="text-blue-800 text-sm leading-relaxed">
                  {language === 'hi' ? analysis.summary : analysis.summaryEn}
                </p>
              </div>

              {/* Deadline */}
              <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-4">
                <p className="text-xs font-bold text-red-600 uppercase tracking-wide mb-1">⚠️ {t('महत्वपूर्ण तिथि', 'Important Deadline')}</p>
                <p className="text-red-700 font-bold text-base">
                  {language === 'hi' ? analysis.deadline : analysis.deadlineEn}
                </p>
                <p className="text-red-600 text-xs mt-1">{t('इस तिथि तक दस्तावेज़ जमा करें', 'Submit documents by this date')}</p>
              </div>

              {/* Action steps */}
              <div>
                <p className="text-sm font-bold text-gray-700 mb-3">📝 {t('अगले कदम:', 'Action Steps:')}</p>
                <ol className="space-y-2">
                  {analysis.actionSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-xl">
                      <span className="w-6 h-6 bg-primary text-white rounded-full text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5">{i+1}</span>
                      <span className="text-sm text-gray-700">{language === 'hi' ? step.hi : step.en}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Add to checklist */}
              {!addedToChecklist ? (
                <button onClick={addToChecklist} className="btn-accent w-full py-3">
                  ✅ {t('अगले कदम My Services में जोड़ें', 'Add Next Steps to My Services')}
                </button>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
                  <span className="text-green-600 text-2xl">✓</span>
                  <div>
                    <p className="font-semibold text-green-700 text-sm">{t('My Services में जोड़ा गया', 'Added to My Services')}</p>
                    <button onClick={() => { close(); setActiveTab('services'); }}
                      className="text-xs text-primary underline mt-0.5">
                      {t('My Services देखें →', 'View My Services →')}
                    </button>
                  </div>
                </div>
              )}

              <div className="disclaimer">
                ⚠️ {t(
                  'यह विश्लेषण केवल प्रदर्शन के लिए है। कानूनी नोटिस के लिए कृपया संबंधित कार्यालय से संपर्क करें।',
                  'This analysis is for demonstration only. For legal notices, please contact the relevant government office.'
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
