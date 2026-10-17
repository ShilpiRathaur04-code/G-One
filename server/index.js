import 'dotenv/config'
import { execFile } from 'node:child_process'
import express from 'express'
import session from 'express-session'
import mongoose from 'mongoose'
import MongoStore from 'connect-mongo'
import cors from 'cors'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/authRoutes.js'
import Donor from './models/Donor.js'
import BloodInventoryBatch from './models/BloodInventoryBatch.js'
import BloodRequest from './models/BloodRequest.js'
import { assertAllowedFields } from './utils/requestValidation.js'
import { authorizeRoles, requireAuthentication } from './middleware/authentication.js'

const app = express()
const execFileAsync = promisify(execFile)
const port = Number(process.env.PORT || 5000)
const host = '127.0.0.1'
const mongoUri = process.env.MONGODB_URI
const sessionSecret = process.env.SESSION_SECRET
const forecastScript = fileURLToPath(new URL('./forecasting/forecast.py', import.meta.url))
const pythonExecutable = process.env.PYTHON_EXECUTABLE || (process.platform === 'win32' ? 'python' : 'python3')
const allowedOrigins = new Set((process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(origin => origin.trim()).filter(Boolean))

if (!mongoUri) {
  throw new Error('MONGODB_URI is missing. Set it in server/.env before starting the server.')
}
if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters in server/.env.')
}

app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true)
      return
    }
    const error = new Error('This origin is not allowed by the G-One API CORS policy.')
    error.status = 403
    callback(error)
  },
}))
app.use(express.json({ limit: '32kb' }))
app.use((request, response, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) && request.headers.origin && !allowedOrigins.has(request.headers.origin)) {
    response.status(403).json({ success: false, message: 'This request origin is not allowed.' })
    return
  }
  next()
})
app.use(session({
  name: 'g-one.sid',
  secret: sessionSecret,
  store: MongoStore.create({ mongoUrl: mongoUri, collectionName: 'sessions', ttl: 8 * 60 * 60 }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  },
}))
app.use('/api/auth', authRoutes)

app.get('/api/health', (request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1
  response.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected ? 'G-One API and MongoDB are healthy.' : 'G-One API is running but MongoDB is disconnected.',
    database: databaseConnected ? 'connected' : 'disconnected',
  })
})

app.get('/api/predictions/demand', requireAuthentication, async (request, response) => {
  try {
    const { stdout } = await execFileAsync(
      pythonExecutable,
      [forecastScript],
      { timeout: 20_000, maxBuffer: 1024 * 1024, windowsHide: true },
    )
    response.json(JSON.parse(stdout))
  } catch (error) {
    console.error('Demand forecast unavailable:', error.code || 'Python forecast failed')
    response.status(503).json({
      success: false,
      message: 'Sample demand forecasting is unavailable. Install Python 3 and the packages in server/forecasting/requirements.txt, and ensure Python is on PATH.',
    })
  }
})

app.get('/api/donors', requireAuthentication, authorizeRoles('Hospital', 'Blood Bank', 'Admin'), async (request, response) => {
  const donors = await Donor.find().sort({ createdAt: -1 }).lean()
  response.json(donors)
})

app.post('/api/donors', requireAuthentication, authorizeRoles('Hospital', 'Blood Bank', 'Admin'), async (request, response) => {
  assertAllowedFields(request.body, ['name', 'age', 'blood', 'phone', 'city', 'lastDonation', 'availability', 'consent'])
  const donor = await Donor.create(request.body)
  response.status(201).json(donor)
})

app.get('/api/inventory', requireAuthentication, async (request, response) => {
  const batches = await BloodInventoryBatch.find().sort({ createdAt: -1 }).lean()
  response.json(batches)
})

app.post('/api/inventory', requireAuthentication, authorizeRoles('Blood Bank', 'Admin'), async (request, response) => {
  assertAllowedFields(request.body, ['group', 'units', 'collectedOn', 'expiresOn'])
  const batch = await BloodInventoryBatch.create(request.body)
  response.status(201).json(batch)
})

app.get('/api/requests', requireAuthentication, async (request, response) => {
  const query = request.user.role === 'Patient' ? { createdBy: request.user._id } : {}
  const requests = await BloodRequest.find(query).sort({ createdAt: -1 }).lean()
  if (request.user.role === 'Donor') {
    for (const bloodRequest of requests) {
      bloodRequest.patient = 'Demo patient'
      delete bloodRequest.contactPerson
      delete bloodRequest.contactPhone
    }
  }
  response.json(requests)
})

app.post('/api/requests', requireAuthentication, authorizeRoles('Hospital', 'Patient', 'Blood Bank', 'Admin'), async (request, response) => {
  assertAllowedFields(request.body, ['patient', 'hospital', 'blood', 'units', 'city', 'urgency', 'requiredDate', 'contactPerson', 'contactPhone'])
  const requestData = { ...request.body, createdBy: request.user._id }
  if (request.user.role === 'Patient') requestData.patient = request.user.name
  const bloodRequest = await BloodRequest.create(requestData)
  const publicRequest = bloodRequest.toObject()
  delete publicRequest.createdBy
  response.status(201).json(publicRequest)
})

app.use((request, response) => {
  response.status(404).json({ success: false, message: 'Route not found.' })
})

app.use((error, request, response, _next) => {
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(Object.keys(error.errors).map(field => [field, 'Invalid value.']))
    response.status(400).json({ success: false, message: 'Validation failed.', errors: details })
    return
  }
  if (error?.code === 11000) {
    response.status(409).json({ success: false, message: 'A record with this identifier already exists.' })
    return
  }
  if (error instanceof mongoose.Error.CastError) {
    response.status(400).json({ success: false, message: 'Invalid request data.' })
    return
  }
  if (error.type === 'entity.parse.failed') {
    response.status(400).json({ success: false, message: 'Request body contains invalid JSON.' })
    return
  }
  if (error.status === 400) {
    response.status(400).json({ success: false, message: 'Invalid request.' })
    return
  }
  if (error.status === 413) {
    response.status(413).json({ success: false, message: 'Request body is too large.' })
    return
  }
  if (error.status === 403) {
    response.status(403).json({ success: false, message: error.message })
    return
  }
  console.error('Unhandled API error:', error)
  response.status(500).json({ success: false, message: 'Internal server error.' })
})

async function startServer() {
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
    const server = app.listen(port, host, () => {
      console.log(`G-One API listening at http://${host}:${port}`)
      console.log(`MongoDB connected to ${mongoose.connection.name} at ${mongoose.connection.host}`)
      console.log(`Health check: http://127.0.0.1:${port}/api/health`)
      console.log('Sessions use secure HTTP-only cookies; donor, inventory, and request routes require authenticated roles.')
    })
    for (const signal of ['SIGINT', 'SIGTERM']) {
      process.once(signal, () => {
        server.close(async () => {
          await mongoose.disconnect()
          process.exit(0)
        })
      })
    }
  } catch (error) {
    console.error('Could not connect to MongoDB. Check that MongoDB is running and MONGODB_URI is correct.')
    console.error(error.message)
    process.exitCode = 1
  }
}

startServer()
