import { readText, readImage } from '@tauri-apps/plugin-clipboard-manager';
import { appDataDir, join } from '@tauri-apps/api/path';
import { exists, mkdir, writeFile, rename } from '@tauri-apps/plugin-fs';
import { detectContent } from './detectContent';
import { Card } from './db';

async function getAssetsDir() {
  const baseDir = await appDataDir();
  const dir = await join(baseDir, 'assets');
  if (!(await exists(dir))) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

export async function parseClipboardToCard(): Promise<Card | null> {
  try {
    const image = await readImage();
    const rgba = await image.rgba();
    const size = await (image.size ? image.size() : Promise.resolve({ width: 0, height: 0 }));
    let width = (size as any).width;
    let height = (size as any).height;
    
    if (typeof (image as any).size === 'function') {
      const s = await (image as any).size();
      width = s.width;
      height = s.height;
    } else if (typeof (image as any).size === 'object') {
      width = (image as any).size.width;
      height = (image as any).size.height;
    }

    if (width && height) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const imageData = new ImageData(new Uint8ClampedArray(rgba), width, height);
        ctx.putImageData(imageData, 0, 0);
        
        const buffer = await new Promise<ArrayBuffer | null>(resolve => {
          canvas.toBlob(async (blob) => {
            if (blob) {
              resolve(await blob.arrayBuffer());
            } else {
              resolve(null);
            }
          }, 'image/png');
        });
        
        if (buffer) {
          const assetsDir = await getAssetsDir();
          const fileName = `img_${crypto.randomUUID()}.png`;
          const tmpPath = await join(assetsDir, fileName + '.tmp');
          const finalPath = await join(assetsDir, fileName);
          
          await writeFile(tmpPath, new Uint8Array(buffer));
          await rename(tmpPath, finalPath);
          
          return {
            id: crypto.randomUUID(),
            content: `assets/${fileName}`,
            contentType: 'image',
            language: null,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            scrollPosition: 0,
            sortOrder: 0
          };
        }
      }
    }
  } catch (err) {
    // Expected if no image on clipboard
  }

  try {
    const text = await readText();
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
  } catch (err) {
    // Expected if no text
  }

  return null;
}
