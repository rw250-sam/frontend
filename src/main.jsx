import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router'
import './index.css'
import { SiteContentProvider } from './data/SiteContent'
import Layout from './components/Layout'
import AdminRoute from './pages/AdminRoute'
import Home from './pages/Home'
import { Projects, Project } from './pages/Projects'
import Contact from './pages/Contact'
import { Privacy, Terms } from './pages/Legal'
import { Journal, JournalPost } from './pages/Journal'
import Help from './pages/Help'
import { About, People, Services, Stats } from './components/Sections'

createRoot(document.getElementById('root')).render(
  <SiteContentProvider>
    <BrowserRouter>
      <Routes>
        <Route path="admin" element={<AdminRoute />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<Project />} />
          <Route path="journal" element={<Journal />} />
          <Route path="journal/:slug" element={<JournalPost />} />
          <Route path="help" element={<Help />} />
          <Route path="about" element={<><title>About</title><h1 className="sr-only">About</h1><About /><People /><Stats /></>} />
          <Route path="services" element={<><title>Services</title><h1 className="sr-only">Services</h1><Services /></>} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </SiteContentProvider>,
)
