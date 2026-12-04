import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_SITE_CONTENT } from './siteContent';
import { getDataDir, getDbPath, getUploadsDir, ensurePersistentBootstrap } from './storage';

const LEGACY_CONTENT_PATH = path.join(process.cwd(), 'data', 'site-content.json');

let dbInstance = null;
let schemaInitialized = false;

export function normalizeAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}

function getColumnSet(db, tableName) {
  const rows = db.prepare(`PRAGMA table_info("${tableName}")`).all();
  return new Set(rows.map((r) => r.name));
}

function addColumnIfMissing(db, tableName, columnName, definition) {
  const cols = getColumnSet(db, tableName);
  if (!cols.has(columnName)) {
    db.exec(`ALTER TABLE "${tableName}" ADD COLUMN ${columnName} ${definition}`);
  }
}

function deepMergeDefaults(defaults, saved) {
  if (!saved || typeof saved !== 'object') {
    return JSON.parse(JSON.stringify(defaults));
  }
  const merged = JSON.parse(JSON.stringify(defaults));
  for (const pageKey of Object.keys(saved)) {
    if (!merged[pageKey] || typeof merged[pageKey] !== 'object') {
      merged[pageKey] = saved[pageKey];
      continue;
    }
    for (const sectionKey of Object.keys(saved[pageKey] || {})) {
      if (
        merged[pageKey][sectionKey] &&
        typeof merged[pageKey][sectionKey] === 'object' &&
        !Array.isArray(merged[pageKey][sectionKey]) &&
        saved[pageKey][sectionKey] &&
        typeof saved[pageKey][sectionKey] === 'object' &&
        !Array.isArray(saved[pageKey][sectionKey])
      ) {
        merged[pageKey][sectionKey] = {
          ...merged[pageKey][sectionKey],
          ...saved[pageKey][sectionKey],
        };
      } else {
        merged[pageKey][sectionKey] = saved[pageKey][sectionKey];
      }
    }
  }
  return merged;
}

function ensureSchema(db) {
  if (schemaInitialized) return;

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS cms_content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_key TEXT NOT NULL,
      section_key TEXT NOT NULL,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT DEFAULT 'system',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      published_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(page_key, section_key)
    );

    CREATE TABLE IF NOT EXISTS media_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      url TEXT UNIQUE NOT NULL,
      mime_type TEXT DEFAULT 'image/png',
      size_bytes INTEGER DEFAULT 0,
      width INTEGER DEFAULT 0,
      height INTEGER DEFAULT 0,
      alt_text TEXT DEFAULT '',
      page_tag TEXT DEFAULT 'general',
      product_tag TEXT DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      source TEXT DEFAULT 'website',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe additive column migrations for existing tables
  addColumnIfMissing(db, 'products', 'image', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'products', 'is_active', 'INTEGER NOT NULL DEFAULT 1');
  addColumnIfMissing(db, 'products', 'display_order', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'products', 'seo_title', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'products', 'seo_description', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'products', 'updated_at', "TEXT DEFAULT ''");

  addColumnIfMissing(db, 'blog_posts', 'tags', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'blog_posts', 'seo_title', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'blog_posts', 'meta_description', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'blog_posts', 'image_alt', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'blog_posts', 'social_image', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'blog_posts', 'is_featured', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'blog_posts', 'updated_at', "TEXT DEFAULT ''");

  addColumnIfMissing(db, 'reviews', 'status', "TEXT NOT NULL DEFAULT 'approved'");
  addColumnIfMissing(db, 'reviews', 'order_id', 'INTEGER');
  addColumnIfMissing(db, 'reviews', 'display_order', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'reviews', 'is_featured', 'INTEGER NOT NULL DEFAULT 1');

  addColumnIfMissing(db, 'contact_enquiries', 'admin_notes', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'contact_enquiries', 'replied_at', "TEXT DEFAULT ''");
  addColumnIfMissing(db, 'contact_enquiries', 'updated_at', "TEXT DEFAULT ''");

  // Helpful indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_blog_slug ON blog_posts(slug);
    CREATE INDEX IF NOT EXISTS idx_cms_page_section ON cms_content(page_key, section_key);
    CREATE INDEX IF NOT EXISTS idx_media_url ON media_library(url);
    CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON reviews(product_id, status);
    CREATE INDEX IF NOT EXISTS idx_enquiries_status ON contact_enquiries(status);
  `);

  // Normalize existing product image paths in DB if missing leading slash & fix incorrect Neem Soap aloe image
  const existingProducts = db.prepare('SELECT id, slug, image, image_closed, image_open, image_photo FROM products').all();
  const updateProdImg = db.prepare(
    'UPDATE products SET image = ?, image_closed = ?, image_open = ?, image_photo = ? WHERE id = ?'
  );
  for (const p of existingProducts) {
    let imgPhoto = normalizeAssetUrl(p.image_photo);
    let imgClosed = normalizeAssetUrl(p.image_closed);
    let imgOpen = normalizeAssetUrl(p.image_open);
    let imgMain = normalizeAssetUrl(p.image) || imgPhoto || imgClosed;

    if ((p.slug === 'neem-soap' || p.id === 'neem-soap') && imgPhoto.includes('bestseller_aloe_soap_photo_hd.png')) {
      imgPhoto = '/assets/hero_neem_soap.png';
      if (!imgMain || imgMain.includes('bestseller_aloe_soap_photo_hd.png')) {
        imgMain = '/assets/hero_neem_soap.png';
      }
    }

    if (
      imgMain !== (p.image || '') ||
      imgClosed !== (p.image_closed || '') ||
      imgOpen !== (p.image_open || '') ||
      imgPhoto !== (p.image_photo || '')
    ) {
      updateProdImg.run(imgMain, imgClosed, imgOpen, imgPhoto, p.id);
    }
  }

  // Normalize existing blog_posts image_url
  const existingBlogs = db.prepare('SELECT id, image_url FROM blog_posts').all();
  const updateBlogImg = db.prepare('UPDATE blog_posts SET image_url = ? WHERE id = ?');
  for (const b of existingBlogs) {
    const norm = normalizeAssetUrl(b.image_url);
    if (norm && norm !== b.image_url) {
      updateBlogImg.run(norm, b.id);
    }
  }

  // Safely migrate additional original blog posts if not already present (never overwrites existing rows)
  const insertBlogIfMissing = db.prepare(`
    INSERT OR IGNORE INTO blog_posts (
      slug, title, category, author, excerpt, content, image_url, read_time, published_at, is_published, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const originalBlogPosts = [
    [
      'aloe-vera-for-healthy-glowing-skin',
      'Aloe Vera for Healthy, Glowing Skin',
      'Ingredients',
      'Dr. Ananya Rao • Ayurvedic Specialist',
      'Discover how aloe vera soothes, hydrates and naturally nourishes your skin.',
      'Aloe Vera, revered as Kumari in Ayurveda, delivers weightless hydration and calms inflammation without clogging pores.',
      '/assets/blog_featured_aloe_clean.png',
      '6 min read',
      '2025-06-15',
      1,
    ],
    [
      'why-natural-soaps-are-better-for-your-skin',
      'Why Natural Soaps Are Better for Your Skin',
      'Skincare Tips',
      'Dr. Ananya Rao • Ayurvedic Specialist',
      'The benefits of choosing chemical-free, cold-processed plant soaps for everyday care.',
      'Cold-processed bars cured for 28 days preserve natural plant glycerin that keeps your moisture barrier supple.',
      '/assets/blog_card_soap_hd.png',
      '5 min read',
      '2025-06-06',
      0,
    ],
    [
      'a-natural-skincare-routine-with-earthglanze-essentials',
      'A Natural Skincare Routine with EarthGlaze Essentials',
      'Natural Living',
      'Pooja Sharma • Formulation Chemist',
      'Easy and effective daily steps for naturally healthy and glowing skin.',
      'Cleanse gently with Manjistha Soap, nourish with Goat Milk Soap, and protect lips with Beetroot Lip Balm.',
      '/assets/blog_card_leaves_hd.png',
      '4 min read',
      '2025-05-24',
      0,
    ],
  ];
  for (const row of originalBlogPosts) {
    insertBlogIfMissing.run(...row);
  }

  // Seed cms_content once from legacy site-content.json + DEFAULT_SITE_CONTENT
  const cmsCount = db.prepare('SELECT COUNT(*) as c FROM cms_content').get().c;
  if (cmsCount === 0) {
    let legacy = {};
    try {
      if (fs.existsSync(LEGACY_CONTENT_PATH)) {
        legacy = JSON.parse(fs.readFileSync(LEGACY_CONTENT_PATH, 'utf8'));
      }
    } catch {
      legacy = {};
    }
    const merged = deepMergeDefaults(DEFAULT_SITE_CONTENT, legacy);
    const insertCms = db.prepare(`
      INSERT OR IGNORE INTO cms_content (page_key, section_key, draft_json, published_json, version, updated_by)
      VALUES (?, ?, ?, ?, 1, 'migration')
    `);
    for (const pageKey of Object.keys(DEFAULT_SITE_CONTENT)) {
      const pageObj = merged[pageKey] || {};
      for (const sectionKey of Object.keys(DEFAULT_SITE_CONTENT[pageKey])) {
        const secJson = JSON.stringify(pageObj[sectionKey] || DEFAULT_SITE_CONTENT[pageKey][sectionKey]);
        insertCms.run(pageKey, sectionKey, secJson, secJson);
      }
    }
  }

  // Seed media_library once from public/assets and public/uploads
  const mediaCount = db.prepare('SELECT COUNT(*) as c FROM media_library').get().c;
  if (mediaCount === 0) {
    const insertMedia = db.prepare(`
      INSERT OR IGNORE INTO media_library (filename, url, mime_type, size_bytes, alt_text, page_tag)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const scanDirs = [
      { dir: path.join(process.cwd(), 'public', 'assets'), prefix: '/assets/', tag: 'assets' },
      { dir: getUploadsDir(), prefix: '/api/uploads/', tag: 'uploads' },
    ];
    for (const { dir, prefix, tag } of scanDirs) {
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir)) {
        const ext = path.extname(file).toLowerCase();
        if (!['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext)) continue;
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        const mime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
              ? 'image/webp'
              : ext === '.svg'
                ? 'image/svg+xml'
                : 'image/jpeg';
        const alt = file.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        insertMedia.run(file, `${prefix}${file}`, mime, stat.size, alt, tag);
      }
    }
  }

  schemaInitialized = true;
}

export function getDb() {
  if (!dbInstance) {
    ensurePersistentBootstrap();
    const dataDir = getDataDir();
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    dbInstance = new DatabaseSync(getDbPath());
    ensureSchema(dbInstance);
  }
  return dbInstance;
}

// =============================================================================
// CMS CONTENT HELPERS (DB-backed with Draft / Published & Version)
// =============================================================================

export function getCmsContent(mode = 'published') {
  const db = getDb();
  const rows = db.prepare('SELECT page_key, section_key, draft_json, published_json, version, updated_at, published_at FROM cms_content').all();
  const saved = {};
  let maxVersion = 1;
  let lastUpdated = null;

  for (const row of rows) {
    if (!saved[row.page_key]) saved[row.page_key] = {};
    const raw = mode === 'draft' ? row.draft_json : row.published_json;
    try {
      saved[row.page_key][row.section_key] = JSON.parse(raw);
    } catch {
      saved[row.page_key][row.section_key] = {};
    }
    if (row.version > maxVersion) maxVersion = row.version;
    if (!lastUpdated || row.updated_at > lastUpdated) lastUpdated = row.updated_at;
  }

  return {
    content: deepMergeDefaults(DEFAULT_SITE_CONTENT, saved),
    meta: { version: maxVersion, updated_at: lastUpdated, mode },
  };
}

export function saveCmsSection(pageKey, sectionKey, sectionData, { publish = true, updatedBy = 'admin' } = {}) {
  const db = getDb();
  const existing = db
    .prepare('SELECT draft_json, published_json, version FROM cms_content WHERE page_key = ? AND section_key = ?')
    .get(pageKey, sectionKey);

  let prevDraft = {};
  let prevPub = {};
  if (existing) {
    try { prevDraft = JSON.parse(existing.draft_json); } catch {}
    try { prevPub = JSON.parse(existing.published_json); } catch {}
  }

  const nextDraft = { ...prevDraft, ...sectionData };
  const nextPublished = publish ? nextDraft : prevPub;
  const nextVersion = (existing?.version || 0) + 1;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO cms_content (page_key, section_key, draft_json, published_json, version, updated_by, updated_at, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(page_key, section_key) DO UPDATE SET
      draft_json = excluded.draft_json,
      published_json = CASE WHEN ? = 1 THEN excluded.published_json ELSE cms_content.published_json END,
      version = excluded.version,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at,
      published_at = CASE WHEN ? = 1 THEN excluded.published_at ELSE cms_content.published_at END
  `).run(
    pageKey,
    sectionKey,
    JSON.stringify(nextDraft),
    JSON.stringify(nextPublished),
    nextVersion,
    updatedBy,
    now,
    now,
    publish ? 1 : 0,
    publish ? 1 : 0
  );

  return getCmsContent(publish ? 'published' : 'draft');
}

export function saveAllCmsContent(content, { publish = true, updatedBy = 'admin' } = {}) {
  const db = getDb();
  const merged = deepMergeDefaults(DEFAULT_SITE_CONTENT, content);
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO cms_content (page_key, section_key, draft_json, published_json, version, updated_by, updated_at, published_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
    ON CONFLICT(page_key, section_key) DO UPDATE SET
      draft_json = excluded.draft_json,
      published_json = CASE WHEN ? = 1 THEN excluded.published_json ELSE cms_content.published_json END,
      version = cms_content.version + 1,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at,
      published_at = CASE WHEN ? = 1 THEN excluded.published_at ELSE cms_content.published_at END
  `);

  db.exec('BEGIN');
  try {
    for (const pageKey of Object.keys(merged)) {
      const sections = merged[pageKey];
      if (!sections || typeof sections !== 'object') continue;
      for (const sectionKey of Object.keys(sections)) {
        const json = JSON.stringify(sections[sectionKey]);
        stmt.run(
          pageKey,
          sectionKey,
          json,
          json,
          updatedBy,
          now,
          now,
          publish ? 1 : 0,
          publish ? 1 : 0
        );
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getCmsContent(publish ? 'published' : 'draft');
}

// =============================================================================
// PRODUCTS HELPERS
// =============================================================================

export function formatProductRow(row) {
  if (!row) return null;
  const imgClosed = normalizeAssetUrl(row.image_closed);
  const imgOpen = normalizeAssetUrl(row.image_open);
  const imgPhoto = normalizeAssetUrl(row.image_photo);
  const mainImage = normalizeAssetUrl(row.image) || imgPhoto || imgClosed || '/assets/shop_card_manjistha_hd.png';
  return {
    ...row,
    image: mainImage,
    image_closed: imgClosed || mainImage,
    image_open: imgOpen || imgClosed || mainImage,
    image_photo: imgPhoto || mainImage,
    is_featured: Boolean(row.is_featured),
    is_new: Boolean(row.is_new),
    is_active: row.is_active === undefined ? true : Boolean(row.is_active),
  };
}

export function getAllProducts({ includeInactive = false } = {}) {
  const db = getDb();
  const sql = includeInactive
    ? 'SELECT * FROM products ORDER BY display_order ASC, created_at ASC'
    : 'SELECT * FROM products WHERE COALESCE(is_active, 1) = 1 ORDER BY display_order ASC, created_at ASC';
  const rows = db.prepare(sql).all();
  const imgStmt = db.prepare('SELECT id, image_url, display_order FROM product_images WHERE product_id = ? ORDER BY display_order ASC, id ASC');
  return rows.map((r) => {
    const formatted = formatProductRow(r);
    formatted.gallery = imgStmt.all(r.id).map((g) => ({ ...g, image_url: normalizeAssetUrl(g.image_url) }));
    return formatted;
  });
}

export function getProductByIdOrSlug(idOrSlug) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM products WHERE id = ? OR slug = ? LIMIT 1').get(String(idOrSlug), String(idOrSlug));
  if (!row) return null;
  const formatted = formatProductRow(row);
  formatted.gallery = db
    .prepare('SELECT id, image_url, display_order FROM product_images WHERE product_id = ? ORDER BY display_order ASC, id ASC')
    .all(row.id)
    .map((g) => ({ ...g, image_url: normalizeAssetUrl(g.image_url) }));
  return formatted;
}

// =============================================================================
// ADMIN ANALYTICS (Real SQL Aggregations)
// =============================================================================

export function getAdminStats() {
  const db = getDb();
  const orderTotals = db
    .prepare(
      `SELECT
        COUNT(*) as total_orders,
        COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) as total_sales
      FROM orders`
    )
    .get();

  const statusRows = db
    .prepare('SELECT order_status, COUNT(*) as count FROM orders GROUP BY order_status')
    .all();

  const orders_by_status = {
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const r of statusRows) {
    const k = String(r.order_status || 'pending').toLowerCase();
    orders_by_status[k] = (orders_by_status[k] || 0) + r.count;
  }

  const totalCustomers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role != 'admin'").get().c;
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  const lowStockCount = db.prepare('SELECT COUNT(*) as c FROM products WHERE stock_qty <= 10').get().c;
  const unreadEnquiries = db.prepare("SELECT COUNT(*) as c FROM contact_enquiries WHERE status IN ('new', 'unread')").get().c;
  const pendingReviews = db.prepare("SELECT COUNT(*) as c FROM reviews WHERE status = 'pending'").get().c;
  const publishedBlogs = db.prepare('SELECT COUNT(*) as c FROM blog_posts WHERE is_published = 1').get().c;

  const recentOrders = db
    .prepare('SELECT id, order_number, customer_name, customer_email, total_amount, order_status, payment_status, created_at FROM orders ORDER BY id DESC LIMIT 5')
    .all();

  return {
    total_sales: Number(orderTotals.total_sales || 0).toFixed(2),
    total_orders: orderTotals.total_orders || 0,
    total_customers: totalCustomers || 0,
    total_products: totalProducts || 0,
    low_stock_count: lowStockCount || 0,
    unread_enquiries: unreadEnquiries || 0,
    pending_reviews: pendingReviews || 0,
    published_blogs: publishedBlogs || 0,
    orders_by_status,
    recent_orders: recentOrders,
  };
}
