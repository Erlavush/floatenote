import { useState, useEffect, useRef } from 'react';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import './Card.css';

const COLOR_OPTIONS = [
  { value: '#EF4444', label: 'Red' },
  { value: '#F59E0B', label: 'Yellow' },
  { value: '#22C55E', label: 'Green' },
  { value: '#3B82F6', label: 'Blue' },
  { value: '#A855F7', label: 'Purple' },
];

interface CardProps {
  content: string;
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;
  color?: string | null;
  onAddBelow: () => void;
  onDelete: () => void;
  onCopy: () => void;
  onOverwrite: () => void;
  onDoubleClick: () => void;
  onColorChange: (color: string | null) => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  searchQuery?: string;
  isDeleting?: boolean;
}

export function Card({
  content,
  contentType,
  language,
  color,
  onAddBelow,
  onDelete,
  onCopy,
  onOverwrite,
  onDoubleClick,
  onColorChange,
  onDragStart,
  onDragOver,
  onDragEnd,
  searchQuery,
  isDeleting,
}: CardProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
      }
    };
    if (showColorPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showColorPicker]);

  const highlightText = (text: string, highlight?: string) => {
    if (!highlight || !highlight.trim()) {
      return <span>{text}</span>;
    }
    const regex = new RegExp(`(${highlight})`, 'gi');
    const parts = text.split(regex);
    return (
      <span>
        {parts.map((part, i) => 
          regex.test(part) ? <mark key={i} className="search-highlight">{part}</mark> : <span key={i}>{part}</span>
        )}
      </span>
    );
  };

  const renderContent = () => {
    switch (contentType) {
      case 'image':
        return (
          <div className="card-image-content">
            <span className="image-badge">[Image]</span>
            <img src={content} alt="Card asset" />
          </div>
        );
      case 'url':
        return (
          <a href={content} target="_blank" rel="noreferrer" className="card-url-content">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            {content}
          </a>
        );
      case 'code':
        return (
          <pre className="card-code-content">
            <code
              className={`language-${language || 'plaintext'}`}
              dangerouslySetInnerHTML={{
                __html: language && hljs.getLanguage(language)
                  ? hljs.highlight(content, { language }).value
                  : hljs.highlightAuto(content).value
              }}
            />
          </pre>
        );
      default:
        return <div className="card-text-content">{highlightText(content, searchQuery)}</div>;
    }
  };

  return (
    <div
      className={`card-container ${isDeleting ? 'card-exit' : 'card-enter'} ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''}`}
      onDoubleClick={onDoubleClick}
      draggable
      onDragStart={() => { setIsDragging(true); onDragStart(); }}
      onDragOver={(e) => { setIsDragOver(true); onDragOver(e); }}
      onDragLeave={() => setIsDragOver(false)}
      onDragEnd={() => { setIsDragging(false); setIsDragOver(false); onDragEnd(); }}
      onDrop={() => setIsDragOver(false)}
      style={{
        zIndex: showColorPicker ? 10 : undefined,
        ...(color ? { borderColor: color + '55', boxShadow: `0 0 0 1px ${color}33, 0 4px 6px -1px rgba(0,0,0,0.15)` } : {})
      }}
    >
      {/* Color accent bar */}
      {color && <div className="card-color-bar" style={{ background: color }} />}

      {/* Left Toolbar */}
      <div className="card-left-toolbar">
        <button className="add-btn" onClick={onAddBelow} title="Add below">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        <button className="delete-btn" onClick={onDelete} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      {/* Content Area */}
      <div className="card-content-area">
        {renderContent()}
        <div className="fade-mask" />
      </div>

      {/* Right Toolbar */}
      <div className="card-right-toolbar">
        <button className="action-btn" onClick={onCopy} title="Copy">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <button className="action-btn" onClick={onOverwrite} title="Overwrite from clipboard">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><polyline points="12 11 12 17"/><polyline points="9 14 12 17 15 14"/></svg>
        </button>

        {/* Color label button */}
        <div className="color-picker-wrapper" ref={colorPickerRef}>
          <button
            className="action-btn color-btn"
            title="Label color"
            onClick={() => setShowColorPicker(v => !v)}
          >
            <span
              className="color-dot"
              style={{ background: color || '#4B5563' }}
            />
          </button>
          {showColorPicker && (
            <div className="color-picker-popup" onClick={e => e.stopPropagation()}>
              {COLOR_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`color-swatch ${color === opt.value ? 'active' : ''}`}
                  style={{ background: opt.value }}
                  title={opt.label}
                  onClick={() => { onColorChange(color === opt.value ? null : opt.value); setShowColorPicker(false); }}
                />
              ))}
              {color && (
                <button className="color-swatch color-clear" title="Clear" onClick={() => { onColorChange(null); setShowColorPicker(false); }}>
                  ×
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
