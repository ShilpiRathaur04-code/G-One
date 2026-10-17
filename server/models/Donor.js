import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { isDateOnly, localDateString } from '../utils/dates.js'

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const donorSchema = new mongoose.Schema({
  id: {
    type: String,
    unique: true,
    default: () => `DON-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`,
  },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  age: { type: Number, required: true, min: 1, max: 120, validate: Number.isInteger },
  blood: { type: String, required: true, enum: bloodGroups },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 24,
    validate: { validator: value => /^[+]?[\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15, message: 'Enter a valid phone number (7–15 digits).' },
  },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  lastDonation: { type: String, default: '', validate: { validator: validOptionalDate, message: 'Last donation must be a valid date no later than today.' } },
  availability: { type: String, required: true, enum: ['Available', 'Unavailable'] },
  consent: { type: Boolean, required: true, validate: { validator: value => value === true, message: 'Donor consent is required.' } },
}, { timestamps: true, versionKey: false })

function validOptionalDate(value) {
  return value === '' || (isDateOnly(value) && value <= localDateString())
}

export default mongoose.model('Donor', donorSchema)
