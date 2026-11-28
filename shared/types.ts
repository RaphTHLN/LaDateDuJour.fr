// Types partagés entre le serveur (server/) et le site (src/).

export interface HistoricalEvent {
  year: number
  text: string
  url: string | null
}

export interface Person {
  year: number
  name: string
  description: string
  url: string | null
  thumbnail: string | null
  /** Vues Wikipédia sur 30 jours, sert au classement */
  views: number
}

export interface CommunityEvent {
  id: number
  day: number
  month: number
  year: number | null
  /** Markdown léger : **gras** et [lien](<url>) */
  text: string
}

export interface CommunityBirthday {
  discordId: string
  name: string
  avatar: string | null
  year: number | null
  age: number | null
}

export interface Celebrations {
  /** Fêtes nationales, journées internationales… */
  days: string[]
  religious: string[]
  saints: string[]
  sayings: string[]
  source: string
}

export interface Apod {
  date: string
  title: string
  image: string | null
  hdImage: string | null
  mediaType: 'image' | 'video' | 'other'
  videoUrl: string | null
  credit: string | null
  explanation: string | null
  /** Page de l'image sur le site de la NASA */
  pageUrl: string
  /** true quand l'image du jour n'était pas encore publiée et qu'on montre celle de la veille */
  fallback: boolean
}

export interface Song {
  title: string
  artist: string
  album: string
  cover: string | null
  preview: string | null
  link: string
  rank: number
}

export interface NewsItem {
  title: string
  url: string
  description: string
  publishedAt: string | null
  source: string
}

export interface Quote {
  text: string
  author: string
}

export interface DayPayload {
  date: string
  isToday: boolean
  events: HistoricalEvent[]
  communityEvents: CommunityEvent[]
  births: Person[]
  communityBirthdays: CommunityBirthday[]
  animalCrossing: string[]
  deaths: Person[]
  celebrations: Celebrations | null
  news: NewsItem[]
  weatherImage: string | null
  apod: Apod | null
  song: Song | null
  quote: Quote
}

export interface Me {
  discordId: string
  name: string
  avatar: string | null
  isAdmin: boolean
  birthday: {
    day: number
    month: number
    year: number | null
    showAge: boolean
    isPublic: boolean
  } | null
}

export interface WikiSummary {
  title: string
  description: string
  extract: string
  url: string
  image: string | null
}
