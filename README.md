# LaDateDuJour.fr

La version web du bot Discord [LaDateDuJour](https://github.com/RaphTHLN/LaDateDuJour) : chaque jour, les événements historiques, anniversaires, décès, fêtes, la météo, l'image NASA du jour, une chanson et les actus.

## Lancer

```bash
npm install
cp .env.example .env   # puis remplir
npm run dev            # site sur http://localhost:5173, API sur :3001
```

Production : `npm run build && npm start` (le serveur Node sert aussi le site compilé de `dist/`).

## Connexion Discord

1. https://discord.com/developers/applications → ton application → OAuth2
2. Ajouter la redirection `${SITE_URL}/api/auth/callback` (en dev : `http://localhost:5173/api/auth/callback`)
3. Mettre `DISCORD_CLIENT_ID` et `DISCORD_CLIENT_SECRET` dans `.env`
4. `ADMIN_DISCORD_IDS` : les ID qui peuvent gérer les événements de la communauté (`/admin`)

## Base de données

- `DATABASE_PATH` : base SQLite du site (cache des sources, comptes, sessions). Par défaut `data/ladatedujour.db`.
- `BOT_DB_PATH` : chemin vers `data/database.db` du bot pour **partager** les anniversaires et les événements :
  un `/anniversaire definir` sur Discord se retrouve sur le site, et inversement. Le site ajoute deux colonnes
  à la table `anniversaires` du bot (`show_age`, `is_public`), que le bot ignore.
  - Les anniversaires enregistrés depuis Discord ne s'affichent sur le site qu'après connexion et accord de la personne (`is_public` = 0 par défaut).
  - L'année d'un événement est obligatoire dans ce mode (contrainte de la table `server_events` du bot).
  - Le bot et le site doivent tourner sur la **même machine** : un fichier SQLite ne se partage pas par le réseau.

## Correspondance avec le bot

| Bot | Site |
| --- | --- |
| `modules/1-header.js` | Hero + « Bon anniversaire à ceux qui sont nés un… » |
| `modules/2-evenements-historiques.js` | `server/sections/wikipedia.ts` → `getEvents`, même sélection (5 plus récents) dans `shared/select.ts` |
| `modules/3-evenements-serveur.js`, `/events` | `community_events` (SQLite), page `/admin`, importés de `evenements_historiques.json` au premier lancement |
| `modules/4-naissances.js`, `7-deces.js` | Classés par vues Wikipédia sur 30 jours (remplace l'IA / le nombre de mots), top 3 |
| `modules/5-naissances-serveur.js`, `/anniversaire` | Connexion Discord, page `/profil` et `/anniversaires` |
| `modules/6-naissances-ac.js` | `data/acnh.json` (corrige le bug des jours 1 à 9) |
| `modules/8-fetes.js` | Lu sur la page Wikipédia du jour : célébrations, saints, dictons (remplace le dictionnaire écrit à la main, qui mélangeait jour-mois et mois-jour) |
| `modules/9-actus.js` | Flux RSS Le Monde / franceinfo, sans clé |
| Image météo | Météo Express, même URL |
| `/recherche` | Popup de recherche dans le header (touche `/` ou Ctrl+K) |
| `/citation` | Citation du jour, même liste et même tirage |
| Message Discord | Bouton « Copier le message Discord » (`/api/day/:date/discord`) |

Ajouts du site : l'image NASA APOD en fond du hero (l'API officielle étant cassée depuis la migration vers science.nasa.gov, le serveur lit la page de l'article), la chanson du jour (Top France Deezer).

## Structure

- `src/` : site React (Vite, Tailwind 4)
- `server/` : API Hono + SQLite (`data/ladatedujour.db`, cache des sources inclus)
- `shared/` : types et règles de sélection communs
- `_ancien-nuxt/` : l'ancienne version Nuxt, conservée telle quelle
