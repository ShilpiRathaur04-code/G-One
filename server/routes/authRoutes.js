import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { assertAllowedFields } from '../utils/requestValidation.js'
import { publicUser, requireAuthentication } from '../middleware/authentication.js'

const router = Router()
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many access attempts. Wait a few minutes and try again.' },
})
const publicSignupRoles = ['Donor', 'Patient']

function validateCredentials(email, password) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    const error = new Error('Enter a valid email address.')
    error.status = 400
    throw error
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    const error = new Error('Password must be at least 8 characters and no more than 72 UTF-8 bytes.')
    error.status = 400
    throw error
  }
}

function regenerateSession(request) {
  return new Promise((resolve, reject) => {
    request.session.regenerate(error => error ? reject(error) : resolve())
  })
}

router.post('/signup', authRateLimit, async (request, response) => {
  assertAllowedFields(request.body, ['name', 'email', 'password', 'role'])
  const name = typeof request.body.name === 'string' ? request.body.name.trim() : ''
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = request.body.password
  const role = request.body.role
  if (name.length < 2 || name.length > 120) {
    response.status(400).json({ success: false, message: 'Name must be between 2 and 120 characters.' })
    return
  }
  validateCredentials(email, password)
  if (!publicSignupRoles.includes(role)) {
    response.status(403).json({ success: false, message: 'Hospital, Blood Bank, and Admin accounts must be provisioned by an administrator.' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({ name, email, passwordHash, role })
  await regenerateSession(request)
  request.session.userId = user._id.toString()
  await new Promise((resolve, reject) => {
    request.session.save(error => error ? reject(error) : resolve())
  })
  response.status(201).json({ success: true, user: publicUser(user) })
})

router.post('/login', authRateLimit, async (request, response) => {
  assertAllowedFields(request.body, ['email', 'password', 'role'])
  const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = request.body.password
  const selectedRole = request.body.role
  if (typeof password !== 'string' || !email) {
    response.status(400).json({ success: false, message: 'Enter your email and password.' })
    return
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    response.status(401).json({ success: false, message: 'Email, password, or selected role does not match an account.' })
    return
  }

  const user = await User.findOne({ email }).select('+passwordHash')
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false
  if (!user || !user.isActive || !passwordMatches || selectedRole !== user.role) {
    response.status(401).json({ success: false, message: 'Email, password, or selected role does not match an account.' })
    return
  }

  await regenerateSession(request)
  request.session.userId = user._id.toString()
  await new Promise((resolve, reject) => {
    request.session.save(error => error ? reject(error) : resolve())
  })

  response.json({ success: true, user: publicUser(user) })
})

router.get('/me', requireAuthentication, (request, response) => {
  response.json({ success: true, user: publicUser(request.user) })
})

router.post('/logout', (request, response, next) => {
  if (!request.session) {
    response.json({ success: true })
    return
  }
  request.session.destroy(error => {
    if (error) {
      next(error)
      return
    }
    response.clearCookie('g-one.sid', { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' })
    response.json({ success: true })
  })
})

export default router
