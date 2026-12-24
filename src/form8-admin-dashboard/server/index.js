import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import contact from './src/routes/contact.js'

const app = express()
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: process.env.ALLOWED_ORIGINS.split(',') }))
app.use(express.json({ limit: '10kb' }))
app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/contact', contact)
app.listen(process.env.PORT || 5000)
