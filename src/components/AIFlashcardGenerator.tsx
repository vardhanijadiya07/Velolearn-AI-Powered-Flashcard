import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  BrainCircuit, Sparkles, AlertCircle, CheckCircle, HelpCircle, ArrowRight,
  List, CheckSquare, Square, Edit, Trash2, Import, PlusCircle, Layers, Clipboard
} from 'lucide-react';
import { User, Deck } from '../types';

interface AIFlashcardGeneratorProps {
  currentUser: User;
  onRefreshDecks: () => void;
  initialTopicPreload?: string;
  onClose?: () => void;
}

interface DraftCard {
  front: string;
  back: string;
  hint: string;
  explanation: string;
  tags: string;
  selected: boolean;
}

export default function AIFlashcardGenerator({ currentUser, onRefreshDecks, initialTopicPreload, onClose }: AIFlashcardGeneratorProps) {
  const [topic, setTopic] = useState(initialTopicPreload || '');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftCards, setDraftCards] = useState<DraftCard[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Import settings
  const [myDecks, setMyDecks] = useState<Deck[]>([]);
  const [importTarget, setImportTarget] = useState<'new' | 'existing'>('new');
  const [selectedDeckId, setSelectedDeckId] = useState('');
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckCategory, setNewDeckCategory] = useState('Computer Science');

  useEffect(() => {
    async function loadDecks() {
      try {
        const res = await fetch(`/api/decks?userId=${currentUser.id}`);
        const data = await res.json();
        if (res.ok) {
          setMyDecks(data.filter((d: Deck) => d.created_by === currentUser.id));
          if (data.length > 0) {
            setSelectedDeckId(data[0].id);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadDecks();
  }, [currentUser.id]);

  useEffect(() => {
    if (initialTopicPreload) {
      setTopic(initialTopicPreload);
    }
  }, [initialTopicPreload]);

  const handleApplyPreset = (presetText: string, descText: string) => {
    setTopic(presetText);
    setDescription(descText);
    setError(null);
    setSuccessMsg(null);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Please specify a topic or copy some source notes first.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setDraftCards([]);

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: topic,
          description: description
        })
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Generation query bounced from Express");
      }

      if (data.cards && Array.isArray(data.cards)) {
        const mapped = data.cards.map((c: any) => ({
          front: c.front || '',
          back: c.back || '',
          hint: c.hint || '',
          explanation: c.explanation || '',
          tags: c.tags || '',
          selected: true
        }));
        setDraftCards(mapped);
      } else {
        throw new Error("Invalid response format received from AI.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to parse generated responses.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelectCard = (index: number) => {
    setDraftCards(prev => prev.map((c, idx) => idx === index ? { ...c, selected: !c.selected } : c));
  };

  const handleSelectAll = (val: boolean) => {
    setDraftCards(prev => prev.map(c => ({ ...c, selected: val })));
  };

  const handleRowChange = (index: number, field: keyof DraftCard, value: any) => {
    setDraftCards(prev => prev.map((c, idx) => idx === index ? { ...c, [field]: value } : c));
  };

  const handleRemoveDraftRow = (index: number) => {
    setDraftCards(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleImport = async () => {
    const importVolume = draftCards.filter(c => c.selected);
    if (importVolume.length === 0) {
      alert("Please select at least one proposal card to import.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      let targetId = selectedDeckId;

      const db = await getMyDecks();

      if (importTarget === 'new') {
        if (!newDeckTitle.trim()) {
          alert("Please provide a title for the new study deck.");
          setLoading(false);
          return;
        }

        // 1. Create deck first
        const createDeckRes = await fetch('/api/decks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: newDeckTitle,
            description: `AI Integrated Deck themed around: ${newDeckTitle}. Generated dynamically with Active Recall prompts.`,
            category: newDeckCategory,
            isPublic: true,
            createdBy: currentUser.id
          })
        });
        const newDeck = await createDeckRes.json();
        
        if (!createDeckRes.ok) {
          throw new Error(newDeck.error || "Failed to create category container");
        }
        targetId = newDeck.id;
        // add to internal decks list
        setMyDecks(prev => [newDeck, ...prev]);
      }

      // 2. Load proposed cards into this deck
      for (const card of importVolume) {
        await fetch(`/api/decks/${targetId}/cards`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            front: card.front,
            back: card.back,
            hint: card.hint,
            explanation: card.explanation,
            tags: card.tags
          })
        });
      }

      setSuccessMsg(`Fantastic! Imported ${importVolume.length} active-recall cards into your deck successfully.`);
      setDraftCards([]);
      setNewDeckTitle('');
      onRefreshDecks();
    } catch (err: any) {
      setError(err.message || "Failed to complete transaction import.");
    } finally {
      setLoading(false);
    }
  };

  const getMyDecks = () => {
    return Promise.resolve(myDecks);
  };

  const loadingPhrases = [
    "Synthesizing educational taxonomies...",
    "Drafting active-recall question prompts...",
    "Deploying mnemonic hints...",
    "Polishing correct answers context...",
    "Formulating curriculum index structures..."
  ];

  const presets = [
    {
      subject: "Web Architectures",
      query: "TypeScript, REST API routes, and Express middle-tier pipeline configurations",
      desc: "Full-stack client-server network architectures"
    },
    {
      subject: "Physiology Anatomy",
      query: "Cardiovascular blood flow chambers, tricuspid valves, and respiratory gas exchanges",
      desc: "Human biology and lungs mechanics"
    },
    {
      subject: "Spanish Travel",
      query: "High-frequency Spanish polite greetings, ordering menus, and directions",
      desc: "Vocabulary & conversational phrases"
    }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-4 font-sans text-slate-800 dark:text-slate-300">
      
      {/* LEFT COLUMN: CONTROL BOARD */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Proactive Help Box */}
        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/40 dark:from-indigo-950/25 dark:to-indigo-950/5 border border-indigo-100 dark:border-indigo-900/40 rounded-2xl p-5 text-left text-xs space-y-2">
          <h4 className="font-bold text-indigo-850 dark:text-indigo-400 flex items-center space-x-1.5">
            <BrainCircuit className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
            <span>Intelligent AI Flashcard Modeler</span>
          </h4>
          <p className="text-indigo-900/80 dark:text-indigo-300 tracking-wide leading-relaxed">
            Harness the power of **Gemini 3.5 Flash** to instantaneously transform any topic, raw chapter note, or textbook excerpt into high-yield, structured active-recall study flashcards complete with hints, tag categorizations, and detailed contextual explanations.
          </p>
        </div>

        {/* Preset Subjects Shortcut */}
        <div className="text-left space-y-2">
          <span className="text-[10px] font-mono tracking-widest font-bold uppercase text-slate-400 block">Preset Topics</span>
          <div className="flex flex-col gap-2">
            {presets.map(p => (
              <button
                key={p.subject}
                type="button"
                onClick={() => handleApplyPreset(p.query, p.desc)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-8 w-full text-left bg-white hover:bg-slate-50 dark:bg-slate-905 dark:hover:bg-slate-800 flex justify-between items-center text-xs cursor-pointer transition-all duration-200"
              >
                <div>
                  <b className="text-slate-800 dark:text-slate-200">{p.subject}: </b>
                  <span className="text-slate-500 italic block mt-0.5 line-clamp-1">{p.query}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Input Fields Form container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl p-5 text-left space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              1. What topic or text notes do you want to study?
            </label>
            <textarea
              required
              rows={5}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 dark:border-slate-750 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-550"
              placeholder="e.g. Paste a textbook excerpt, bullet points, or list of terms here..."
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              2. Optional deck meta context (Target audience/difficulty)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 dark:border-slate-750 p-2.5 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
              placeholder="e.g. Comprehensive proctored medical boards, intermediate spanish..."
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full mt-4 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 flex justify-center items-center space-x-2 shadow-md shadow-indigo-100 dark:shadow-none transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-white fill-indigo-400" />
            <span>{loading ? 'Synthesizing with AI...' : 'Generate Recall Cards'}</span>
          </button>
        </div>

      </div>

      {/* RIGHT COLUMN: PREVIEW proposed DRAFTS & IMPORT PIPELINE */}
      <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
        
        {/* Dynamic Loading Overlay */}
        {loading && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-805 rounded-3xl p-16 text-center space-y-4 flex flex-col items-center justify-center min-h-[400px]">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <div>
              <h4 className="font-extrabold text-slate-800 dark:text-white">Gemini Curriculum Structuring</h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto animate-pulse mt-1">
                {loadingPhrases[Math.floor(Date.now() / 3200) % loadingPhrases.length]}
              </p>
            </div>
          </div>
        )}

        {/* Bounced Failure report */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 text-center text-rose-850">
            <AlertCircle className="w-10 h-10 mx-auto text-rose-500 mb-2" />
            <h4 className="font-bold">AI generation didn't complete successfully</h4>
            <p className="text-xs mt-1 max-w-md mx-auto">{error}</p>
            <button
              onClick={handleGenerate}
              className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Imported success modal report */}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-250 dark:bg-emerald-950/20 dark:border-emerald-900/60 rounded-3xl p-8 text-center text-emerald-800 dark:text-emerald-400">
            <CheckCircle className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <h4 className="font-extrabold text-lg">Transaction Complete</h4>
            <p className="text-xs mt-1 max-w-md mx-auto">{successMsg}</p>
          </div>
        )}

        {/* INITIAL PLACEHOLDER DEFAULT */}
        {!loading && !error && !successMsg && draftCards.length === 0 && (
          <div className="bg-white border dark:bg-slate-900 dark:border-slate-805 rounded-3xl p-16 text-center text-slate-400 h-full flex flex-col items-center justify-center min-h-[400px] space-y-3">
            <BrainCircuit className="w-12 h-12 text-slate-350" />
            <h4 className="font-extrabold text-slate-700 dark:text-white">Active Draft Station</h4>
            <p className="text-xs max-w-sm mx-auto leading-relaxed">
              Your generated active recall card drafts will display here. Run one of our presets, or submit your own raw topics to experience intelligent auto-generation.
            </p>
          </div>
        )}

        {/* ACTIVE GENERATED PROPOSALS PIPELINE */}
        {!loading && draftCards.length > 0 && (
          <div className="space-y-6 animate-fade-in text-left">
            
            {/* proposed header actions */}
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <List className="w-4.5 h-4.5 text-indigo-500" />
                  <span>Draft Review & Import Panel ({draftCards.length} Cards)</span>
                </h3>
                <p className="text-[11px] text-slate-400">Adjust active front/back terms before checking into decks.</p>
              </div>

              {/* Check toggles */}
              <div className="flex space-x-1">
                <button
                  type="button"
                  onClick={() => handleSelectAll(true)}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-[10px]"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectAll(false)}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-[10px]"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Editable Proposals Table Grid */}
            <div className="space-y-4 max-h-[380px] overflow-y-auto scrollbar-thin border border-slate-150 dark:border-slate-800 rounded-2xl divide-y divide-slate-150 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {draftCards.map((card, idx) => (
                <div key={idx} className="p-4 flex items-start space-x-3 group text-xs hover:bg-slate-50/50 dark:hover:bg-slate-905">
                  
                  {/* Row Checkbox toggle */}
                  <button
                    onClick={() => toggleSelectCard(idx)}
                    type="button"
                    className="mt-1 text-slate-400 hover:text-indigo-600 transition shrink-0 cursor-pointer"
                  >
                    {card.selected ? (
                      <CheckSquare className="w-5 h-5 text-indigo-600 fill-indigo-50" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  {/* Form fields */}
                  <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] font-bold text-slate-450 uppercase block font-mono">Question (Front)</span>
                        <input
                          type="text"
                          value={card.front}
                          onChange={(e) => handleRowChange(idx, 'front', e.target.value)}
                          className="w-full mt-0.5 border-b border-dashed border-slate-200 dark:border-slate-800 p-0.5 font-semibold text-slate-900 dark:text-white bg-transparent focus:border-indigo-505 focus:outline-none"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-450 uppercase block font-mono">Answer (Back)</span>
                        <input
                          type="text"
                          value={card.back}
                          onChange={(e) => handleRowChange(idx, 'back', e.target.value)}
                          className="w-full mt-0.5 border-b border-dashed border-slate-200 dark:border-slate-800 p-0.5 text-slate-705 dark:text-slate-350 bg-transparent focus:border-indigo-505 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div className="col-span-2">
                        <span className="text-[9px] font-bold text-slate-450 uppercase block font-mono">Explanation Detail</span>
                        <input
                          type="text"
                          value={card.explanation}
                          onChange={(e) => handleRowChange(idx, 'explanation', e.target.value)}
                          className="w-full mt-0.5 border-b border-dashed border-slate-200 dark:border-slate-800 p-0.5 bg-transparent focus:outline-none"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-450 uppercase block font-mono">Tags</span>
                        <input
                          type="text"
                          value={card.tags}
                          onChange={(e) => handleRowChange(idx, 'tags', e.target.value)}
                          className="w-full mt-0.5 border-b border-dashed border-slate-200 dark:border-slate-800 p-0.5 bg-transparent font-mono focus:outline-none uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row Delete option */}
                  <button
                    onClick={() => handleRemoveDraftRow(idx)}
                    type="button"
                    className="mt-1 p-1 text-slate-450 hover:text-red-500 opacity-0 group-hover:opacity-100 transition duration-200"
                    title="Remove card prompt draft"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                </div>
              ))}
            </div>

            {/* IMPORT PIPELINE FORM SELECTOR */}
            <div className="bg-slate-100 dark:bg-slate-905 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-5 space-y-4 shadow-inner">
              
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5 font-sans">
                  <Import className="w-4 h-4 text-indigo-550" />
                  <span>Import Draft Proposal Registry</span>
                </span>
                
                {/* Target tabs toggler */}
                <div className="flex bg-white dark:bg-slate-900 rounded-lg p-0.5 border text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setImportTarget('new')}
                    className={`px-3 py-1 rounded-md cursor-pointer ${
                      importTarget === 'new'
                        ? 'bg-indigo-650 text-white font-bold'
                        : 'text-slate-500'
                    }`}
                  >
                    New Deck
                  </button>
                  <button
                    type="button"
                    disabled={myDecks.length === 0}
                    onClick={() => setImportTarget('existing')}
                    className={`px-3 py-1 rounded-md cursor-pointer disabled:opacity-40`}
                  >
                    Existing
                  </button>
                </div>
              </div>

              <div className="text-xs grid grid-cols-2 gap-4">
                {importTarget === 'new' ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">New Deck Title</label>
                      <input
                        type="text"
                        required
                        value={newDeckTitle}
                        onChange={(e) => setNewDeckTitle(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 bg-white dark:bg-slate-900 text-xs focus:outline-none"
                        placeholder="e.g. TOEFL Active VeloWords"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Deck Category</label>
                      <select
                        value={newDeckCategory}
                        onChange={(e) => setNewDeckCategory(e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 bg-white dark:bg-slate-900 text-xs focus:outline-none"
                      >
                        <option value="Computer Science">Computer Science</option>
                        <option value="Languages">Languages</option>
                        <option value="Medicine">Medicine</option>
                        <option value="Business">Business</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Select Destination Deck</label>
                    <select
                      value={selectedDeckId}
                      onChange={(e) => setSelectedDeckId(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 bg-white dark:bg-slate-900 text-xs focus:outline-none"
                    >
                      {myDecks.map(deck => (
                        <option key={deck.id} value={deck.id}>
                          {deck.title} ({deck.card_count || 0} cards)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Complete Commit Import trigger */}
              <button
                onClick={handleImport}
                className="w-full  py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-100 dark:shadow-none flex items-center justify-center space-x-1 cursor-pointer transition-all duration-200"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Save and Check In Checked Cards ({draftCards.filter(c => c.selected).length} Items)</span>
              </button>

            </div>

          </div>
        )}

      </div>

    </div>
  );
}
