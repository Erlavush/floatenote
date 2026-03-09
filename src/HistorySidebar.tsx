import './HistorySidebar.css';
import { HistoryCard } from './db';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  cards: HistoryCard[];
  onRestore: (id: string) => void;
  onClearAll: () => void;
}

export function HistorySidebar({ isOpen, onClose, cards, onRestore, onClearAll }: HistorySidebarProps) {
  const handleClearAll = () => {
    if (cards.length === 0) return;
    if (confirm('Clear all history? This cannot be undone.')) {
      onClearAll();
    }
  };

  return (
    <>
      {isOpen && <div className="history-overlay" onClick={onClose} />}

      <div className={`history-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="history-header">
          <span className="history-title">Recently Deleted</span>
          <button className="close-history-btn" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div className="history-list">
          {cards.length === 0 && (
            <div className="history-empty">No deleted cards</div>
          )}
          {cards.map(card => {
            let preview = card.contentType === 'image' ? '[Image]' : card.content;
            if (preview.length > 50) preview = preview.substring(0, 50) + '…';

            const timeDiff = Math.round((Date.now() - card.deletedAt) / 60000);
            const timeStr = timeDiff < 1 ? 'just now' : timeDiff < 60 ? `${timeDiff}m ago` : `${Math.floor(timeDiff / 60)}h ago`;

            return (
              <div key={card.id} className="history-item">
                {card.color && <div className="history-item-color" style={{ background: card.color }} />}
                <div className="history-item-content">
                  <div className="history-item-text">{preview}</div>
                  <div className="history-item-time">{timeStr}</div>
                </div>
                <button className="restore-btn" onClick={() => onRestore(card.id)} title="Restore">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><polyline points="3 3 3 8 8 8"/></svg>
                </button>
              </div>
            );
          })}
        </div>

        <div className="history-footer">
          <button
            className={`clear-history-btn ${cards.length === 0 ? 'disabled' : ''}`}
            onClick={handleClearAll}
            disabled={cards.length === 0}
          >
            Clear All History {cards.length > 0 && `(${cards.length})`}
          </button>
        </div>
      </div>
    </>
  );
}
