import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router'
import './index.css'
import Layout from './components/Layout'
import Home from './pages/Home'
import { Projects, Project } from './pages/Projects'
import Contact from './pages/Contact'
import { About, People, Services, Stats } from './components/Sections'
import { projects } from './data/content'
import { supabase } from './services/supabase'

const Admin = lazy(() => import('./pages/Admin'))
const root = createRoot(document.getElementById('root'))
const render = () => root.render(
  <BrowserRouter>
    <Routes>
      <Route path="admin" element={<Suspense fallback={<p className="p-8">Loading…</p>}><Admin /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<Project />} />
        <Route path="about" element={<><title>About | Form8 Studio</title><h1 className="sr-only">About Form8 Studio</h1><About /><People /><Stats /></>} />
        <Route path="services" element={<><title>Services | Form8 Studio</title><h1 className="sr-only">Architecture services in Kigali</h1><Services /></>} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  </BrowserRouter>
)
render()

// Replace the sample projects with database projects once there are any
supabase.from('projects').select('*').order('featured', { ascending: false }).order('created_at', { ascending: false })
  .then(({ data }) => {
    if (!data?.length) return
    projects.splice(0, projects.length, ...data)
    render()
  })
