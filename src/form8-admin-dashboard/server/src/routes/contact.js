import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { Resend } from 'resend'
import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
const schema = z.object({
  name: z.string().trim().min(2).max(50),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{9,20}$/),
  email: z.email().max(100),
  message: z.string().trim().min(10).max(1000),
  type: z.enum(['Residential', 'Commercial', 'Hospitality']),
  website: z.string().max(0).optional(), // hidden spam trap
})

const router = Router()
router.post('/', rateLimit({ windowMs: 10 * 60 * 1000, limit: 5, message: { error: 'Too many messages' } }), async (req, res) => {
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Please check your details' })
  const { type, website, ...data } = parsed.data
  const { error } = await db.from('contacts').insert({ ...data, project_type: type })
  if (error) {
    console.error(error)
    return res.status(500).json({ error: 'Could not save' })
  }
  res.status(201).json({ ok: true })
  // The enquiry is already saved, so an email problem is only logged
  const result = await resend?.emails.send({
    from: process.env.MAIL_FROM || 'Form8 Studio <onboarding@resend.dev>',
    to: process.env.ARCHITECT_EMAIL,
    replyTo: data.email,
    subject: `New ${type} enquiry`,
    text: `${data.name}\n${data.phone}\n${data.email}\n\n${data.message}`,
  }).catch((e) => ({ error: e }))
  if (result?.error) console.error(result.error)
})
export default router
