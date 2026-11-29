import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSpeech } from '../../hooks/useSpeech';
import { sampleNoticeText } from '../../data/mockData';
import { explainSampleNotice, explainUploadedNotice } from '../../services/api';

export default function NoticeScannerModal() {
  const { setShowNoticeScanner, t, saveScheme, toggleDoc, language, ttsEnabled } = useApp();
  const { speak, cancelSpeech, isSpeaking } = useSpeech({ language });
  const [step, setStep] = useState('upload'); // upload | preview | analyzing | analysis | error
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isSample, setIsSample] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [addedToChecklist, setAddedToChecklist] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      alert(t('असमर्थित फ़ाइल प्रारूप। कृपया JPG, PNG या WEBP अपलोड करें।', 'Unsupported format. Please upload JPG, PNG, or WEBP.'));
      return;
    }
    setUploadedFile(file);
    setIsSample(false);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target.result);
      setStep('preview');
    };
    reader.readAsDataURL(file);
  };

  const loadSampleNotice = () => {
    setImagePreview('sample');
    setIsSample(true);
    setUploadedFile(null);
    setStep('preview');
  };

  const analyzeNotice = async () => {
    setStep('analyzing');
    setErrorMsg('');
    try {
      let result;
      if (isSample) {
        result = await explainSampleNotice('pension_rejection', language);
      } else if (uploadedFile) {
        result = await explainUploadedNotice(uploadedFile, language);
      } else {
        throw new Error('No notice to analyze');
      }
      setAnalysis(result);
      setStep('analysis');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to analyze notice.');
      setStep('error');
    }
  };

  const addToChecklist = () => {
    const items = analysis?.action_steps || [];
    items.forEach((item) => toggleDoc('widow-pension', item));
    saveScheme('widow-pension');
    setAddedToChecklist(true);
  };

  const buildSpeechText = (res) => {
    if (!res) return '';
    const parts = [res.explanation_3_sentences];
    if (res.deadline) {
      parts.push(`${t('अंतिम तिथि', 'Deadline')}: ${res.deadline}`);
    }
    if (res.action_steps?.length) {
      parts.push(`${t('अगले कदम', 'Next steps')}: ${res.action_steps.join('. ')}`);
    }
    return parts.filter(Boolean).join('. ');
  };

  useEffect(() => {
    if (step === 'analysis' && analysis && ttsEnabled) {
      speak(buildSpeechText(analysis));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, analysis]);

  const close = () => {
    cancelSpeech();
    setShowNoticeScanner(false);
    setStep('upload');
    setImagePreview(null);
    setUploadedFile(null);
    setIsSample(false);
    setAnalysis(null);
    setAddedToChecklist(false);
    setErrorMsg('');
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

        <div className="flex-1 overflow-y-auto">
          {/* Step: Upload */}
          {step === 'upload' && (
            <div className="p-5 space-y-5">
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-800">
                ℹ️ {t(
                  'अपने सरकारी नोटिस की फोटो अपलोड करें या नमूना नोटिस देखें।',
                  'Upload a photo of your government notice, or try the sample notice.'
                )}
              </div>

              {/* Upload area */}
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center cursor-pointer hover:border-primary hover:bg-blue-50 transition-all"
              >
                <div className="text-5xl mb-3">📸</div>
                <p className="font-semibold text-gray-700 text-sm">
                  {t('नोटिस की फोटो अपलोड करें', 'Upload notice photo')}
                </p>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400">{t('या', 'OR')}</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              {/* Sample notice */}
              <button
                onClick={loadSampleNotice}
                className="w-full border-2 border-orange-200 bg-orange-50 hover:bg-orange-100 rounded-2xl p-4 text-left transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📮</span>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">
                      {t('नमूना नोटिस लोड करें', 'Load Sample Notice')}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {t('विधवा पेंशन अस्वीकृति — सातारा', 'Widow Pension Rejection — Satara')}
                    </p>
                  </div>
                  <span className="ml-auto text-orange-400">▶</span>
                </div>
              </button>
            </div>
          )}

          {/* Step: Preview */}
          {step === 'preview' && (
            <div className="p-5 space-y-5">
              {imagePreview === 'sample' ? (
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 font-mono text-xs text-gray-700 leading-relaxed max-h-72 overflow-y-auto">
                  <p className="font-bold text-center text-sm mb-2">{sampleNoticeText.title}</p>
                  <p className="text-gray-500 text-center mb-3">{sampleNoticeText.refNo} | {sampleNoticeText.date}</p>
                  <p className="font-semibold mb-2">{sampleNoticeText.subject}</p>
                  <pre className="whitespace-pre-wrap text-xs">{sampleNoticeText.content}</pre>
                </div>
              ) : (
                <img src={imagePreview} alt="Uploaded notice" className="w-full rounded-xl border border-gray-200 max-h-72 object-contain" />
              )}

              <div className="flex gap-3">
                <button onClick={() => setStep('upload')} className="flex-1 border-2 border-gray-300 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:border-gray-400 transition-colors">
                  ← {t('वापस', 'Back')}
                </button>
                <button onClick={analyzeNotice} className="flex-1 bg-primary text-white py-3 rounded-xl font-semibold text-sm hover:bg-blue-900 transition-colors">
                  🔍 {t('विश्लेषण करें', 'Analyze Notice')}
                </button>
              </div>
            </div>
          )}

          {/* Step: Analyzing */}
          {step === 'analyzing' && (
            <div className="p-10 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="font-semibold text-gray-700">
                {t('नोटिस पढ़ी जा रही है...', 'Analyzing your notice...')}
              </p>
              <p className="text-xs text-gray-400">
                {t('AI नोटिस की भाषा समझ रहा है', 'AI is reading the notice language')}
              </p>
            </div>
          )}

          {/* Step: Error */}
          {step === 'error' && (
            <div className="p-6 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
                ⚠️ {errorMsg}
              </div>
              <button onClick={() => setStep('upload')} className="w-full border-2 border-gray-300 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:border-gray-400 transition-colors">
                ← {t('वापस', 'Try again')}
              </button>
            </div>
          )}

          {/* Step: Analysis result */}
          {step === 'analysis' && analysis && (
            <div className="p-5 space-y-4">
              {/* Explanation */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wide">📋 {t('सरल भाषा में', 'Plain Language Summary')}</p>
                  {isSpeaking ? (
                    <button
                      onClick={cancelSpeech}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-semibold transition-colors"
                      aria-label={t('आवाज़ रोकें', 'Stop Audio')}
                    >
                      <Square className="w-3 h-3 fill-current" />
                      {t('आवाज़ रोकें', 'Stop Audio')}
                    </button>
                  ) : (
                    <button
                      onClick={() => speak(buildSpeechText(analysis))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-semibold transition-colors"
                      aria-label={t('सुनें', 'Listen')}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {t('सुनें', 'Listen')}
                    </button>
                  )}
                </div>
                <p className="text-sm text-blue-900 leading-relaxed">{analysis.explanation_3_sentences}</p>
              </div>

              {/* Deadline */}
              {analysis.deadline && (
                <div className={`border rounded-xl p-3 ${analysis.is_urgent ? 'bg-red-50 border-red-300' : 'bg-yellow-50 border-yellow-300'}`}>
                  <p className={`font-semibold text-sm ${analysis.is_urgent ? 'text-red-700' : 'text-yellow-800'}`}>
                    ⏰ {t('अंतिम तिथि:', 'Deadline:')} {analysis.deadline}
                  </p>
                </div>
              )}

              {/* Action Steps */}
              {analysis.action_steps?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">{t('अगले कदम:', 'What to do next:')}</p>
                  <ol className="space-y-2">
                    {analysis.action_steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="w-5 h-5 bg-primary text-white rounded-full text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Add to checklist */}
              {!addedToChecklist ? (
                <button onClick={addToChecklist} className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition-colors">
                  ✅ {t('दस्तावेज़ सूची में जोड़ें', 'Add Documents to My Checklist')}
                </button>
              ) : (
                <div className="bg-green-50 border border-green-300 rounded-xl p-3 text-center text-sm text-green-700 font-semibold">
                  ✓ {t('दस्तावेज़ सूची में जोड़ दिया गया', 'Added to your document checklist')}
                </div>
              )}

              <button onClick={() => { cancelSpeech(); setStep('upload'); }} className="w-full border-2 border-gray-200 text-gray-500 py-2.5 rounded-xl text-sm hover:border-gray-300 transition-colors">
                {t('नई नोटिस स्कैन करें', 'Scan Another Notice')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
