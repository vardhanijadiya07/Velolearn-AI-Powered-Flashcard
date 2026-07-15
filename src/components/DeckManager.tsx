import React, { useState, useEffect } from 'react';
import { 
  Library, Plus, Search, Layers, Play, Sparkles, BookOpen, Trash2, Edit, 
  MapPin, HelpCircle, Eye, EyeOff, Folder, User as UserIcon, Tag, PlusCircle, AlertCircle
} from 'lucide-react';
import { User, Deck, Flashcard } from '../types';

interface DeckManagerProps {
  currentUser: User;
  onStartStudy: (deck: Deck) => void;
  onStartQuiz: (deck: Deck) => void;
  onGoToGenerator: (topicPreload: string) => void;
  triggerRefreshDecks: number;
}

export default function DeckManager({ currentUser, onStartStudy, onStartQuiz, onGoToGenerator, triggerRefreshDecks }: DeckManagerProps) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  
  // Selection
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [deckCards, setDeckCards] = useState<Flashcard[]>([]);
  const [loadingCards, setLoadingCards] = useState(false);

  // Forms states
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [deckCategory, setDeckCategory] = useState('Computer Science');
  const [deckIsPublic, setDeckIsPublic] = useState(true);

  // Card form states
  const [showAddCard, setShowAddCard] = useState(false);
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');
  const [cardHint, setCardHint] = useState('');
  const [cardExplanation, setCardExplanation] = useState('');
  const [cardTags, setCardTags] = useState('');
  
  // Edit deck
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);

  const fetchDecks = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/decks?userId=${currentUser.id}`);
      const data = await res.json();
      if (res.ok) {
        setDecks(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDecks();
  }, [currentUser.id, triggerRefreshDecks]);

  const fetchCardsForDeck = async (deckId: string) => {
    try {
      setLoadingCards(true);
      const res = await fetch(`/api/decks/${deckId}/cards`);
      const data = await res.json();
      if (res.ok) {
        setDeckCards(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCards(false);
    }
  };

  const handleSelectDeck = (deck: Deck) => {
    setSelectedDeck(deck);
    fetchCardsForDeck(deck.id);
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) return;

    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: deckTitle,
          description: deckDesc,
          category: deckCategory,
          isPublic: deckIsPublic,
          createdBy: currentUser.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setDecks(prev => [data, ...prev]);
        setShowCreateDeck(false);
        setDeckTitle('');
        setDeckDesc('');
        handleSelectDeck(data);
      }
    } catch (err) {
      alert("Error creating deck");
    }
  };

  const handleDeleteDeck = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this deck and all associated recall flashcards?")) return;

    try {
      const res = await fetch(`/api/decks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDecks(prev => prev.filter(d => d.id !== id));
        if (selectedDeck?.id === id) {
          setSelectedDeck(null);
        }
      }
    } catch (err) {
      alert("Error deleting deck");
    }
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck || !cardFront.trim() || !cardBack.trim()) return;

    try {
      const res = await fetch(`/api/decks/${selectedDeck.id}/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          front: cardFront,
          back: cardBack,
          hint: cardHint,
          explanation: cardExplanation,
          tags: cardTags
        })
      });
      const data = await res.json();
      if (res.ok) {
        setDeckCards(prev => [...prev, data]);
        
        // Update local deck counts
        setDecks(prev => prev.map(d => d.id === selectedDeck.id ? { ...d, card_count: (d.card_count || 0) + 1 } : d));
        setSelectedDeck(prev => prev ? { ...prev, card_count: (prev.card_count || 0) + 1 } : null);

        // Reset
        setShowAddCard(false);
        setCardFront('');
        setCardBack('');
        setCardHint('');
        setCardExplanation('');
        setCardTags('');
      }
    } catch (err) {
      alert("Error saving study card");
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!selectedDeck || !confirm("Delete this card?")) return;

    try {
      const res = await fetch(`/api/cards/${cardId}`, { method: 'DELETE' });
      if (res.ok) {
        setDeckCards(prev => prev.filter(c => c.id !== cardId));
        setDecks(prev => prev.map(d => d.id === selectedDeck.id ? { ...d, card_count: Math.max(0, (d.card_count || 0) - 1) } : d));
        setSelectedDeck(prev => prev ? { ...prev, card_count: Math.max(0, (prev.card_count || 0) - 1) } : null);
      }
    } catch (err) {
      alert("Error deleting card");
    }
  };

  const handleEditCardInit = (card: Flashcard) => {
    setEditingCard(card);
    setCardFront(card.front);
    setCardBack(card.back);
    setCardHint(card.hint || '');
    setCardExplanation(card.explanation || '');
    setCardTags(card.tags || '');
    setShowAddCard(true);
  };

  const handleSaveEditCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard || !cardFront.trim() || !cardBack.trim()) return;

    try {
      const res = await fetch(`/api/cards/${editingCard.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          front: cardFront,
          back: cardBack,
          hint: cardHint,
          explanation: cardExplanation,
          tags: cardTags
        })
      });
      const data = await res.json();
      if (res.ok) {
        setDeckCards(prev => prev.map(c => c.id === editingCard.id ? data : c));
        
        // Reset
        setShowAddCard(false);
        setEditingCard(null);
        setCardFront('');
        setCardBack('');
        setCardHint('');
        setCardExplanation('');
        setCardTags('');
      }
    } catch (err) {
      alert("Error updating card");
    }
  };

  // Categories list
  const categories = ['All', 'Computer Science', 'Languages', 'Medicine', 'Business', 'General'];

  // Filter & Search Decks
  const filteredDecks = decks.filter(d => {
    const matchesCategory = categoryFilter === 'All' || d.category === categoryFilter;
    const matchesSearch = d.title.toLowerCase().includes(search.toLowerCase()) || 
                          (d.description && d.description.toLowerCase().includes(search.toLowerCase())) ||
                          (d.category && d.category.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-4 font-sans antialiased text-slate-805 dark:text-slate-300">
      
      {/* LEFT 2 COLUMNS: DECKS LIBRARY LISTING */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Actions bar */}
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-sm bg-white dark:bg-slate-905 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
              placeholder="Search decks/topics..."
            />
          </div>

          <button
            onClick={() => { setShowCreateDeck(true); setSelectedDeck(null); }}
            className="flex items-center space-x-1 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition shadow-sm cursor-pointer ml-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create Deck</span>
          </button>
        </div>

        {/* Categories Tab Pillboxes */}
        <div className="flex flex-wrap gap-1.5 pb-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`py-1.5 px-3 rounded-lg text-xs font-medium cursor-pointer transition ${
                categoryFilter === cat
                  ? 'bg-indigo-600 border-indigo-600 text-white font-bold'
                  : 'bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Create Deck Form card */}
        {showCreateDeck && (
          <div className="p-5 bg-white dark:bg-slate-900 border-2 border-indigo-500 rounded-2xl space-y-4 shadow-md animate-fade-in">
            <h4 className="text-sm font-bold text-slate-950 dark:text-white flex items-center space-x-2">
              <Folder className="w-4.5 h-4.5 text-indigo-500" />
              <span>Compose New Learning Deck</span>
            </h4>
            <form onSubmit={handleCreateDeck} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase">Deck Title</label>
                  <input
                    type="text"
                    required
                    value={deckTitle}
                    onChange={(e) => setDeckTitle(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-750 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-505"
                    placeholder="e.g. TOEFL Verbal Preps"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase">Category Group</label>
                  <select
                    value={deckCategory}
                    onChange={(e) => setDeckCategory(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-750 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-505"
                  >
                    {categories.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase">Context Description</label>
                <textarea
                  value={deckDesc}
                  onChange={(e) => setDeckDesc(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-750 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-sm h-16 focus:outline-none focus:ring-1 focus:ring-indigo-505"
                  placeholder="Master high frequency TOEFL verbs, idiomatic phrases with smart templates..."
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_public"
                    checked={deckIsPublic}
                    onChange={(e) => setDeckIsPublic(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="is_public" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Share Deck Publicly (Allow others to study)
                  </label>
                </div>
                
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateDeck(false)}
                    className="px-3.5 py-1.5 border border-slate-205 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-55"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                  >
                    Save Deck
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Decks Grid List representation */}
        {loading ? (
          <div className="py-20 text-center font-mono text-xs text-slate-400">Loading catalog...</div>
        ) : filteredDecks.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-3">
            <Library className="w-10 h-10 mx-auto text-slate-300" />
            <h5 className="font-bold text-slate-700 dark:text-white">No Decks Found</h5>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              There are no study decks matched. Compose your own custom deck above, or try entering our smart **AI Deck Generator** inside top tabs!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredDecks.map((deck) => {
              const isSelected = selectedDeck?.id === deck.id;
              const isCreator = deck.created_by === currentUser.id;
              return (
                <div
                  key={deck.id}
                  onClick={() => handleSelectDeck(deck)}
                  className={`p-5 rounded-2xl border transition-all duration-250 cursor-pointer text-left flex flex-col justify-between hover:scale-[1.01] ${
                    isSelected
                      ? 'bg-slate-900 border-slate-900 text-white dark:bg-indigo-950/20 dark:border-indigo-850'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wide uppercase font-bold ${
                        isSelected 
                          ? 'bg-indigo-600/30 text-indigo-300' 
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-550'
                      }`}>
                        {deck.category}
                      </span>
                      
                      {/* Privacy icon indicators */}
                      <div className="flex items-center space-x-1">
                        {deck.is_public === 1 ? (
                          <Eye className="w-3.5 h-3.5 opacity-60" title="Public Deck" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 opacity-60 text-amber-500" title="Private Deck" />
                        )}
                        {(isCreator || currentUser.role === 'admin') && (
                          <button
                            onClick={(e) => handleDeleteDeck(deck.id, e)}
                            className={`p-1 rounded hover:bg-red-50 hover:text-red-600 text-slate-400`}
                            title="Delete entire deck"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-bold tracking-tight mt-2.5 leading-tight">
                      {deck.title}
                    </h3>
                    <p className={`text-xs mt-1 border-t pt-1.5 opacity-80 line-clamp-2 leading-relaxed ${
                      isSelected ? 'border-indigo-900 text-slate-300' : 'border-slate-100 dark:border-slate-800'
                    }`}>
                      {deck.description || "No context summary provided."}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-150/40 flex justify-between items-center text-[10px] font-mono">
                    <div className="flex items-center space-x-1 opacity-70">
                      <UserIcon className="w-3 h-3" />
                      <span>{isCreator ? "you" : `@${deck.creator_name || "system"}`}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${
                      isSelected ? 'bg-indigo-600 text-indigo-50' : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                    }`}>
                      {deck.card_count || 0} Flashcards
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* RIGHT SIDEBAR: SELECTED DECK DETAILS & CARD REVIEW TABLE */}
      <div className="lg:col-span-1">
        {selectedDeck ? (
          <div className="sticky top-20 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800/80 rounded-2xl p-5 text-left shadow-sm space-y-6">
            
            {/* Header Deck Info */}
            <div className="border-b border-slate-150/60 dark:border-slate-800 pb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Selected Deck Details</span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1 leading-tight">{selectedDeck.title}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-3">{selectedDeck.description}</p>
            </div>

            {/* Context action triggers */}
            <div className="space-y-2">
              <button
                disabled={!selectedDeck.card_count || selectedDeck.card_count === 0}
                onClick={() => onStartStudy(selectedDeck)}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Launch Spaced Practice ({selectedDeck.card_count || 0} Cards)</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                {/* AI Quiz trigger */}
                <button
                  disabled={!selectedDeck.card_count || selectedDeck.card_count === 0}
                  onClick={() => onStartQuiz(selectedDeck)}
                  className="py-2 px-3 border border-indigo-200 text-indigo-600 dark:border-indigo-900/50 dark:text-indigo-400/80 font-bold rounded-xl text-[10px] sm:text-xs flex items-center justify-center space-x-1 hover:bg-indigo-50/20 cursor-pointer disabled:opacity-50"
                  title="Generate dynamic MCQ quiz using this deck's concepts"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 fill-indigo-200" />
                  <span>AI MCQ Quiz</span>
                </button>

                {/* AI enhance deck trigger */}
                <button
                  onClick={() => onGoToGenerator(selectedDeck.title)}
                  className="py-2 px-3 border border-slate-200 text-slate-650 dark:border-slate-800 dark:text-slate-350 font-bold rounded-xl text-[10px] sm:text-xs flex items-center justify-center space-x-1 hover:bg-slate-50 cursor-pointer"
                  title="Prompt AI to generate flashcards themed around this topic"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-indigo-550" />
                  <span>AI Expand Draft</span>
                </button>
              </div>
            </div>

            {/* Flashcard CRUD Editor form toggle */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  Flashcard Registry ({deckCards.length})
                </span>
                
                {(selectedDeck.created_by === currentUser.id || currentUser.role === 'admin') && (
                  <button
                    onClick={() => { setShowAddCard(!showAddCard); setEditingCard(null); }}
                    className="text-[10px] font-mono font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-0.5 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-1 rounded"
                  >
                    <span>{showAddCard ? 'Close' : '+ Add Manual'}</span>
                  </button>
                )}
              </div>

              {/* Manual Card Add / Edit Form */}
              {showAddCard && (
                <form 
                  onSubmit={editingCard ? handleSaveEditCard : handleAddCard} 
                  className="mb-4 p-3 rounded-xl border border-indigo-150 bg-indigo-50/20 dark:bg-indigo-950/10 dark:border-indigo-900 space-y-3 animate-fade-in text-xs"
                >
                  <h5 className="font-bold text-indigo-755 dark:text-indigo-400">
                    {editingCard ? 'Modifying Study Card' : 'Compose Flashcard'}
                  </h5>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">Question (Front)</label>
                    <input
                      type="text"
                      required
                      value={cardFront}
                      onChange={(e) => setCardFront(e.target.value)}
                      className="mt-0.5 block w-full rounded border border-slate-205 dark:border-slate-700 p-1.5 bg-white dark:bg-slate-800 text-xs"
                      placeholder="e.g. Mitochondria"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">Answer Key (Back)</label>
                    <textarea
                      required
                      value={cardBack}
                      onChange={(e) => setCardBack(e.target.value)}
                      className="mt-0.5 block w-full rounded border border-slate-205 dark:border-slate-700 p-1.5 bg-white dark:bg-slate-800 text-xs h-14"
                      placeholder="The powerhouse of eukaryotic cells, converting oxygen into biological ATP..."
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">Micro Hint (Optional)</label>
                    <input
                      type="text"
                      value={cardHint}
                      onChange={(e) => setCardHint(e.target.value)}
                      className="mt-0.5 block w-full rounded border border-slate-205 dark:border-slate-700 p-1.5 bg-white dark:bg-slate-800 text-xs"
                      placeholder="ATP synthesis"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">Explanation Details (Optional)</label>
                    <input
                      type="text"
                      value={cardExplanation}
                      onChange={(e) => setCardExplanation(e.target.value)}
                      className="mt-0.5 block w-full rounded border border-slate-205 dark:border-slate-700 p-1.5 bg-white dark:bg-slate-800 text-xs"
                      placeholder="Includes standard oxidative phosphorylation structures..."
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500">Comma Tags (e.g. biology,science)</label>
                    <input
                      type="text"
                      value={cardTags}
                      onChange={(e) => setCardTags(e.target.value)}
                      className="mt-0.5 block w-full rounded border border-slate-205 dark:border-slate-700 p-1.5 bg-white dark:bg-slate-800 text-xs font-mono"
                      placeholder="organelles,cells"
                    />
                  </div>
                  <div className="flex justify-end space-x-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => { setShowAddCard(false); setEditingCard(null); }}
                      className="px-2 py-1 rounded bg-slate-205 text-slate-500 text-[10px] font-semibold"
                    >
                      Bail
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[10px] font-bold"
                    >
                      {editingCard ? 'Save Corrects' : 'Insert Card'}
                    </button>
                  </div>
                </form>
              )}

              {/* List Cards */}
              {loadingCards ? (
                <div className="py-8 text-center text-xs font-mono text-slate-400">Retrieving definition cards...</div>
              ) : deckCards.length === 0 ? (
                <div className="text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-slate-400 space-y-1">
                  <AlertCircle className="w-5 h-5 mx-auto text-slate-300" />
                  <p className="text-[10px] font-semibold">Empty Study Deck Array</p>
                  <p className="text-[9px]">Add a few active recall questions to get this deck operational!</p>
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto border border-slate-100 dark:border-slate-800/85 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[10px] scrollbar-thin">
                  {deckCards.map((c, i) => (
                    <div key={c.id} className="p-2 flex items-start justify-between group bg-slate-50/40 dark:bg-slate-905 select-text hover:bg-slate-50 transition">
                      <div className="flex-1 min-w-0 pr-1.5">
                        <span className="font-bold text-slate-500">{i + 1}. </span>
                        <span className="font-sans font-medium text-slate-700 dark:text-slate-350 line-clamp-1">{c.front}</span>
                        <span className="block italic opacity-60 line-clamp-1 text-[9px] mt-0.5">{c.back}</span>
                      </div>
                      
                      {/* Editor modification shortcuts */}
                      {(selectedDeck.created_by === currentUser.id || currentUser.role === 'admin') && (
                        <div className="hidden group-hover:flex space-x-1 shrink-0 bg-white dark:bg-slate-900 border px-1 py-0.5 rounded shadow">
                          <button
                            onClick={() => handleEditCardInit(c)}
                            className="p-0.5 text-slate-550 hover:text-indigo-600"
                            title="Edit Card"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteCard(c.id)}
                            className="p-0.5 text-slate-400 hover:text-red-650"
                            title="Delete Card"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        ) : (
          /* PLACEHOLDER NOT SELECTED */
          <div className="p-8 border-2 border-dashed border-slate-205 dark:border-slate-800 rounded-2xl text-center text-slate-400 flex flex-col items-center justify-center h-80 space-y-3">
            <Layers className="w-10 h-10 text-slate-300 animate-pulse" />
            <h5 className="font-extrabold text-sm text-slate-650 dark:text-white">Inspect a Study Deck</h5>
            <p className="text-[11px] max-w-[200px] leading-relaxed">
              Select any active card deck from the library catalog to view questions, edit flashcards, trigger recall exercises, or play an AI quiz.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
