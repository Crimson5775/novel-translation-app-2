import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Menu, X, Sun, Moon, Plus, Minus, ChevronDown, BookOpen, Download, Eye, EyeOff, Type, AlignLeft } from 'lucide-react';
import { ReaderSettings } from '../types';
import { db } from '../services/db';

interface Props {
  chapterId: number;
  onBack: () => void;
  onNavigate: (direction: 'next' | 'prev') => void;
  settings: ReaderSettings;
  onUpdateSettings: (settings: Partial<ReaderSettings>) => void;
}

export const Reader: React.FC<Props> = ({ 
  chapterId, 
  onBack, 
  onNavigate, 
  settings, 
  onUpdateSettings 
}) => {
  const chapter = useLiveQuery(() => db.chapters.get(chapterId), [chapterId]);
  const novelId = chapter?.novelId;
  const chapters = useLiveQuery(() => novelId ? db.chapters.where({ novelId }).sortBy('order') : [], [novelId]);
  const glossary = useLiveQuery(() => novelId ? db.glossary.where({ novelId }).toArray() : [], [novelId]);
  
  const [showMenu, setShowMenu] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [menuDirection, setMenuDirection] = useState<'up' | 'down'>('up');
  const [showOriginal, setShowOriginal] = useState(false);
  const [newGlossaryTerm, setNewGlossaryTerm] = useState('');
  const [showMenuContent, setShowMenuContent] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Handle scroll events
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // Scrolling down
        setMenuDirection('down');
        setShowMenu(false);
      } else if (currentScrollY < lastScrollY) {
        // Scrolling up
        setMenuDirection('up');
        setShowMenu(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Handle arrow key navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        onNavigate('next');
      } else if (e.key === 'ArrowLeft') {
        onNavigate('prev');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNavigate]);

  if (!chapter) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <p>Loading chapter...</p>
        </div>
      </div>
    );
  }

  const content = chapter.translatedContent || chapter.content;
  const originalContent = chapter.content;
  const isArabic = /[u0600-u06FF]/.test(content);

  const toggleTheme = () => {
    onUpdateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
  };

  const increaseFontSize = () => {
    onUpdateSettings({ fontSize: Math.min(settings.fontSize + 2, 32) });
  };

  const decreaseFontSize = () => {
    onUpdateSettings({ fontSize: Math.max(settings.fontSize - 2, 12) });
  };

  const addGlossaryTerm = async () => {
    if (newGlossaryTerm.trim() && novelId) {
      try {
        await db.glossary.add({
          novelId,
          original: newGlossaryTerm.trim(),
          translation: '',
          category: 'OTHER' as any,
          isLocked: false
        });
        setNewGlossaryTerm('');
        console.log('Term added to glossary:', newGlossaryTerm.trim());
      } catch (error) {
        console.error('Error adding glossary term:', error);
      }
    }
  };

  const exportChapter = async () => {
    try {
      const exportContent = showOriginal 
        ? `${chapter.title}\n\nOriginal:\n${originalContent}\n\nTranslated:\n${content}`
        : `${chapter.title}\n\n${content}`;
      
      const blob = new Blob([exportContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${chapter.title}_translated.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  const jumpToChapter = (targetChapterId: number) => {
    onNavigate(targetChapterId > chapterId ? 'next' : 'prev');
    setShowMenuContent(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Hamburger Menu - Appears on scroll up */}
      <div 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          showMenu ? 'translate-y-0 opacity-100' : menuDirection === 'down' ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 shadow-lg">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <button
                onClick={onBack}
                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              
              <button
                onClick={() => setShowMenuContent(!showMenuContent)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                {showMenuContent ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Menu Content - Slide from Right */}
      {showMenuContent && (
        <div className="fixed top-0 right-0 bottom-0 z-40 w-80 bg-white dark:bg-slate-800 shadow-2xl overflow-y-auto">
          {/* Menu Header */}
          <div className="sticky top-0 bg-white dark:bg-slate-800 border-b dark:border-slate-700 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Reading Controls</h2>
              <button
                onClick={() => setShowMenuContent(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-6">
            {/* View & Display Settings */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                View & Display Settings
              </h3>
              <div className="space-y-3">
                {/* Theme Toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-sm">Appearance</span>
                  <button
                    onClick={toggleTheme}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    {settings.theme === 'light' ? (
                      <Moon className="w-4 h-4" />
                    ) : (
                      <Sun className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Comparison Mode */}
                <div className="flex items-center justify-between">
                  <span className="text-sm">Show Original Text</span>
                  <button
                    onClick={() => setShowOriginal(!showOriginal)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    {showOriginal ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {/* Typography */}
                <div className="flex items-center justify-between">
                  <span className="text-sm">Font Size</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={decreaseFontSize}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-medium px-2">{settings.fontSize}</span>
                    <button
                      onClick={increaseFontSize}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Glossary & Interaction */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Glossary & Interaction
              </h3>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGlossaryTerm}
                    onChange={(e) => setNewGlossaryTerm(e.target.value)}
                    placeholder="Add term to glossary..."
                    className="flex-1 px-3 py-2 border dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && addGlossaryTerm()}
                  />
                  <button
                    onClick={addGlossaryTerm}
                    className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                  >
                    Add
                  </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Added terms apply to all chapters in this novel
                </p>
              </div>
            </div>

            {/* Navigation & Export */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <AlignLeft className="w-4 h-4" />
                Navigation & Export
              </h3>
              <div className="space-y-3">
                {/* Chapter List */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Chapter List</h4>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {chapters?.map((ch) => (
                      <button
                        key={ch.id}
                        onClick={() => jumpToChapter(ch.id!)}
                        className={`w-full text-left px-2 py-1 rounded text-sm transition-colors ${
                          ch.id === chapterId 
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                            : 'hover:bg-gray-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {ch.title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export */}
                <button
                  onClick={exportChapter}
                  className="w-full px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Chapter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overlay Background */}
      {showMenuContent && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setShowMenuContent(false)}
        />
      )}

      {/* Chapter Content - Side by Side */}
      <div className="container mx-auto px-4 pt-20 pb-8 max-w-7xl">
        <div className={`${showOriginal ? 'grid grid-cols-1 lg:grid-cols-2 gap-8' : ''}`}>
          {/* Original Text (Left) */}
          {showOriginal && (
            <div className="order-2 lg:order-1">
              <h2 className="text-lg font-semibold mb-4 text-gray-600 dark:text-gray-400">
                Original Text
              </h2>
              <div 
                className="prose prose-lg dark:prose-invert max-w-none"
                style={{
                  fontSize: `${settings.fontSize}px`,
                  lineHeight: settings.lineHeight,
                  fontFamily: settings.fontFamily === 'serif' 
                    ? 'Georgia, serif' 
                    : settings.fontFamily === 'mono'
                    ? 'Monaco, monospace'
                    : 'Inter, system-ui, sans-serif'
                }}
              >
                {originalContent.split('\n').map((paragraph, index) => (
                  <p key={`orig-${index}`} className="mb-4">
                    {paragraph || '\u00A0'}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Translated Text (Right) */}
          <div className={`${showOriginal ? 'order-1 lg:order-2' : ''}`}>
            <h2 className="text-lg font-semibold mb-4 text-gray-600 dark:text-gray-400">
              {showOriginal ? 'Arabic Translation' : chapter.title}
            </h2>
            <div 
              ref={contentRef}
              className={`prose prose-lg dark:prose-invert max-w-none ${
                isArabic ? 'text-right' : 'text-left'
              }`}
              style={{
                fontSize: `${settings.fontSize}px`,
                lineHeight: settings.lineHeight,
                fontFamily: settings.fontFamily === 'serif' 
                  ? 'Georgia, serif' 
                  : settings.fontFamily === 'mono'
                  ? 'Monaco, monospace'
                  : 'Inter, system-ui, sans-serif',
                direction: isArabic ? 'rtl' : 'ltr'
              }}
            >
              {content.split('\n').map((paragraph, index) => (
                <p key={`trans-${index}`} className="mb-4">
                  {paragraph || '\u00A0'}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t dark:border-slate-700 shadow-lg">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => onNavigate('prev')}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
            >
              <ChevronDown className="w-4 h-4 rotate-90" />
              Previous
            </button>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Chapter {chapter.order} • Use ← → keys
            </span>
            <button
              onClick={() => onNavigate('next')}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
            >
              Next
              <ChevronDown className="w-4 h-4 -rotate-90" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
