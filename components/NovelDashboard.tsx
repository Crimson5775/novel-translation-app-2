import React, { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Upload, BookOpen, Brain, Download, FileText, Settings, Plus } from 'lucide-react';
import { db } from '../services/db';
import { getApiService } from '../services/apiService';
import { Term, TermCategory } from '../types';
import { ApiSettings as ApiSettingsType } from '../types';
import { ApiSettings } from './ApiSettings';

interface Props {
  novelId: number;
  onBack: () => void;
  onOpenReader: (chapterId: number) => void;
  onOpenGlossary: () => void;
  apiSettings: ApiSettingsType;
}

export const NovelDashboard: React.FC<Props> = ({ novelId, onBack, onOpenReader, onOpenGlossary, apiSettings }) => {
  const novel = useLiveQuery(() => db.novels.get(novelId), [novelId]);
  const chapters = useLiveQuery(() => db.chapters.where({ novelId }).sortBy('order'), [novelId]);
  const glossary = useLiveQuery(() => db.glossary.where({ novelId }).toArray(), [novelId]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');

  const handleTitleDoubleClick = () => {
    setIsEditingTitle(true);
    setEditedTitle(novel?.title || '');
  };

  const handleTitleSave = async () => {
    if (novel && editedTitle.trim() && editedTitle !== novel.title) {
      try {
        await db.novels.update(novelId, { title: editedTitle.trim() });
        console.log('Novel title updated successfully!');
      } catch (error) {
        console.error('Error updating novel title:', error);
        alert('Failed to update title. Please try again.');
      }
    }
    setIsEditingTitle(false);
  };

  const handleTitleCancel = () => {
    setIsEditingTitle(false);
    setEditedTitle('');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    try {
      // Simple file upload logic
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const text = await file.text();
        const chapterNumber = chapters ? chapters.length + i + 1 : i + 1;
        
        await db.chapters.add({
          novelId,
          title: file.name.replace('.txt', ''),
          content: text,
          order: chapterNumber,
          translatedContent: ''
        });
      }
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('Error uploading files. Please try again.');
    }
  };

  const handleDeepScan = async () => {
    if (!chapters || chapters.length === 0) {
      alert('Please upload chapters first.');
      return;
    }

    // Check if API is configured
    if (!apiSettings.googleApiKey && !apiSettings.openrouterApiKey) {
      alert('Please configure API settings first.');
      return;
    }

    setIsScanning(true);
    setScanProgress('Starting deep scan...');

    try {
      const apiService = getApiService(apiSettings);
      let totalTermsAdded = 0;
      let totalTermsTranslated = 0;
      
      for (let i = 0; i < chapters.length; i++) {
        const chapter = chapters[i];
        setScanProgress(`Scanning chapter ${i + 1}/${chapters.length}: ${chapter.title}`);
        
        try {
          // Extract terms from chapter content
          console.log(`Chapter ${chapter.title} content preview:`, chapter.content.slice(0, 200));
          const extractedTerms = await apiService.extractTermsFromText(chapter.content);
          console.log(`Extracted ${extractedTerms.length} terms from chapter ${chapter.title}:`, extractedTerms);
          
          // Save extracted terms to glossary and translate them
          for (const term of extractedTerms) {
            if (term.original && term.original.trim()) {
              // Check if term already exists
              const existing = await db.glossary.where({ novelId, original: term.original.trim() }).first();
              if (!existing) {
                let arabicTranslation = '';
                
                // Try to translate the term to Arabic
                try {
                  setScanProgress(`Translating term: ${term.original}`);
                  arabicTranslation = await apiService.findArabicTranslationForTerm(
                    term.original, 
                    chapter.content.slice(0, 500) // Use first 500 chars as context
                  );
                  console.log(`Translated "${term.original}" to "${arabicTranslation}"`);
                  totalTermsTranslated++;
                } catch (translationError) {
                  console.error(`Failed to translate term "${term.original}":`, translationError);
                  arabicTranslation = ''; // Leave empty if translation fails
                }
                
                await db.glossary.add({
                  novelId,
                  original: term.original.trim(),
                  translation: arabicTranslation,
                  category: (term.category as TermCategory) || TermCategory.OTHER,
                  isLocked: false
                });
                totalTermsAdded++;
                console.log(`Added term: ${term.original} (${term.category}) -> ${arabicTranslation}`);
              }
            }
          }
        } catch (error) {
          console.error(`Error scanning chapter ${chapter.title}:`, error);
        }
        
        // Small delay to prevent overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      setScanProgress(`Deep scan completed! Added ${totalTermsAdded} terms, translated ${totalTermsTranslated} terms.`);
      setTimeout(() => {
        setIsScanning(false);
        setScanProgress('');
      }, 3000);
      
    } catch (error) {
      console.error('Deep scan error:', error);
      setScanProgress('Deep scan failed. Please check your API settings.');
      setTimeout(() => {
        setIsScanning(false);
        setScanProgress('');
      }, 3000);
    }
  };

  const translateChapter = async (chapterId: number, chapterTitle: string) => {
    if (!apiSettings.googleApiKey && !apiSettings.openrouterApiKey) {
      alert('Please configure API settings first.');
      return;
    }

    try {
      const chapter = await db.chapters.get(chapterId);
      if (!chapter) return;

      const apiService = getApiService(apiSettings);
      const glossary = await db.glossary.where({ novelId }).toArray();
      
      const translatedContent = await apiService.translateChapterWithGlossary(chapter.content, glossary);
      
      await db.chapters.update(chapterId, { translatedContent });
      console.log(`Chapter ${chapterTitle} translated successfully!`);
      
    } catch (error) {
      console.error('Translation error:', error);
      alert('Translation failed. Please check your API settings.');
    }
  };

  const handleExport = async () => {
    try {
      const translatedChapters = await db.chapters.where({ novelId }).toArray();
      const translatedContent = translatedChapters
        .sort((a, b) => a.order - b.order)
        .map(chapter => `${chapter.title}\n\n${chapter.translatedContent || chapter.content}`)
        .join('\n\n---\n\n');
      
      const blob = new Blob([translatedContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${novel?.title || 'novel'}_translated.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Export failed. Please try again.');
    }
  };

  if (!novel) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <p>Loading novel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1">
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleTitleSave();
                      if (e.key === 'Escape') handleTitleCancel();
                    }}
                    className="text-2xl font-bold bg-transparent border-b-2 border-blue-500 outline-none px-1"
                    autoFocus
                  />
                  <button
                    onClick={handleTitleSave}
                    className="text-green-500 hover:text-green-600"
                  >
                    ✓
                  </button>
                  <button
                    onClick={handleTitleCancel}
                    className="text-red-500 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <h1 
                  className="text-2xl font-bold cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-700 px-2 py-1 rounded transition-colors"
                  onDoubleClick={handleTitleDoubleClick}
                  title="Double-click to edit title"
                >
                  {novel.title}
                </h1>
              )}
              <p className="text-gray-500 dark:text-gray-400">
                {chapters?.length || 0} chapters • {glossary?.length || 0} glossary terms
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Upload Chapters */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Upload className="w-6 h-6 text-blue-500" />
              <h2 className="text-xl font-semibold">Upload Chapters</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Add .txt files to your novel
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Select Files
            </button>
          </div>

          {/* Deep Scan */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Brain className="w-6 h-6 text-green-500" />
              <h2 className="text-xl font-semibold">Deep Scan</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Extract terms for translation
            </p>
            <button
              onClick={handleDeepScan}
              disabled={isScanning}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg transition-colors"
            >
              {isScanning ? 'Scanning...' : 'Start Deep Scan'}
            </button>
            {scanProgress && (
              <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                {scanProgress}
              </div>
            )}
          </div>

          {/* Manage Glossary */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <BookOpen className="w-6 h-6 text-yellow-500" />
              <h2 className="text-xl font-semibold">Glossary</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Manage translation terms
            </p>
            <button
              onClick={onOpenGlossary}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Manage Glossary
            </button>
          </div>

          {/* Export Novel */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Download className="w-6 h-6 text-orange-500" />
              <h2 className="text-xl font-semibold">Export Novel</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Download translated novel
            </p>
            <button
              onClick={handleExport}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Export Novel
            </button>
          </div>

          {/* API Settings */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Settings className="w-6 h-6 text-purple-500" />
              <h2 className="text-xl font-semibold">API Settings</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Configure translation AI provider
            </p>
            <button
              onClick={() => setShowApiSettings(true)}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Open API Settings
            </button>
          </div>
        </div>

        {/* API Settings Modal */}
        {showApiSettings && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <ApiSettings 
                onSettingsChange={(settings) => {
                  console.log('API Settings changed:', settings);
                }}
                initialSettings={apiSettings}
              />
              <div className="p-4 border-t dark:border-slate-700">
                <button
                  onClick={() => setShowApiSettings(false)}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Chapters List */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg">
          <div className="p-6 border-b dark:border-slate-700">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Chapters
            </h2>
          </div>
          <div className="divide-y dark:divide-slate-700">
            {chapters && chapters.length > 0 ? (
              chapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className="p-4 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{chapter.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Chapter {chapter.order}
                        {chapter.translatedContent && ' • ✅ Translated'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          if (chapter.id) {
                            await translateChapter(chapter.id, chapter.title);
                          }
                        }}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                      >
                        {chapter.translatedContent ? 'Retranslate' : 'Translate'}
                      </button>
                      <button
                        onClick={() => chapter.id && onOpenReader(chapter.id)}
                        className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors"
                      >
                        Read
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                No chapters uploaded yet. Upload some .txt files to get started.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
