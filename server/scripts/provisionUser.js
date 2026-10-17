import 'dotenv/config'
import { createInterface } from 'node:readline'
import { emitKeypressEvents } from 'node:readline'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import User from '../models/User.js'

const provisionableRoles = ['Hospital', 'Blood Bank', 'Admin']
const input = createInterface({ input: process.stdin, output: process.stdout })

function ask(question) {
  return new Promise(resolve => input.question(question, resolve))
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
      reject(new Error('Run this provisioning command in an interactive terminal so the password can be entered without echo.'))
      return
    }

    process.stdout.write(question)
    emitKeypressEvents(process.stdin)
    process.stdin.setRawMode(true)
    process.stdin.resume()
    let value = ''
    function onKeypress(character, key) {
      if (key?.ctrl && key.name === 'c') {
        cleanup()
        reject(new Error('Account provisioning cancelled.'))
        return
      }
      if (key?.name === 'return') {
        cleanup()
        process.stdout.write('\n')
        resolve(value)
        return
      }
      if (key?.name === 'backspace') {
        value = value.slice(0, -1)
        return
      }
      if (character && !key?.ctrl && !key?.meta) value += character
    }
    function cleanup() {
      process.stdin.off('keypress', onKeypress)
      process.stdin.setRawMode(false)
      process.stdin.pause()
    }
    process.stdin.on('keypress', onKeypress)
  })
}

try {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI must be configured in server/.env.')
  const name = (await ask('Full name: ')).trim()
  const email = (await ask('Email: ')).trim().toLowerCase()
  const role = (await ask(`Privileged role (${provisionableRoles.join(', ')}): `)).trim()
  const password = await askHidden('Password (minimum 8 characters): ')
  if (name.length < 2 || name.length > 120) throw new Error('Name must be between 2 and 120 characters.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error('Enter a valid email address.')
  if (!provisionableRoles.includes(role)) throw new Error('Choose Hospital, Blood Bank, or Admin.')
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) throw new Error('Password must be at least 8 characters and no more than 72 UTF-8 bytes.')

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({ name, email, passwordHash, role })
  console.log(`Provisioned ${user.role} account for ${user.email}.`)
} catch (error) {
  console.error(`Account provisioning failed: ${error.message}`)
  process.exitCode = 1
} finally {
  input.close()
  await mongoose.disconnect().catch(error => {
    console.error(`MongoDB disconnect failed: ${error.message}`)
  })
}
