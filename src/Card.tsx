
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import './Card.css';
import { convertFileSrc } from '@tauri-apps/api/core';

interface CardProps {
  content: string;
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;
  onAddBelow: () => void;
  onDelete: () => void;
  onCopy: () => void;
  onOverwrite: () => void;
  onDoubleClick: () => void;
}

export function Card({
  content,
  contentType,
  language,
  onAddBelow,
  onDelete,
  onCopy,
  onOverwrite,
  onDoubleClick
}: CardProps) {
  
  const renderContent = () => {
    switch (contentType) {
      case 'image':
        const imgUrl = convertFileSrc(content); // converts safe path to asset://
        return (
          <div className="card-image-content">
            <span className="image-badge">[Image]</span>
            <img src={imgUrl} alt="Card asset" />
          </div>
        );
      case 'url':
        return (
          <a href={content} target="_blank" rel="noreferrer" className="card-url-content">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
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
        return <div className="card-text-content">{content}</div>;
    }
  };

  return (
    <div className="card-container" onDoubleClick={onDoubleClick}>
      
      {/* Left Toolbar */}
      <div className="card-left-toolbar">
        <button className="add-btn" onClick={onAddBelow} title="Add below">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
        <button className="delete-btn" onClick={onDelete} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      {/* Content Area */}
      <div className="card-content-area">
        {renderContent()}
        <div className="fade-mask"></div>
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
  );
}
