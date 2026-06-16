CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  guest_name TEXT,
  room_id TEXT,
  stay_duration INTEGER,
  check_in_date TEXT,
  data TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_name TEXT,
  price REAL NOT NULL DEFAULT 0,
  category TEXT,
  paypal_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_session ON purchases(session_id);

CREATE TABLE IF NOT EXISTS generated_images (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  scene TEXT NOT NULL,
  format TEXT NOT NULL,
  storage_key TEXT,
  data_base64 TEXT,
  mime_type TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_generated_images_session ON generated_images(session_id);
