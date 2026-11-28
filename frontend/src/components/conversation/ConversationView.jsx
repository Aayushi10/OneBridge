import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { demoConversations } from '../../data/mockData';
import SchemeCard from '../schemes/SchemeCard';

function ProfileChip({ label, value, onEdit }) {
  return (
    <span className="chip cursor-pointer hover:bg-blue-100 transition-colors group" onClick={onEdit}>
      <span className="text-blue-500 text-xs">{label}:</span>
      <span className="font-medium">{value}</span>
      <span className="text-blue-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity">✏️</span>
    </span>
  );
}

function ConfirmationBubble({ message, onConfirm, onEdit, t }) {
  const [confirmed, setConfirmed] = useState(message.confirmed || false);
  if (confirmed) {
    return (
      <div className="flex justify-center my-2">
        <span className="badge-success text-sm px-4 py-2">
          ✓ {t('जानकारी की पुष्टि हो गई', 'Information confirmed')}
        </span>
      </div>
    );
  }
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mx-4 my-2 animate-fade-in">
      <p className="text-blue-800 text-sm mb-3">{message.text}</p>
      <div className="flex gap-2">
        <button onClick={() => { setConfirmed(true); onConfirm(); }}
          className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-900 transition-colors flex-1">
          ✓ {t('हाँ, सही है', 'Yes, Correct')}
        </button>
        <button onClick={onEdit}
          className="bg-white border-2 border-gray-300 text-gray-700 px-4 py-2 rounded-xl text-sm font-semibold hover:border-gray-400 transition-colors flex-1">
          ✏️ {t('बदलें', 'Edit')}
        </button>
      </div>
    </div>
  );
}

function NoticeResultBubble({ message, t }) {
  if (!message.noticeExplanation) return null;
  const { summary, deadline, actionSteps } = message.noticeExplanation;
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 mx-4 my-2 shadow-sm animate-fade-in">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">📄 {t('नोटिस विश्लेषण', 'Notice Analysis')}</p>
      <p className="text-gray-800 text-sm mb-3">{summary}</p>
      <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-3">
        <p className="text-red-700 font-semibold text-sm">⚠️ {t('अंतिम तिथि:', 'Deadline:')} {deadline}</p>
      </div>
      <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">{t('अगले कदम:', 'Action Steps:')}</p>
      <ol className="space-y-1.5">
        {actionSteps.map((step, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
            <span className="w-5 h-5 bg-primary text-white rounded-full text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function ConversationView({ onProfileEdit }) {
  const { conversation, userProfile, confirmProfile, t, language } = useApp();
  const [editingField, setEditingField] = useState(null);

  if (conversation.length === 0) return null;

  const profileLabels = {
    age: t('उम्र', 'Age'),
    district: t('जिला', 'District'),
    maritalStatus: t('वैवाहिक स्थिति', 'Marital Status'),
    occupation: t('पेशा', 'Occupation'),
    annualIncome: t('वार्षिक आय', 'Annual Income'),
    landholding: t('भूमि', 'Land'),
  };

  return (
    <div className="flex-1 overflow-y-auto py-4 space-y-3 scheme-scroll" role="log" aria-live="polite" aria-label={t('बातचीत', 'Conversation')}>
      {conversation.map((msg) => {
        if (msg.type === 'confirmation') {
          return (
            <ConfirmationBubble key={msg.id} message={msg} onConfirm={confirmProfile}
              onEdit={() => onProfileEdit?.()} t={t} />
          );
        }
        if (msg.type === 'notice' && msg.noticeExplanation) {
          return <NoticeResultBubble key={msg.id} message={msg} t={t} />;
        }

        const isUser = msg.type === 'user';
        return (
          <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} px-4 animate-slide-up`}>
            {!isUser && (
              <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 mr-2 mt-1">
                OB
              </div>
            )}
            <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
              {/* Profile chips */}
              {msg.extractedProfile && (
                <div className="flex flex-wrap gap-1.5 mb-1">
                  {Object.entries(msg.extractedProfile).filter(([k]) => k !== 'language').map(([key, val]) => (
                    <ProfileChip key={key} label={profileLabels[key] || key} value={val}
                      onEdit={() => setEditingField(key)} />
                  ))}
                </div>
              )}
              {/* Bubble */}
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line
                ${isUser
                  ? 'bg-primary text-white rounded-br-sm'
                  : 'bg-white border border-gray-200 shadow-sm text-gray-800 rounded-bl-sm'
                }`}>
                {msg.text}
              </div>
              {/* Scheme cards — support both live API schemesData and legacy mock schemes[] */}
              {msg.schemesData && msg.schemesData.length > 0 && (
                <div className="w-full space-y-2 mt-1">
                  {msg.schemesData.map(sd => (
                    <SchemeCard key={sd.scheme_id} schemeId={sd.scheme_id} schemeData={sd} compact />
                  ))}
                </div>
              )}
              {!msg.schemesData && msg.schemes && msg.schemes.length > 0 && (
                <div className="w-full space-y-2 mt-1">
                  {msg.schemes.map(id => <SchemeCard key={id} schemeId={id} compact />)}
                </div>
              )}
              {/* Follow-up */}
              {msg.followUp && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 text-sm text-blue-800 mt-1">
                  💬 {msg.followUp}
                </div>
              )}
              {/* Footer */}
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-gray-400">{msg.time}</span>
                {!isUser && (
                  <button className="text-xs text-gray-400 hover:text-primary flex items-center gap-1 transition-colors"
                    aria-label="Replay audio">
                    🔊 {t('सुनें', 'Replay')}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
