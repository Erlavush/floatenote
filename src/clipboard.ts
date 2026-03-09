import { detectContent } from './detectContent';
import { Card } from './db';

export async function parseClipboardToCard(): Promise<Card | null> {
  // Try reading an image from clipboard first
  try {
    const clipItems = await navigator.clipboard.read();
    for (const item of clipItems) {
      const imageType = item.types.find(t => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        const dataUrl = await blobToDataUrl(blob);
        return {
          id: crypto.randomUUID(),
          content: dataUrl,
          contentType: 'image',
          language: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          scrollPosition: 0,
          sortOrder: 0
        };
      }
    }
  } catch {
    // clipboard.read() may be blocked (permissions) or not available — fall through
  }

  // Fall back to text
  try {
    const text = await navigator.clipboard.readText();
    if (text && text.trim().length > 0) {
      const detection = detectContent(text);
      return {
        id: crypto.randomUUID(),
        content: text,
        contentType: detection.contentType,
        language: detection.language || null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        scrollPosition: 0,
        sortOrder: 0
      };
    }
  } catch {
    // Nothing on clipboard
  }

  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
