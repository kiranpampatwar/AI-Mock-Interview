import React from 'react';

export default function AIAvatar({ isSpeaking }) {
  return (
    <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-700 flex flex-col items-center justify-center shadow-inner">
      <div className={`w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg transition-transform duration-300 ${isSpeaking ? 'scale-110 animate-pulse ring-4 ring-cyan-400/40' : 'scale-100'}`}>
        <div className="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center">
          <span className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">AI</span>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${isSpeaking ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`}></span>
        <span className="text-xs font-semibold text-slate-300 tracking-wide uppercase">
          {isSpeaking ? 'Interviewer Speaking...' : 'AI Evaluator Panel'}
        </span>
      </div>
    </div>
  );
}