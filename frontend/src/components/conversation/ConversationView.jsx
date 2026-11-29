import React, { useState, useEffect } from 'react';
import { Check, Pencil, Volume2, Sparkles, FileText, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SchemeCard from '../schemes/SchemeCard';

function ProfileChip({ label, value, onEdit }) {
  return (
    <button onClick={onEdit} className="chip hover:bg-indigo-100 transition-colors group">
      <span className="text-indigo-500">{label}:</span>
      <span className="font-semibold text-indigo-900">{value}</span>
      <Pencil className="w-3 h-3 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}

function ConfirmationBubble({ message, onConfirm, onEdit, t }) {
  const [confirmed, setConfirmed] = useState(message.confirmed || false);

  useEffect(() => {
    if (message.confirmed) setConfirmed(true);
  }, [message.confirmed]);

  if (confirmed) {
    return (
      <div className="flex justify-center my-1">
        <span className="badge-success">
          <Check className="w-3 h-3" />
          {t('✓', '✓')}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-white border border-indigo-100 rounded-2xl p-3.5 mx-4 my-2 animate-fade-in shadow-sm">
      <div className="flex items-start gap-2.5 mb-3">
        <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
        <p className="text-slate-800 text-sm leading-relaxed">{message.text}</p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => { setConfirmed(true); onConfirm(); }}
          className="btn-primary flex-1 py-2 text-xs bg-emerald-600 hover:bg-emerald-700"
        >
          <Check className="w-3.5 h-3.5" />
          {t('हाँ', 'Yes')}
        </button>
        <button onClick={onEdit} className="btn-secondary flex-1 py-2 text-xs">
          <Pencil className="w-3 h-3" />
          {t('बदलें', 'Edit')}
        </button>
      </div>
    </div>
  );
}

function NoticeResultBubble({ message, t }) {
  if (!message.noticeExplanation) return null;
  const { summary, deadline, actionSteps } = message.noticeExplanation;
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 mx-4 my-2 shadow-sm animate-fade-in space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <FileText className="w-3.5 h-3.5 text-indigo-600" />
        <span>{t('नोटिस', 'Notice')}</span>
      </div>
      <p className="text-slate-800 text-sm leading-relaxed">{summary}</p>
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
        <p className="text-rose-800 font-semibold text-xs">{deadline}</p>
      </div>
      <ol className="space-y-1.5">
        {actionSteps.map((step, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
            <span className="w-5 h-5 bg-indigo-600 text-white rounded-full text-xs flex items-center justify-center flex-shrink-0 font-semibold mt-0.5">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function ConversationView({ onConfirmMessage, onProfileEdit, onReplay }) {
  const { conversation, confirmProfile, t } = useApp();

  if (conversation.length === 0) return null;

  const profileLabels = {
    age: t('उम्र', 'Age'),
    district: t('जिला', 'Dist'),
    maritalStatus: t('स्थिति', 'Status'),
    occupation: t('पेशा', 'Work'),
    annualIncome: t('आय', 'Income'),
    landholding: t('भूमि', 'Land'),
  };

  return (
    <div className="py-4 space-y-3" role="log" aria-live="polite">
      {conversation.map((msg) => {
        if (msg.type === 'confirmation') {
          return (
            <ConfirmationBubble
              key={msg.id}
              message={msg}
              onConfirm={() => { confirmProfile(); onConfirmMessage?.(); }}
              onEdit={() => onProfileEdit?.()}
              t={t}
            />
          );
        }

        if (msg.type === 'notice' && msg.noticeExplanation) {
          return <NoticeResultBubble key={msg.id} message={msg} t={t} />;
        }

        const isUser = msg.type === 'user';
        const nonEmptyChips = msg.extractedProfile
          ? Object.entries(msg.extractedProfile).filter(([k, v]) => k !== 'language' && v)
          : [];

        return (
          <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} px-4 animate-slide-up`}>
            {!isUser && (
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white flex-shrink-0 mr-2.5 mt-0.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            )}
            <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
              {/* Profile chips */}
              {nonEmptyChips.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {nonEmptyChips.map(([key, val]) => (
                    <ProfileChip
                      key={key}
                      label={profileLabels[key] || key}
                      value={val}
                      onEdit={() => onProfileEdit?.(key)}
                    />
                  ))}
                </div>
              )}

              {/* Message bubble */}
              {msg.text && (
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-br-sm shadow-sm'
                      : 'bg-white border border-slate-200/80 shadow-sm text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              )}

              {/* Scheme cards */}
              {msg.schemesData?.length > 0 && (
                <div className="w-full grid grid-cols-1 gap-2 mt-0.5">
                  {msg.schemesData.map((sd) => (
                    <SchemeCard key={sd.scheme_id} schemeId={sd.scheme_id} schemeData={sd} compact />
                  ))}
                </div>
              )}
              {!msg.schemesData && msg.schemes?.length > 0 && (
                <div className="w-full grid grid-cols-1 gap-2 mt-0.5">
                  {msg.schemes.map((id) => (
                    <SchemeCard key={id} schemeId={id} compact />
                  ))}
                </div>
              )}

              {/* Replay — icon only */}
              {!isUser && msg.text && (
                <button
                  onClick={() => onReplay?.(msg.text)}
                  className="text-slate-400 hover:text-indigo-600 transition-colors px-1 self-start"
                  aria-label={t('दोबारा सुनें', 'Replay')}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
