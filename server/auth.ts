import crypto from 'node:crypto'
import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Me } from '../shared/types.ts'
import { db, T } from './db.ts'
import { avatarUrl } from './sections/community.ts'

const SESSION_COOKIE = 'lddj_session'
const STATE_COOKIE = 'lddj_oauth_state'
const SESSION_DAYS = 30
const secure = () => (process.env.SITE_URL ?? '').startsWith('https://')

const siteUrl = () => (process.env.SITE_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const redirectUri = () => `${siteUrl()}/api/auth/callback`
const admins = () => (process.env.ADMIN_DISCORD_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean)

export function currentUserId(c: Context): string | null {
  const sid = getCookie(c, SESSION_COOKIE)
  if (!sid) return null
  const row = db.prepare('SELECT discord_id, expires_at FROM sessions WHERE id = ?').get(sid) as
    | { discord_id: string; expires_at: number }
    | undefined
  if (!row || row.expires_at < Date.now()) return null
  return row.discord_id
}

export const isAdmin = (id: string | null) => !!id && admins().includes(id)

export function getMe(discordId: string): Me | null {
  const u = db.prepare('SELECT * FROM users WHERE discord_id = ?').get(discordId) as any
  if (!u) return null
  const b = db.prepare(
    `SELECT ${T.day} AS day, ${T.month} AS month, ${T.year} AS year, show_age, is_public FROM ${T.birthdays} WHERE user_id = ?`,
  ).get(discordId) as any
  return {
    discordId,
    name: u.name,
    avatar: avatarUrl(discordId, u.avatar),
    isAdmin: isAdmin(discordId),
    birthday: b
      ? { day: b.day, month: b.month, year: b.year, showAge: !!b.show_age, isPublic: !!b.is_public }
      : null,
  }
}

export const auth = new Hono()

auth.get('/login', (c) => {
  const clientId = process.env.DISCORD_CLIENT_ID
  if (!clientId) return c.text('Connexion Discord non configurée (DISCORD_CLIENT_ID manquant dans .env)', 503)
  const state = crypto.randomBytes(16).toString('hex')
  setCookie(c, STATE_COOKIE, state, { httpOnly: true, sameSite: 'Lax', secure: secure(), path: '/', maxAge: 600 })
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: 'identify',
    state,
    prompt: 'none',
  })
  return c.redirect(`https://discord.com/oauth2/authorize?${params}`)
})

auth.get('/callback', async (c) => {
  const { code, state } = c.req.query()
  const expected = getCookie(c, STATE_COOKIE)
  deleteCookie(c, STATE_COOKIE, { path: '/' })
  if (!code || !state || state !== expected) return c.redirect(`${siteUrl()}/profil?erreur=connexion`)

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID ?? '',
        client_secret: process.env.DISCORD_CLIENT_SECRET ?? '',
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri(),
      }),
    })
    if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`)
    const token = (await tokenRes.json()) as { access_token: string; token_type: string }

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `${token.token_type} ${token.access_token}` },
    })
    if (!userRes.ok) throw new Error(`user ${userRes.status}`)
    const user = (await userRes.json()) as { id: string; username: string; global_name?: string; avatar?: string }

    db.prepare(`
      INSERT INTO users (discord_id, name, avatar) VALUES (?, ?, ?)
      ON CONFLICT(discord_id) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, updated_at = unixepoch()
    `).run(user.id, user.global_name || user.username, user.avatar ?? null)

    const sid = crypto.randomBytes(32).toString('hex')
    db.prepare('INSERT INTO sessions (id, discord_id, expires_at) VALUES (?, ?, ?)')
      .run(sid, user.id, Date.now() + SESSION_DAYS * 86400_000)
    setCookie(c, SESSION_COOKIE, sid, {
      httpOnly: true, sameSite: 'Lax', secure: secure(), path: '/', maxAge: SESSION_DAYS * 86400,
    })
    return c.redirect(`${siteUrl()}/profil`)
  } catch (err) {
    console.error('[auth]', (err as Error).message)
    return c.redirect(`${siteUrl()}/profil?erreur=discord`)
  }
})

auth.post('/logout', (c) => {
  const sid = getCookie(c, SESSION_COOKIE)
  if (sid) db.prepare('DELETE FROM sessions WHERE id = ?').run(sid)
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  return c.json({ ok: true })
})
