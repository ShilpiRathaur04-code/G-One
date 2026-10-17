import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { after, before, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import User from '../models/User.js'
import { localDateString } from '../utils/dates.js'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })

const allowedRoles = ['Donor', 'Hospital', 'Patient', 'Blood Bank', 'Admin']
const serverDirectory = fileURLToPath(new URL('../', import.meta.url))
const databaseName = `g_one_test_${process.pid}_${randomBytes(6).toString('hex')}`
const credentials = new Map()
const sessions = new Map()
let baseUrl
let serverProcess
let today
let futureDate

function isolatedMongoUri() {
  const configuredUri = process.env.MONGODB_URI
  assert.ok(configuredUri, 'MONGODB_URI must be configured in server/.env')

  const uri = new URL(configuredUri)
  assert.ok(
    ['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname),
    'Backend tests only run against a local MongoDB server.',
  )
  assert.ok(['mongodb:', 'mongodb+srv:'].includes(uri.protocol), 'MONGODB_URI must use MongoDB.')
  uri.pathname = `/${databaseName}`
  return uri.toString()
}

async function findAvailablePort() {
  const probe = createServer()
  await new Promise((resolve, reject) => {
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', resolve)
  })
  const { port } = probe.address()
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()))
  return port
}

async function waitForApi() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (serverProcess.exitCode !== null) throw new Error('Test API exited before becoming ready.')
    try {
      const response = await fetch(`${baseUrl}/api/health`)
      if (response.ok) {
        const health = await response.json()
        if (health.database === 'connected') return
      }
    } catch {
      // The API may not yet be listening.
    }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error('Test API did not become ready.')
}

async function apiRequest(path, { method = 'GET', cookie, body } = {}) {
  const headers = { Origin: 'http://127.0.0.1:5173' }
  if (cookie) headers.Cookie = cookie
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function apiRawRequest(path, { method = 'POST', cookie, body } = {}) {
  const headers = { Origin: 'http://127.0.0.1:5173', 'Content-Type': 'application/json' }
  if (cookie) headers.Cookie = cookie
  return fetch(`${baseUrl}${path}`, { method, headers, body })
}

function responseCookie(response) {
  const setCookie = response.headers.get('set-cookie')
  assert.match(setCookie || '', /;\s*HttpOnly(?:;|$)/i)
  assert.match(setCookie || '', /;\s*SameSite=Strict(?:;|$)/i)
  assert.match(setCookie || '', /;\s*Path=\/(?:;|$)/i)
  const cookie = setCookie?.split(';', 1)[0]
  assert.ok(cookie, 'Authentication response should set a session cookie.')
  return cookie
}

async function signUp(role, suffix) {
  const account = {
    name: `Test ${role}`,
    email: `${suffix}-${randomBytes(8).toString('hex')}@example.test`,
    password: randomBytes(24).toString('base64url'),
    role,
  }
  const response = await apiRequest('/api/auth/signup', { method: 'POST', body: account })
  assert.equal(response.status, 201, 'Public test account should be created in the isolated database.')
  const cookie = responseCookie(response)
  credentials.set(role === 'Donor' ? 'Donor' : `${role}-${suffix}`, account)
  return cookie
}

async function login(role) {
  const account = credentials.get(role)
  assert.ok(account, `Test credentials should exist for ${role}.`)
  const response = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: account.email, password: account.password, role },
  })
  assert.equal(response.status, 200, `${role} account should log in.`)
  const payload = await response.json()
  assert.equal(payload.user.role, role)
  return responseCookie(response)
}

function donorPayload() {
  return {
    name: 'Isolated Test Donor',
    age: 35,
    blood: 'O+',
    phone: '5551234567',
    city: 'Test City',
    lastDonation: '',
    availability: 'Available',
    consent: true,
  }
}

function inventoryPayload() {
  return { group: 'A+', units: 1, collectedOn: today, expiresOn: futureDate }
}

function requestPayload(patient = 'Isolated Test Patient') {
  return {
    patient,
    hospital: 'Test Hospital',
    blood: 'O+',
    units: 1,
    city: 'Test City',
    urgency: 'Normal',
    requiredDate: today,
    contactPerson: 'Test Contact',
    contactPhone: '5551234567',
  }
}

describe('backend authentication and authorization', () => {
  before(async () => {
    const testMongoUri = isolatedMongoUri()
    await mongoose.connect(testMongoUri, { serverSelectionTimeoutMS: 5000 })
    await User.init()

    for (const role of ['Hospital', 'Blood Bank', 'Admin']) {
      const account = {
        name: `Test ${role}`,
        email: `${role.replace(/\s/g, '-').toLowerCase()}-${randomBytes(8).toString('hex')}@example.test`,
        password: randomBytes(24).toString('base64url'),
        role,
      }
      await User.create({
        name: account.name,
        email: account.email,
        passwordHash: await bcrypt.hash(account.password, 12),
        role,
      })
      credentials.set(role, account)
    }

    const port = await findAvailablePort()
    baseUrl = `http://127.0.0.1:${port}`
    serverProcess = spawn(process.execPath, ['index.js'], {
      cwd: serverDirectory,
      env: {
        ...process.env,
        MONGODB_URI: testMongoUri,
        PORT: String(port),
        SESSION_SECRET: randomBytes(48).toString('base64url'),
        NODE_ENV: 'test',
      },
      stdio: 'ignore',
    })
    await waitForApi()

    today = localDateString()
    const future = new Date()
    future.setDate(future.getDate() + 30)
    futureDate = localDateString(future)
    sessions.set('Donor', await signUp('Donor', 'donor'))
    sessions.set('Patient-one', await signUp('Patient', 'one'))
    sessions.set('Patient-two', await signUp('Patient', 'two'))
    sessions.set('Patient', sessions.get('Patient-one'))
    for (const role of ['Hospital', 'Blood Bank', 'Admin']) {
      sessions.set(role, await login(role))
    }
  })

  after(async () => {
    if (serverProcess && serverProcess.exitCode === null) {
      const exited = new Promise(resolve => serverProcess.once('exit', resolve))
      serverProcess.kill()
      await Promise.race([
        exited,
        new Promise(resolve => setTimeout(() => {
          if (serverProcess.exitCode === null) serverProcess.kill('SIGKILL')
          resolve()
        }, 3000)),
      ])
    }

    if (mongoose.connection.readyState === 1) {
      assert.ok(databaseName.startsWith('g_one_test_'), 'Only the isolated test database may be dropped.')
      await mongoose.connection.dropDatabase()
      await mongoose.disconnect()
    }
  })

  it('requires authentication for protected reads and writes', async () => {
    const checks = [
      ['GET', '/api/donors'],
      ['GET', '/api/inventory'],
      ['GET', '/api/requests'],
      ['GET', '/api/predictions/demand'],
      ['POST', '/api/donors', donorPayload()],
      ['POST', '/api/inventory', inventoryPayload()],
      ['POST', '/api/requests', requestPayload()],
    ]

    for (const [method, path, body] of checks) {
      const response = await apiRequest(path, { method, body })
      assert.equal(response.status, 401, `${method} ${path} should require authentication.`)
    }
  })

  it('returns trained sample demand forecasts to authenticated users', async () => {
    const response = await apiRequest('/api/predictions/demand', { cookie: sessions.get('Admin') })
    assert.equal(response.status, 200)
    const forecast = await response.json()
    assert.equal(forecast.success, true)
    assert.equal(forecast.source, 'bundled_synthetic_sample')
    assert.equal(forecast.model, 'RandomForestRegressor')
    assert.equal(forecast.forecastWeek, 13)
    assert.equal(forecast.predictions.length, 8)
    assert.deepEqual(
      forecast.predictions.map(item => item.bloodGroup).sort(),
      ['A+', 'A-', 'AB+', 'AB-', 'B+', 'B-', 'O+', 'O-'].sort(),
    )
    for (const item of forecast.predictions) {
      assert.ok(Number.isInteger(item.predictedUnits) && item.predictedUnits >= 0)
      assert.ok(Number.isInteger(item.lastSampleWeekUnits) && item.lastSampleWeekUnits > 0)
    }
    assert.match(forecast.disclaimer, /synthetic sample data/)
  })

  it('rejects browser requests from unconfigured origins', async () => {
    const response = await fetch(`${baseUrl}/api/health`)
    assert.equal(response.status, 200, 'Health checks remain available without a browser Origin.')
    const denied = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted.example' },
    })
    assert.equal(denied.status, 403)
    assert.equal(denied.headers.get('access-control-allow-origin'), null)
  })

  it('enforces read permissions for donors and returns request and inventory data only to authenticated users', async () => {
    for (const role of allowedRoles) {
      const donorResponse = await apiRequest('/api/donors', { cookie: sessions.get(role) })
      assert.equal(donorResponse.status, ['Hospital', 'Blood Bank', 'Admin'].includes(role) ? 200 : 403)

      const inventoryResponse = await apiRequest('/api/inventory', { cookie: sessions.get(role) })
      assert.equal(inventoryResponse.status, 200, `${role} should be able to read inventory.`)

      const requestResponse = await apiRequest('/api/requests', { cookie: sessions.get(role) })
      assert.equal(requestResponse.status, 200, `${role} should be able to read permitted requests.`)
    }
  })

  it('allows and denies donor creation by role', async () => {
    for (const role of allowedRoles) {
      const response = await apiRequest('/api/donors', {
        method: 'POST',
        cookie: sessions.get(role),
        body: donorPayload(),
      })
      const expectedStatus = ['Hospital', 'Blood Bank', 'Admin'].includes(role) ? 201 : 403
      assert.equal(response.status, expectedStatus, `${role} donor-creation permission.`)
    }
  })

  it('allows and denies inventory creation by role', async () => {
    for (const role of allowedRoles) {
      const response = await apiRequest('/api/inventory', {
        method: 'POST',
        cookie: sessions.get(role),
        body: inventoryPayload(),
      })
      const expectedStatus = ['Blood Bank', 'Admin'].includes(role) ? 201 : 403
      assert.equal(response.status, expectedStatus, `${role} inventory-creation permission.`)
    }
  })

  it('allows and denies blood-request creation by role', async () => {
    for (const role of allowedRoles) {
      const response = await apiRequest('/api/requests', {
        method: 'POST',
        cookie: sessions.get(role),
        body: requestPayload(),
      })
      const expectedStatus = role === 'Donor' ? 403 : 201
      assert.equal(response.status, expectedStatus, `${role} request-creation permission.`)
    }
  })

  it('logs in, logs out, and invalidates the session', async () => {
    const cookie = await login('Donor')
    const authenticated = await apiRequest('/api/auth/me', { cookie })
    assert.equal(authenticated.status, 200)

    const logout = await apiRequest('/api/auth/logout', { method: 'POST', cookie })
    assert.equal(logout.status, 200)

    const invalidated = await apiRequest('/api/auth/me', { cookie })
    assert.equal(invalidated.status, 401)

  })

  it('limits Patient request reads to records created by that Patient', async () => {
    const firstCookie = sessions.get('Patient-one')
    const secondCookie = sessions.get('Patient-two')
    const firstCreate = await apiRequest('/api/requests', {
      method: 'POST',
      cookie: firstCookie,
      body: {
        ...requestPayload('A different patient identity'),
        contactPerson: 'Patient One Contact',
        contactPhone: '5551234001',
      },
    })
    const secondCreate = await apiRequest('/api/requests', {
      method: 'POST',
      cookie: secondCookie,
      body: {
        ...requestPayload('Patient Two'),
        contactPerson: 'Patient Two Contact',
        contactPhone: '5551234002',
      },
    })
    assert.equal(firstCreate.status, 201)
    assert.equal(secondCreate.status, 201)
    const firstCreated = await firstCreate.json()
    const firstId = firstCreated.id
    const secondCreated = await secondCreate.json()
    const secondId = secondCreated.id
    assert.equal(firstCreated.patient, credentials.get('Patient-one').name)
    assert.equal(firstCreated.contactPerson, 'Patient One Contact')
    assert.equal(firstCreated.contactPhone, '5551234001')
    assert.equal(secondCreated.contactPerson, 'Patient Two Contact')
    assert.equal(secondCreated.contactPhone, '5551234002')

    const firstList = await apiRequest('/api/requests', { cookie: firstCookie })
    const secondList = await apiRequest('/api/requests', { cookie: secondCookie })
    assert.equal(firstList.status, 200)
    assert.equal(secondList.status, 200)
    const firstRequests = await firstList.json()
    const secondRequests = await secondList.json()
    const firstOwnRequest = firstRequests.find(request => request.id === firstId)
    const secondOwnRequest = secondRequests.find(request => request.id === secondId)
    assert.deepEqual(
      [firstOwnRequest.contactPerson, firstOwnRequest.contactPhone],
      [firstCreated.contactPerson, firstCreated.contactPhone],
    )
    assert.deepEqual(
      [secondOwnRequest.contactPerson, secondOwnRequest.contactPhone],
      [secondCreated.contactPerson, secondCreated.contactPhone],
    )
    const firstIds = firstRequests.map(request => request.id)
    const secondIds = secondRequests.map(request => request.id)
    assert.ok(firstIds.includes(firstId))
    assert.ok(!firstIds.includes(secondId))
    assert.ok(secondIds.includes(secondId))
    assert.ok(!secondIds.includes(firstId))
    assert.ok(!firstRequests.some(request => request.contactPhone === secondCreated.contactPhone && request.id === secondId))
    assert.ok(!secondRequests.some(request => request.contactPhone === firstCreated.contactPhone && request.id === firstId))
  })

  it('redacts patient identity and contact details from Donor request reads', async () => {
    const response = await apiRequest('/api/requests', { cookie: sessions.get('Donor') })
    assert.equal(response.status, 200)
    const requests = await response.json()
    assert.ok(requests.length > 0)
    for (const request of requests) {
      assert.equal(request.patient, 'Demo patient')
      assert.equal(Object.hasOwn(request, 'contactPerson'), false)
      assert.equal(Object.hasOwn(request, 'contactPhone'), false)
      assert.equal(Object.hasOwn(request, 'createdBy'), false)
    }
  })

  it('persists created donor, inventory, and request records across API reads', async () => {
    const donorCreate = await apiRequest('/api/donors', {
      method: 'POST',
      cookie: sessions.get('Admin'),
      body: { ...donorPayload(), name: 'Persistence Check Donor' },
    })
    const inventoryCreate = await apiRequest('/api/inventory', {
      method: 'POST',
      cookie: sessions.get('Blood Bank'),
      body: inventoryPayload(),
    })
    const requestCreate = await apiRequest('/api/requests', {
      method: 'POST',
      cookie: sessions.get('Hospital'),
      body: requestPayload(),
    })
    assert.equal(donorCreate.status, 201)
    assert.equal(inventoryCreate.status, 201)
    assert.equal(requestCreate.status, 201)
    const donorId = (await donorCreate.json()).id
    const inventoryId = (await inventoryCreate.json()).id
    const requestId = (await requestCreate.json()).id

    const donors = await apiRequest('/api/donors', { cookie: sessions.get('Admin') })
    const inventory = await apiRequest('/api/inventory', { cookie: sessions.get('Donor') })
    const requests = await apiRequest('/api/requests', { cookie: sessions.get('Admin') })
    assert.equal(donors.status, 200)
    assert.equal(inventory.status, 200)
    assert.equal(requests.status, 200)
    assert.ok((await donors.json()).some(record => record.id === donorId))
    assert.ok((await inventory.json()).some(record => record.id === inventoryId))
    assert.ok((await requests.json()).some(record => record.id === requestId))
  })

  it('rejects invalid JSON, missing fields, unknown fields, and invalid values with safe errors', async () => {
    const cookie = sessions.get('Admin')
    const malformed = await apiRawRequest('/api/donors', { cookie, body: '{"name":' })
    assert.equal(malformed.status, 400)
    assert.deepEqual(await malformed.json(), {
      success: false,
      message: 'Request body contains invalid JSON.',
    })

    const missingFields = await apiRequest('/api/inventory', {
      method: 'POST',
      cookie,
      body: { units: 1 },
    })
    assert.equal(missingFields.status, 400)
    assert.equal((await missingFields.json()).message, 'Validation failed.')

    const unknownField = await apiRequest('/api/inventory', {
      method: 'POST',
      cookie,
      body: { ...inventoryPayload(), status: 'Approved', id: 'forged-id' },
    })
    assert.equal(unknownField.status, 400)

    const invalidRecord = await apiRequest('/api/inventory', {
      method: 'POST',
      cookie,
      body: { ...inventoryPayload(), group: 'invalid-user-value', units: -1 },
    })
    assert.equal(invalidRecord.status, 400)
    const invalidPayload = await invalidRecord.json()
    assert.equal(invalidPayload.message, 'Validation failed.')
    assert.equal(invalidPayload.errors.group, 'Invalid value.')
    assert.equal(invalidPayload.errors.units, 'Invalid value.')
    assert.equal(JSON.stringify(invalidPayload).includes('invalid-user-value'), false)
  })

  it('stores only password hashes for public signups', async () => {
    const account = credentials.get('Donor')
    const storedUser = await User.findOne({ email: account.email }).select('+passwordHash')
    assert.ok(storedUser)
    assert.notEqual(storedUser.passwordHash, account.password)
    assert.match(storedUser.passwordHash, /^\$2[aby]\$/)
  })

  it('rejects public signup for privileged roles', async () => {
    for (const role of ['Hospital', 'Blood Bank', 'Admin']) {
      const response = await apiRequest('/api/auth/signup', {
        method: 'POST',
        body: {
          name: 'Rejected Test Account',
          email: `rejected-${role.replace(/\s/g, '-').toLowerCase()}-${randomBytes(8).toString('hex')}@example.test`,
          password: randomBytes(24).toString('base64url'),
          role,
        },
      })
      assert.equal(response.status, 403, `${role} signup should be administrator-only.`)
    }
  })
})
