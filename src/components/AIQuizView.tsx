import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, AlertCircle, RefreshCw, CheckCircle2, XCircle, ChevronRight, 
  BookOpen, Layers, Award, CornerDownRight, Check, X
} from 'lucide-react';
import { User, AIQuizQuestion } from '../types';

interface AIQuizViewProps {
  currentUser: User;
  deckId: string;
  deckTitle: string;
  onClose: () => void;
}

export default function AIQuizView({ currentUser, deckId, deckTitle, onClose }: AIQuizViewProps) {
  const [questions, setQuestions] = useState<AIQuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Practice states
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Array<{ questionIdx: number; chosenIdx: number; correct: boolean }>>([]);

  const loadQuiz = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Quiz generation failed");
      
      setQuestions(data.quiz || []);
      setCurrentIndex(0);
      setSelectedOptionIdx(null);
      setQuizScore(0);
      setQuizSubmitted(false);
      setUserAnswers([]);
    } catch (err: any) {
      setError(err.message || "Failed to trigger AI quiz maker");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz();
  }, [deckId]);

  const handleSelectOption = (idx: number) => {
    if (selectedOptionIdx !== null) return; // Answer locked
    setSelectedOptionIdx(idx);

    const activeQuestion = questions[currentIndex];
    const isCorrect = idx === activeQuestion.correct_option_index;

    if (isCorrect) {
      setQuizScore(prev => prev + 1);
    }

    setUserAnswers(prev => [...prev, {
      questionIdx: currentIndex,
      chosenIdx: idx,
      correct: isCorrect
    }]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOptionIdx(null);
    } else {
      setQuizSubmitted(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 bg-white dark:bg-slate-900 border dark:border-slate-805 rounded-3xl text-center space-y-4 max-w-xl mx-auto mt-10">
        <div className="relative">
          <Sparkles className="w-10 h-10 text-indigo-600 animate-bounce" />
          <RefreshCw className="w-5 h-5 text-indigo-400 absolute -bottom-1.5 -right-1.5 animate-spin" />
        </div>
        <div>
          <h4 className="font-extrabold text-slate-805 dark:text-white">Formulating AI Assessment Exam...</h4>
          <p className="text-xs text-slate-450 mt-1 max-w-xs leading-relaxed animate-pulse">
            Gemini is cataloging this deck's flashcard answers to construct 5 realistic test questions...
          </p>
        </div>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center text-red-800 font-sans max-w-lg mx-auto mt-10">
        <AlertCircle className="w-8 h-8 mx-auto text-red-500 mb-2" />
        <h4 className="font-bold">AI Quiz Interrupted</h4>
        <p className="text-xs mt-1">{error || "Ensure your deck has cards before running the quiz."}</p>
        <div className="mt-5 flex justify-center space-x-2">
          <button onClick={onClose} className="px-3 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition">
            Close Panel
          </button>
          <button onClick={loadQuiz} className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition">
            Re-Request
          </button>
        </div>
      </div>
    );
  }

  const activeQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const isAnswered = selectedOptionIdx !== null;

  return (
    <div className="py-2 max-w-2xl mx-auto font-sans text-left">
      
      {/* Quiz Header info */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold block">AI Active Exam</span>
          <span className="font-bold text-slate-850 dark:text-white leading-tight">{deckTitle}</span>
        </div>

        <button
          onClick={onClose}
          className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl transition cursor-pointer"
        >
          Exit Quiz
        </button>
      </div>

      {quizSubmitted ? (
        /* QUIZ SCORE REPORT COMPONENT */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-8 rounded-3xl text-center space-y-6 shadow-md"
        >
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/45 rounded-full flex items-center justify-center mx-auto text-indigo-600">
            <Award className="w-10 h-10 animate-bounce" />
          </div>

          <div>
            <h3 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">Quiz Complete!</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              You've solved the intelligent flashcard MCQ assessment compiled dynamically for your study material.
            </p>
          </div>

          {/* Grade card */}
          <div className="max-w-xs mx-auto p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900 text-center space-y-1">
            <span className="block text-[10px] font-mono tracking-wider uppercase text-slate-450">Retrieval Score</span>
            <span className="text-4xl font-extrabold text-slate-900 dark:text-indigo-400 block">
              {quizScore} <span className="text-lg font-normal text-slate-500">/ {totalQuestions}</span>
            </span>
            <span className="text-xs font-semibold text-indigo-755 dark:text-indigo-300 block">
              {quizScore === totalQuestions 
                ? '⭐ Pure Mastery! Perfect Retention!' 
                : quizScore >= 3 
                ? '👍 Solid retrieval pathways. Keep moving!' 
                : '📚 Review deck Leitner cards to build strength.'}
            </span>
          </div>

          {/* Answer Breakdown Details list */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <h4 className="font-bold text-slate-800 dark:text-white text-left block">Question-by-Question Review:</h4>
            
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const ans = userAnswers.find(a => a.questionIdx === idx);
                const isCorrect = ans ? ans.correct : false;
                return (
                  <div key={idx} className="py-3 text-left space-y-1.5 flex flex-col justify-start">
                    <span className="font-semibold text-slate-705 dark:text-slate-300 flex items-start space-x-1.5.5">
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                      )}
                      <span><b>{idx + 1}.</b> {q.question}</span>
                    </span>
                    <div className="pl-6 font-mono text-[10.5px] text-slate-500 space-y-1">
                      <span className="block flex text-emerald-600">
                        <CornerDownRight className="w-3.5 h-3.5 mt-0.5" />
                        <span><b>Answer:</b> {q.options[q.correct_option_index]}</span>
                      </span>
                      {!isCorrect && ans && (
                        <span className="block flex text-rose-500">
                          <CornerDownRight className="w-3.5 h-3.5 mt-0.5" />
                          <span><b>Your Input:</b> {q.options[ans.chosenIdx]}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-4">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 border border-slate-205 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl hover:bg-slate-55 cursor-pointer"
            >
              Back to Library
            </button>
            <button
              onClick={loadQuiz}
              className="flex-1 py-3 px-4 bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl flex items-center justify-center space-x-1 cursor-pointer"
            >
              <RefreshCw className="w-4.5 h-4.5 text-white" />
              <span>Retry Practice quiz</span>
            </button>
          </div>

        </motion.div>
      ) : (
        /* QUIZ ACTIVE TEST SCREEN */
        <div className="space-y-6">
          
          {/* Question Index stats */}
          <div className="flex justify-between items-center text-xs text-slate-500 font-mono font-medium">
            <span>Assessment: <b>{currentIndex + 1}</b> of {totalQuestions}</span>
            <span className="flex items-center space-x-1 px-3 py-1 bg-indigo-50 dark:bg-indigo-950/20 rounded-full text-indigo-700 dark:text-indigo-400 font-bold">
              <Sparkles className="w-3 h-3 text-indigo-500 fill-indigo-200" />
              <span>AI Evaluated</span>
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 bg-slate-105 dark:bg-slate-805 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / totalQuestions) * 100}%` }}
            ></div>
          </div>

          {/* Question Display Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-start shadow-sm text-slate-900 dark:text-white">
            <h3 className="text-base font-extrabold leading-normal tracking-tight">
              {activeQuestion.question}
            </h3>
          </div>

          {/* Multiple choice Options Selection List representation */}
          <div className="space-y-2.5">
            {activeQuestion.options.map((option, idx) => {
              const activeSelected = selectedOptionIdx === idx;
              const isCorrectTarget = idx === activeQuestion.correct_option_index;
              
              let styling = 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/50 bg-white dark:bg-slate-900';
              let icon = null;

              if (isAnswered) {
                // If answer was locked
                if (isCorrectTarget) {
                  styling = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400 font-semibold shadow-inner';
                  icon = <Check className="w-4 h-4 text-emerald-500 shrink-0" />;
                } else if (activeSelected) {
                  styling = 'border-rose-455 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-455 font-semibold';
                  icon = <X className="w-4 h-4 text-rose-500 shrink-0" />;
                } else {
                  styling = 'border-slate-150 bg-slate-50 dark:bg-slate-855/50 opacity-40 cursor-not-allowed';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full py-3.5 px-4 rounded-xl border-2 duration-150 flex items-center justify-between text-left text-xs cursor-pointer ${styling}`}
                >
                  <div className="flex items-start space-x-3">
                    <span className="font-mono bg-slate-105 dark:bg-slate-800 px-2.5 py-1 rounded font-bold text-[10px] uppercase text-slate-500 select-none">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-medium pr-2">{option}</span>
                  </div>
                  {icon}
                </button>
              );
            })}
          </div>

          {/* Lock Explanation text show */}
          {isAnswered && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-slate-105 border dark:bg-slate-950/20 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5"
            >
              <div className="font-bold flex items-center text-slate-800 dark:text-white mb-1 font-sans">
                <span>Explanation Clarification</span>
              </div>
              <p className="leading-relaxed leading-relaxed italic">{activeQuestion.explanation}</p>

              {/* Action trigger to progress */}
              <button
                onClick={handleNext}
                className="mt-4 w-full py-2 px-4 rounded-lg bg-slate-900 border hover:bg-slate-950 dark:bg-slate-800 text-white font-bold text-xs flex items-center justify-center space-x-1 cursor-pointer"
              >
                <span>{currentIndex + 1 === totalQuestions ? 'Finish Quiz' : 'Next Question'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

        </div>
      )}

    </div>
  );
}
