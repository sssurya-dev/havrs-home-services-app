import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDbPath = path.resolve(__dirname, '../data/havrs.sqlite');
const configuredPath = process.env.DATABASE_FILE || defaultDbPath;
const dbPath = path.isAbsolute(configuredPath)
  ? configuredPath
  : path.resolve(process.cwd(), configuredPath);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'provider')),
      area TEXT NOT NULL DEFAULT 'Peelamedu',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS providers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      business_name TEXT NOT NULL,
      service TEXT NOT NULL CHECK(service IN ('plumber', 'electrician', 'carpenter', 'cleaner', 'painter')),
      area TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 300,
      rating REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      availability_json TEXT NOT NULL DEFAULT '["09:00","11:00","14:00","16:00"]'
    );

    CREATE TABLE IF NOT EXISTS problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id),
      description TEXT NOT NULL,
      photo_path TEXT,
      ai_service TEXT CHECK(ai_service IN ('plumber', 'electrician', 'carpenter', 'cleaner', 'painter')),
      urgency TEXT NOT NULL DEFAULT 'low' CHECK(urgency IN ('low', 'medium', 'high')),
      reason TEXT NOT NULL DEFAULT '',
      safety_tip TEXT NOT NULL DEFAULT '',
      follow_up_question TEXT,
      confidence REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES users(id),
      provider_id INTEGER NOT NULL REFERENCES providers(id),
      problem_id INTEGER NOT NULL REFERENCES problems(id),
      slot_start TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected', 'completed', 'cancelled')),
      rating INTEGER CHECK(rating BETWEEN 1 AND 5),
      review TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_provider_slot
      ON bookings(provider_id, slot_start)
      WHERE status IN ('pending', 'accepted', 'completed');
    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_provider ON bookings(provider_id);
  `);

  seedDemoData();
}

function seedDemoData() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) return;

  const passwordHash = bcrypt.hashSync('Demo@123', 10);
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, area)
    VALUES (@name, @email, @password_hash, @role, @area)
  `);
  const insertProvider = db.prepare(`
    INSERT INTO providers (user_id, business_name, service, area, price, rating, review_count, description, availability_json)
    VALUES (@user_id, @business_name, @service, @area, @price, @rating, @review_count, @description, @availability_json)
  `);

  const seed = db.transaction(() => {
    insertUser.run({
      name: 'Demo Customer', email: 'customer@havrs.demo', password_hash: passwordHash,
      role: 'customer', area: 'Peelamedu'
    });

    const providers = [
      { name: 'Arun Kumar', email: 'plumber@havrs.demo', business_name: 'AquaFix Plumbing', service: 'plumber', area: 'Peelamedu', price: 350, rating: 4.8, review_count: 42, description: 'Pipe repairs, taps, drainage and bathroom fittings.' },
      { name: 'Prakash S', email: 'plumber2@havrs.demo', business_name: 'FlowCare Services', service: 'plumber', area: 'RS Puram', price: 300, rating: 4.6, review_count: 28, description: 'Reliable plumbing maintenance and leak repairs.' },
      { name: 'Karthik M', email: 'electrician@havrs.demo', business_name: 'BrightSpark Electricals', service: 'electrician', area: 'Peelamedu', price: 400, rating: 4.9, review_count: 56, description: 'Lighting, wiring, fans, switches and electrical maintenance.' },
      { name: 'Ramesh B', email: 'electrician2@havrs.demo', business_name: 'SafeCircuit Home Care', service: 'electrician', area: 'Gandhipuram', price: 375, rating: 4.7, review_count: 31, description: 'Home electrical repairs and fixture installations.' },
      { name: 'Suresh P', email: 'carpenter@havrs.demo', business_name: 'WoodCraft Carpentry', service: 'carpenter', area: 'Peelamedu', price: 500, rating: 4.7, review_count: 24, description: 'Furniture repairs, doors, cabinets and custom woodwork.' },
      { name: 'Mohan R', email: 'carpenter2@havrs.demo', business_name: 'CraftLine Works', service: 'carpenter', area: 'Saibaba Colony', price: 450, rating: 4.5, review_count: 18, description: 'Furniture assembly, hinges, shelves and wood repairs.' },
      { name: 'Divya S', email: 'cleaner@havrs.demo', business_name: 'Sparkle Home Cleaning', service: 'cleaner', area: 'Peelamedu', price: 600, rating: 4.9, review_count: 64, description: 'Deep cleaning, kitchen, bathroom and move-in cleaning.' },
      { name: 'Meena K', email: 'cleaner2@havrs.demo', business_name: 'NeatNest Services', service: 'cleaner', area: 'RS Puram', price: 550, rating: 4.6, review_count: 37, description: 'Regular home cleaning, dusting and surface care.' },
      { name: 'Vijay A', email: 'painter@havrs.demo', business_name: 'FreshCoat Painters', service: 'painter', area: 'Peelamedu', price: 700, rating: 4.8, review_count: 39, description: 'Interior, exterior, touch-up and repainting work.' },
      { name: 'Naveen T', email: 'painter2@havrs.demo', business_name: 'ColourHouse Studio', service: 'painter', area: 'Gandhipuram', price: 650, rating: 4.6, review_count: 22, description: 'Wall preparation, colour refresh and ceiling painting.' }
    ];

    for (const item of providers) {
      const userResult = insertUser.run({
        name: item.name,
        email: item.email,
        password_hash: passwordHash,
        role: 'provider',
        area: item.area
      });
      insertProvider.run({
        user_id: userResult.lastInsertRowid,
        business_name: item.business_name,
        service: item.service,
        area: item.area,
        price: item.price,
        rating: item.rating,
        review_count: item.review_count,
        description: item.description,
        availability_json: JSON.stringify(['09:00', '11:00', '14:00', '16:00'])
      });
    }
  });

  seed();
}
