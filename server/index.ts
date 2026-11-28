import fs from 'node:fs'
import path from 'node:path'
import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { db, sharedWithBot, T } from './db.ts'
import { auth, currentUserId, getMe, isAdmin } from './auth.ts'
import { buildDay, discordMessage } from './day.ts'
import { isValidIso, todayIso } from './lib.ts'
import { searchWikipedia } from './sections/wikipedia.ts'
import {
  addCommunityEvent, deleteCommunityEvent, getBirthdaysOfMonth, getCommunityEvents,
} from './sections/community.ts'

const app = new Hono()
const api = new Hono()

api.route('/auth', auth)

// ---------- La date du jour ----------

api.get('/today', (c) => c.json({ date: todayIso() }))

api.get('/day/:date', async (c) => {
  const date = c.req.param('date')
  if (!isValidIso(date)) return c.json({ error: 'Date invalide, format attendu AAAA-MM-JJ' }, 400)
  c.header('Cache-Control', 'public, max-age=300')
  return c.json(await buildDay(date))
})

api.get('/day/:date/discord', async (c) => {
  const date = c.req.param('date')
  if (!isValidIso(date)) return c.text('Date invalide', 400)
  return c.text(discordMessage(await buildDay(date)))
})

api.get('/recherche', async (c) => {
  const q = (c.req.query('q') ?? '').trim()
  if (!q) return c.json(null)
  try {
    return c.json(await searchWikipedia(q))
  } catch (err) {
    console.error('[recherche]', (err as Error).message)
    return c.json({ error: 'Wikipédia ne répond pas, réessaie dans un instant' }, 502)
  }
})

api.get('/anniversaires/:month', (c) => {
  const month = Number(c.req.param('month'))
  if (!(month >= 1 && month <= 12)) return c.json({ error: 'Mois invalide' }, 400)
  return c.json(getBirthdaysOfMonth(month))
})

// ---------- Compte (commande /anniversaire du bot) ----------

api.get('/me', (c) => {
  const id = currentUserId(c)
  return c.json(id ? getMe(id) : null)
})

function validBirthday(day: number, month: number, year: number | null) {
  if (!Number.isInteger(day) || !Number.isInteger(month)) return false
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear())) return false
  const d = new Date(Date.UTC(year ?? 2000, month - 1, day)) // 2000 est bissextile, comme dans le bot
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

api.put('/me/birthday', async (c) => {
  const id = currentUserId(c)
  if (!id) return c.json({ error: 'Connexion requise' }, 401)
  const body = await c.req.json().catch(() => ({}))
  const day = Number(body.day), month = Number(body.month)
  const year = body.year === null || body.year === '' || body.year === undefined ? null : Number(body.year)
  if (!validBirthday(day, month, year)) return c.json({ error: "Cette date n'existe pas" }, 400)
  db.prepare(`
    INSERT INTO ${T.birthdays} (user_id, ${T.day}, ${T.month}, ${T.year}, show_age, is_public) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET ${T.day} = excluded.${T.day}, ${T.month} = excluded.${T.month}, ${T.year} = excluded.${T.year},
      show_age = excluded.show_age, is_public = excluded.is_public
  `).run(id, day, month, year, body.showAge === false ? 0 : 1, body.isPublic === false ? 0 : 1)
  return c.json(getMe(id))
})

api.delete('/me/birthday', (c) => {
  const id = currentUserId(c)
  if (!id) return c.json({ error: 'Connexion requise' }, 401)
  db.prepare(`DELETE FROM ${T.birthdays} WHERE user_id = ?`).run(id)
  return c.json(getMe(id))
})

// ---------- Admin (commande /events du bot) ----------

api.use('/admin/*', async (c, next) => {
  if (!isAdmin(currentUserId(c))) return c.json({ error: 'Réservé aux admins' }, 403)
  await next()
})

api.get('/admin/events', (c) => c.json(getCommunityEvents()))

api.post('/admin/events', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  const day = Number(b.day), month = Number(b.month)
  const year = b.year ? Number(b.year) : null
  const text = String(b.text ?? '').trim()
  if (!text) return c.json({ error: 'La description est vide' }, 400)
  if (!validBirthday(day, month, null) || (year !== null && !Number.isInteger(year))) {
    return c.json({ error: "Cette date n'existe pas" }, 400)
  }
  // La table du bot (server_events) exige une année
  if (sharedWithBot && year === null) return c.json({ error: "L'année est obligatoire (base partagée avec le bot)" }, 400)
  addCommunityEvent({ day, month, year, text })
  return c.json(getCommunityEvents())
})

api.delete('/admin/events/:id', (c) => {
  deleteCommunityEvent(Number(c.req.param('id')))
  return c.json(getCommunityEvents())
})

app.route('/api', api)

// ---------- Production : le serveur sert aussi le site compilé ----------

const dist = path.resolve('dist')
if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf-8')
  app.use('/*', serveStatic({ root: './dist' }))
  app.get('*', (c) => c.html(indexHtml))
}

const port = Number(process.env.PORT ?? 3001)
serve({ fetch: app.fetch, port }, () => {
  console.log(`LaDateDuJour API → http://localhost:${port}`)
})
