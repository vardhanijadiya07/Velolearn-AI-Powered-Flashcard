/**
 * VeloLearn Types & Interfaces
 */

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  status: 'active' | 'suspended';
  created_at?: string;
}

export interface Deck {
  id: string;
  title: string;
  description: string;
  category: string;
  is_public: boolean;
  created_by: string;
  creator_name?: string;
  created_at: string;
  card_count?: number;
  tags?: string;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  hint: string | null;
  explanation: string | null;
  tags: string | null;
}

export interface LeitnerState {
  id: string;
  user_id: string;
  card_id: string;
  box: number; // 1 to 5
  interval_days: number;
  next_review_at: string;
  last_studied_at: string;
}

export interface StudyLog {
  id: string;
  user_id: string;
  deck_id: string;
  card_id: string;
  rating: 'again' | 'hard' | 'good' | 'easy';
  studied_at: string;
}

export interface DeckStats {
  deck_id: string;
  total_cards: number;
  cards_by_box: { [box: number]: number };
  due_count: number;
  streak_days: number;
  last_studied: string | null;
}

export interface AppStats {
  total_decks_studied: number;
  total_cards_reviewed: number;
  daily_history: Array<{ date: string; count: number }>;
  box_distribution: Array<{ name: string; value: number }>;
  accuracy_rate: number; // percentage of good/easy cards
  current_streak: number;
}

export interface AIQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
}
