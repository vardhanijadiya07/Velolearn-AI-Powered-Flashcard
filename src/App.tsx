import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Deck } from './types';
import Header from './components/Header';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import DeckManager from './components/DeckManager';
import AIFlashcardGenerator from './components/AIFlashcardGenerator';
import AIQuizView from './components/AIQuizView';
import AdminPanel from './components/AdminPanel';
import StudySession from './components/StudySession';
import { Flame, Brain, HelpCircle, Layers, ArrowRight } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Immersive session overlays states
  const [activeStudyDeck, setActiveStudyDeck] = useState<Deck | null>(null);
  const [activeQuizDeck, setActiveQuizDeck] = useState<Deck | null>(null);

  // Preload topics for generator tab when routing from decks
  const [aiGeneratorPreload, setAiGeneratorPreload] = useState<string>('');

  // Stats refresh toggles
  const [triggerRefreshStats, setTriggerRefreshStats] = useState(0);
  const [triggerRefreshDecks, setTriggerRefreshDecks] = useState(0);
  const [streakDays, setStreakDays] = useState(0);

  // Load session from storage if appropriate
  useEffect(() => {
    const savedUser = localStorage.getItem('velolearn_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
      } catch (e) {
        localStorage.removeItem('velolearn_user');
      }
    }
  }, []);

  // Fetch current stats to keep the top bar streak badge perfectly in sync
  useEffect(() => {
    if (!currentUser) return;
    async function syncStreak() {
      try {
        const res = await fetch(`/api/dashboard-stats?userId=${currentUser.id}`);
        const data = await res.json();
        if (res.ok && data) {
          setStreakDays(data.current_streak || 0);
        }
      } catch (err) {
        console.error("Streak sync failed", err);
      }
    }
    syncStreak();
  }, [currentUser, triggerRefreshStats]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('velolearn_user', JSON.stringify(user));
    setActiveTab('dashboard');
    setTriggerRefreshStats(prev => prev + 1);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('velolearn_user');
    setActiveStudyDeck(null);
    setActiveQuizDeck(null);
  };

  // Callback to refresh dashboard widgets
  const handleCloseStudy = (refresh: boolean) => {
    setActiveStudyDeck(null);
    if (refresh) {
      setTriggerRefreshStats(prev => prev + 1);
      setTriggerRefreshDecks(prev => prev + 1);
    }
  };

  const handleCloseQuiz = () => {
    setActiveQuizDeck(null);
    setTriggerRefreshStats(prev => prev + 1);
  };

  const handleGoToGenerator = (topicTitle: string) => {
    setAiGeneratorPreload(topicTitle);
    setActiveTab('ai-gen');
  };

  const handleLaunchQuizFromStudy = () => {
    if (activeStudyDeck) {
      const deckRef = activeStudyDeck;
      setActiveStudyDeck(null);
      setTimeout(() => {
        setActiveQuizDeck(deckRef);
      }, 300);
    }
  };

  if (!currentUser) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-250">
      
      {/* Dynamic Header */}
      <Header
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          // Auto-reset preload topic if they click AI-gen tab directly
          if (tab !== 'ai-gen') {
            setAiGeneratorPreload('');
          }
        }}
        onLogout={handleLogout}
        streak={streakDays}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Study Overlays */}
        {activeStudyDeck ? (
          <StudySession
            currentUser={currentUser}
            deckId={activeStudyDeck.id}
            deckTitle={activeStudyDeck.title}
            onClose={handleCloseStudy}
            onLaunchQuiz={handleLaunchQuizFromStudy}
          />
        ) : activeQuizDeck ? (
          <AIQuizView
            currentUser={currentUser}
            deckId={activeQuizDeck.id}
            deckTitle={activeQuizDeck.title}
            onClose={handleCloseQuiz}
          />
        ) : (
          /* STANDARD ROUTE TABS */
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  currentUser={currentUser}
                  setActiveTab={setActiveTab}
                  streak={streakDays}
                  triggerRefreshStats={triggerRefreshStats}
                />
              )}

              {activeTab === 'decks' && (
                <DeckManager
                  currentUser={currentUser}
                  onStartStudy={(deck) => setActiveStudyDeck(deck)}
                  onStartQuiz={(deck) => setActiveQuizDeck(deck)}
                  onGoToGenerator={handleGoToGenerator}
                  triggerRefreshDecks={triggerRefreshDecks}
                />
              )}

              {activeTab === 'ai-gen' && (
                <AIFlashcardGenerator
                  currentUser={currentUser}
                  initialTopicPreload={aiGeneratorPreload}
                  onRefreshDecks={() => setTriggerRefreshDecks(prev => prev + 1)}
                />
              )}

              {activeTab === 'admin' && currentUser.role === 'admin' && (
                <AdminPanel currentUser={currentUser} />
              )}
            </motion.div>
          </AnimatePresence>
        )}

      </main>

      {/* Humble craft-oriented minimal Footer */}
      <footer className="py-6 border-t border-slate-200 dark:border-slate-800 text-center text-[10px] font-mono text-slate-400">
        <div>
          <span>VeloLearn Engine v1.0.0 • Spaced Leitner Active Retrieval</span>
        </div>
      </footer>

    </div>
  );
}
