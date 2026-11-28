import type { CommunityBirthday, CommunityEvent } from '../../shared/types.ts'
import { db, T } from '../db.ts'

export function getCommunityEvents(day?: number, month?: number): CommunityEvent[] {
  const cols = `id, ${T.day} AS day, ${T.month} AS month, ${T.year} AS year, ${T.text} AS text`
  const rows = (day && month
    ? db.prepare(`SELECT ${cols} FROM ${T.events} WHERE ${T.day} = ? AND ${T.month} = ? ORDER BY ${T.year}`).all(day, month)
    : db.prepare(`SELECT ${cols} FROM ${T.events} ORDER BY ${T.month}, ${T.day}, ${T.year}`).all()) as any[]
  return rows.map((r) => ({ id: r.id, day: r.day, month: r.month, year: r.year, text: r.text }))
}

export function addCommunityEvent(e: Omit<CommunityEvent, 'id'>) {
  db.prepare(`INSERT INTO ${T.events} (${T.day}, ${T.month}, ${T.year}, ${T.text}) VALUES (?, ?, ?, ?)`).run(e.day, e.month, e.year, e.text)
}

export function deleteCommunityEvent(id: number) {
  return db.prepare(`DELETE FROM ${T.events} WHERE id = ?`).run(id).changes > 0
}

export function avatarUrl(discordId: string, avatar: string | null) {
  return avatar ? `https://cdn.discordapp.com/avatars/${discordId}/${avatar}.png?size=128` : null
}

/**
 * Anniversaires des membres (modules/5-naissances-serveur.js).
 * Seuls les membres connectés au moins une fois et qui ont choisi d'apparaître sont listés.
 */
export function getCommunityBirthdays(day: number, month: number, year?: number): CommunityBirthday[] {
  const rows = db.prepare(`
    SELECT b.user_id, b.${T.year} AS year, b.show_age, u.name, u.avatar
    FROM ${T.birthdays} b JOIN users u ON u.discord_id = b.user_id
    WHERE b.is_public = 1 AND b.${T.day} = ? AND b.${T.month} = ?
    ORDER BY u.name COLLATE NOCASE
  `).all(day, month) as any[]
  return rows.map((r) => {
    const showYear = r.show_age && r.year
    return {
      discordId: r.user_id,
      name: r.name,
      avatar: avatarUrl(r.user_id, r.avatar),
      year: showYear ? r.year : null,
      age: showYear && year ? year - r.year : null,
    }
  })
}

/** /anniversaire chercher : tous les anniversaires publics d'un mois. */
export function getBirthdaysOfMonth(month: number) {
  const rows = db.prepare(`
    SELECT b.user_id, b.${T.day} AS day, b.${T.year} AS year, b.show_age, u.name, u.avatar
    FROM ${T.birthdays} b JOIN users u ON u.discord_id = b.user_id
    WHERE b.is_public = 1 AND b.${T.month} = ?
    ORDER BY b.${T.day}, u.name COLLATE NOCASE
  `).all(month) as any[]
  return rows.map((r) => ({
    day: r.day as number,
    discordId: r.user_id as string,
    name: r.name as string,
    avatar: avatarUrl(r.user_id, r.avatar),
    year: r.show_age && r.year ? (r.year as number) : null,
  }))
}
