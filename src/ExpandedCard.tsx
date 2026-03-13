import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, lineNumbers } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { rust } from '@codemirror/lang-rust';
import { cpp } from '@codemirror/lang-cpp';
import { html } from '@codemirror/lang-html';
import { sql } from '@codemirror/lang-sql';
import './ExpandedCard.css';

interface ExpandedCardProps {
  content: string;
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;
  onClose: () => void;
  onCopy: () => void;
  onOverwrite: () => void;
  onChange?: (newContent: string) => void;
  scrollPosition?: number;
  onScrollSave?: (position: number) => void;
}

export function ExpandedCard({ content, contentType, language, onClose, onCopy, onOverwrite, onChange, scrollPosition = 0, onScrollSave }: ExpandedCardProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const scrollTrackerRef = useRef<number>(scrollPosition);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      if (onScrollSave) onScrollSave(scrollTrackerRef.current);
    };
  }, [onClose, onScrollSave]);

  useEffect(() => {
    if (!editorRef.current || contentType !== 'code') return;

    let langExtension = javascript();
    if (language) {
      if (language === 'python') langExtension = python();
      else if (language === 'rust') langExtension = rust();
      else if (language === 'cpp') langExtension = cpp();
      else if (language === 'html') langExtension = html();
      else if (language === 'sql') langExtension = sql();
    }

    const activeState = EditorState.create({
      doc: content,
      extensions: [
        lineNumbers(),
        langExtension,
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

    // Restore scroll position for CodeMirror
    requestAnimationFrame(() => {
      if (scrollPosition > 0 && view.scrollDOM) {
        view.scrollDOM.scrollTop = scrollPosition;
      }
    });

    // Track scroll
    const handleScroll = (e: Event) => {
      scrollTrackerRef.current = (e.target as HTMLElement).scrollTop;
    };
    if (view.scrollDOM) {
      view.scrollDOM.addEventListener('scroll', handleScroll);
    }
    
    return () => {
      if (view.scrollDOM) view.scrollDOM.removeEventListener('scroll', handleScroll);
      view.destroy();
    };
  }, [contentType, language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (contentType === 'text' && textAreaRef.current) {
      textAreaRef.current.scrollTop = scrollPosition;
    }
  }, [contentType, scrollPosition]);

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
            // content is a data URL
            <img src={content} alt="Asset" className="expanded-image" />
          ) : contentType === 'url' ? (
            <div className="expanded-text" style={{display: 'flex', flexDirection: 'column', gap: '10px'}}>
              <a href={content} target="_blank" rel="noreferrer" className="open-url-btn" style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px', 
                background: '#3B82F6', color: '#fff', padding: '12px 20px', 
                borderRadius: '6px', textDecoration: 'none', fontWeight: 600, width: 'fit-content'
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                Open in Browser
              </a>
              <iframe 
                src={content} 
                style={{flex: 1, border: '1px solid #374151', borderRadius: '4px', background: '#fff'}}
                sandbox="allow-scripts allow-same-origin"
                title="URL Preview"
              />
            </div>
          ) : (
            <textarea
               ref={textAreaRef}
               className="expanded-text expanded-textarea"
               defaultValue={content}
               onChange={handleTextEdit}
               onScroll={(e) => scrollTrackerRef.current = e.currentTarget.scrollTop}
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
