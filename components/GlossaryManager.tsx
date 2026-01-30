import React, { useState } from 'react';
import { db } from '../services/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Plus, Save, Trash2, Lock, Unlock, Search, Languages, AlertTriangle } from 'lucide-react';
import { Term, TermCategory, ApiSettings } from '../types';
import { getApiService } from '../services/apiService';

interface Props {
  novelId: number;
  onBack: () => void;
  apiSettings?: ApiSettings;
}

export const GlossaryManager: React.FC<Props> = ({ novelId, onBack, apiSettings }) => {
  const terms = useLiveQuery(() => db.glossary.where({ novelId }).toArray(), [novelId]);
  const [filter, setFilter] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Term>>({});
  const [isTranslatingAll, setIsTranslatingAll] = useState(false);
  const [translationProgress, setTranslationProgress] = useState('');

  const startEdit = (term: Term) => {
    setEditingId(term.id!);
    setEditForm({ ...term });
  };

  const saveEdit = async () => {
    if (editingId && editForm) {
      await db.glossary.update(editingId, editForm);
      setEditingId(null);
      setEditForm({});
    }
  };

  const deleteTerm = async (id: number) => {
    if (confirm('Delete this term?')) {
      await db.glossary.delete(id);
    }
  };

  const toggleLock = async (term: Term) => {
    await db.glossary.update(term.id!, { isLocked: !term.isLocked });
  };

  const addEmptyTerm = async () => {
    const id = await db.glossary.add({
      novelId,
      original: 'New Term',
      translation: 'Translation',
      category: TermCategory.OTHER,
      isLocked: false
    });
    setEditingId(id as number);
    setEditForm({ 
      original: 'New Term', 
      translation: 'Translation', 
      category: TermCategory.OTHER,
      isLocked: false 
    });
  };

  const deleteAllTerms = async () => {
    if (!terms || terms.length === 0) {
      alert('No terms to delete.');
      return;
    }

    if (confirm(`Are you sure you want to delete all ${terms.length} terms? This cannot be undone.`)) {
      try {
        await db.glossary.where({ novelId }).delete();
        alert('All terms deleted successfully.');
      } catch (error) {
        console.error('Error deleting terms:', error);
        alert('Error deleting terms. Please try again.');
      }
    }
  };

  const translateAllTerms = async () => {
    if (!terms || terms.length === 0) {
      alert('No terms to translate.');
      return;
    }

    if (!apiSettings || (!apiSettings.googleApiKey && !apiSettings.openrouterApiKey)) {
      alert('Please configure API settings first (top-right button).');
      return;
    }

    setIsTranslatingAll(true);
    setTranslationProgress('Starting translation...');

    try {
      const apiService = getApiService(apiSettings);
      let translatedCount = 0;
      let skippedCount = 0;

      for (let i = 0; i < terms.length; i++) {
        const term = terms[i];
        
        // Skip locked terms and terms that already have translations
        if (term.isLocked || term.translation.trim()) {
          skippedCount++;
          continue;
        }

        setTranslationProgress(`Translating ${i + 1}/${terms.length}: ${term.original}`);

        try {
          // Get some context for translation (you might want to improve this)
          const context = `Translate the term "${term.original}" (${term.category}) to Arabic for a webnovel.`;
          
          const arabicTranslation = await apiService.findArabicTranslationForTerm(
            term.original, 
            context
          );

          // Only update if we got a real translation (different from original)
          if (arabicTranslation && arabicTranslation.trim() && arabicTranslation !== term.original) {
            await db.glossary.update(term.id!, {
              translation: arabicTranslation
            });

            translatedCount++;
            console.log(`Translated "${term.original}" to "${arabicTranslation}"`);
          } else {
            console.log(`No valid translation for "${term.original}", keeping empty`);
            skippedCount++;
          }

          // Small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error) {
          console.error(`Failed to translate term "${term.original}":`, error);
          skippedCount++;
          
          // If we're getting rate limit errors, wait longer before next request
          if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
            console.log('Rate limit hit, waiting 10 seconds...');
            await new Promise(resolve => setTimeout(resolve, 10000));
          }
        }
      }

      setTranslationProgress(`Translation completed! ${translatedCount} terms translated, ${skippedCount} skipped.`);
      setTimeout(() => {
        setIsTranslatingAll(false);
        setTranslationProgress('');
      }, 3000);

    } catch (error) {
      console.error('Translation error:', error);
      setTranslationProgress('Error during translation. Please try again.');
      setIsTranslatingAll(false);
    }
  };

  const filteredTerms = terms?.filter(t => 
    t.original.toLowerCase().includes(filter.toLowerCase()) || 
    t.translation.includes(filter)
  );

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-6 sticky top-0 z-10 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400">
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Glossary Manager</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={addEmptyTerm}
              className="bg-primary hover:bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <Plus size={18} /> Add Term
            </button>
            <button 
              onClick={translateAllTerms}
              disabled={isTranslatingAll}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <Languages size={18} /> {isTranslatingAll ? 'Translating...' : 'Translate All'}
            </button>
            <button 
              onClick={deleteAllTerms}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <AlertTriangle size={18} /> Delete All
            </button>
          </div>
        </div>
        
        {translationProgress && (
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="text-sm text-blue-700 dark:text-blue-300">
              {translationProgress}
            </div>
          </div>
        )}
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search terms..." 
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary focus:outline-none"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8">
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-4">Original Term</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4 text-right">Arabic Translation</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTerms?.map(term => (
                <tr key={term.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  
                  {/* --- Original --- */}
                  <td className="px-6 py-4 text-slate-800 dark:text-slate-200">
                    {editingId === term.id ? (
                      <input 
                        className="w-full border border-primary rounded px-2 py-1 bg-white dark:bg-slate-700"
                        value={editForm.original}
                        onChange={e => setEditForm({...editForm, original: e.target.value})}
                      />
                    ) : (
                      <span className="font-medium">{term.original}</span>
                    )}
                  </td>

                  {/* --- Category --- */}
                  <td className="px-6 py-4">
                     {editingId === term.id ? (
                      <select 
                        className="w-full border border-primary rounded px-2 py-1 bg-white dark:bg-slate-700 dark:text-white"
                        value={editForm.category}
                        onChange={e => setEditForm({...editForm, category: e.target.value as TermCategory})}
                      >
                        {Object.values(TermCategory).map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    ) : (
                      <span className={`inline-block px-2 py-1 rounded text-xs font-semibold
                        ${term.category === TermCategory.PERSON ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200' : 
                          term.category === TermCategory.SKILL ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-200' :
                          term.category === TermCategory.LOCATION ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200' :
                          'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}
                      `}>
                        {term.category}
                      </span>
                    )}
                  </td>

                  {/* --- Translation --- */}
                  <td className="px-6 py-4 text-right">
                    {editingId === term.id ? (
                      <input 
                        dir="rtl"
                        className="w-full border border-primary rounded px-2 py-1 font-arabic bg-white dark:bg-slate-700 dark:text-white"
                        value={editForm.translation}
                        onChange={e => setEditForm({...editForm, translation: e.target.value})}
                      />
                    ) : (
                      <span className="font-arabic text-lg text-emerald-700 dark:text-emerald-400">{term.translation}</span>
                    )}
                  </td>

                  {/* --- Actions --- */}
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      {editingId === term.id ? (
                        <button onClick={saveEdit} className="text-green-600 hover:bg-green-50 p-1 rounded">
                          <Save size={18} />
                        </button>
                      ) : (
                        <>
                          <button onClick={() => startEdit(term)} className="text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-700 p-1 rounded">
                             Edit
                          </button>
                          <button 
                            onClick={() => toggleLock(term)} 
                            className={`p-1 rounded ${term.isLocked ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' : 'text-slate-300 hover:text-slate-500'}`}
                            title={term.isLocked ? "Locked (AI won't overwrite)" : "Unlocked"}
                          >
                             {term.isLocked ? <Lock size={16} /> : <Unlock size={16} />}
                          </button>
                          <button onClick={() => deleteTerm(term.id!)} className="text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded">
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTerms?.length === 0 && (
            <div className="p-8 text-center text-slate-400">
              No terms found. Run a Deep Scan or add one manually.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
