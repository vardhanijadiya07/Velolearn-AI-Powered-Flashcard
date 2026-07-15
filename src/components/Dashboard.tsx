import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Legend
} from 'recharts';
import { Flame, Brain, Layers, Star, Play, Library, AlertCircle } from 'lucide-react';
import { User, AppStats } from '../types';

interface DashboardProps {
  currentUser: User;
  setActiveTab: (tab: string) => void;
  streak: number;
  triggerRefreshStats: number;
}

export default function Dashboard({ currentUser, setActiveTab, streak, triggerRefreshStats }: DashboardProps) {
  const [stats, setStats] = useState<AppStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        setLoading(true);
        const res = await fetch(`/api/dashboard-stats?userId=${currentUser.id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load dashboard data");
        setStats(data);
      } catch (err: any) {
        setError(err.message || "Something went wrong loading analytics");
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, [currentUser.id, triggerRefreshStats]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm text-slate-500 font-mono tracking-wide">Aggregating Cognitive Metrics...</span>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="max-w-xl mx-auto mt-12 p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center text-rose-800">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-3" />
        <h4 className="font-bold">Error loading analytics summary</h4>
        <p className="text-xs mt-1">{error || "Ensure backend server link is stable."}</p>
        <button
          onClick={() => setActiveTab('decks')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
        >
          Go study a Deck first
        </button>
      </div>
    );
  }

  const isTeacher = currentUser.role === 'teacher';
  const BOX_COLORS = [
    '#6366f1', // Box 1: Indigo
    '#3b82f6', // Box 2: Blue
    '#10b981', // Box 3: Emerald
    '#f59e0b', // Box 4: Amber
    '#ef4444'  // Box 5: Red
  ];

  const cardsCountInBoxes = stats.box_distribution.reduce((acc, current) => acc + current.value, 0);

  return (
    <div className="space-y-8 py-4 animate-fade-in font-sans">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-950 dark:text-white tracking-tight">
            Welcome back, <span className="text-indigo-600 font-extrabold">@{currentUser.username}</span>!
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Here's an overview of your active review intervals and study history.
          </p>
        </div>
        <button
          onClick={() => setActiveTab('decks')}
          className="flex items-center space-x-1.5 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-100 dark:shadow-none duration-250 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>Launch Study Station</span>
        </button>
      </div>

      {/* Main Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Streak card */}
        <motion.div
          whileHover={{ y: -3 }}
          className="bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-slate-900 dark:to-amber-950/20 border border-amber-100 dark:border-amber-900/30 p-5 rounded-2xl relative overflow-hidden"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="block text-xs font-semibold text-amber-700 dark:text-amber-400 font-mono tracking-wider uppercase">
                Active Streak
              </span>
              <span className="mt-1 block text-3xl font-extrabold text-slate-950 dark:text-white">
                {stats.current_streak} <span className="text-sm font-normal text-slate-500">Days</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500 text-white">
              <Flame className="w-5 h-5 fill-amber-200" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-amber-800 dark:text-amber-500">
            {stats.current_streak > 0 
              ? "Awesome! Keep your custom cognitive flame burning." 
              : "No study logs today. Kick off a deck to build streaks!"}
          </div>
        </motion.div>

        {/* Decks Card */}
        <motion.div
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl relative overflow-hidden"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono tracking-wider uppercase">
                {isTeacher ? 'Student Deck Activity' : 'Decks Encountered'}
              </span>
              <span className="mt-1 block text-3xl font-extrabold text-slate-950 dark:text-white">
                {stats.total_decks_studied} <span className="text-sm font-normal text-slate-500">Studied</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            {isTeacher ? 'Total student deck interactions on your teacher-owned decks.' : 'From the system library and your custom decks.'}
          </div>
        </motion.div>

        {/* Reviews Card */}
        <motion.div
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl relative overflow-hidden"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono tracking-wider uppercase">
                {isTeacher ? 'Student Card Reviews' : 'Knowledge Invocations'}
              </span>
              <span className="mt-1 block text-3xl font-extrabold text-slate-950 dark:text-white">
                {stats.total_cards_reviewed} <span className="text-sm font-normal text-slate-500">Flipped</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400">
              <Brain className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            {isTeacher ? 'Student recall activity on your decks.' : 'Active recall attempts logged across overall sessions.'}
          </div>
        </motion.div>

        {/* Accuracy Level */}
        <motion.div
          whileHover={{ y: -3 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl relative overflow-hidden"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono tracking-wider uppercase">
                {isTeacher ? 'Student Retention Rate' : 'Retention Accuracy'}
              </span>
              <span className="mt-1 block text-3xl font-extrabold text-slate-950 dark:text-white">
                {stats.accuracy_rate}% <span className="text-sm font-normal text-slate-500">Rate</span>
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-750 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Star className="w-5 h-5 fill-emerald-100" />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            Score based on "Good" and "Easy" practice box responses.
          </div>
        </motion.div>

      </div>

      {/* Analytics Charts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Memory Distribution in Boxes */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col">
          <div className="mb-4">
            <h4 className="text-sm font-bold text-slate-950 dark:text-white">
              {isTeacher ? 'Student Practice Boxes' : 'Memory Practice Boxes'}
            </h4>
            <p className="text-[11px] text-slate-500">
              {isTeacher ? 'Student retention buckets: Box 1 (New/Diff) to Box 5 (Mastered)' : 'Retention buckets: Box 1 (New/Diff) to Box 5 (Mastered)'}
            </p>
          </div>

          {cardsCountInBoxes === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
              <Library className="w-8 h-8 text-slate-300" />
              <span className="text-xs font-semibold">{isTeacher ? 'Empty Student Practice Register' : 'Empty Practice Box Register'}</span>
              <span className="text-[11px] max-w-[160px]">
                {isTeacher ? 'No student activity found yet. Invite learners or share a deck to populate this view.' : 'To plot cognitive buckets, practice any due flashcards.'}
              </span>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="h-56 mt-2 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.box_distribution}
                    margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="value">
                      {stats.box_distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={BOX_COLORS[index]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Progress Summary */}
              <div className="mt-4 space-y-2.5">
                {stats.box_distribution.map((b, idx) => {
                  const percent = cardsCountInBoxes > 0 ? Math.round((b.value / cardsCountInBoxes) * 100) : 0;
                  return (
                    <div key={b.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: BOX_COLORS[idx] }}></div>
                        <span className="text-slate-600 dark:text-slate-300">{b.name}</span>
                      </div>
                      <div className="flex items-center space-x-1 font-mono text-slate-500 font-semibold">
                        <span>{b.value} cards</span>
                        <span className="text-[10px] font-normal text-slate-400">({percent}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Day-by-Day Learning Frequency (Line Chart) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col">
          <div className="mb-4">
            <h4 className="text-sm font-bold text-slate-950 dark:text-white">
              {isTeacher ? '7-Day Student Frequency Performance' : '7-Day Study Frequency Performance'}
            </h4>
            <p className="text-[11px] text-slate-500">
              {isTeacher ? 'Student recall flips logged per day over the previous week' : 'Active recall flips logged per day over the previous week'}
            </p>
          </div>

          <div className="flex-1 min-h-[240px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.daily_history}
                margin={{ top: 15, right: 15, left: -25, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 12 }} />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#4f46e5" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#colorCount)" 
                  name="Flipped Cards"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 border-t border-slate-100 dark:border-slate-800/80 pt-4 flex justify-between items-center text-xs">
            <div className="text-slate-500">
              Total recalls tracked this week
            </div>
            <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {stats.daily_history.reduce((count, day) => count + day.count, 0)} flips
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
