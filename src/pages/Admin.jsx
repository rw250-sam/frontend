import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FiArrowDown,
  FiArrowUp,
  FiBarChart2,
  FiBookOpen,
  FiBriefcase,
  FiCheck,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiFilter,
  FiHome,
  FiImage,
  FiLogIn,
  FiLogOut,
  FiMail,
  FiMenu,
  FiPlus,
  FiRefreshCw,
  FiSave,
  FiSearch,
  FiTrash2,
  FiUpload,
  FiUsers,
  FiX,
} from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'
import { supabase } from '../services/supabase'
import {
  changeOwnAdminEmail,
  createAdminAccount,
  listAdminAccounts,
  removeAdminAccount,
} from '../services/adminAccounts'
import { useSiteContent } from '../data/SiteContentContext'
import Toast from '../components/Toast'
import BlueprintBackground from '../components/BlueprintBackground'
import logo from '../assets/Images/Logo.png'

const input = 'w-full border border-stone-300 bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-600 disabled:opacity-60'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 border border-black bg-white px-4 py-2 text-sm font-semibold text-black motion-safe:transition-transform disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:translate-y-px'
const primaryButton = `${button} border-2`
const card = 'admin-card border border-stone-200 bg-white'
const fieldLabel = 'mb-2 block text-sm font-semibold'
const MAX_IMAGE_SIZE = 3 * 1024 * 1024

async function toWebp(file) {
  let bmp
  try {
    bmp = await createImageBitmap(file)
  } catch {
    throw new Error('The image could not be opened. Choose a valid image file.')
  }
  const scale = Math.min(1, 1200 / bmp.width)
  const canvas = Object.assign(document.createElement('canvas'), { width: bmp.width * scale, height: bmp.height * scale })
  const context = canvas.getContext('2d')
  if (!context) {
    bmp.close()
    throw new Error('The browser could not prepare the image for resizing.')
  }
  context.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  for (let quality = 0.85; quality > 0.2; quality -= 0.1) {
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('The browser could not encode the image as WebP.')), 'image/webp', quality)
    })
    if (blob.type !== 'image/webp' || blob.size > MAX_IMAGE_SIZE) continue
    return blob
  }
  throw new Error('The image could not be resized to 3 MB or less. Choose a smaller image.')
}

function logSupabaseError(operation, error) {
  const value = error && typeof error === 'object' ? error : {}
  console.error(`[Supabase ${operation}]`, {
    code: value.code ?? value.statusCode ?? null,
    message: value.message ?? String(error),
    details: value.details ?? value.error ?? null,
  })
}

function getErrorMessage(error) {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return String(error)
}

function slugBase(title) {
  return String(title).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'story'
}

async function uniqueJournalSlug(title, editingId) {
  const base = slugBase(title)
  for (let suffix = 1; ; suffix += 1) {
    const slug = suffix === 1 ? base : `${base}-${suffix}`
    let query = supabase.from('journal_posts').select('id').eq('slug', slug)
    if (editingId) query = query.neq('id', editingId)
    const { data, error } = await query.limit(1)
    if (error) {
      logSupabaseError('journal_posts slug lookup', error)
      throw error
    }
    if (!data?.length) return slug
  }
}

async function upload(file, operation = 'Image upload') {
  const path = `${crypto.randomUUID()}.webp`
  const bucket = supabase.storage.from('project-images')
  const webp = await toWebp(file)
  let result
  try {
    result = await bucket.upload(path, webp, {
      contentType: 'image/webp',
      upsert: false,
    })
  } catch (error) {
    logSupabaseError(`${operation} storage upload`, error)
    throw error
  }
  const { error } = result
  if (error) {
    logSupabaseError(`${operation} storage upload`, error)
    throw error
  }
  return bucket.getPublicUrl(path).data.publicUrl
}

async function uploadJournalImage(file) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file such as JPEG, PNG, GIF, or WebP.')
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error('The image must be 3 MB or smaller.')
  }
  const extensions = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'image/bmp': 'bmp',
    'image/tiff': 'tif',
    'image/svg+xml': 'svg',
  }
  const extension = extensions[file.type]
    ?? file.name.match(/\.([a-z0-9]{1,10})$/i)?.[1]?.toLowerCase()
    ?? 'img'
  const path = `${crypto.randomUUID()}.${extension}`
  const bucket = supabase.storage.from('project-images')
  let result
  try {
    result = await bucket.upload(path, file, {
      contentType: file.type,
      upsert: false,
    })
  } catch (error) {
    logSupabaseError('Journal story image storage upload', error)
    throw error
  }
  if (result.error) {
    logSupabaseError('Journal story image storage upload', result.error)
    throw result.error
  }
  return bucket.getPublicUrl(path).data.publicUrl
}

async function removeImages(urls) {
  const paths = urls.filter(Boolean).map((url) => {
    const pathname = new URL(url).pathname
    const marker = '/project-images/'
    const start = pathname.indexOf(marker)
    if (start < 0) throw new Error('path')
    return decodeURIComponent(pathname.slice(start + marker.length))
  })
  if (!paths.length) return
  const { error } = await supabase.storage.from('project-images').remove(paths)
  if (error) throw error
}

function Spinner({ label = 'Working' }) {
  return <span aria-label={label} className="h-4 w-4 rounded-full border-2 border-stone-300 border-t-current motion-safe:animate-spin" />
}

function ProgressStatus({ children }) {
  return (
    <div role="status" className="space-y-2 text-sm text-stone-700">
      <div className="flex items-center gap-2"><Spinner />{children}</div>
      <div role="progressbar" aria-label={children} aria-valuetext={children} className="h-1 overflow-hidden bg-stone-200">
        <div className="h-full w-1/3 bg-black motion-safe:animate-pulse" />
      </div>
    </div>
  )
}

function Login({ denied, notify }) {
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const { error } = await supabase.auth.signInWithPassword(Object.fromEntries(new FormData(event.currentTarget)))
      if (error) {
        setMessage('We couldn’t sign you in. Check your email and password, then try again.')
        notify('error', 'Sign-in failed. Check your email and password, then try again.')
      }
    } catch {
      setMessage('We couldn’t sign you in. Check your connection, then try again.')
      notify('error', 'Sign-in failed. Check your connection, then try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-stone-100 px-4 py-10">
      <BlueprintBackground className="opacity-60" />
      <form onSubmit={submit} className={`${card} admin-entrance relative z-10 w-full max-w-md space-y-6 p-6 sm:p-9`}>
        <div className="space-y-4 text-center">
          <img src={logo} alt="Form8 Studio" className="mx-auto h-12 w-auto" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-600">Private workspace</p>
          <h1 className="font-serif text-4xl sm:text-5xl">Studio login</h1>
          <p className="text-sm leading-6 text-stone-600">Sign in to manage your studio content.</p>
        </div>
        <div>
          <label htmlFor="admin-email" className={fieldLabel}>Email</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={100}
            className={input} disabled={busy} />
        </div>
        <div>
          <label htmlFor="admin-password" className={fieldLabel}>Password</label>
          <div className="flex border border-stone-300 bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-stone-600">
            <input id="admin-password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete="current-password" required className="min-w-0 flex-1 border-0 bg-transparent px-4 py-3 outline-none"
              disabled={busy} />
            <button type="button" className="shrink-0 px-4 text-sm text-black underline underline-offset-4"
              aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)} disabled={busy}>
              {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
            </button>
          </div>
        </div>
        {(denied || message) && (
          <p role="alert" className="text-sm leading-6 text-red-700">
            {denied ? 'This account does not have admin access. Sign in with an approved account.' : message}
          </p>
        )}
        <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
          {busy && <Spinner label="Signing in" />}
          <span>{busy ? 'Signing in…' : 'Log in'}</span>
          {!busy && <FiLogIn aria-hidden="true" />}
        </button>
      </form>
    </div>
  )
}

function ImagePicker({ name, label, currentUrls = [], multiple = false, required = false, disabled = false }) {
  const [selectedUrls, setSelectedUrls] = useState([])
  const objectUrls = useRef([])
  const id = `image-${name}`

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const selectFiles = (event) => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrls.current = Array.from(event.currentTarget.files ?? []).map((file) => URL.createObjectURL(file))
    setSelectedUrls(objectUrls.current)
  }

  return (
    <div className="space-y-3">
      <label htmlFor={id} className={fieldLabel}>{label}</label>
      <input id={id} name={name} type="file" accept="image/*" multiple={multiple} required={required}
        disabled={disabled} onChange={selectFiles} className={`${input} file:mr-3 file:border-0 file:bg-stone-100 file:px-3 file:py-2`} />
      {(currentUrls.length > 0 || selectedUrls.length > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {currentUrls.filter(Boolean).map((url, index) => (
            <figure key={`current-${url}-${index}`} className="space-y-1">
              <img src={url} alt="" className="aspect-square w-full border border-stone-300 object-cover" />
              <figcaption className="text-xs text-stone-600">{multiple ? `Current image ${index + 1}` : 'Current image'}</figcaption>
            </figure>
          ))}
          {selectedUrls.map((url, index) => (
            <figure key={`selected-${url}`} className="space-y-1">
              <img src={url} alt="" className="aspect-square w-full border border-stone-300 object-cover" />
              <figcaption className="text-xs text-stone-600">{multiple ? `Selected image ${index + 1}` : 'Selected image'}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}

function ProjectForm({ project, done, notify }) {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [confirmation, setConfirmation] = useState(null)

  const save = async (form) => {
    const cover = form.get('cover')
    const extra = form.getAll('gallery').filter((file) => file.size)
    const row = Object.fromEntries(['title', 'category', 'location', 'size', 'description']
      .map((key) => [key, String(form.get(key) ?? '').trim()]))
    row.year = Number(form.get('year'))
    row.featured = form.has('featured')
    const uploaded = []
    let uploadFailed = false
    let saved = false
    setBusy(true)

    const uploadWithFeedback = async (file, label) => {
      setProgress(label)
      notify('info', label)
      try {
        const url = await upload(file)
        uploaded.push(url)
        notify('success', 'Image uploaded.')
        return url
      } catch {
        uploadFailed = true
        throw new Error('upload')
      }
    }

    try {
      if (cover?.size) row.image_url = await uploadWithFeedback(cover, 'Uploading main image…')
      if (extra.length) {
        row.gallery = []
        for (let index = 0; index < extra.length; index += 1) {
          row.gallery.push(await uploadWithFeedback(extra[index], `Uploading gallery image ${index + 1} of ${extra.length}…`))
        }
      }

      setProgress('Saving project…')
      const table = supabase.from('projects')
      const slug = `${row.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`
      const { error } = project.id
        ? await table.update(row).eq('id', project.id)
        : await table.insert({ ...row, slug })
      if (error) throw new Error('save')
      saved = true

      let cleanupFailed = false
      try {
        await removeImages([row.image_url && project.image_url, ...(row.gallery ? project.gallery ?? [] : [])])
      } catch {
        cleanupFailed = true
      }
      notify(
        cleanupFailed ? 'error' : 'success',
        cleanupFailed
          ? 'Project saved, but an old image could not be removed. Refresh the dashboard and contact support if it remains.'
          : 'Project saved.',
      )
      done()
    } catch {
      if (!saved && uploaded.length) {
        try {
          await removeImages(uploaded)
        } catch {
          // A failed cleanup does not change the save result.
        }
      }
      notify(
        'error',
        uploadFailed
          ? 'We couldn’t upload that image. Choose a smaller image and try again.'
          : 'We couldn’t save the project. Check the required fields and your connection, then try again.',
      )
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  const textField = (name, label, props = {}) => (
    <div>
      <label htmlFor={`project-${name}`} className={fieldLabel}>{label}</label>
      <input id={`project-${name}`} name={name} type={props.type ?? 'text'} required={props.required}
        min={props.min} max={props.max} maxLength={props.maxLength} defaultValue={project[name] ?? ''}
        disabled={busy} className={input} />
    </div>
  )

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      setConfirmation({
        kind: 'save',
        label: project.id ? project.title : 'this project',
        formData: new FormData(event.currentTarget),
      })
    }} className={`${card} space-y-7 p-5 sm:p-7`}>
      <div>
        <h2 className="font-serif text-3xl">{project.id ? 'Edit project' : 'Add a project'}</h2>
        <p className="mt-1 text-sm text-stone-600">Project details and imagery shown on the public site.</p>
      </div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 text-sm font-semibold">Project details</legend>
        {textField('title', 'Title', { required: true, maxLength: 100 })}
        <div>
          <label htmlFor="project-category" className={fieldLabel}>Category</label>
          <select id="project-category" name="category" defaultValue={project.category ?? 'Residential'} disabled={busy} className={input}>
            <option>Residential</option><option>Commercial</option><option>Hospitality</option>
          </select>
        </div>
        {textField('location', 'Location', { required: true, maxLength: 200 })}
        {textField('year', 'Year', { type: 'number', min: 1900, max: 2100, required: true })}
        {textField('size', 'Size (for example 250 m²)')}
        <label className="flex min-h-12 items-center gap-3 self-end border border-stone-300 px-4 py-3">
          <input type="checkbox" name="featured" defaultChecked={Boolean(project.featured)} disabled={busy} />
          <span className="text-sm font-semibold">Feature this project</span>
        </label>
        <div className="sm:col-span-2">
          <label htmlFor="project-description" className={fieldLabel}>Description</label>
          <textarea id="project-description" name="description" rows={5} required disabled={busy}
            defaultValue={project.description ?? ''} className={input} />
        </div>
      </fieldset>
      <fieldset className="grid gap-5 border-t border-stone-200 pt-6 sm:grid-cols-2">
        <legend className="px-2 text-sm font-semibold">Project imagery</legend>
        <ImagePicker name="cover" label={<><FiImage aria-hidden="true" className="mr-2 inline" />Main image</>} currentUrls={project.image_url ? [project.image_url] : []}
          required={!project.id} disabled={busy} />
        <ImagePicker name="gallery" label="Gallery images (replaces current gallery)" currentUrls={project.gallery ?? []}
          multiple disabled={busy} />
      </fieldset>
      {progress && <ProgressStatus>{progress}</ProgressStatus>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={busy} className={primaryButton}>{busy && <Spinner />}<span>Save project</span><FiSave aria-hidden="true" /></button>
        <button type="button" disabled={busy} onClick={done} className={button}><FiX aria-hidden="true" />Cancel</button>
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => {
          const { formData } = confirmation
          setConfirmation(null)
          void save(formData)
        }} />
    </form>
  )
}

const COMPANY_FIELDS = [
  { name: 'company_name', label: 'Company name', required: true, group: 'Studio' },
  { name: 'address', label: 'Address', multiline: true, group: 'Location' },
  { name: 'map_query', label: 'Map search', multiline: true, group: 'Location' },
  { name: 'email', label: 'Email', type: 'email', group: 'Contact details' },
  { name: 'phone', label: 'Phone', type: 'tel', group: 'Contact details' },
  { name: 'whatsapp', label: 'WhatsApp number (digits only, starting with 250)', type: 'tel', digitsOnly: true, group: 'Contact details' },
  { name: 'instagram_url', label: 'Instagram URL', type: 'url', group: 'Social links' },
  { name: 'tiktok_url', label: 'TikTok URL', type: 'url', group: 'Social links' },
]
const ABOUT_FIELDS = [
  { name: 'about_title', label: 'About title', group: 'About content' },
  { name: 'about_text', label: 'About text', multiline: true, group: 'About content' },
]
const SERVICES_TITLE_FIELDS = [{ name: 'services_title', label: 'Section title', group: 'Section heading' }]
const EXPERIENCE_TITLE_FIELDS = [{ name: 'experience_title', label: 'Section title', group: 'Section heading' }]

function SettingsForm({ settings, fields, onSave, notify }) {
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const groups = [...new Set(fields.map((field) => field.group))]

  const save = async (values) => {
    setBusy(true)
    notify('info', 'Saving settings…')
    try {
      const refreshed = await onSave(values)
      notify(refreshed === false ? 'error' : 'success', refreshed === false
        ? 'Settings were saved, but the dashboard could not refresh. Use Refresh to load the latest content.'
        : 'Settings saved.')
      setEditing(false)
    } catch {
      notify('error', 'We couldn’t save these settings. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(fields.map(({ name }) => [name, String(form.get(name) ?? '').trim()]))
    if (values.whatsapp && !/^250\d{6,12}$/.test(values.whatsapp)) {
      notify('error', 'Enter WhatsApp as digits only with the 250 country code, then save again.')
      return
    }

    setConfirmation({ kind: 'save', label: fields.length === 1 ? fields[0].label : groups.join(', '), values })
  }

  return (
    <>
      {editing ? (
        <form key={fields.map(({ name }) => `${name}:${settings?.[name] ?? ''}`).join('|')}
          onSubmit={submit} className={`${card} space-y-7 p-5 sm:p-7`}>
          {groups.map((group) => (
            <fieldset key={group} className="grid gap-5 border-b border-stone-200 pb-6 last:border-b-0 last:pb-0 sm:grid-cols-2">
              <legend className="mb-3 px-2 font-serif text-2xl">{group}</legend>
              {fields.filter((field) => field.group === group).map((field) => (
                <div key={field.name} className={field.multiline ? 'sm:col-span-2' : ''}>
                  <label htmlFor={`settings-${field.name}`} className={fieldLabel}>{field.label}</label>
                  {field.multiline
                    ? <textarea id={`settings-${field.name}`} name={field.name} rows={field.name.endsWith('_text') ? 6 : 3}
                      defaultValue={settings?.[field.name] ?? ''} disabled={busy} className={input} />
                    : <input id={`settings-${field.name}`} name={field.name} type={field.type ?? 'text'}
                      required={field.required} maxLength={field.digitsOnly ? 15 : undefined}
                      inputMode={field.digitsOnly ? 'numeric' : undefined}
                      onChange={field.digitsOnly ? (event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, '') } : undefined}
                      defaultValue={field.digitsOnly
                        ? String(settings?.[field.name] ?? '').replace(/\D/g, '')
                        : settings?.[field.name] ?? ''}
                      disabled={busy} className={input} />}
                </div>
              ))}
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={primaryButton}>
              <FiSave aria-hidden="true" /><span>Save settings</span>
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(false)} className={button}>
              <FiX aria-hidden="true" />Cancel
            </button>
          </div>
        </form>
      ) : (
        <section className={`${card} space-y-6 p-5 sm:p-7`}>
          {groups.map((group) => (
            <div key={group}>
              <h2 className="mb-3 font-serif text-2xl">{group}</h2>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {fields.filter((field) => field.group === group).map((field) => (
                  <div key={field.name} className={field.multiline ? 'sm:col-span-2' : ''}>
                    <dt className="text-sm font-semibold text-stone-600">{field.label}</dt>
                    <dd className="mt-1 whitespace-pre-line">{settings?.[field.name] || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <button type="button" onClick={() => setEditing(true)} className={primaryButton}>
            <FiEdit2 aria-hidden="true" />Edit
          </button>
        </section>
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => {
          const { values } = confirmation
          setConfirmation(null)
          void save(values)
        }} />
    </>
  )
}

function AboutVideoManager({ settings, notify, onChanged }) {
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const getStoragePath = (url) => {
    if (!url) return null
    const marker = '/about-media/'
    const start = new URL(url).pathname.indexOf(marker)
    return start < 0 ? null : decodeURIComponent(new URL(url).pathname.slice(start + marker.length))
  }

  const uploadVideo = async (event) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!file.type.startsWith('video/')) {
      notify('error', 'Choose a video file for the About section.')
      return
    }
    if (file.size > 52428800) {
      notify('error', 'The video must be 50 MB or smaller.')
      return
    }

    setBusy(true)
    notify('info', 'Uploading About video…')
    try {
      const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : 'mp4'
      const path = `${crypto.randomUUID()}.${extension}`
      const bucket = supabase.storage.from('about-media')
      const { error: uploadError } = await bucket.upload(path, file, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      })
      if (uploadError) throw uploadError

      const videoUrl = bucket.getPublicUrl(path).data.publicUrl
      const { error: updateError } = await supabase.from('site_settings')
        .update({ about_video_url: videoUrl })
        .eq('id', 1)
        .select('about_video_url')
        .maybeSingle()
      if (updateError) {
        await bucket.remove([path])
        throw updateError
      }

      await onChanged(videoUrl)
      const oldPath = getStoragePath(settings?.about_video_url)
      if (oldPath) await bucket.remove([oldPath])
      notify('success', 'About video uploaded.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown storage error.'
      console.error('About video upload failed:', message)
      notify('error', `About video upload failed: ${message}`)
    } finally {
      setBusy(false)
    }
  }

  const removeVideo = async () => {
    setConfirmation(null)
    if (busy) return
    setBusy(true)
    notify('info', 'Removing About video…')
    try {
      const oldPath = getStoragePath(settings?.about_video_url)
      if (oldPath) {
        const { error: removeError } = await supabase.storage.from('about-media').remove([oldPath])
        if (removeError) throw removeError
      }
      const { error: updateError } = await supabase.from('site_settings')
        .update({ about_video_url: null })
        .eq('id', 1)
      if (updateError) throw updateError
      await onChanged(null)
      notify('success', 'About video removed.')
    } catch {
      notify('error', 'The About video could not be removed. Check admin access and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className={`${card} space-y-5 p-5 sm:p-7`}>
        <div>
          <h2 className="font-serif text-2xl">About video</h2>
          <p className="mt-1 text-sm text-stone-600">Upload a short video for the right side of the About section. Maximum size: 50 MB.</p>
        </div>
        {settings?.about_video_url && (
          <div className="flex justify-center rounded-sm border border-stone-200 bg-stone-100 p-5">
            <div className="w-52 rounded-[2.2rem] border-[8px] border-stone-900 bg-stone-900 p-1 shadow-lg">
              <video src={settings.about_video_url} controls muted playsInline preload="metadata"
                className="aspect-[9/16] w-full rounded-[1.55rem] bg-black object-cover" />
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <label className={`${primaryButton} cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            {busy ? <Spinner /> : <FiUpload aria-hidden="true" />}
            {settings?.about_video_url ? 'Replace video' : 'Upload video'}
            <input type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v" className="sr-only"
              onChange={uploadVideo} disabled={busy} />
          </label>
          {settings?.about_video_url && (
            <button type="button" className={button} disabled={busy}
              onClick={() => setConfirmation({ kind: 'delete_video', label: 'the About video' })}>
              <FiTrash2 aria-hidden="true" />Remove video
            </button>
          )}
        </div>
      </section>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => removeVideo()} />
    </>
  )
}

function CallToActionImageManager({ settings, notify, onChanged }) {
  const [busy, setBusy] = useState(false)

  const saveImage = async (event) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file || busy) return
    setBusy(true)
    let imageUrl = null
    let saved = false
    try {
      notify('info', 'Preparing and uploading the project band image…')
      imageUrl = await upload(file)
      const { error } = await supabase.from('site_settings').update({ cta_image_url: imageUrl }).eq('id', 1)
      if (error) throw error
      saved = true
    } catch (error) {
      if (imageUrl && !saved) {
        try {
          await removeImages([imageUrl])
        } catch {
          console.error('Could not remove the unused project band image after a failed save.')
        }
      }
      console.error('Project band image upload failed:', error)
      notify('error', 'We couldn’t save the project band image. Check the image and your connection.')
      setBusy(false)
      return
    }

    let warning = ''
    try {
      await onChanged(imageUrl)
    } catch {
      warning = 'The image was saved, but the site preview could not refresh.'
    }
    if (settings?.cta_image_url) {
      try {
        await removeImages([settings.cta_image_url])
      } catch {
        warning = 'The image was saved, but the previous image could not be removed from storage.'
      }
    }
    notify(warning ? 'error' : 'success', warning || 'Project band image saved.')
    setBusy(false)
  }

  const removeImage = async () => {
    if (busy) return
    setBusy(true)
    try {
      const { error } = await supabase.from('site_settings').update({ cta_image_url: null }).eq('id', 1)
      if (error) throw error
    } catch (error) {
      console.error('Project band image removal failed:', error)
      notify('error', 'We couldn’t remove the project band image. Check your connection and try again.')
      setBusy(false)
      return
    }
    let warning = ''
    try {
      await onChanged(null)
    } catch {
      warning = 'The image was removed, but the site preview could not refresh.'
    }
    try {
      await removeImages([settings?.cta_image_url])
    } catch {
      warning = 'The image was removed from the website, but its storage file could not be deleted.'
    }
    notify(warning ? 'error' : 'success', warning || 'Project band image removed.')
    setBusy(false)
  }

  return (
    <section className={`${card} space-y-5 p-5 sm:p-7`}>
      <div>
        <h2 className="font-serif text-2xl">Project band image</h2>
        <p className="mt-1 text-sm text-stone-600">Used behind “Let’s create something together.” Images are resized to WebP before upload.</p>
      </div>
      {settings?.cta_image_url && <img src={settings.cta_image_url} alt="Current project band" className="aspect-[3/1] max-h-64 w-full object-cover" />}
      <div className="flex flex-wrap gap-3">
        <label className={`${primaryButton} cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          {busy ? <Spinner /> : <FiUpload aria-hidden="true" />}
          {settings?.cta_image_url ? 'Replace image' : 'Upload image'}
          <input type="file" accept="image/*" className="sr-only" onChange={saveImage} disabled={busy} />
        </label>
        {settings?.cta_image_url && (
          <button type="button" className={button} onClick={() => { void removeImage() }} disabled={busy}>
            <FiTrash2 aria-hidden="true" />Remove image
          </button>
        )}
      </div>
    </section>
  )
}

function JournalManager({ posts, onChanged, notify }) {
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  const savePost = async (event) => {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    const body = String(form.get('content') ?? '').trim()
    const image = form.get('image')
    if (!title || !body || (!editing?.id && !image?.size)) {
      notify('error', 'Enter a title and story text, and choose an image for a new story.')
      return
    }
    let uploadedUrl = null
    let saved = false
    let warning = ''
    let failureStage = 'slug lookup'
    setBusy(true)
    try {
      const slug = await uniqueJournalSlug(title, editing?.id)
      const row = {
        title,
        slug,
        category: String(form.get('category') ?? '').trim(),
        body,
        published: form.has('published'),
      }
      if (image?.size) {
        notify('info', 'Preparing and uploading story image…')
        failureStage = 'image upload'
        uploadedUrl = await uploadJournalImage(image)
        row.image_url = uploadedUrl
      }
      failureStage = editing?.id ? 'update' : 'insert'
      const request = editing?.id
        ? supabase.from('journal_posts').update(row).eq('id', editing.id)
        : supabase.from('journal_posts').insert(row)
      const { error } = await request
      if (error) {
        logSupabaseError(`journal_posts ${failureStage}`, error)
        throw error
      }
      saved = true
      if (uploadedUrl && editing?.image_url) {
        try {
          await removeImages([editing.image_url])
        } catch {
          warning = 'The previous image could not be removed from storage.'
        }
      }
    } catch (error) {
      if (uploadedUrl && !saved) {
        try {
          await removeImages([uploadedUrl])
        } catch {
          console.error('Could not remove the unused journal image after a failed save.')
        }
      }
      const details = getErrorMessage(error)
      console.error(`Journal story ${failureStage} failed:`, details)
      notify('error', `Story ${failureStage} failed: ${details}`)
      setBusy(false)
      return
    }
    setEditing(null)
    let refreshFailed = false
    try {
      await onChanged()
    } catch {
      refreshFailed = true
    }
    if (refreshFailed) warning = `${warning ? `${warning} ` : ''}The dashboard could not refresh. Use Refresh to load the latest content.`
    notify(warning ? 'error' : 'success', warning ? `Story saved. ${warning}` : 'Story saved.')
    setBusy(false)
  }

  const changePublished = async (post) => {
    setBusy(true)
    try {
      const { error } = await supabase.from('journal_posts')
        .update({ published: !post.published }).eq('id', post.id)
      if (error) throw error
    } catch (error) {
      logSupabaseError(`journal_posts ${post.published ? 'unpublish' : 'publish'}`, error)
      notify('error', `Story publishing failed: ${getErrorMessage(error)}`)
      setBusy(false)
      return
    }
    let refreshFailed = false
    try {
      await onChanged()
    } catch {
      refreshFailed = true
    }
    notify(refreshFailed ? 'error' : 'success', refreshFailed
      ? 'Publishing status changed, but the dashboard could not refresh.'
      : post.published ? 'Story unpublished.' : 'Story published.')
    setBusy(false)
  }

  const deletePost = async (post) => {
    setConfirmation(null)
    setBusy(true)
    let warning = ''
    try {
      const { error } = await supabase.from('journal_posts').delete().eq('id', post.id)
      if (error) throw error
      try {
        await removeImages([post.image_url])
      } catch {
        warning = 'Its image could not be removed from storage.'
      }
    } catch (error) {
      logSupabaseError('journal_posts delete', error)
      notify('error', `Story delete failed: ${getErrorMessage(error)}`)
      setBusy(false)
      return
    }
    let refreshFailed = false
    try {
      await onChanged()
    } catch {
      refreshFailed = true
    }
    if (refreshFailed) warning = `${warning ? `${warning} ` : ''}The dashboard could not refresh.`
    notify(warning ? 'error' : 'success', warning ? `Story deleted. ${warning}` : 'Story deleted.')
    setBusy(false)
  }

  return (
    <section className="space-y-4">
      {editing ? (
        <form key={editing.id ?? 'new'} onSubmit={savePost} className={`${card} space-y-5 p-5 sm:p-7`}>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-3xl">{editing.id ? 'Edit story' : 'Add a story'}</h2>
            <button type="button" className={button} disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="journal-title" className={fieldLabel}>Title</label>
              <input id="journal-title" name="title" defaultValue={editing.title ?? ''} required maxLength={200} className={input} disabled={busy} />
            </div>
            <p className="self-end text-sm text-stone-600">The URL slug is generated from the title and checked for uniqueness.</p>
            <div className="sm:col-span-2">
              <label htmlFor="journal-category" className={fieldLabel}>Category</label>
              <input id="journal-category" name="category" defaultValue={editing.category ?? ''} maxLength={100} className={input} disabled={busy} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="journal-content" className={fieldLabel}>Story text</label>
              <textarea id="journal-content" name="content" defaultValue={editing.body ?? ''} rows={14} required
                className={input} disabled={busy} />
              <p className="mt-2 text-sm text-stone-600">Text only. Line breaks are preserved on the published story.</p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="journal-image" className={fieldLabel}>Story image</label>
              <input id="journal-image" name="image" type="file" accept="image/*" required={!editing.id}
                className={`${input} file:mr-3 file:border-0 file:bg-stone-100 file:px-3 file:py-2`} disabled={busy} />
              {editing.image_url && <img src={editing.image_url} alt="" className="mt-3 aspect-[3/2] max-h-64 w-full object-cover sm:w-96" />}
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm font-semibold">
            <input name="published" type="checkbox" defaultChecked={Boolean(editing.published)} disabled={busy} className="h-4 w-4 accent-black" />
            Published
          </label>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy ? <Spinner label="Saving story" /> : <FiSave aria-hidden="true" />}Save story
          </button>
        </form>
      ) : (
        <>
          <div className={`${card} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`}>
            <div>
              <h2 className="font-serif text-2xl">Journal stories</h2>
              <p className="mt-1 text-sm text-stone-600">Write and publish stories for The Journal.</p>
            </div>
            <button type="button" onClick={() => setEditing({})} className={primaryButton}><FiPlus aria-hidden="true" />Add story</button>
          </div>
          {!posts.length ? (
            <div className={`${card} p-8 text-center`}>
              <h3 className="font-serif text-2xl">No stories yet</h3>
              <p className="mt-2 text-sm text-stone-600">Add a story to start building The Journal.</p>
            </div>
          ) : posts.map((post) => (
            <article key={post.id} className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
              {post.image_url && <img src={post.image_url} alt="" className="h-24 w-24 border border-stone-300 object-cover" />}
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{post.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{post.category || 'Journal'} · {post.published ? 'Published' : 'Draft'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setEditing(post)} className={button}><FiEdit2 aria-hidden="true" />Edit</button>
                <button type="button" onClick={() => { void changePublished(post) }} disabled={busy} className={button}>
                  {post.published ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}{post.published ? 'Unpublish' : 'Publish'}
                </button>
                <button type="button" onClick={() => setConfirmation({ kind: 'delete_post', label: post.title, post })} disabled={busy} className={button}>
                  <FiTrash2 aria-hidden="true" />Delete
                </button>
              </div>
            </article>
          ))}
        </>
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => { if (confirmation?.post) void deletePost(confirmation.post) }} />
    </section>
  )
}

function ConfirmDialog({ confirmation, onClose, onConfirm }) {
  const dialog = useRef(null)

  useEffect(() => {
    if (!confirmation || !dialog.current || dialog.current.open) return
    dialog.current.showModal()
    dialog.current.querySelector('[data-dialog-cancel]')?.focus()
  }, [confirmation])

  if (!confirmation) return null

  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-description"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg border border-stone-300 bg-white p-0 text-stone-900 shadow-[0_24px_70px_rgba(28,25,23,0.22)] backdrop:bg-stone-100">
      <div className="space-y-5 p-6 sm:p-8">
        <div>
          <h2 id="confirm-title" className="font-serif text-3xl">
            {confirmation.kind === 'remove_admin'
              ? 'Confirm admin removal'
              : confirmation.kind === 'delete' || confirmation.kind === 'delete_enquiry' || confirmation.kind === 'delete_video' || confirmation.kind === 'delete_all_analytics' || confirmation.kind === 'delete_post'
                ? 'Confirm deletion'
                : confirmation.kind === 'create_admin' ? 'Confirm admin creation' : 'Confirm changes'}
          </h2>
          <p id="confirm-description" className="mt-3 leading-6">
            {confirmation.kind === 'create_admin'
              ? <>Create an administrator account for <span className="font-semibold">{confirmation.email}</span>? The temporary password you entered will allow them to sign in immediately.</>
              : confirmation.kind === 'remove_admin'
                ? <>Remove administrator access for <span className="font-semibold">{confirmation.email}</span>? Their sign-in account will remain; only their admin entry will be removed.</>
                : confirmation.kind === 'delete_all_analytics'
              ? <>Delete <span className="font-semibold">all visitor analytics</span>? This cannot be undone. Enquiries and other site data will not be deleted.</>
              : confirmation.kind === 'delete_enquiry'
              ? <>Delete the enquiry from <span className="font-semibold">{confirmation.label}</span>? This cannot be undone.</>
              : confirmation.kind === 'delete_video'
              ? <>Remove <span className="font-semibold">the About video</span>? This cannot be undone.</>
              : confirmation.kind === 'delete' || confirmation.kind === 'delete_post'
              ? <>Delete <span className="font-semibold">{confirmation.label}</span>? This cannot be undone.</>
              : confirmation.kind === 'reorder'
                ? <>Are you sure you want to change the display order for <span className="font-semibold">{confirmation.label}</span>?</>
                : confirmation.kind === 'status'
                  ? <>Are you sure you want to update this enquiry’s status to <span className="font-semibold">{confirmation.status}</span>?</>
                  : <>Are you sure you want to save the changes to <span className="font-semibold">{confirmation.label}</span>?</>}
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" data-dialog-cancel onClick={onClose} className={button}>
            <FiX aria-hidden="true" />{confirmation.kind === 'delete_all_analytics'
              ? 'Keep analytics'
              : confirmation.kind === 'remove_admin'
                ? 'Keep admin'
                : confirmation.kind === 'delete_enquiry' || confirmation.kind === 'delete_video' || confirmation.kind === 'delete_post'
                  ? 'Keep'
                  : confirmation.kind === 'delete' ? 'Keep item' : 'Go back'}
          </button>
          <button type="button" onClick={onConfirm} className={primaryButton}>
            {confirmation.kind === 'create_admin'
              ? <><FiUsers aria-hidden="true" />Create admin</>
              : confirmation.kind === 'remove_admin'
                ? <><FiTrash2 aria-hidden="true" />Remove admin</>
                : confirmation.kind === 'delete_all_analytics'
              ? <><FiTrash2 aria-hidden="true" />Delete all</>
              : confirmation.kind === 'delete' || confirmation.kind === 'delete_enquiry' || confirmation.kind === 'delete_video' || confirmation.kind === 'delete_post'
              ? <><FiTrash2 aria-hidden="true" />Delete</>
              : confirmation.kind === 'reorder'
                ? <><FiCheck aria-hidden="true" />Confirm order</>
                : confirmation.kind === 'status'
                  ? <><FiCheck aria-hidden="true" />Update status</>
                  : <><FiSave aria-hidden="true" />Save changes</>}
          </button>
        </div>
      </div>
    </dialog>
  )
}

function ManagedList({ table, items, fields, imageField, onChanged, notify }) {
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const ordered = [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))

  const save = async (form) => {
    const row = Object.fromEntries(fields.map(({ name }) => [name, String(form.get(name) ?? '').trim()]))
    const file = form.get('image')
    let uploadedUrl = null
    let uploadFailed = false
    setBusy(true)
    setProgress('Saving item…')

    try {
      if (imageField && file?.size) {
        setProgress('Preparing and uploading image…')
        notify('info', 'Preparing and uploading image…')
        try {
          uploadedUrl = await upload(file)
          notify('success', 'Image uploaded.')
        } catch {
          uploadFailed = true
          throw new Error('upload')
        }
        row[imageField] = uploadedUrl
      } else if (imageField && !editing?.id) {
        throw new Error('missing image')
      }

      setProgress('Saving item…')
      notify('info', 'Saving item…')
      const request = editing?.id
        ? supabase.from(table).update(row).eq('id', editing.id)
        : supabase.from(table).insert({
          ...row,
          sort_order: Math.max(0, ...items.map((item) => item.sort_order ?? 0)) + 1,
        })
      const { error } = await request
      if (error) throw new Error('save')
    } catch {
      if (uploadedUrl) {
        try {
          await removeImages([uploadedUrl])
        } catch {
          // The original save failure remains the useful feedback.
        }
      }
      notify('error', uploadFailed
        ? 'We couldn’t upload that image. Try another image under 200 KB.'
        : 'We couldn’t save this item. Check the required fields and try again.')
      setBusy(false)
      setProgress('')
      return
    }

    const warnings = []
    const oldImage = imageField && editing?.[imageField]
    if (uploadedUrl && oldImage) {
      try {
        await removeImages([oldImage])
      } catch {
        warnings.push('The previous image may remain in storage.')
      }
    }
    setEditing(null)
    try {
      await onChanged()
    } catch {
      warnings.push('Refresh the dashboard to load the latest content.')
    }
    notify(warnings.length ? 'error' : 'success', warnings.length
      ? `Item saved, but a follow-up needs attention. ${warnings.join(' ')}`
      : 'Item saved.')
    setBusy(false)
    setProgress('')
  }

  const move = async (index, step) => {
    const target = index + step
    if (target < 0 || target >= ordered.length || busy) return
    const reordered = [...ordered]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBusy(true)
    setProgress('Saving list order…')
    notify('info', 'Saving list order…')
    let committed = false
    try {
      const results = await Promise.all(reordered.map((item, position) =>
        supabase.from(table).update({ sort_order: position + 1 }).eq('id', item.id)))
      if (results.some((result) => result.error)) throw new Error('order')
      committed = true
      await onChanged()
      notify('success', 'List order saved.')
    } catch {
      notify('error', committed
        ? 'The order was saved, but the list could not refresh. Use Refresh to reload it.'
        : 'We couldn’t save the new order. Check your connection and try again.')
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  const remove = async (item) => {
    setBusy(true)
    setProgress('Deleting item…')
    try {
      const { error } = await supabase.from(table).delete().eq('id', item.id)
      if (error) throw new Error('delete')
    } catch {
      notify('error', 'We couldn’t delete this item. Check your connection and try again.')
      setBusy(false)
      setProgress('')
      return
    }

    const warnings = []
    if (imageField && item[imageField]) {
      try {
        await removeImages([item[imageField]])
      } catch {
        warnings.push('The image may remain in storage.')
      }
    }
    try {
      await onChanged()
    } catch {
      warnings.push('Refresh the dashboard to load the latest content.')
    }
    notify(warnings.length ? 'error' : 'success', warnings.length
      ? `Item deleted, but a follow-up needs attention. ${warnings.join(' ')}`
      : 'Item deleted.')
    setBusy(false)
    setProgress('')
  }

  const startDelete = (item) => {
    const label = item.title || item.name || item.label || item.value || 'this item'
    setConfirmation({ kind: 'delete', label, item })
  }

  const startReorder = (index, step, item) => {
    setConfirmation({
      kind: 'reorder',
      label: item.title || item.name || 'this item',
      index,
      step,
    })
  }

  return (
    <section className="space-y-5">
      {busy && <ProgressStatus>{progress || 'Saving item…'}</ProgressStatus>}
      {editing ? (
        <form key={editing.id ?? 'new'} onSubmit={(event) => {
          event.preventDefault()
          setConfirmation({
            kind: 'save',
            label: editing.id ? (editing.title || editing.name || 'this item') : 'this item',
            formData: new FormData(event.currentTarget),
          })
        }} className={`${card} space-y-6 p-5 sm:p-7`}>
          <div>
            <h2 className="font-serif text-3xl">{editing.id ? 'Edit item' : 'Add an item'}</h2>
            <p className="mt-1 text-sm text-stone-600">Changes appear on the public website after saving.</p>
          </div>
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-4 text-sm font-semibold">Content details</legend>
            {fields.map((field) => (
              <div key={field.name} className={field.multiline ? 'sm:col-span-2' : ''}>
                <label htmlFor={`managed-${field.name}`} className={fieldLabel}>{field.label}</label>
                {field.multiline
                  ? <textarea id={`managed-${field.name}`} name={field.name} rows={4} required={field.required}
                    maxLength={field.maxLength} defaultValue={editing[field.name] ?? ''} disabled={busy} className={input} />
                  : <input id={`managed-${field.name}`} name={field.name} required={field.required}
                    maxLength={field.maxLength} defaultValue={editing[field.name] ?? ''} disabled={busy} className={input} />}
              </div>
            ))}
          </fieldset>
          {imageField && (
            <ImagePicker name="image" label={imageField === 'photo_url' ? 'Person photo' : 'Slide image'}
              currentUrls={editing[imageField] ? [editing[imageField]] : []} required={!editing.id} disabled={busy} />
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" disabled={busy} className={primaryButton}><FiSave aria-hidden="true" />Save item</button>
            <button type="button" disabled={busy} onClick={() => setEditing(null)} className={button}><FiX aria-hidden="true" />Cancel</button>
          </div>
        </form>
      ) : (
        <div className={`${card} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className="font-serif text-2xl">Manage items</h2>
            <p className="mt-1 text-sm text-stone-600">Add, edit, remove, or change the display order.</p>
          </div>
          <button type="button" disabled={busy} onClick={() => setEditing({})} className={primaryButton}><FiPlus aria-hidden="true" />Add item</button>
        </div>
      )}

      {!ordered.length && !editing && (
        <div className={`${card} p-8 text-center`}>
          <h3 className="font-serif text-2xl">Nothing here yet</h3>
          <p className="mt-2 text-sm text-stone-600">Add the first item to make this section appear on the public site.</p>
        </div>
      )}
      <div className="space-y-3">
        {ordered.map((item, index) => (
          <article key={item.id} className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
            {imageField && item[imageField] && <img src={item[imageField]} alt="" className="h-20 w-20 shrink-0 border border-stone-300 object-cover" />}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{item.title || item.name || item.label || item.value}</h3>
              <p className="mt-1 text-sm text-stone-600">{item.description || item.role || item.location || ''}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button type="button" disabled={busy || index === 0} onClick={() => startReorder(index, -1, item)}
                aria-label={`Move ${item.title || item.name || 'item'} up`} className={button}><FiArrowUp aria-hidden="true" />Move up</button>
              <button type="button" disabled={busy || index === ordered.length - 1} onClick={() => startReorder(index, 1, item)}
                aria-label={`Move ${item.title || item.name || 'item'} down`} className={button}><FiArrowDown aria-hidden="true" />Move down</button>
              <button type="button" disabled={busy} onClick={() => setEditing(item)} className={button}><FiEdit2 aria-hidden="true" />Edit</button>
              <button type="button" disabled={busy} onClick={() => startDelete(item)} className={button}><FiTrash2 aria-hidden="true" />Delete</button>
            </div>
          </article>
        ))}
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => {
          const current = confirmation
          setConfirmation(null)
          if (current.kind === 'delete') void remove(current.item)
          else if (current.kind === 'reorder') void move(current.index, current.step)
          else void save(current.formData)
        }} />
    </section>
  )
}

function SkeletonCard() {
  return <div className={`${card} space-y-4 p-5`} aria-hidden="true">
    <div className="h-4 w-1/2 motion-safe:animate-pulse bg-stone-200" />
    <div className="h-10 w-1/3 motion-safe:animate-pulse bg-stone-200" />
  </div>
}

function countTopValues(events, matches, getKey) {
  const counts = new Map()
  for (const event of events) {
    if (!matches(event)) continue
    const key = getKey(event)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()].sort((first, second) => second[1] - first[1]).slice(0, 10)
}

function VisitorsPanel({ events, loading, error, deleting, onRefresh, onDelete }) {
  const dailyCounts = new Map()
  for (const event of events) {
    if (event.event !== 'page_view') continue
    const day = event.created_at.slice(0, 10)
    dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1)
  }
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(today)
    date.setUTCDate(today.getUTCDate() - 29 + index)
    const key = date.toISOString().slice(0, 10)
    return [key, dailyCounts.get(key) ?? 0]
  })
  const maxDaily = Math.max(1, ...days.map(([, count]) => count))
  const pages = countTopValues(events, (event) => event.event === 'page_view', (event) => event.path)
  const clicks = countTopValues(events, (event) => event.event === 'click', (event) => event.label)
  const cities = countTopValues(events, (event) => Boolean(event.city || event.country),
    (event) => event.city
      ? [event.city, event.country].filter(Boolean).join(', ')
      : event.country)
  const clickNames = {
    whatsapp: 'WhatsApp',
    view_projects: 'View projects',
    contact: 'Contact',
    project_card: 'Project cards',
  }

  const list = (title, rows, label) => (
    <section className={`${card} p-5`}>
      <h3 className="font-serif text-2xl">{title}</h3>
      {rows.length ? (
        <ol className="mt-4 space-y-3">
          {rows.map(([name, count]) => (
            <li key={name} className="flex items-start justify-between gap-4 text-sm">
              <span className="min-w-0 break-all text-stone-700">{label(name)}</span>
              <span className="shrink-0 font-semibold">{count}</span>
            </li>
          ))}
        </ol>
      ) : <p className="mt-4 text-sm text-stone-600">No data in this period.</p>}
    </section>
  )

  return (
    <section className="space-y-5">
      <div className={`${card} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <h2 className="font-serif text-2xl">Visitor analytics</h2>
          <p className="mt-1 text-sm text-stone-600">Consent-based events from the last 30 days. No IP addresses or form contents are stored.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={loading} onClick={onRefresh} className={button}>
            {loading ? <Spinner label="Loading visitor analytics" /> : <FiRefreshCw aria-hidden="true" />}Refresh
          </button>
          <button type="button" disabled={loading || deleting}
            onClick={onDelete} className={button}>
            {deleting ? <Spinner label="Deleting visitor analytics" /> : <FiTrash2 aria-hidden="true" />}Delete all
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading ? <SkeletonCard /> : (
        <>
          <section className={`${card} p-5`}>
            <h3 className="font-serif text-2xl">Page views per day</h3>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {days.map(([day, count]) => (
                <div key={day} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-xs">
                  <time dateTime={day} className="text-stone-600">{day}</time>
                  <div className="h-3 bg-stone-100">
                    <div className="h-full bg-stone-800" style={{ width: `${(count / maxDaily) * 100}%` }} />
                  </div>
                  <span className="text-right font-semibold">{count}</span>
                </div>
              ))}
            </div>
          </section>
          <div className="grid gap-5 lg:grid-cols-3">
            {list('Top pages', pages, (path) => path)}
            {list('Top clicks', clicks, (name) => clickNames[name] ?? name)}
            {list('Top cities', cities, (name) => name)}
          </div>
        </>
      )}
    </section>
  )
}

function AccountSettings({ user, onUserUpdated, notify }) {
  const [profileName, setProfileName] = useState(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '')
  const [avatarUrl, setAvatarUrl] = useState(user?.user_metadata?.avatar_url ?? '')
  const [profileEditing, setProfileEditing] = useState(false)
  const [emailEditing, setEmailEditing] = useState(false)
  const [passwordEditing, setPasswordEditing] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busyAction, setBusyAction] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [pendingAction, setPendingAction] = useState(null)

  const updateProfile = async (action) => {
    setBusyAction('profile')
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { full_name: action.name, avatar_url: action.avatarUrl || null },
      })
      if (error || !data.user) throw new Error('profile')
      setProfileName(action.name)
      setAvatarUrl(action.avatarUrl)
      onUserUpdated(data.user)
      setProfileEditing(false)
      notify('success', 'Your profile was updated.')
    } catch {
      notify('error', 'Your profile could not be updated. Check your connection and try again.')
    } finally {
      setBusyAction('')
    }
  }

  const updateEmail = async (action) => {
    setBusyAction('email')
    try {
      const { user: updatedUser } = await changeOwnAdminEmail(action.email, action.password)
      let refreshedUser = null
      let refreshFailed = false
      try {
        const { data, error } = await supabase.auth.refreshSession()
        refreshedUser = data.session?.user ?? null
        refreshFailed = Boolean(error) || !refreshedUser
        if (error) console.error('Email updated but the Supabase session could not be refreshed:', error.message)
      } catch (error) {
        refreshFailed = true
        console.error('Email updated but the Supabase session refresh failed:', error)
      }
      onUserUpdated({
        ...user,
        ...(refreshedUser ?? {}),
        ...updatedUser,
        email: updatedUser.email,
      })
      setNewEmail('')
      setEmailPassword('')
      setEmailEditing(false)
      notify('success', refreshFailed
        ? 'Email updated. Refresh the page if your session still shows the previous email.'
        : 'Email updated.')
    } catch (error) {
      setEmailPassword('')
      notify('error', error instanceof Error ? error.message : 'Email could not be changed. Try again.')
    } finally {
      setBusyAction('')
    }
  }

  const updatePassword = async (action) => {
    setBusyAction('password')
    try {
      const { error: verificationError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: action.currentPassword,
      })
      if (verificationError) throw new Error('verify-password')
      const { error } = await supabase.auth.updateUser({ password: action.password })
      if (error) throw new Error('password')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordEditing(false)
      notify('success', 'Your password was changed.')
    } catch {
      notify('error', 'Password could not be changed. Verify your current password and try again.')
    } finally {
      setBusyAction('')
    }
  }

  const requestConfirmation = (action, label) => {
    setPendingAction(action)
    setConfirmation({ kind: 'save', label })
  }

  const runPendingAction = () => {
    const action = pendingAction
    setConfirmation(null)
    setPendingAction(null)
    if (action?.type === 'profile') void updateProfile(action)
    if (action?.type === 'password') void updatePassword(action)
  }

  const submitProfile = (event) => {
    event.preventDefault()
    const name = profileName.trim()
    const rawAvatarUrl = avatarUrl.trim()
    if (name.length < 2 || name.length > 100) {
      notify('error', 'Enter a profile name between 2 and 100 characters.')
      return
    }

    let normalizedAvatarUrl = ''
    if (rawAvatarUrl) {
      try {
        const parsed = new URL(rawAvatarUrl)
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('scheme')
        normalizedAvatarUrl = parsed.href
      } catch {
        notify('error', 'Enter a valid image URL beginning with http:// or https://.')
        return
      }
    }

    requestConfirmation({ type: 'profile', name, avatarUrl: normalizedAvatarUrl }, 'your account profile')
  }

  const submitEmail = (event) => {
    event.preventDefault()
    const email = newEmail.trim()
    if (!user?.email || email.toLowerCase() === user.email.toLowerCase()) {
      notify('error', 'Enter a different sign-in email address.')
      return
    }
    void updateEmail({ email, password: emailPassword })
  }

  const submitPassword = (event) => {
    event.preventDefault()
    if (newPassword.length < 8) {
      notify('error', 'Your new password must have at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      notify('error', 'The new passwords do not match.')
      return
    }
    requestConfirmation({
      type: 'password',
      currentPassword,
      password: newPassword,
    }, 'your account password')
  }

  return (
    <section className="space-y-5">
      <div className={`${card} p-5 sm:p-6`}>
        <h2 className="font-serif text-2xl">Your account</h2>
        <p className="mt-1 text-sm text-stone-600">Manage your profile and sign-in credentials. These changes apply only to your account.</p>
        <p className="mt-4 text-sm"><span className="font-semibold">Signed in as:</span> {user?.email}</p>
      </div>

      <form onSubmit={submitProfile} className={`${card} space-y-5 p-5 sm:p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {avatarUrl
            ? <img src={avatarUrl} alt="" className="h-16 w-16 rounded-full border border-stone-300 object-cover" />
            : <div aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full border border-stone-300 font-serif text-2xl">{profileName.trim().slice(0, 1).toUpperCase() || 'A'}</div>}
          <div>
            <h3 className="font-serif text-xl">Profile</h3>
            <p className="text-sm text-stone-600">Your name and optional profile image URL.</p>
          </div>
          {!profileEditing && <button type="button" onClick={() => setProfileEditing(true)} className={`${button} sm:ml-auto`}><FiEdit2 aria-hidden="true" />Edit profile</button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="account-profile-name" className={fieldLabel}>Profile name</label>
            <input id="account-profile-name" value={profileName} onChange={(event) => setProfileName(event.target.value)}
              className={input} maxLength={100} disabled={!profileEditing || busyAction === 'profile'} />
          </div>
          <div>
            <label htmlFor="account-avatar-url" className={fieldLabel}>Avatar image URL</label>
            <input id="account-avatar-url" type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)}
              className={input} maxLength={1000} placeholder="https://…" disabled={!profileEditing || busyAction === 'profile'} />
          </div>
        </div>
        {profileEditing && (
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={primaryButton} disabled={busyAction === 'profile'}>
              {busyAction === 'profile' ? <Spinner label="Saving profile" /> : <FiSave aria-hidden="true" />}Save profile
            </button>
            <button type="button" className={button} disabled={busyAction === 'profile'}
              onClick={() => {
                setProfileName(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '')
                setAvatarUrl(user?.user_metadata?.avatar_url ?? '')
                setProfileEditing(false)
              }}>
              <FiX aria-hidden="true" />Cancel
            </button>
          </div>
        )}
      </form>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={submitEmail} className={`${card} space-y-4 p-5 sm:p-6`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl">Change email</h3>
              <p className="mt-1 text-sm text-stone-600">Your current password is checked before the email changes immediately.</p>
            </div>
            {!emailEditing && <button type="button" onClick={() => setEmailEditing(true)} className={button}><FiEdit2 aria-hidden="true" />Edit email</button>}
          </div>
          <p className="text-sm"><span className="font-semibold">Current email:</span> {user?.email}</p>
          {emailEditing && (
            <>
              <div>
                <label htmlFor="account-new-email" className={fieldLabel}>New email</label>
                <input id="account-new-email" type="email" autoComplete="email" required maxLength={100}
                  value={newEmail} onChange={(event) => setNewEmail(event.target.value)} className={input} disabled={busyAction === 'email'} />
              </div>
              <div>
                <label htmlFor="account-email-password" className={fieldLabel}>Current password</label>
                <input id="account-email-password" type="password" autoComplete="current-password" required
                  value={emailPassword} onChange={(event) => setEmailPassword(event.target.value)} className={input} disabled={busyAction === 'email'} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={primaryButton} disabled={busyAction === 'email'}>
                  {busyAction === 'email' ? <Spinner label="Updating email" /> : <FiMail aria-hidden="true" />}Update email
                </button>
                <button type="button" className={button} disabled={busyAction === 'email'}
                  onClick={() => { setNewEmail(''); setEmailPassword(''); setEmailEditing(false) }}>
                  <FiX aria-hidden="true" />Cancel
                </button>
              </div>
            </>
          )}
        </form>

        <form onSubmit={submitPassword} className={`${card} space-y-4 p-5 sm:p-6`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl">Change password</h3>
              <p className="mt-1 text-sm text-stone-600">Choose a new password of at least 8 characters.</p>
            </div>
            {!passwordEditing && <button type="button" onClick={() => setPasswordEditing(true)} className={button}><FiEdit2 aria-hidden="true" />Edit password</button>}
          </div>
          {passwordEditing && (
            <>
              <div>
                <label htmlFor="account-current-password" className={fieldLabel}>Current password</label>
                <input id="account-current-password" type="password" autoComplete="current-password" required
                  value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={input} disabled={busyAction === 'password'} />
              </div>
              <div>
                <label htmlFor="account-new-password" className={fieldLabel}>New password</label>
                <input id="account-new-password" type="password" autoComplete="new-password" required minLength={8}
                  value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={input} disabled={busyAction === 'password'} />
              </div>
              <div>
                <label htmlFor="account-confirm-password" className={fieldLabel}>Confirm new password</label>
                <input id="account-confirm-password" type="password" autoComplete="new-password" required minLength={8}
                  value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={input} disabled={busyAction === 'password'} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={primaryButton} disabled={busyAction === 'password'}>
                  {busyAction === 'password' ? <Spinner label="Updating password" /> : <FiSave aria-hidden="true" />}Update password
                </button>
                <button type="button" className={button} disabled={busyAction === 'password'}
                  onClick={() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setPasswordEditing(false) }}>
                  <FiX aria-hidden="true" />Cancel
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      <ConfirmDialog confirmation={confirmation} onClose={() => { setConfirmation(null); setPendingAction(null) }}
        onConfirm={runPendingAction} />
    </section>
  )
}

function AdminsPanel({ user, notify }) {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [addAdminEditing, setAddAdminEditing] = useState(false)
  const [email, setEmail] = useState('')
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [busyAction, setBusyAction] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [pendingAction, setPendingAction] = useState(null)

  const loadAdmins = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const result = await listAdminAccounts()
      setAdmins(result.admins ?? [])
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Admin accounts could not be loaded.'
      setLoadError(message)
      notify('error', message)
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadAdmins() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadAdmins])

  const runPendingAction = async () => {
    const action = pendingAction
    setConfirmation(null)
    setPendingAction(null)
    if (!action) return

    setBusyAction(action.type)
    try {
      if (action.type === 'create') {
        await createAdminAccount(action.email, action.temporaryPassword)
        setEmail('')
        setTemporaryPassword('')
        setAddAdminEditing(false)
        notify('success', `Admin account created for ${action.email}.`)
      } else {
        await removeAdminAccount(action.userId)
        notify('success', `Admin access removed for ${action.email}. Their sign-in account was not deleted.`)
      }
      await loadAdmins()
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'The admin account change could not be completed.')
    } finally {
      setBusyAction('')
    }
  }

  const submitInvite = (event) => {
    event.preventDefault()
    requestConfirmation({
      type: 'create',
      email: email.trim(),
      temporaryPassword,
    }, email.trim())
  }

  const requestConfirmation = (action, label) => {
    setPendingAction(action)
    setConfirmation({
      kind: action.type === 'create' ? 'create_admin' : 'remove_admin',
      email: label,
    })
  }

  return (
    <section className="space-y-5">
      <div className={`${card} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
        <div>
          <h2 className="font-serif text-2xl">Admin accounts</h2>
          <p className="mt-1 text-sm text-stone-600">Manage users listed in the existing admins table. Removing access does not delete their sign-in account.</p>
        </div>
        <button type="button" className={button} disabled={loading || Boolean(busyAction)} onClick={() => { void loadAdmins() }}>
          {loading ? <Spinner label="Loading admins" /> : <FiRefreshCw aria-hidden="true" />}Refresh admins
        </button>
      </div>

      {addAdminEditing ? (
        <form onSubmit={submitInvite} className={`${card} space-y-4 p-5 sm:p-6`}>
          <div>
            <h3 className="font-serif text-xl">Add an admin</h3>
            <p className="mt-1 text-sm text-stone-600">Creates a confirmed Supabase Auth account and adds it to the admins table. Share the temporary password securely with the new admin.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-admin-email" className={fieldLabel}>Email</label>
              <input id="new-admin-email" type="email" autoComplete="email" required maxLength={254}
                value={email} onChange={(event) => setEmail(event.target.value)} className={input} disabled={Boolean(busyAction)} />
            </div>
            <div>
              <label htmlFor="new-admin-password" className={fieldLabel}>Temporary password</label>
              <input id="new-admin-password" type="password" autoComplete="new-password" required minLength={4} maxLength={128}
                value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)}
                className={input} disabled={Boolean(busyAction)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={primaryButton} disabled={Boolean(busyAction)}>
              <FiPlus aria-hidden="true" />Add admin
            </button>
            <button type="button" className={button} disabled={Boolean(busyAction)}
              onClick={() => { setEmail(''); setTemporaryPassword(''); setAddAdminEditing(false) }}>
              <FiX aria-hidden="true" />Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className={primaryButton} disabled={Boolean(busyAction)}
          onClick={() => setAddAdminEditing(true)}>
          <FiPlus aria-hidden="true" />Add a new admin
        </button>
      )}

      {loadError && (
        <div className={`${card} space-y-3 p-5`}>
          <p role="alert" className="text-sm text-red-700">{loadError}</p>
          <button type="button" className={button} disabled={loading} onClick={() => { void loadAdmins() }}>
            <FiRefreshCw aria-hidden="true" />Try again
          </button>
        </div>
      )}

      <section className="space-y-3" aria-label="Current administrators">
        <h3 className="font-serif text-xl">Current admins</h3>
        {loading ? <SkeletonCard /> : !admins.length ? (
          <div className={`${card} p-5 text-sm text-stone-600`}>No admin accounts were returned.</div>
        ) : admins.map((admin) => {
          const isCurrentUser = admin.user_id === user?.id
          return (
            <article key={admin.user_id} className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between`}>
              <div className="min-w-0">
                <p className="truncate font-semibold">{admin.full_name || admin.email || admin.user_id}</p>
                <p className="mt-1 truncate text-sm text-stone-600">{admin.email || 'No email address returned'}</p>
              </div>
              <div className="flex items-center gap-2">
                {isCurrentUser && <span className="text-xs font-semibold uppercase tracking-wide text-stone-600">You</span>}
                <button type="button" className={button} disabled={isCurrentUser || Boolean(busyAction)}
                  aria-label={isCurrentUser ? 'You cannot remove your own admin access' : `Remove admin access for ${admin.email}`}
                  onClick={() => requestConfirmation({ type: 'remove', userId: admin.user_id, email: admin.email }, admin.email)}>
                  <FiTrash2 aria-hidden="true" />{isCurrentUser ? 'Current admin' : 'Remove admin'}
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <ConfirmDialog confirmation={confirmation}
        onClose={() => { setConfirmation(null); setPendingAction(null) }}
        onConfirm={() => { void runPendingAction() }} />
    </section>
  )
}

function Dashboard({ user, onUserUpdated, notify, onLogout, loggingOut }) {
  const { refresh: refreshPublic } = useSiteContent()
  const [tab, setTab] = useState('Enquiries')
  const [projects, setProjects] = useState([])
  const [contacts, setContacts] = useState([])
  const [settings, setSettings] = useState(null)
  const [services, setServices] = useState([])
  const [stats, setStats] = useState([])
  const [heroSlides, setHeroSlides] = useState([])
  const [teamMembers, setTeamMembers] = useState([])
  const [journalPosts, setJournalPosts] = useState([])
  const [visitorEvents, setVisitorEvents] = useState([])
  const [visitorLoading, setVisitorLoading] = useState(false)
  const [visitorError, setVisitorError] = useState('')
  const [visitorDeleteBusy, setVisitorDeleteBusy] = useState(false)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [editingProject, setEditingProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [statusAction, setStatusAction] = useState(null)
  const [enquiryDeleteAction, setEnquiryDeleteAction] = useState(null)
  const [projectDeleteBusy, setProjectDeleteBusy] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const drawerPanel = useRef(null)
  const drawerTrigger = useRef(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const results = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('contacts').select('*').order('created_at', { ascending: false }),
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('services').select('*').order('sort_order'),
        supabase.from('stats').select('*').order('sort_order'),
        supabase.from('hero_slides').select('*').order('sort_order'),
        supabase.from('team_members').select('*').order('sort_order'),
        supabase.from('journal_posts').select('*').order('created_at', { ascending: false }),
      ])
      const [projectRows, contactRows, site, serviceRows, statRows, slides, people, posts] = results
      setProjects(projectRows.data ?? [])
      setContacts(contactRows.data ?? [])
      setSettings(site.data ?? null)
      setServices(serviceRows.data ?? [])
      setStats(statRows.data ?? [])
      setHeroSlides(slides.data ?? [])
      setTeamMembers(people.data ?? [])
      setJournalPosts(posts.data ?? [])
      const failed = results.some((result) => result.error) || (!site.data && !site.error)
      setLoadError(failed)
      if (failed && !silent) notify('error', 'Dashboard data couldn’t load. Check your connection, then use Refresh to try again.')
      return !failed
    } catch {
      setLoadError(true)
      if (!silent) notify('error', 'Dashboard data couldn’t load. Check your connection, then use Refresh to try again.')
      return false
    } finally {
      if (!silent) setLoading(false)
    }
  }, [notify])

  const loadVisitors = useCallback(async () => {
    setVisitorLoading(true)
    setVisitorError('')
    try {
      const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      const pageSize = 1000
      const rows = []
      for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase.from('analytics_events')
          .select('event,path,label,city,country,created_at')
          .gte('created_at', cutoff)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + pageSize - 1)
        if (error) throw new Error('analytics')
        rows.push(...(data ?? []))
        if (!data || data.length < pageSize) break
      }
      setVisitorEvents(rows)
    } catch {
      setVisitorError('Visitor analytics could not be loaded. Check admin access and try again.')
    } finally {
      setVisitorLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab !== 'Visitors') return undefined
    const timer = window.setTimeout(() => { void loadVisitors() }, 0)
    return () => window.clearTimeout(timer)
  }, [tab, loadVisitors])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    const interval = window.setInterval(() => { void load(true) }, 30000)
    return () => {
      window.clearTimeout(timer)
      window.clearInterval(interval)
    }
  }, [load])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const panel = drawerPanel.current
    const focusable = panel?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])')
    focusable?.[0]?.focus()

    const trapTab = (event) => {
      if (event.key !== 'Tab' || !focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
        drawerTrigger.current?.focus()
      }
    }
    window.addEventListener('keydown', trapTab)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', trapTab)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [drawerOpen])

  const refreshContent = async () => {
    const loaded = await load(true)
    await refreshPublic()
    if (!loaded) throw new Error('refresh')
  }

  const saveSettings = async (values) => {
    const { data, error } = await supabase.from('site_settings')
      .update(values)
      .eq('id', 1)
      .select('*')
      .maybeSingle()
    if (error || !data) throw new Error('save')
    setSettings(data)
    try {
      await refreshContent()
      return true
    } catch {
      return false
    }
  }

  const setStatus = async (id, status) => {
    setStatusAction(id)
    notify('info', 'Updating enquiry status…')
    try {
      const { error } = await supabase.from('contacts').update({ status }).eq('id', id)
      if (error) throw new Error('status')
      notify('success', 'Enquiry status updated.')
      try {
        await refreshContent()
      } catch {
        notify('error', 'The status was updated, but the dashboard could not refresh. Use Refresh to reload it.')
      }
    } catch {
      notify('error', 'We couldn’t update this enquiry. Check your connection and try again.')
    } finally {
      setStatusAction(null)
    }
  }

  const deleteEnquiry = async (contact) => {
    if (enquiryDeleteAction) return
    setEnquiryDeleteAction(contact.id)
    notify('info', 'Deleting enquiry…')
    try {
      const { error } = await supabase.from('contacts').delete().eq('id', contact.id)
      if (error) throw new Error('delete-enquiry')
      setContacts((current) => current.filter((item) => item.id !== contact.id))
      notify('success', 'Enquiry deleted.')
    } catch {
      notify('error', 'We couldn’t delete this enquiry. Check your connection and try again.')
    } finally {
      setEnquiryDeleteAction(null)
    }
  }

  const removeProject = async (project) => {
    if (projectDeleteBusy) return
    setProjectDeleteBusy(true)
    try {
      const { error } = await supabase.from('projects').delete().eq('id', project.id)
      if (error) throw new Error('delete')
    } catch {
      notify('error', 'We couldn’t delete this project. Check your connection and try again.')
      setProjectDeleteBusy(false)
      return
    }

    const warnings = []
    try {
      await removeImages([project.image_url, ...(project.gallery ?? [])])
    } catch {
      warnings.push('Project images may remain in storage.')
    }
    try {
      await refreshContent()
    } catch {
      warnings.push('Refresh the dashboard to load the latest content.')
    }
    notify(warnings.length ? 'error' : 'success', warnings.length
      ? `Project deleted, but a follow-up needs attention. ${warnings.join(' ')}`
      : 'Project deleted.')
    setProjectDeleteBusy(false)
  }

  const deleteAllVisitorAnalytics = async () => {
    if (visitorDeleteBusy) return
    setVisitorDeleteBusy(true)
    try {
      const { error } = await supabase.from('analytics_events').delete().not('id', 'is', null)
      if (error) throw new Error('analytics-delete')
      setVisitorEvents([])
      setVisitorError('')
      notify('success', 'All visitor analytics were deleted.')
    } catch {
      notify('error', 'Visitor analytics could not be deleted. Check admin access and try again.')
    } finally {
      setVisitorDeleteBusy(false)
    }
  }

  const tabs = ['Enquiries', 'Visitors', 'Projects', 'Journal', 'Company', 'About', 'What we do', 'Experience', 'Home slides', 'People', 'Account', 'Admins']
  const pageTitles = {
    Enquiries: 'Enquiries',
    Visitors: 'Visitors',
    Projects: 'Projects',
    Journal: 'Journal',
    Company: 'Company details',
    About: 'About the studio',
    'What we do': 'What we do',
    Experience: 'Experience',
    'Home slides': 'Home slides',
    People: 'People',
    Account: 'Account settings',
    Admins: 'Admin accounts',
  }
  const countStats = [
    ['New enquiries', contacts.filter((contact) => contact.status === 'new').length],
    ['All enquiries', contacts.length],
    ['Projects', projects.length],
    ['People', teamMembers.length],
  ]
  const visibleContacts = contacts.filter((contact) => {
    const matchesStatus = filter === 'all' || contact.status === filter
    const text = [contact.name, contact.email, contact.phone, contact.message, contact.project_type]
      .filter(Boolean).join(' ').toLowerCase()
    return matchesStatus && text.includes(query.trim().toLowerCase())
  })

  const selectTab = (name) => {
    setTab(name)
    setDrawerOpen(false)
    if (drawerOpen) drawerTrigger.current?.focus()
    setEditingProject(null)
  }

  const navigation = (mobile = false) => (
    <nav aria-label={mobile ? 'Admin menu' : 'Admin sections'} className="space-y-2">
      {tabs.map((name) => (
        <button key={name} type="button" aria-current={tab === name ? 'page' : undefined}
          onClick={() => selectTab(name)}
          className={`w-full px-4 py-3 text-left text-sm font-semibold text-black motion-safe:transition-transform motion-safe:active:translate-y-px ${tab === name ? 'border-2 border-black bg-white font-bold underline underline-offset-4' : 'border border-stone-300 bg-white hover:underline'}`}>
          {(() => {
            const TabIcon = tabIcons[name]
            return <TabIcon aria-hidden="true" className="mr-3 inline" />
          })()}
          {name}
        </button>
      ))}
    </nav>
  )

  const deleteCurrentProject = (project) => {
    setConfirmation({ kind: 'delete', label: project.title || 'this project', project })
  }

  const confirmStatusChange = (contact, status) => {
    setConfirmation({ kind: 'status', label: contact.name || 'this enquiry', contact, status })
  }

  const confirmEnquiryDeletion = (contact) => {
    setConfirmation({ kind: 'delete_enquiry', label: contact.name || 'this enquiry', contact })
  }

  const tabIcons = {
    Enquiries: FiMail,
    Visitors: FiBarChart2,
    Projects: FiImage,
    Journal: FiBookOpen,
    Company: FiHome,
    About: FiUsers,
    'What we do': FiBriefcase,
    Experience: FiBarChart2,
    'Home slides': FiImage,
    People: FiUsers,
    Account: FiUsers,
    Admins: FiUsers,
  }

  return (
    <div className="min-h-screen bg-stone-100">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 flex-col overflow-y-auto border-r border-stone-300 bg-white p-6 lg:flex">
        <div className="mb-8 flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-auto" />
          <div className="min-w-0">
            <p className="truncate font-serif text-xl">{settings?.company_name ?? 'Form8 Studio'}</p>
            <p className="text-xs text-stone-600">Admin workspace</p>
          </div>
        </div>
        {navigation()}
        <p className="mt-auto border-t border-stone-200 pt-5 text-xs leading-5 text-stone-600">Studio content and enquiries</p>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 bg-stone-100 lg:hidden" role="presentation"
          onClick={() => { setDrawerOpen(false); drawerTrigger.current?.focus() }}>
          <div id="admin-mobile-menu" ref={drawerPanel} className="h-full w-[min(21rem,88vw)] overflow-y-auto border-r border-stone-300 bg-white p-5 shadow-[0_12px_30px_rgba(28,25,23,0.18)]"
            role="dialog" aria-modal="true" aria-label="Admin menu" onClick={(event) => event.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between gap-4">
              <img src={logo} alt="Form8 Studio" className="h-10 w-auto" />
              <button type="button" className={button} onClick={() => { setDrawerOpen(false); drawerTrigger.current?.focus() }}><FiX aria-hidden="true" />Close menu</button>
            </div>
            {navigation(true)}
          </div>
        </div>
      )}

      <div className="min-w-0 lg:ml-72">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-stone-300 bg-white px-4 py-3 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button ref={drawerTrigger} type="button" className={`${button} px-3 lg:hidden`} aria-expanded={drawerOpen}
              aria-controls="admin-mobile-menu" onClick={() => setDrawerOpen(true)}><FiMenu aria-hidden="true" />Menu</button>
            <h1 className="truncate font-serif text-2xl sm:text-3xl">{pageTitles[tab]}</h1>
          </div>
          <button type="button" disabled={loggingOut} onClick={onLogout} className={button}>
            {loggingOut && <Spinner label="Signing out" />}
            {!loggingOut && <FiLogOut aria-hidden="true" />}
            <span className="hidden sm:inline">{loggingOut ? 'Signing out…' : 'Log out'}</span>
            <span className="sm:hidden">{loggingOut ? '…' : 'Exit'}</span>
          </button>
        </header>

        <div className="mx-auto max-w-7xl space-y-7 p-4 sm:p-7">
          <section aria-label="Studio overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {loading
              ? [1, 2, 3, 4].map((item) => <SkeletonCard key={item} />)
              : countStats.map(([label, count]) => (
                <article key={label} className={`${card} p-4 sm:p-5`}>
                  <p className="text-sm text-stone-600">{label}</p>
                  <p className="mt-2 font-serif text-4xl sm:text-5xl">{count}</p>
                </article>
              ))}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">{settings?.company_name ?? 'Form8 Studio'} / {pageTitles[tab]}</p>
            <button type="button" disabled={loading} onClick={() => { void load(); if (tab === 'Visitors') void loadVisitors() }} className={button}>
              {loading && <Spinner label="Refreshing dashboard" />}
              {!loading && <FiRefreshCw aria-hidden="true" />}
              <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </div>

          {tab === 'Account' ? (
            <AccountSettings user={user} onUserUpdated={onUserUpdated} notify={notify} />
          ) : tab === 'Admins' ? (
            <AdminsPanel user={user} notify={notify} />
          ) : loading ? (
            <section aria-label={`Loading ${tab.toLowerCase()}`} className="space-y-4">
              <div className={`${card} h-20 motion-safe:animate-pulse bg-stone-200`} />
              <div className={`${card} h-40 motion-safe:animate-pulse bg-stone-200`} />
              <div className={`${card} h-40 motion-safe:animate-pulse bg-stone-200`} />
            </section>
          ) : loadError ? (
            <section className={`${card} space-y-4 p-6`}>
              <h2 className="font-serif text-2xl">Dashboard data is unavailable</h2>
              <p className="text-sm leading-6 text-stone-600">Check your connection and access, then refresh to try loading the admin content again.</p>
              <button type="button" onClick={() => { void load() }} className={primaryButton}><FiRefreshCw aria-hidden="true" />Try again</button>
            </section>
          ) : (
            <div className="admin-entrance space-y-6">
              {tab === 'Enquiries' && (
                <section className="space-y-4">
                  <div className={`${card} grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_14rem] sm:p-5`}>
                    <div>
                      <label htmlFor="enquiry-search" className={fieldLabel}><FiSearch aria-hidden="true" className="mr-2 inline" />Search enquiries</label>
                      <input id="enquiry-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                        placeholder="Name, email, phone, message…" className={input} />
                    </div>
                    <div>
                      <label htmlFor="enquiry-filter" className={fieldLabel}><FiFilter aria-hidden="true" className="mr-2 inline" />Status</label>
                      <select id="enquiry-filter" value={filter} onChange={(event) => setFilter(event.target.value)} className={input}>
                        <option value="all">All statuses</option>
                        <option value="new">New</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                      </select>
                    </div>
                  </div>
                  {!contacts.length ? (
                    <div className={`${card} p-8 text-center`}>
                      <h2 className="font-serif text-2xl">No enquiries yet</h2>
                      <p className="mt-2 text-sm text-stone-600">New contact form messages will appear here.</p>
                    </div>
                  ) : !visibleContacts.length ? (
                    <div className={`${card} p-8 text-center`}>
                      <h2 className="font-serif text-2xl">No matching enquiries</h2>
                      <p className="mt-2 text-sm text-stone-600">Try another search or clear the status filter.</p>
                      <button type="button" onClick={() => { setQuery(''); setFilter('all') }} className={`${button} mt-4`}><FiX aria-hidden="true" />Clear filters</button>
                    </div>
                  ) : visibleContacts.map((contact) => (
                    <article key={contact.id} className={`${card} space-y-4 p-5 sm:p-6`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h2 className="font-serif text-2xl">{contact.name}</h2>
                          <p className="mt-1 text-sm text-stone-600">{contact.project_type || 'Project enquiry'}</p>
                        </div>
                        <span className="w-fit border border-stone-400 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                          {contact.status || 'new'}
                        </span>
                      </div>
                      <p className="text-sm leading-6 text-stone-600">
                        {new Date(contact.created_at).toLocaleString()} · {contact.phone} · {contact.email}
                      </p>
                      <p className="whitespace-pre-wrap leading-7">{contact.message}</p>
                      <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-4">
                        {String(contact.phone ?? '').replace(/\D/g, '') && (
                          <a className={button} target="_blank" rel="noreferrer"
                            href={`https://wa.me/${String(contact.phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${contact.name}, thank you for contacting us.`)}`}>
                            <FaWhatsapp aria-hidden="true" />Reply on WhatsApp
                          </a>
                        )}
                        <a className={button} href={`mailto:${contact.email}`}><FiMail aria-hidden="true" />Email</a>
                        {contact.status !== 'read' && (
                          <button type="button" className={button} disabled={statusAction === contact.id}
                            onClick={() => confirmStatusChange(contact, 'read')}>
                            {statusAction === contact.id ? <Spinner /> : <FiCheck aria-hidden="true" />}Mark read
                          </button>
                        )}
                        {contact.status !== 'replied' && (
                          <button type="button" className={button} disabled={statusAction === contact.id}
                            onClick={() => confirmStatusChange(contact, 'replied')}>
                            {statusAction === contact.id ? <Spinner /> : <FiCheck aria-hidden="true" />}Mark replied
                          </button>
                        )}
                        <button type="button" className={button} disabled={enquiryDeleteAction === contact.id}
                          onClick={() => confirmEnquiryDeletion(contact)}>
                          {enquiryDeleteAction === contact.id ? <Spinner /> : <FiTrash2 aria-hidden="true" />}Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </section>
              )}

              {tab === 'Visitors' && (
                <VisitorsPanel events={visitorEvents} loading={visitorLoading} error={visitorError}
                  deleting={visitorDeleteBusy} onRefresh={() => { void loadVisitors() }}
                  onDelete={() => setConfirmation({ kind: 'delete_all_analytics', label: 'all visitor analytics' })} />
              )}

              {tab === 'Projects' && (editingProject
                ? <ProjectForm key={editingProject.id ?? 'new'} project={editingProject} notify={notify}
                  done={() => {
                    setEditingProject(null)
                    void refreshContent().catch(() => notify('error', 'Project saved, but the dashboard could not refresh. Use Refresh to load the latest content.'))
                  }} />
                : (
                  <section className="space-y-4">
                    <div className={`${card} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`}>
                      <div>
                        <h2 className="font-serif text-2xl">Project portfolio</h2>
                        <p className="mt-1 text-sm text-stone-600">Manage projects shown on the public website.</p>
                      </div>
                      <button type="button" onClick={() => setEditingProject({})} className={primaryButton}><FiPlus aria-hidden="true" />Add project</button>
                    </div>
                    {!projects.length ? (
                      <div className={`${card} p-8 text-center`}>
                        <h3 className="font-serif text-2xl">No projects yet</h3>
                        <p className="mt-2 text-sm text-stone-600">Add a project to start building the public portfolio.</p>
                      </div>
                    ) : projects.map((project) => (
                      <article key={project.id} className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
                        {project.image_url && <img src={project.image_url} alt="" className="h-24 w-24 border border-stone-300 object-cover" />}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold">{project.title}</h3>
                          <p className="mt-1 text-sm text-stone-600">{[project.category, project.location, project.year].filter(Boolean).join(' · ')}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => setEditingProject(project)} className={button}><FiEdit2 aria-hidden="true" />Edit</button>
                          <button type="button" disabled={projectDeleteBusy} onClick={() => deleteCurrentProject(project)} className={button}>
                            {projectDeleteBusy ? <Spinner /> : <FiTrash2 aria-hidden="true" />}Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </section>
                ))}

              {tab === 'Company' && settings && (
                <div className="space-y-6">
                  <SettingsForm settings={settings} fields={COMPANY_FIELDS} onSave={saveSettings} notify={notify} />
                  <CallToActionImageManager
                    settings={settings}
                    notify={notify}
                    onChanged={async (imageUrl) => {
                      setSettings((current) => current ? { ...current, cta_image_url: imageUrl } : current)
                      await refreshContent()
                    }}
                  />
                </div>
              )}
              {tab === 'Journal' && (
                <JournalManager posts={journalPosts} onChanged={refreshContent} notify={notify} />
              )}
              {tab === 'About' && settings && (
                <div className="space-y-6">
                  <SettingsForm settings={settings} fields={ABOUT_FIELDS} onSave={saveSettings} notify={notify} />
                  <AboutVideoManager
                    settings={settings}
                    notify={notify}
                    onChanged={async (videoUrl) => {
                      setSettings((current) => current ? { ...current, about_video_url: videoUrl } : current)
                      await refreshContent()
                    }}
                  />
                </div>
              )}
              {tab === 'What we do' && settings && (
                <div className="space-y-6">
                  <SettingsForm settings={settings} fields={SERVICES_TITLE_FIELDS} onSave={saveSettings} notify={notify} />
                  <ManagedList table="services" items={services} fields={[
                    { name: 'title', label: 'Service title', required: true, maxLength: 100 },
                    { name: 'description', label: 'Description', multiline: true, required: true, maxLength: 2000 },
                  ]} onChanged={refreshContent} notify={notify} />
                </div>
              )}
              {tab === 'Experience' && settings && (
                <div className="space-y-6">
                  <SettingsForm settings={settings} fields={EXPERIENCE_TITLE_FIELDS} onSave={saveSettings} notify={notify} />
                  <ManagedList table="stats" items={stats} fields={[
                    { name: 'value', label: 'Value', required: true, maxLength: 100 },
                    { name: 'label', label: 'Label', required: true, maxLength: 200 },
                  ]} onChanged={refreshContent} notify={notify} />
                </div>
              )}
              {tab === 'Home slides' && (
                <ManagedList table="hero_slides" items={heroSlides} imageField="image_url" fields={[
                  { name: 'title', label: 'Slide title', required: true, maxLength: 200 },
                  { name: 'location', label: 'Location', maxLength: 200 },
                ]} onChanged={refreshContent} notify={notify} />
              )}
              {tab === 'People' && (
                <ManagedList table="team_members" items={teamMembers} imageField="photo_url" fields={[
                  { name: 'name', label: 'Name', required: true, maxLength: 100 },
                  { name: 'role', label: 'Role', required: true, maxLength: 200 },
                  { name: 'credentials', label: 'Credentials', maxLength: 150 },
                  { name: 'bio', label: 'Biography', multiline: true, maxLength: 800 },
                ]} onChanged={refreshContent} notify={notify} />
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
        onConfirm={() => {
          const current = confirmation
          setConfirmation(null)
          if (current.kind === 'status') void setStatus(current.contact.id, current.status)
          else if (current.kind === 'delete_enquiry') void deleteEnquiry(current.contact)
          else if (current.kind === 'delete_all_analytics') void deleteAllVisitorAnalytics()
          else void removeProject(current.project)
        }} />
    </div>
  )
}

export default function Admin() {
  const [state, setState] = useState('loading')
  const [adminUser, setAdminUser] = useState(null)
  const [toast, setToast] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const toastSequence = useRef(0)

  const notify = useCallback((type, message) => {
    toastSequence.current += 1
    setToast({ id: toastSequence.current, type, message })
  }, [])
  const dismissToast = useCallback((id) => {
    setToast((current) => current?.id === id ? null : current)
  }, [])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setTimeout(async () => {
        if (!session) {
          setAdminUser(null)
          return setState((current) => current === 'denied' ? current : 'out')
        }
        setAdminUser(session.user)
        const { data: ok } = await supabase.rpc('is_admin')
        setState(ok ? 'admin' : 'denied')
        if (!ok) {
          notify('error', 'This account does not have admin access. Sign in with an approved account.')
          supabase.auth.signOut()
        } else if (event === 'SIGNED_IN') {
          notify('success', 'Signed in successfully.')
        }
      })
    })
    return () => data.subscription.unsubscribe()
  }, [notify])

  const logout = async () => {
    setLoggingOut(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw new Error('logout')
      notify('success', 'Signed out successfully.')
    } catch {
      notify('error', 'We couldn’t sign you out. Check your connection and try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-100">
      <title>Studio admin</title>
      <meta name="robots" content="noindex, nofollow" />
      <Toast toast={toast} onDismiss={dismissToast} />
      {state === 'loading'
        ? <div className="mx-auto min-h-screen max-w-5xl space-y-5 p-6" role="status" aria-label="Loading admin">
          <div className="h-12 w-48 motion-safe:animate-pulse bg-stone-200" />
          <div className="h-64 motion-safe:animate-pulse bg-stone-200" />
        </div>
        : state === 'admin'
          ? <Dashboard user={adminUser} onUserUpdated={setAdminUser} notify={notify} onLogout={logout} loggingOut={loggingOut} />
          : <Login denied={state === 'denied'} notify={notify} />}
    </main>
  )
}
