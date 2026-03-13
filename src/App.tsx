import { useState, useEffect, useRef } from 'react';
import { Titlebar } from './Titlebar';
import { Card as CardUI } from './Card';
import { BottomBar } from './BottomBar';
import { HistorySidebar } from './HistorySidebar';
import { ExpandedCard } from './ExpandedCard';
import { Toast } from './Toast';
import { getCards, saveCard, deleteCard, getHistory, restoreCard, clearHistory, Card, HistoryCard } from './db';
import { parseClipboardToCard } from './clipboard';

function App() {
  const [cards, setCards] = useState<Card[]>([]);
  const [historyCards, setHistoryCards] = useState<HistoryCard[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debounceTimerMap = useRef<Map<string, number>>(new Map());
  const dragCardId = useRef<string | null>(null);

  const historyRef = useRef<HistoryCard[]>([]);
  historyRef.current = historyCards;

  useEffect(() => {
    loadData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Ctrl+Z undo — skip when user is typing in an input/textarea/CodeMirror
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        const isEditable = tag === 'textarea' || tag === 'input'
          || (e.target as HTMLElement)?.closest?.('.cm-editor');
        if (isEditable) return; // let browser/CodeMirror handle undo
        const history = historyRef.current;
        if (history.length > 0) {
          e.preventDefault();
          handleRestore(history[0].id);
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

  // ── Drag-to-reorder ──────────────────────────────────────────────────────
  const handleDragStart = (id: string) => {
    dragCardId.current = id;
  };

  const handleDragOver = (e: React.DragEvent, overId: string) => {
    e.preventDefault();
    if (!dragCardId.current || dragCardId.current === overId) return;
    setCards(prev => {
      const from = prev.findIndex(c => c.id === dragCardId.current);
      const to = prev.findIndex(c => c.id === overId);
      if (from === -1 || to === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleDragEnd = async () => {
    // Persist new sort order (outside setState to avoid side effect in updater)
    const reordered = cards.map((c, i) => ({ ...c, sortOrder: i }));
    setCards(reordered);
    reordered.forEach(c => saveCard(c));
    dragCardId.current = null;
  };

  // ── CRUD ─────────────────────────────────────────────────────────────────
  const handlePasteNew = async () => {
    const card = await parseClipboardToCard();
    if (card) {
      const maxOrder = cards.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      card.sortOrder = maxOrder + 1;
      await saveCard(card);
      setCards(prev => [...prev, card]);
    } else {
      setToast({ message: 'Nothing on clipboard', type: 'info' });
    }
  };

  const handleAddBelow = async (index: number) => {
    const prevCard = cards[index];
    const newCard: Card = {
      id: crypto.randomUUID(),
      content: '',
      contentType: 'text',
      color: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scrollPosition: 0,
      sortOrder: prevCard.sortOrder + 0.5
    };
    await saveCard(newCard);
    const newCards = [...cards];
    newCards.splice(index + 1, 0, newCard);
    setCards(newCards);
  };

  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  const handleDelete = async (card: Card) => {
    setDeletingIds(prev => new Set(prev).add(card.id));
    await deleteCard(card);
    // Wait for the CSS exit animation (200ms) before unmounting
    setTimeout(async () => {
      setCards(prev => prev.filter(c => c.id !== card.id));
      setDeletingIds(prev => {
        const next = new Set(prev);
        next.delete(card.id);
        return next;
      });
      const h = await getHistory();
      setHistoryCards(h);
    }, 200);
  };

  const handleCopy = async (card: Card) => {
    if (card.contentType === 'image') {
      try {
        const res = await fetch(card.content);
        const blob = await res.blob();
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob })
        ]);
        setToast({ message: 'Image copied!', type: 'success' });
      } catch (e) {
        console.error('Failed to copy image', e);
        setToast({ message: 'Failed to copy image', type: 'error' });
      }
    } else {
      await navigator.clipboard.writeText(card.content);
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
      setCards(prev => prev.map(c => c.id === card.id ? updatedCard : c));
      setToast({ message: 'Pasted into card', type: 'info' });
    }
  };

  const handleColorChange = async (card: Card, color: string | null) => {
    const updated = { ...card, color };
    await saveCard(updated);
    setCards(prev => prev.map(c => c.id === card.id ? updated : c));
  };

  const cardsRef = useRef<Card[]>([]);
  cardsRef.current = cards;

  const handleChange = (id: string, newContent: string) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, content: newContent, updatedAt: Date.now() } : c));
    if (debounceTimerMap.current.has(id)) clearTimeout(debounceTimerMap.current.get(id));
    const timerId = window.setTimeout(async () => {
      const cardToSave = cardsRef.current.find(c => c.id === id);
      if (cardToSave) await saveCard({ ...cardToSave, content: newContent, updatedAt: Date.now() });
      debounceTimerMap.current.delete(id);
    }, 500);
    debounceTimerMap.current.set(id, timerId);
  };

  const handleScrollSave = async (id: string, scrollPosition: number) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, scrollPosition } : c));
    const cardToSave = cardsRef.current.find(c => c.id === id);
    if (cardToSave && cardToSave.scrollPosition !== scrollPosition) {
      await saveCard({ ...cardToSave, scrollPosition });
    }
  };

  const handleRestore = async (id: string) => {
    const restored = await restoreCard(id);
    if (restored) {
      const h = await getHistory();
      setHistoryCards(h);
      const maxOrder = cards.reduce((max, c) => Math.max(max, c.sortOrder), 0);
      restored.sortOrder = maxOrder + 1;
      await saveCard(restored);
      setCards(prev => [...prev, restored]);
    }
  };

  const handleClearHistory = async () => {
    await clearHistory();
    setHistoryCards([]);
  };

  // ── Filtered cards for search ────────────────────────────────────────────
  const filteredCards = searchQuery.trim()
    ? cards.filter(c =>
        c.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : cards;

  return (
    <>
      <Titlebar
        onToggleHistory={() => setIsHistoryOpen(h => !h)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="app-content">
        <div style={{ flex: 1, paddingBottom: '20px' }}>
          {filteredCards.map((card, index) => (
            <CardUI
              key={card.id}
              content={card.content}
              contentType={card.contentType}
              language={card.language}
              color={card.color}
              onAddBelow={() => handleAddBelow(index)}
              onDelete={() => handleDelete(card)}
              onCopy={() => handleCopy(card)}
              onOverwrite={() => handleOverwrite(card)}
              onDoubleClick={() => setExpandedCardId(card.id)}
              onColorChange={(color) => handleColorChange(card, color)}
              onDragStart={() => handleDragStart(card.id)}
              onDragOver={(e) => handleDragOver(e, card.id)}
              onDragEnd={handleDragEnd}
              searchQuery={searchQuery}
              isDeleting={deletingIds.has(card.id)}
            />
          ))}
          {filteredCards.length === 0 && (
            <div className="empty-state">
              {searchQuery
                ? `No cards match "${searchQuery}"`
                : 'No active cards. Copy something and click PASTE NEW +'}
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
        onClearAll={handleClearHistory}
      />

      {expandedCardId && (() => {
        const expandedCard = cards.find(c => c.id === expandedCardId);
        if (!expandedCard) return null;
        return (
          <ExpandedCard
            content={expandedCard.content}
            contentType={expandedCard.contentType}
            language={expandedCard.language}
            scrollPosition={expandedCard.scrollPosition}
            onClose={() => setExpandedCardId(null)}
            onCopy={() => handleCopy(expandedCard)}
            onOverwrite={() => handleOverwrite(expandedCard)}
            onChange={(newContent) => handleChange(expandedCard.id, newContent)}
            onScrollSave={(pos) => handleScrollSave(expandedCard.id, pos)}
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
