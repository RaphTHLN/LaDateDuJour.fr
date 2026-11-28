import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const dataDir = path.resolve('data')

/** Base du site : cache, comptes, sessions (et anniversaires / événements si BOT_DB_PATH est vide). */
const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(dataDir, 'ladatedujour.db'))
fs.mkdirSync(path.dirname(dbPath), { recursive: true })

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

/**
 * Base du bot Discord (data/database.db du bot), partagée si BOT_DB_PATH est rempli :
 * les anniversaires (/anniversaire) et événements (/events) sont alors les mêmes sur Discord et sur le site.
 * Les deux processus doivent tourner sur la même machine (SQLite ne se partage pas par le réseau).
 */
const botDbPath = process.env.BOT_DB_PATH ? path.resolve(process.env.BOT_DB_PATH) : null
export const sharedWithBot = !!botDbPath

/** Noms des tables et colonnes selon le mode (site seul, ou base du bot attachée sous « bot »). */
export const T = sharedWithBot
  ? { birthdays: 'bot.anniversaires', events: 'bot.server_events', day: 'jour', month: 'mois', year: 'annee', text: 'description' }
  : { birthdays: 'birthdays', events: 'community_events', day: 'day', month: 'month', year: 'year', text: 'text' }

db.exec(`
  CREATE TABLE IF NOT EXISTS cache (
    key TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    discord_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    discord_id TEXT NOT NULL REFERENCES users(discord_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  -- Même table que le bot (anniversaires), avec les choix d'affichage en plus.
  -- user_id peut exister avant la première connexion (import depuis le bot).
  CREATE TABLE IF NOT EXISTS birthdays (
    user_id TEXT PRIMARY KEY,
    day INTEGER NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER,
    show_age INTEGER NOT NULL DEFAULT 1,
    is_public INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS community_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day INTEGER NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER,
    text TEXT NOT NULL
  );
`)

if (botDbPath) {
  if (!fs.existsSync(botDbPath)) throw new Error(`BOT_DB_PATH introuvable : ${botDbPath}`)
  db.prepare('ATTACH DATABASE ? AS bot').run(botDbPath)
  db.pragma('bot.journal_mode = WAL')
  // Tables du bot (database_manager.js), créées si le site démarre avant lui
  db.exec(`
    CREATE TABLE IF NOT EXISTS bot.anniversaires (
      user_id TEXT PRIMARY KEY, jour INTEGER NOT NULL, mois INTEGER NOT NULL, annee INTEGER
    );
    CREATE TABLE IF NOT EXISTS bot.server_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, jour INTEGER NOT NULL, mois INTEGER NOT NULL,
      annee INTEGER NOT NULL, description TEXT NOT NULL
    );
  `)
  // Choix d'affichage du site. Le bot ignore ces colonnes.
  // is_public vaut 0 par défaut : un anniversaire saisi sur Discord n'apparaît sur le site
  // qu'après que la personne s'est connectée et l'a accepté.
  const cols = (db.prepare('PRAGMA bot.table_info(anniversaires)').all() as { name: string }[]).map((c) => c.name)
  if (!cols.includes('show_age')) db.exec('ALTER TABLE bot.anniversaires ADD COLUMN show_age INTEGER NOT NULL DEFAULT 1')
  if (!cols.includes('is_public')) db.exec('ALTER TABLE bot.anniversaires ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0')
  console.log(`Base du bot partagée : ${botDbPath}`)
}

// Premier lancement en mode site seul : on reprend les événements de la communauté du bot.
// (En mode partagé, les événements sont ceux de la base du bot.)
const eventCount = sharedWithBot ? { n: 1 } : (db.prepare('SELECT count(*) AS n FROM community_events').get() as { n: number })
if (eventCount.n === 0) {
  const seedPath = path.join(dataDir, 'evenements-communaute.json')
  if (fs.existsSync(seedPath)) {
    const seed = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as {
      jour: number; mois: number; annee?: number; texte: string
    }[]
    const insert = db.prepare('INSERT INTO community_events (day, month, year, text) VALUES (?, ?, ?, ?)')
    db.transaction(() => {
      for (const e of seed) insert.run(e.jour, e.mois, e.annee ?? null, e.texte)
    })()
  }
}
