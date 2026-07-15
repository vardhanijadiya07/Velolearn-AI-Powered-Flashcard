import React from 'react';
import { BookOpen, Award, Shield, User as UserIcon, LogOut, ChartLine, BrainCircuit, Settings, Layers } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  currentUser: User | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  streak: number;
}

export default function Header({ currentUser, activeTab, setActiveTab, onLogout, streak }: HeaderProps) {
  if (!currentUser) return null;

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: ChartLine, roles: ['student', 'teacher', 'admin'] },
    { id: 'decks', label: 'My Decks', icon: Layers, roles: ['student', 'teacher', 'admin'] },
    { id: 'ai-gen', label: 'AI Generator', icon: BrainCircuit, roles: ['student', 'teacher', 'admin'] },
    ...(currentUser.role === 'admin' ? [{ id: 'admin', label: 'System Control', icon: Shield, roles: ['admin'] }] : [])
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none">
              <BookOpen className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-xl font-bold font-sans tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                VeloLearn
              </span>
              <span className="block text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                Intelligent Spaced Retrieval
              </span>
            </div>
          </div>

          {/* Navigation Menu Tabs */}
          <nav className="hidden md:flex space-x-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Bar */}
          <div className="flex items-center space-x-4">
            {/* Streak Badge */}
            {streak > 0 && (
              <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400 animate-bounce">
                <Award className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span className="text-xs font-mono font-bold">{currentUser.role === 'teacher' ? `${streak} Day Student Streak` : `${streak} Day Streak!`}</span>
              </div>
            )}

            {/* User Meta Information */}
            <div className="flex items-center space-x-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <UserIcon className="w-4 h-4 text-slate-500" />
              </div>
              <div className="hidden lg:block text-left text-xs">
                <span className="block font-semibold text-slate-700 dark:text-slate-300 overflow-hidden text-ellipsis max-w-[120px]">
                  @{currentUser.username}
                </span>
                <span className="block text-[9px] uppercase tracking-wider font-mono px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 capitalize w-max">
                  {currentUser.role}
                </span>
              </div>
            </div>

            {/* Logout button */}
            <button
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all duration-200"
              title="Logout session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
