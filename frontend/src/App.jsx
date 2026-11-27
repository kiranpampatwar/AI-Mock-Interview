import React, { useState, useEffect, useRef } from 'react';
import { Video, Award, RefreshCw, Play, ArrowRight, ShieldAlert, Mic, MicOff, Volume2 } from 'lucide-react';

export default function App() {
  const [step, setStep] = useState('setup');

  const [role, setRole] = useState('Software Engineer');
  const [experienceLevel, setExperienceLevel] = useState('Fresher (0 Years)');
  const [skills, setSkills] = useState('Python, SQL');

  const [history, setHistory] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [turnCount, setTurnCount] = useState(0);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState([]);

  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const isAdvancingRef = useRef(false);

  const stages = [
    "Phase 1: Introduction & Fundamentals",
    "Phase 2: Core Problem Solving",
    "Phase 3: Edge Cases & Debugging",
    "Phase 4: Best Practices & Summary"
  ];

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && step === 'interview') {
        setTabSwitchCount(prev => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [step]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' ';
        }
        setCurrentAnswer(transcript);
      };
      recognitionRef.current = recognition;
    }
  }, []);

  const startListening = () => {
    if (!recognitionRef.current) return;
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      recognitionRef.current.start();
      setIsListening(true);
    } catch (e) {}
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    setIsListening(false);
  };

  const speakText = (text, onEnd) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    stopListening();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.includes('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha'))) || voices[0];
    if (voice) utterance.voice = voice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (onEnd) onEnd();
      else startListening();
    };

    window.speechSynthesis.speak(utterance);
  };

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {}
  };

  const handleStart = async () => {
    setLoading(true);
    setTabSwitchCount(0);
    setHistory([]);
    setTurnCount(0);
    setCurrentAnswer('');
    isAdvancingRef.current = false;

    try {
      const res = await fetch('[http://127.0.0.1:8000/api/generate-questions](http://127.0.0.1:8000/api/generate-questions)', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, seniority: experienceLevel, jobDescription: skills })
      });
      const data = await res.json();
      const firstQ = data?.questions?.[0] || `Let's begin. Can you introduce yourself and discuss your experience with ${skills}?`;

      setCurrentQuestion(firstQ);
      setStep('interview');
      setTimeout(() => startWebcam(), 100);
      speakText(`Welcome to your AI mock interview. Let's begin. ${firstQ}`);
    } catch (err) {
      alert(`Connection error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;
    stopListening();

    const finalAnswer = currentAnswer.trim() || "No response provided.";
    const updatedHistory = [...history, { question: currentQuestion, answer: finalAnswer }];
    setHistory(updatedHistory);
    setCurrentAnswer('');

    if (turnCount >= 3) {
      finishInterview(updatedHistory);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('[http://127.0.0.1:8000/api/next-question](http://127.0.0.1:8000/api/next-question)', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, seniority: experienceLevel, jobDescription: skills, history: updatedHistory })
      });
      const data = await res.json();

      if (data.finished || !data.nextQuestion) {
        finishInterview(updatedHistory);
      } else {
        setTurnCount(prev => prev + 1);
        setCurrentQuestion(data.nextQuestion);
        isAdvancingRef.current = false;
        speakText(`Understood. ${data.nextQuestion}`);
      }
    } catch (err) {
      finishInterview(updatedHistory);
    } finally {
      setLoading(false);
    }
  };

  const finishInterview = async (finalHistory) => {
    stopListening();
    setEvaluating(true);
    setStep('feedback');
    speakText("Interview complete. Generating your performance scorecard.");

    try {
      const results = [];
      for (let item of finalHistory) {
        const res = await fetch('[http://127.0.0.1:8000/api/evaluate-answer](http://127.0.0.1:8000/api/evaluate-answer)', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: item.question, answer: item.answer, role, seniority: experienceLevel })
        });
        results.push(await res.json());
      }
      setEvaluations(results);
    } catch (err) {
      console.error(err);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center p-6 font-sans">
      <header className="w-full max-w-6xl flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <Video className="w-6 h-6 text-indigo-400"/>
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            AI Mock Interview Portal
          </h1>
        </div>
        {tabSwitchCount > 0 && (
          <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/30 px-3 py-1 rounded-full flex items-center gap-1.5 font-medium">
            <ShieldAlert className="w-3.5 h-3.5"/> Proctor Warning: {tabSwitchCount} Tab Shift(s)
          </span>
        )}
      </header>

      {step === 'setup' && (
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-100">Setup Mock Interview</h2>
            <p className="text-xs text-slate-400 mt-1">Configure your role, experience level, and exact skills.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Target Job Role</label>
            <input 
              type="text" 
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500" 
              value={role} 
              onChange={(e) => setRole(e.target.value)} 
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Experience Bracket</label>
              <select 
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500" 
                value={experienceLevel} 
                onChange={(e) => setExperienceLevel(e.target.value)}
              >
                <option>Fresher (0 Years)</option>
                <option>1-3 Years (Junior)</option>
                <option>3-5 Years (Mid-Level)</option>
                <option>5+ Years (Senior / Lead)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Skill Set / Tech Stack</label>
              <input 
                type="text" 
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500" 
                value={skills} 
                onChange={(e) => setSkills(e.target.value)} 
              />
            </div>
          </div>

          <button 
            onClick={handleStart} 
            disabled={loading} 
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg flex justify-center items-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? <RefreshCw className="animate-spin w-5 h-5"/> : <Play className="w-4 h-4 fill-current"/>}
            {loading ? 'Initializing...' : 'Start Mock Interview'}
          </button>
        </div>
      )}

      {step === 'interview' && (
        <div className="w-full max-w-6xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">AI Interviewer</span>
              <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                <div className={`w-24 h-24 rounded-full bg-indigo-600/20 border-2 border-indigo-500 flex items-center justify-center ${isSpeaking ? 'animate-pulse scale-105' : ''}`}>
                  <Video className="w-10 h-10 text-indigo-400"/>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Candidate Video Feed</span>
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-slate-800 shadow-inner">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <span className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-3 py-1 rounded-full font-semibold">
                {stages[turnCount] || `Stage ${turnCount + 1}`}
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                {isListening ? (
                  <span className="flex items-center gap-1 text-emerald-400"><Mic className="w-3.5 h-3.5 animate-pulse"/> Listening...</span>
                ) : isSpeaking ? (
                  <span className="text-cyan-400 flex items-center gap-1"><Volume2 className="w-3.5 h-3.5 animate-pulse"/> Speaking...</span>
                ) : (
                  <span className="text-slate-500"><MicOff className="w-3.5 h-3.5"/> Standby</span>
                )}
              </span>
            </div>

            <p className="text-lg font-medium text-slate-100 bg-slate-950 p-4 rounded-lg border border-slate-800">
              "{currentQuestion}"
            </p>

            <div>
              <label className="text-xs text-slate-400 mb-1 block font-medium">Your Response (Spoken transcript or manual text):</label>
              <textarea
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                rows="3"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                placeholder="Speak into your mic or type your answer..."
              />
            </div>

            <button
              onClick={handleNext}
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg font-medium flex justify-center items-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <RefreshCw className="animate-spin w-5 h-5"/>
              ) : (
                <>
                  <span>{turnCount >= 3 ? 'Complete Interview & View Scorecard' : 'Submit Answer & Proceed'}</span>
                  <ArrowRight className="w-4 h-4"/>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {step === 'feedback' && (
        <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 shadow-2xl">
          <h2 className="text-2xl font-bold flex items-center gap-2.5">
            <Award className="w-7 h-7 text-indigo-400"/> Performance Scorecard
          </h2>

          {evaluating ? (
            <div className="text-center py-16 space-y-4">
              <RefreshCw className="animate-spin w-10 h-10 text-indigo-500 mx-auto"/>
              <p className="text-slate-300 text-sm font-medium">Analyzing interview transcript...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {evaluations.map((evalData, idx) => (
                <div key={idx} className="border border-slate-800 rounded-xl p-5 bg-slate-950 space-y-3">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-slate-200 text-sm">Q{idx + 1}: {history[idx]?.question}</h3>
                    <span className="text-indigo-300 text-xs font-bold bg-indigo-950/80 px-3 py-1 rounded-md border border-indigo-800">
                      Score: {evalData.score} / 100
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 bg-slate-900 p-3 rounded-lg border border-slate-800/80 italic">
                    "Your Answer: {history[idx]?.answer}"
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                      <span className="text-cyan-400 font-semibold block mb-1">Technical Precision:</span>
                      <span className="text-slate-300 leading-relaxed">{evalData.technicalDepth}</span>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                      <span className="text-indigo-400 font-semibold block mb-1">Communication Style:</span>
                      <span className="text-slate-300 leading-relaxed">{evalData.communication}</span>
                    </div>
                  </div>
                  <div className="bg-indigo-950/20 border border-indigo-900/40 p-3.5 rounded-lg text-xs space-y-1">
                    <strong className="text-indigo-300 block font-semibold">Model Ideal Response:</strong>
                    <p className="text-slate-300 leading-relaxed">{evalData.idealAnswer}</p>
                  </div>
                </div>
              ))}
              <button 
                onClick={() => setStep('setup')} 
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg font-medium transition-colors cursor-pointer"
              >
                Start New Mock Interview
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}