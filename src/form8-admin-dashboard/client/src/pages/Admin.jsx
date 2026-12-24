import { useEffect, useState } from 'react'
import { supabase } from '../services/supabase'

const input = 'w-full border border-stone-300 bg-white p-3'
const button = 'border border-black px-4 py-2 text-sm font-semibold disabled:opacity-50'
const dark = `${button} bg-black text-white`
const waNumber = (p) => p.replace(/\D/g, '').replace(/^0/, '250')

// Resize to max 1200px WebP under 200KB
async function toWebp(file) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / bmp.width)
  const canvas = Object.assign(document.createElement('canvas'), { width: bmp.width * scale, height: bmp.height * scale })
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  for (let q = 0.85; q > 0.2; q -= 0.1) {
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/webp', q))
    if (blob.type !== 'image/webp') throw new Error('This browser cannot make WebP. Please use Chrome.')
    if (blob.size < 200000) return blob
  }
  throw new Error('Image is too detailed. Try a smaller one.')
}

async function upload(file) {
  const path = `${crypto.randomUUID()}.webp`
  const bucket = supabase.storage.from('project-images')
  const { error } = await bucket.upload(path, await toWebp(file), { contentType: 'image/webp' })
  if (error) throw error
  return bucket.getPublicUrl(path).data.publicUrl
}
const removeImages = (urls) => supabase.storage.from('project-images').remove(urls.filter(Boolean).map((u) => u.split('/').pop()))

function Login({ denied }) {
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)))
    setMsg(error ? 'Login failed. Check your email and password.' : '')
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm space-y-4 p-5">
      <h1 className="font-serif text-4xl">Studio login</h1>
      <input name="email" type="email" required placeholder="Email" aria-label="Email" className={input} />
      <input name="password" type="password" required placeholder="Password" aria-label="Password" className={input} />
      <button className={`${dark} w-full`}>Log in</button>
      <p role="alert">{denied ? 'This account is not an admin.' : msg}</p>
    </form>
  )
}

function ProjectForm({ project, done }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.target)
    const cover = form.get('cover'), extra = form.getAll('gallery').filter((f) => f.size)
    const row = Object.fromEntries(['title', 'category', 'location', 'size', 'description'].map((k) => [k, form.get(k).trim()]))
    row.year = Number(form.get('year'))
    row.featured = form.has('featured')
    setBusy(true); setMsg('Saving…')
    const uploaded = []
    try {
      if (cover.size) uploaded.push(row.image_url = await upload(cover))
      if (extra.length) {
        row.gallery = []
        for (const f of extra) { const url = await upload(f); row.gallery.push(url); uploaded.push(url) }
      }
      const table = supabase.from('projects')
      const slug = `${row.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
      const { error } = project.id ? await table.update(row).eq('id', project.id) : await table.insert({ ...row, slug })
      if (error) throw error
      await removeImages([row.image_url && project.image_url, ...(row.gallery ? project.gallery ?? [] : [])])
      done()
    } catch (error) {
      await removeImages(uploaded)
      setMsg(error.message); setBusy(false)
    }
  }
  const field = (name, label, props) => (
    <label className="block text-sm">{label}<input name={name} defaultValue={project[name]} className={input} {...props} /></label>
  )
  return (
    <form onSubmit={submit} className="grid gap-4 bg-white p-5 md:grid-cols-2">
      {field('title', 'Title', { required: true, maxLength: 100 })}
      <label className="block text-sm">Category
        <select name="category" defaultValue={project.category} className={input}><option>Residential</option><option>Commercial</option><option>Hospitality</option></select>
      </label>
      {field('location', 'Location', { required: true })}
      {field('year', 'Year', { type: 'number', min: 1900, max: 2100, required: true })}
      {field('size', 'Size (e.g. 250 m²)')}
      <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={project.featured} /> Featured (shown first)</label>
      <label className="text-sm md:col-span-2">Description<textarea name="description" rows={4} required defaultValue={project.description} className={input} /></label>
      <label className="text-sm">Main image<input name="cover" type="file" accept="image/*" required={!project.id} className={input} /></label>
      <label className="text-sm">More images (replaces the old ones)<input name="gallery" type="file" accept="image/*" multiple className={input} /></label>
      <div className="flex gap-3"><button disabled={busy} className={dark}>Save project</button><button type="button" onClick={done} className={button}>Cancel</button></div>
      <p role="status">{msg}</p>
    </form>
  )
}

function Dashboard() {
  const [tab, setTab] = useState('Enquiries')
  const [projects, setProjects] = useState([])
  const [contacts, setContacts] = useState([])
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = async () => {
    const [p, c] = await Promise.all(['projects', 'contacts'].map((t) => supabase.from(t).select('*').order('created_at', { ascending: false })))
    setError(p.error?.message || c.error?.message || '')
    setProjects(p.data ?? []); setContacts(c.data ?? [])
  }
  useEffect(() => {
    load()
    const timer = setInterval(load, 30000) // check for new enquiries
    return () => clearInterval(timer)
  }, [])

  const setStatus = async (id, status) => {
    const { error } = await supabase.from('contacts').update({ status }).eq('id', id)
    if (error) setError(error.message); else load()
  }
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"?`)) return
    const { error } = await supabase.from('projects').delete().eq('id', p.id)
    if (error) return setError(error.message)
    await removeImages([p.image_url, ...(p.gallery ?? [])])
    load()
  }
  const stats = [['New enquiries', contacts.filter((c) => c.status === 'new').length], ['All enquiries', contacts.length], ['Projects', projects.length]]

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-3xl">Form8 dashboard</h1>
        <button onClick={() => supabase.auth.signOut()} className={button}>Log out</button>
      </header>
      <div className="grid grid-cols-3 gap-3">
        {stats.map(([label, n]) => <div key={label} className="bg-white p-4"><p className="text-sm">{label}</p><p className="font-serif text-4xl">{n}</p></div>)}
      </div>
      <nav className="flex gap-3">
        {['Enquiries', 'Projects'].map((t) => <button key={t} onClick={() => setTab(t)} className={tab === t ? dark : button}>{t}</button>)}
        <button onClick={load} className={button}>Refresh</button>
      </nav>
      {error && <p role="alert" className="text-red-700">{error}</p>}

      {tab === 'Enquiries' && <>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status" className="border p-2">
          {['all', 'new', 'read', 'replied'].map((s) => <option key={s}>{s}</option>)}
        </select>
        {!contacts.length && <p>No enquiries yet.</p>}
        {contacts.filter((c) => filter === 'all' || c.status === filter).map((c) => (
          <article key={c.id} className="space-y-2 bg-white p-5">
            <p className="font-semibold">{c.name} · {c.project_type} · <span className="uppercase">{c.status}</span></p>
            <p className="text-sm text-stone-500">{new Date(c.created_at).toLocaleString()} · {c.phone} · {c.email}</p>
            <p className="whitespace-pre-wrap">{c.message}</p>
            <div className="flex flex-wrap gap-2">
              <a className={dark} target="_blank" rel="noreferrer" href={`https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(`Hello ${c.name}, thank you for contacting Form8 Studio.`)}`}>Reply on WhatsApp</a>
              <a className={button} href={`mailto:${c.email}`}>Email</a>
              <button className={button} onClick={() => setStatus(c.id, 'read')}>Mark read</button>
              <button className={button} onClick={() => setStatus(c.id, 'replied')}>Mark replied</button>
            </div>
          </article>
        ))}
      </>}

      {tab === 'Projects' && (editing
        ? <ProjectForm key={editing.id ?? 'new'} project={editing} done={() => { setEditing(null); load() }} />
        : <>
          <button className={dark} onClick={() => setEditing({})}>Add project</button>
          {projects.map((p) => (
            <article key={p.id} className="flex items-center gap-4 bg-white p-3">
              <img src={p.image_url} alt="" className="h-16 w-16 object-cover" />
              <p className="flex-1">{p.title}<br /><span className="text-sm text-stone-500">{p.category}, {p.year}</span></p>
              <button className={button} onClick={() => setEditing(p)}>Edit</button>
              <button className={button} onClick={() => remove(p)}>Delete</button>
            </article>
          ))}
        </>)}
    </div>
  )
}

export default function Admin() {
  const [state, setState] = useState('loading') // loading | out | denied | admin
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // setTimeout avoids calling Supabase inside its own auth callback
      setTimeout(async () => {
        if (!session) return setState((s) => (s === 'denied' ? s : 'out'))
        const { data: ok } = await supabase.rpc('is_admin')
        setState(ok ? 'admin' : 'denied')
        if (!ok) supabase.auth.signOut()
      })
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return (
    <main className="min-h-screen bg-stone-100">
      <title>Studio admin</title>
      <meta name="robots" content="noindex, nofollow" />
      {state === 'loading' ? <p className="p-8">Loading…</p> : state === 'admin' ? <Dashboard /> : <Login denied={state === 'denied'} />}
    </main>
  )
}
