import { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Titlebar } from './Titlebar';
import { Card as CardUI } from './Card';
import { BottomBar } from './BottomBar';
import { HistorySidebar } from './HistorySidebar';
import { ExpandedCard } from './ExpandedCard';
import { Toast } from './Toast';
import { getCards, saveCard, deleteCard, getHistory, restoreCard, Card, HistoryCard } from './db';
import { parseClipboardToCard } from './clipboard';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';

import { useRef } from 'react';

const appWindow = getCurrentWindow();

function App() {
  const [cards, setCards] = useState<Card[]>([]);
  const [historyCards, setHistoryCards] = useState<HistoryCard[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
  const debounceTimerMap = useRef<Map<string, number>>(new Map());
  const isQuittingRef = useRef(false);

  const historyRef = useRef<HistoryCard[]>([]);
  historyRef.current = historyCards;

  // One-time setup: intercept OS close + load initial data
  useEffect(() => {
    const unlistenPromise = appWindow.onCloseRequested((event) => {
      if (!isQuittingRef.current) {
        event.preventDefault();
        appWindow.hide();
      }
    });

    loadData();

    return () => {
      unlistenPromise.then(unlisten => unlisten());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keydown undo — uses ref so it never needs to re-register
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const history = historyRef.current;
        if (history.length > 0) {
          const lastDeletedId = history[0].id;
          handleRestore(lastDeletedId);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


  const loadData = async () => {
    const loadedCards = await getCards();
    setCards(loadedCards);
    const loadedHistory = await getHistory();
    setHistoryCards(loadedHistory);
  };

  const handleToggleHistory = () => {
    setIsHistoryOpen(!isHistoryOpen);
  };

  const handleQuit = async () => {
    isQuittingRef.current = true;
    await appWindow.close();
  };

  const handlePasteNew = async () => {
    const card = await parseClipboardToCard();
    if (card) {
      // Find max sortOrder
      const maxOrder = cards.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      card.sortOrder = maxOrder + 1;
      await saveCard(card);
      setCards([...cards, card]);
    }
  };

  const handleAddBelow = async (index: number) => {
    const prevCard = cards[index];
    const newCard: Card = {
      id: crypto.randomUUID(),
      content: '',
      contentType: 'text',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scrollPosition: 0,
      sortOrder: prevCard.sortOrder + 0.5 // crude ordering, should probably normalize later
    };
    await saveCard(newCard);
    
    const newCards = [...cards];
    newCards.splice(index + 1, 0, newCard);
    setCards(newCards);
  };

  const handleDelete = async (card: Card) => {
    await deleteCard(card);
    setCards(cards.filter(c => c.id !== card.id));
    const h = await getHistory();
    setHistoryCards(h);
  };

  const handleCopy = async (card: Card) => {
    if (card.contentType !== 'image') {
      await writeText(card.content);
      setToast({ message: 'Copied!', type: 'success' });
    }
  };

  const handleOverwrite = async (card: Card) => {
    const newCardData = await parseClipboardToCard();
    if (newCardData) {
      const updatedCard = {
        ...card,
        content: newCardData.content,
        contentType: newCardData.contentType,
        language: newCardData.language,
        updatedAt: Date.now()
      };
      await saveCard(updatedCard);
      setCards(cards.map(c => c.id === card.id ? updatedCard : c));
      setToast({ message: 'Pasted into card', type: 'info' });
    }
  };

  const cardsRef = useRef<Card[]>([]);
  cardsRef.current = cards;

  const handleChange = (id: string, newContent: string) => {
    // Optimistic UI update
    setCards(prev => prev.map(c => c.id === id ? { ...c, content: newContent, updatedAt: Date.now() } : c));
    
    // Debounce Save (500ms) — uses cardsRef to avoid stale closure
    if (debounceTimerMap.current.has(id)) {
      clearTimeout(debounceTimerMap.current.get(id));
    }
    const timerId = window.setTimeout(async () => {
      const cardToSave = cardsRef.current.find(c => c.id === id);
      if (cardToSave) {
        const toSave = { ...cardToSave, content: newContent, updatedAt: Date.now() };
        await saveCard(toSave);
      }
      debounceTimerMap.current.delete(id);
    }, 500);
    debounceTimerMap.current.set(id, timerId);
  };


  const handleRestore = async (id: string) => {
    const restored = await restoreCard(id);
    if (restored) {
      const h = await getHistory();
      setHistoryCards(h);
      
      const maxOrder = cards.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      restored.sortOrder = maxOrder + 1;
      await saveCard(restored);
      setCards([...cards, restored]);
    }
  };

  return (
    <>
      <Titlebar onToggleHistory={handleToggleHistory} onQuit={handleQuit} />
      
      <div className="app-content">
        <div style={{ flex: 1, paddingBottom: '20px' }}>
          {cards.map((card, index) => (
            <CardUI
              key={card.id}
              content={card.content}
              contentType={card.contentType}
              language={card.language}
              onAddBelow={() => handleAddBelow(index)}
              onDelete={() => handleDelete(card)}
              onCopy={() => handleCopy(card)}
              onOverwrite={() => handleOverwrite(card)}
              onDoubleClick={() => setExpandedCardId(card.id)}
            />
          ))}
          {cards.length === 0 && (
            <div style={{ textAlign: 'center', color: '#6B7280', marginTop: '40px', fontSize: '13px' }}>
              No active cards. Copy something and paste it here!
            </div>
          )}
        </div>
        <BottomBar onPasteNew={handlePasteNew} />
      </div>

      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        cards={historyCards}
        onRestore={handleRestore}
        onClearAll={() => {}}
      />

      {expandedCardId && (() => {
        const expandedCard = cards.find(c => c.id === expandedCardId);
        if (!expandedCard) return null;
        return (
          <ExpandedCard
            content={expandedCard.content}
            contentType={expandedCard.contentType}
            language={expandedCard.language}
            onClose={() => setExpandedCardId(null)}
            onCopy={() => handleCopy(expandedCard)}
            onOverwrite={() => handleOverwrite(expandedCard)}
            onChange={(newContent) => handleChange(expandedCard.id, newContent)}
          />
        );
      })()}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}

export default App;
