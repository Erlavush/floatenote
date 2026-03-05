import './BottomBar.css';

interface BottomBarProps {
  onPasteNew: () => void;
}

export function BottomBar({ onPasteNew }: BottomBarProps) {
  return (
    <div className="bottom-bar">
      <button className="paste-new-btn" onClick={onPasteNew}>
        PASTE NEW +
      </button>
    </div>
  );
}
