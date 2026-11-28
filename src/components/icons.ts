/**
 * Icônes Papicons (https://icons.papillon.bzh), un seul jeu pour tout le site.
 * Les noms de gauche décrivent l'usage, pour pouvoir changer d'icône à un seul endroit.
 */
import type { ComponentType, CSSProperties } from 'react'
import {
  ArrowDown, Calendar, Check, ChevronLeft, ChevronRight, Clock, ExternalLink as PapExternalLink,
  Logout, Moon, Newspaper, Paper, Pause, Pillar, Play, Search, Sparkles, Star, Sunrise, TextBubble,
  Trash, Butterfly, Volume,
} from '@getpapillon/papicons'

export type Icon = ComponentType<{ size?: number; className?: string; style?: CSSProperties; 'aria-hidden'?: boolean }>

const i = (c: unknown) => c as Icon

export const IconArrowDown = i(ArrowDown)
export const IconCalendar = i(Calendar)
export const IconPrev = i(ChevronLeft)
export const IconNext = i(ChevronRight)
export const IconEvents = i(Clock)
export const IconBirthdays = i(Sparkles)
export const IconDeaths = i(Pillar)
export const IconCelebrations = i(Star)
export const IconAnimalCrossing = i(Butterfly)
export const IconWeather = i(Sunrise)
export const IconSong = i(Volume)
export const IconNews = i(Newspaper)
export const IconQuote = i(TextBubble)
export const IconApod = i(Moon)
export const IconExternal = i(PapExternalLink)
export const IconCopy = i(Paper)
export const IconCheck = i(Check)
export const IconLogout = i(Logout)
export const IconSearch = i(Search)
export const IconTrash = i(Trash)
export const IconPlay = i(Play)
export const IconPause = i(Pause)
