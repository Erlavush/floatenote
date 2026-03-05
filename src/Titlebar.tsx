import { useEffect, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { register } from '@tauri-apps/plugin-global-shortcut';
import './Titlebar.css';

const appWindow = getCurrentWindow();

interface TitlebarProps {
  onToggleHistory: () => void;
  onQuit: () => void;
}

export function Titlebar({ onToggleHistory, onQuit }: TitlebarProps) {
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    // Register global shortcut
    const setupShortcut = async () => {
      try {
        await register('CommandOrControl+Shift+Space', async (event) => {
          if (event.state === 'Pressed') {
            const isVisible = await appWindow.isVisible();
            if (isVisible) {
              await appWindow.hide();
            } else {
              await appWindow.show();
              await appWindow.setFocus();
            }
          }
        });
      } catch (err) {
        console.error('Failed to register global shortcut:', err);
      }
    };
    setupShortcut();
  }, []);

  const togglePin = async () => {
    try {
      const pinState = !isPinned;
      await appWindow.setAlwaysOnTop(pinState);
      setIsPinned(pinState);
      
      // We will handle the 2px blue glow via a class on body or main container
      if (pinState) {
        document.body.classList.add('window-pinned');
      } else {
        document.body.classList.remove('window-pinned');
      }
    } catch (err) {
      console.error('Failed to set always on top:', err);
    }
  };

  const hideWindow = async () => {
    await appWindow.hide();
  };

  const quitApp = () => {
    onQuit();
  };

  const minimizeWindow = async () => {
    await appWindow.minimize();
  };

  const maximizeWindow = async () => {
    await appWindow.toggleMaximize();
  };

  return (
    <div data-tauri-drag-region className="titlebar">
      <div className="titlebar-left">
        <div className="traffic-light close" onClick={hideWindow}></div>
        <div className="traffic-light minimize" onClick={minimizeWindow}></div>
        <div className="traffic-light maximize" onClick={maximizeWindow}></div>
      </div>
      
      <div className="titlebar-center">
        <button className={`pin-btn ${isPinned ? 'active' : ''}`} onClick={togglePin}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill={isPinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="17" x2="12" y2="22"></line>
            <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path>
          </svg>
        </button>
      </div>

      <div className="titlebar-right">
        <button className="history-btn" onClick={onToggleHistory}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 14 4 9 9 4"></polyline>
            <path d="M20 20v-7a4 4 0 0 0-4-4H4"></path>
          </svg>
        </button>
        <button className="close-btn" onClick={quitApp} title="Quit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
  );
}
