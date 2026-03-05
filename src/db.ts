import Database from '@tauri-apps/plugin-sql';

let dbInstance: Database | null = null;

export interface Card {
  id: string;           // UUID v4
  content: string;      // Text content OR filename for images
  contentType: 'text' | 'code' | 'url' | 'image';
  language?: string | null;    // 'javascript', 'python', etc.
  createdAt: number;    // Unix timestamp (ms)
  updatedAt: number;
  scrollPosition: number;
  sortOrder: number;
}

export interface HistoryCard {
  id: string;
  content: string;
  contentType: string;
  language?: string | null;
  createdAt: number;
  deletedAt: number;
  expiresAt: number;
}

export async function getDb(): Promise<Database> {
  if (!dbInstance) {
    dbInstance = await Database.load('sqlite:floatenote.db');
    await initDb(dbInstance);
  }
  return dbInstance;
}

async function initDb(db: Database) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS active_cards (
      id TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      content_type TEXT CHECK(content_type IN ('text', 'code', 'url', 'image')),
      language TEXT,
      created_at INTEGER,
      updated_at INTEGER,
      scroll_position INTEGER DEFAULT 0,
      sort_order INTEGER
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      content TEXT,
      content_type TEXT,
      language TEXT,
      created_at INTEGER,
      deleted_at INTEGER,
      expires_at INTEGER
    );
  `);
}

export async function getCards(): Promise<Card[]> {
  const db = await getDb();
  const rows = await db.select<any[]>('SELECT * FROM active_cards ORDER BY sort_order ASC, created_at ASC');
  return rows.map(r => ({
    id: r.id,
    content: r.content,
    contentType: r.content_type,
    language: r.language,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    scrollPosition: r.scroll_position,
    sortOrder: r.sort_order
  }));
}

export async function saveCard(card: Card): Promise<void> {
  const db = await getDb();
  await db.execute(`
    INSERT INTO active_cards (id, content, content_type, language, created_at, updated_at, scroll_position, sort_order)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT(id) DO UPDATE SET
      content = excluded.content,
      content_type = excluded.content_type,
      language = excluded.language,
      updated_at = excluded.updated_at,
      scroll_position = excluded.scroll_position,
      sort_order = excluded.sort_order
  `, [
    card.id, card.content, card.contentType, card.language || null, 
    card.createdAt, card.updatedAt, card.scrollPosition, card.sortOrder
  ]);
}

export async function deleteCard(card: Card): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  const expiresAt = now + (30 * 24 * 60 * 60 * 1000); // 30 days
  
  // Start transaction
  await db.execute('BEGIN TRANSACTION');
  try {
    // Insert to history
    await db.execute(`
      INSERT INTO history (id, content, content_type, language, created_at, deleted_at, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [card.id, card.content, card.contentType, card.language || null, card.createdAt, now, expiresAt]);
    
    // Delete from active
    await db.execute('DELETE FROM active_cards WHERE id = $1', [card.id]);
    
    // Check history length (Max 50)
    const historyCountInfo = await db.select<Array<{c: number}>>('SELECT COUNT(*) as c FROM history');
    const count = historyCountInfo[0]?.c || 0;
    if (count > 50) {
      // Delete oldest non-expired or just oldest if over 50
      const amountToDelete = count - 50;
      await db.execute('DELETE FROM history WHERE id IN (SELECT id FROM history ORDER BY deleted_at ASC LIMIT $1)', [amountToDelete]);
    }
    await db.execute('COMMIT');
  } catch (err) {
    await db.execute('ROLLBACK');
    throw err;
  }
}

export async function getHistory(): Promise<HistoryCard[]> {
  const db = await getDb();
  const rows = await db.select<any[]>('SELECT * FROM history ORDER BY deleted_at DESC LIMIT 50');
  return rows.map(r => ({
    id: r.id,
    content: r.content,
    contentType: r.content_type,
    language: r.language,
    createdAt: r.created_at,
    deletedAt: r.deleted_at,
    expiresAt: r.expires_at
  }));
}

export async function restoreCard(historyId: string): Promise<Card | null> {
  const db = await getDb();
  const items = await db.select<any[]>('SELECT * FROM history WHERE id = $1', [historyId]);
  if (items.length === 0) return null;
  
  const h = items[0];
  const card: Card = {
    id: h.id,
    content: h.content,
    contentType: h.content_type,
    language: h.language,
    createdAt: h.created_at,
    updatedAt: Date.now(),
    scrollPosition: 0,
    sortOrder: 0 // Ideally we'd restore sort order, but appending to 0 works
  };

  await db.execute('BEGIN TRANSACTION');
  try {
    await saveCard(card);
    await db.execute('DELETE FROM history WHERE id = $1', [historyId]);
    await db.execute('COMMIT');
    return card;
  } catch (err) {
    await db.execute('ROLLBACK');
    throw err;
  }
}

export async function cleanupHistory(): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.execute('DELETE FROM history WHERE expires_at < $1', [now]);
}

// Ensure cleanup runs when db module is first loaded
getDb().then(() => cleanupHistory());
