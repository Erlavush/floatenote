import { openDB, IDBPDatabase } from 'idb';

// ---- Types ----

export interface Card {
  id: string;
  content: string;            // Text content OR base64 data URL for images
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;
  color?: string | null;      // e.g. '#EF4444', null = default
  createdAt: number;
  updatedAt: number;
  scrollPosition: number;
  sortOrder: number;
}

export interface HistoryCard {
  id: string;
  content: string;
  contentType: string;
  language?: string | null;
  color?: string | null;
  createdAt: number;
  deletedAt: number;
  expiresAt: number;
}

// ---- DB Setup ----

interface FloatenoteDB {
  active_cards: {
    key: string;
    value: Card;
    indexes: { by_sort_order: number };
  };
  history: {
    key: string;
    value: HistoryCard;
    indexes: { by_deleted_at: number };
  };
}

let dbPromise: Promise<IDBPDatabase<FloatenoteDB>> | null = null;

function getDb(): Promise<IDBPDatabase<FloatenoteDB>> {
  if (!dbPromise) {
    dbPromise = openDB<FloatenoteDB>('floatenote', 2, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const cards = db.createObjectStore('active_cards', { keyPath: 'id' });
          cards.createIndex('by_sort_order', 'sortOrder');
          const history = db.createObjectStore('history', { keyPath: 'id' });
          history.createIndex('by_deleted_at', 'deletedAt');
        }
        // v2: added optional 'color' field — no structural change needed, IDB handles it gracefully
      }
    });
  }
  return dbPromise;
}

// ---- CRUD ----

export async function getCards(): Promise<Card[]> {
  const db = await getDb();
  const cards = await db.getAllFromIndex('active_cards', 'by_sort_order');
  return cards;
}

export async function saveCard(card: Card): Promise<void> {
  const db = await getDb();
  await db.put('active_cards', card);
}

export async function deleteCard(card: Card): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  const expiresAt = now + (30 * 24 * 60 * 60 * 1000); // 30 days

  const tx = db.transaction(['active_cards', 'history'], 'readwrite');

  const historyRecord: HistoryCard = {
    id: card.id,
    content: card.content,
    contentType: card.contentType,
    language: card.language ?? null,
    color: card.color ?? null,
    createdAt: card.createdAt,
    deletedAt: now,
    expiresAt
  };

  await tx.objectStore('history').put(historyRecord);
  await tx.objectStore('active_cards').delete(card.id);
  await tx.done;

  // Trim history to 50 most recent
  const db2 = await getDb();
  const allHistory = await db2.getAllFromIndex('history', 'by_deleted_at');
  if (allHistory.length > 50) {
    const toDelete = allHistory.slice(0, allHistory.length - 50);
    const trimTx = db2.transaction('history', 'readwrite');
    for (const h of toDelete) {
      trimTx.store.delete(h.id);
    }
    await trimTx.done;
  }
}

export async function getHistory(): Promise<HistoryCard[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('history', 'by_deleted_at');
  return all.reverse().slice(0, 50);
}

export async function restoreCard(historyId: string): Promise<Card | null> {
  const db = await getDb();
  const h = await db.get('history', historyId);
  if (!h) return null;

  const card: Card = {
    id: h.id,
    content: h.content,
    contentType: h.contentType as Card['contentType'],
    language: h.language,
    color: h.color ?? null,
    createdAt: h.createdAt,
    updatedAt: Date.now(),
    scrollPosition: 0,
    sortOrder: 0
  };

  const tx = db.transaction(['active_cards', 'history'], 'readwrite');
  await tx.objectStore('active_cards').put(card);
  await tx.objectStore('history').delete(historyId);
  await tx.done;

  return card;
}

export async function clearHistory(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('history', 'readwrite');
  await tx.store.clear();
  await tx.done;
}

export async function cleanupHistory(): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  const all = await db.getAll('history');
  const tx = db.transaction('history', 'readwrite');
  for (const h of all) {
    if (h.expiresAt < now) {
      tx.store.delete(h.id);
    }
  }
  await tx.done;
}

// Run cleanup on load
getDb().then(() => cleanupHistory());
