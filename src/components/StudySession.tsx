import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, ChevronRight, RefreshCw, AlertCircle, HelpCircle, Eye, Check, CheckCircle2, 
  HelpCircle as HintIcon, Info, Sparkles, BookOpen, Layers, RotateCw
} from 'lucide-react';
import { User, Flashcard } from '../types';

interface StudySessionProps {
  currentUser: User;
  deckId: string;
  deckTitle: string;
  onClose: (refreshDashboard: boolean) => void;
  onLaunchQuiz: () => void;
}

interface AnnotatedCard extends Flashcard {
  box: number;
  isNew: boolean;
  isDue: boolean;
  next_review_at: string;
}

export default function StudySession({ currentUser, deckId, deckTitle, onClose, onLaunchQuiz }: StudySessionProps) {
  const [cards, setCards] = useState<AnnotatedCard[]>([]);
  const [allLoaded, setAllLoaded] = useState<AnnotatedCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<'spaced' | 'cram'>('spaced'); // cram = all cards; spaced = due only
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionLogs, setSessionLogs] = useState<Array<{ cardId: string; rating: string }>>([]);

  const loadCards = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/decks/${deckId}/study?userId=${currentUser.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load study list");
      
      setAllLoaded(data);
      applyStudyFilters(data, studyMode);
    } catch (err: any) {
      setError(err.message || "Failed to start study session");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCards();
  }, [deckId, currentUser.id]);

  const applyStudyFilters = (loadedList: AnnotatedCard[], mode: 'spaced' | 'cram') => {
    let filtered = [...loadedList];
    if (mode === 'spaced') {
      // Due only
      filtered = loadedList.filter(c => c.isDue);
    }
    setCards(filtered);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setSessionCompleted(false);
  };

  const handleModeChange = (mode: 'spaced' | 'cram') => {
    setStudyMode(mode);
    applyStudyFilters(allLoaded, mode);
  };

  const handleRate = async (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (cards.length === 0) return;
    const currentCard = cards[currentIndex];

    try {
      // Log learning transaction with database
      const res = await fetch(`/api/cards/${currentCard.id}/study`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          deckId,
          rating
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save learning state");

      // Log success locally for final session resume summary
      setSessionLogs(prev => [...prev, { cardId: currentCard.id, rating }]);

      // Transition to next card
      if (currentIndex + 1 < cards.length) {
        setIsFlipped(false);
        setShowHint(false);
        setTimeout(() => {
          setCurrentIndex(prev => prev + 1);
        }, 200);
      } else {
        // Complete session
        setSessionCompleted(true);
      }
    } catch (err: any) {
      alert("Error logging response: " + err.message);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setShowHint(false);
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < cards.length) {
      setIsFlipped(false);
      setShowHint(false);
      setCurrentIndex(prev => prev + 1);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 space-y-4">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        <span className="text-sm text-slate-500 font-mono">Syncing Spaced Leitner Indexes...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center text-red-800 font-sans max-w-lg mx-auto mt-10">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500 mb-3" />
        <h4 className="font-bold">Study Load Interrupted</h4>
        <p className="text-xs mt-1">{error}</p>
        <button onClick={loadCards} className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold">
          Try Again
        </button>
      </div>
    );
  }

  const activeCard = cards[currentIndex];
  const finishedCount = sessionLogs.length;
  const remainingCount = cards.length - currentIndex;

  return (
    <div className="py-2 max-w-2xl mx-auto font-sans">
      
      {/* Session Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
        <button
          onClick={() => onClose(finishedCount > 0)}
          className="flex items-center space-x-1.5 text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium text-sm transition"
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Exit Session</span>
        </button>

        <div className="text-center">
          <span className="text-xs uppercase tracking-widest font-mono text-slate-400 font-semibold block">
            Active Study
          </span>
          <span className="font-bold text-slate-900 dark:text-white max-w-[200px] block overflow-hidden text-ellipsis whitespace-nowrap">
            {deckTitle}
          </span>
        </div>

        {/* Override Cram Tool */}
        {!sessionCompleted && cards.length > 0 && (
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-xs font-medium">
            <button
              onClick={() => handleModeChange('spaced')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                studyMode === 'spaced'
                  ? 'bg-white text-indigo-700 dark:bg-slate-900 dark:text-indigo-400 font-bold shadow-sm'
                  : 'text-slate-500'
              }`}
              title="Only cards scheduled for practice right now"
            >
              Due
            </button>
            <button
              onClick={() => handleModeChange('cram')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                studyMode === 'cram'
                  ? 'bg-white text-indigo-700 dark:bg-slate-900 dark:text-indigo-400 font-bold shadow-sm'
                  : 'text-slate-500'
              }`}
              title="Practice all deck cards immediately"
            >
              All Decks
            </button>
          </div>
        )}
        {(sessionCompleted || cards.length === 0) && <div className="w-20" />}
      </div>

      {sessionCompleted ? (
        /* SUCCESS SUMMARY COMPONENT */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 p-8 rounded-3xl text-center shadow-lg space-y-6"
        >
          <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/40 rounded-full flex items-center justify-center mx-auto text-emerald-500">
            <CheckCircle2 className="w-10 h-10 animate-pulse" />
          </div>

          <div>
            <h3 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              Session Mastered!
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
              Outstanding effort! You've successfully completed studying your active cards under Leitner scheduling intervals.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-slate-50 dark:bg-slate-855 p-4 rounded-2xl border border-slate-205 dark:border-slate-800">
            <div className="text-center">
              <span className="block text-[10px] text-slate-400 font-mono tracking-wider uppercase font-semibold">
                Studied Count
              </span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {finishedCount} cards
              </span>
            </div>
            <div className="text-center">
              <span className="block text-[10px] text-slate-400 font-mono tracking-wider uppercase font-semibold">
                Accuracy Level
              </span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {Math.round(
                  (sessionLogs.filter(l => ['good', 'easy'].includes(l.rating)).length / Math.max(1, finishedCount)) * 100
                )}%
              </span>
            </div>
          </div>

          {/* AI loop trigger recommendation */}
          <div className="p-4 bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-slate-850 dark:to-indigo-950/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 text-left max-w-lg mx-auto flex items-start space-x-3">
            <Sparkles className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0 animate-bounce" />
            <div>
              <span className="block text-xs font-bold text-indigo-850 dark:text-indigo-400">
                Cognitive Integration Challenge!
              </span>
              <span className="block text-[11px] text-indigo-700/80 dark:text-indigo-300 mt-0.5">
                Ready to put your newly reviewed concepts to the test? Use our live **Gemini AI Generator** to compose an interactive MCQ quiz tailored specifically to these definition cards!
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 max-w-md mx-auto pt-4">
            <button
              onClick={() => onClose(true)}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-50 transition cursor-pointer"
            >
              Return to Decks
            </button>
            <button
              onClick={onLaunchQuiz}
              className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-100 dark:shadow-none transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-white fill-indigo-400" />
              <span>Launch AI Quiz Now</span>
            </button>
          </div>
        </motion.div>
      ) : cards.length === 0 ? (
        /* EMPTY QUEUE SCREEN */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 rounded-2xl text-center max-w-md mx-auto">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">Platform Fully Up-to-Date!</h4>
          <p className="text-xs text-slate-550 dark:text-slate-400 mt-2">
            No pending flashcard schedules inside this category group right now.
          </p>
          
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={() => handleModeChange('cram')}
              className="w-full py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400 text-xs font-bold rounded-xl transition"
            >
              Switch to Direct Practice (Cram Mode)
            </button>
            <button
              onClick={() => onClose(false)}
              className="w-full py-2.5 px-4 border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-50 transition"
            >
              Go Back to Library
            </button>
          </div>
        </div>
      ) : (
        /* ACTIVE PRACTICE BOARD */
        <div className="space-y-6">
          
          {/* Progress Indicators */}
          <div className="flex items-center justify-between text-xs text-slate-500 font-mono font-medium">
            <span>Reviewed: <b className="text-slate-700 dark:text-white">{currentIndex}</b> / {cards.length}</span>
            <span>Box Level: <b className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400 font-bold">Box {activeCard.box || 1}</b></span>
          </div>

          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${(currentIndex / cards.length) * 100}%` }}
            ></div>
          </div>

          {/* FLIP INTERACTIVE CANVAS */}
          <div className="perspective-1000 h-80 relative">
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              className="w-full h-full transform-style-3d relative"
            >
              
              {/* CARD FRONT SIDE PANEL */}
              <div className="absolute inset-0 backface-hidden bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] tracking-widest font-mono text-slate-400 font-bold uppercase">
                    Question Front
                  </span>
                  {activeCard.isNew && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[9px] font-mono tracking-wider uppercase">
                      New
                    </span>
                  )}
                </div>

                <div className="text-center py-6">
                  <p className="text-lg font-bold text-slate-905 dark:text-white leading-relaxed max-h-48 overflow-y-auto">
                    {activeCard.front}
                  </p>
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <div className="flex items-center space-x-1 hover:text-slate-600 transition cursor-pointer" onClick={() => setShowHint(!showHint)}>
                    <HelpCircle className="w-4 h-4 text-indigo-500" />
                    <span>{showHint ? "Hide Hint" : "Reveal Hint"}</span>
                  </div>
                  {activeCard.tags && (
                    <div className="flex flex-wrap gap-1">
                      {activeCard.tags.split(',').slice(0, 2).map(t => (
                        <span key={t} className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 text-[9px] font-mono rounded">
                          #{t.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Micro Hint Tooltip Display */}
                {showHint && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute bottom-16 left-6 right-6 p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100/50 dark:border-indigo-900/40 text-[11px] text-indigo-800 dark:text-indigo-400 flex items-start space-x-1.5"
                  >
                    <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <span><b>Hint:</b> {activeCard.hint || "No optional hint registered."}</span>
                  </motion.div>
                )}
              </div>

              {/* CARD BACK SIDE PANEL */}
              <div 
                className="absolute inset-0 backface-hidden bg-white dark:bg-slate-900 border-2 border-slate-205 dark:border-slate-850 rounded-3xl p-6 flex flex-col justify-between shadow-sm transform-rotateY-180"
              >
                <div className="flex justify-between items-start mb-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
                  <span className="text-[10px] tracking-widest font-mono text-slate-400 font-bold uppercase">
                    Answer Key
                  </span>
                  {activeCard.isNew && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px] font-mono tracking-wider uppercase">
                      New
                    </span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-center text-center py-4 overflow-y-auto max-h-[160px] scrollbar-thin">
                  <p className="text-base font-extrabold text-slate-900 dark:text-white leading-relaxed">
                    {activeCard.back}
                  </p>
                  {activeCard.explanation && (
                    <p className="text-[11px] text-slate-500 italic mt-2 line-clamp-4">
                      {activeCard.explanation}
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-2 flex flex-wrap gap-1">
                  {activeCard.tags ? activeCard.tags.split(',').map(t => (
                    <span key={t} className="px-1.5 py-0.5 bg-slate-105 dark:bg-slate-800 text-slate-500 text-[9px] font-mono rounded">
                      #{t.trim()}
                    </span>
                  )) : (
                    <span className="text-[9px] text-slate-400 font-mono">#general</span>
                  )}
                </div>
              </div>

            </motion.div>
          </div>

          {/* NAVIGATION AND FLIP CONTROLS */}
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className={`flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                currentIndex === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 shadow-sm'
              }`}
              title="Previous card"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={() => setIsFlipped(!isFlipped)}
              className="flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all"
              title="Flip card"
            >
              <RotateCw className={`w-4 h-4 transition-transform ${isFlipped ? 'rotate-180' : ''}`} />
              <span>{isFlipped ? 'Show Question' : 'Show Answer'}</span>
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex >= cards.length - 1}
              className={`flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                currentIndex >= cards.length - 1
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 shadow-sm'
              }`}
              title="Next card (skip rating)"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* ACTIVE RATING RANGES CONTROLS */}
          <div className="space-y-4">
            <div className="text-center text-xs text-slate-400 font-mono tracking-wide">
              {isFlipped ? "HOW CONFIDENT WERE YOU IN RECALLING THIS ANSWER?" : "FLIP CARD TO SCORE CONFIDENCE INTERVALS"}
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                disabled={!isFlipped}
                onClick={() => handleRate('again')}
                className={`py-3.5 px-2 rounded-2xl border-2 font-bold cursor-pointer transition text-center flex flex-col justify-center items-center ${
                  isFlipped 
                    ? 'border-red-150 bg-red-50/50 hover:bg-red-50 text-red-700 dark:border-red-950 dark:bg-red-950/20 dark:text-red-400 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-350 opacity-40 cursor-not-allowed'
                }`}
              >
                <span className="text-sm">Again</span>
                <span className="text-[9px] font-mono opacity-80 mt-1 font-normal">Box 1 • Daily Same</span>
              </button>

              <button
                disabled={!isFlipped}
                onClick={() => handleRate('hard')}
                className={`py-3.5 px-2 rounded-2xl border-2 font-bold cursor-pointer transition text-center flex flex-col justify-center items-center ${
                  isFlipped 
                    ? 'border-amber-150 bg-amber-50/50 hover:bg-amber-50 text-amber-700 dark:border-amber-950 dark:bg-amber-950/20 dark:text-amber-400 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-350 opacity-40 cursor-not-allowed'
                }`}
              >
                <span className="text-sm">Hard</span>
                <span className="text-[9px] font-mono opacity-80 mt-1 font-normal">Demote • Box {Math.max(1, (activeCard.box || 1) - 1)}</span>
              </button>

              <button
                disabled={!isFlipped}
                onClick={() => handleRate('good')}
                className={`py-3.5 px-2 rounded-2xl border-2 font-bold cursor-pointer transition text-center flex flex-col justify-center items-center ${
                  isFlipped 
                    ? 'border-indigo-150 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-700 dark:border-indigo-950 dark:bg-indigo-950/20 dark:text-indigo-400 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-350 opacity-40 cursor-not-allowed'
                }`}
              >
                <span className="text-sm">Good</span>
                <span className="text-[9px] font-mono opacity-80 mt-1 font-normal">Next • Box {Math.min(5, (activeCard.box || 1) + 1)}</span>
              </button>

              <button
                disabled={!isFlipped}
                onClick={() => handleRate('easy')}
                className={`py-3.5 px-2 rounded-2xl border-2 font-bold cursor-pointer transition text-center flex flex-col justify-center items-center ${
                  isFlipped 
                    ? 'border-emerald-150 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-700 dark:border-emerald-910 dark:bg-emerald-950/20 dark:text-emerald-400 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 text-slate-350 opacity-40 cursor-not-allowed'
                }`}
              >
                <span className="text-sm">Easy</span>
                <span className="text-[9px] font-mono opacity-80 mt-1 font-normal">Boost • Box {Math.min(5, (activeCard.box || 1) + 2)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
