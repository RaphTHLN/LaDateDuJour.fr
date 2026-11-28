import { StrictMode, createContext, useContext } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import './index.css'
import type { Me } from '../shared/types.ts'
import { useMe } from './lib/api.ts'
import DayPage from './pages/DayPage.tsx'
import ProfilePage from './pages/ProfilePage.tsx'
import BirthdaysPage from './pages/BirthdaysPage.tsx'
import { SearchProvider } from './components/SearchDialog.tsx'
import AdminPage from './pages/AdminPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

type MeState = ReturnType<typeof useMe>
const MeContext = createContext<MeState>({ me: undefined, setMe: () => {}, refresh: async () => {} })
export const useMeContext = () => useContext(MeContext)
export type { Me }

function App() {
  const meState = useMe()
  return (
    <MeContext.Provider value={meState}>
      <BrowserRouter>
        <SearchProvider>
        <Routes>
          <Route path="/" element={<DayPage />} />
          <Route path="/jour/:date" element={<DayPage />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route path="/anniversaires" element={<BirthdaysPage />} />
          <Route path="/recherche" element={<Navigate to="/" replace />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </SearchProvider>
      </BrowserRouter>
    </MeContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
