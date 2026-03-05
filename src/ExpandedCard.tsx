import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, lineNumbers } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import './ExpandedCard.css';

interface ExpandedCardProps {
  content: string;
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;
  onClose: () => void;
  onCopy: () => void;
  onOverwrite: () => void;
  onChange?: (newContent: string) => void;
}

export function ExpandedCard({ content, contentType, language, onClose, onCopy, onOverwrite, onChange }: ExpandedCardProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);
  
  useEffect(() => {
    if (!editorRef.current || contentType !== 'code') return;
    
    const activeState = EditorState.create({
      doc: content,
      extensions: [
        lineNumbers(),
        javascript(),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onChange) {
            onChange(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          "&": {
            height: "100%",
            fontSize: "13px",
            fontFamily: "'JetBrains Mono', monospace",
            backgroundColor: "#262626",
            color: "#E5E7EB"
          },
          ".cm-scroller": { overflow: "auto" },
          ".cm-gutters": {
            backgroundColor: "#1F2937",
            color: "#6B7280",
            border: "none",
            borderRight: "1px solid #374151"
          }
        })
      ]
    });
    
    const view = new EditorView({
      state: activeState,
      parent: editorRef.current
    });
    
    return () => view.destroy();
  }, [contentType, language]); // Only recreate if type changes, let standard react handle it or just rely on the editor

  const handleTextEdit = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (onChange) onChange(e.target.value);
  };

  return (
    <div className="expanded-card-overlay" onClick={onClose}>
      <div className="expanded-card-container" onClick={e => e.stopPropagation()}>
        
        {/* Left Toolbar */}
        <div className="card-left-toolbar">
          <button className="add-btn" onClick={onClose} title="Back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          </button>
        </div>

        {/* Content Area */}
        <div className="expanded-card-content">
          {contentType === 'code' ? (
            <div ref={editorRef} className="codemirror-wrapper" />
          ) : contentType === 'image' ? (
            <img src={'asset://localhost/' + content} alt="Asset" className="expanded-image" />
          ) : contentType === 'url' ? (
             <div className="expanded-text">
               <a href={content} target="_blank" rel="noreferrer" style={{color: '#60A5FA'}}>{content}</a>
             </div>
          ) : (
            <textarea 
               className="expanded-text expanded-textarea" 
               defaultValue={content} 
               onChange={handleTextEdit} 
               autoFocus
            />
          )}
        </div>

        {/* Right Toolbar */}
        <div className="card-right-toolbar">
          <button className="action-btn" onClick={onCopy} title="Copy">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          </button>
          <button className="action-btn" onClick={onOverwrite} title="Overwrite from clipboard">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><polyline points="12 11 12 17"></polyline><polyline points="9 14 12 17 15 14"></polyline></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
