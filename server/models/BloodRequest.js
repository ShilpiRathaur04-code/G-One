import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { isDateOnly, localDateString } from '../utils/dates.js'

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const urgencies = ['Normal', 'Urgent', 'Emergency']

const requestSchema = new mongoose.Schema({
  id: {
    type: String,
    unique: true,
    default: () => `REQ-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`,
  },
  patient: { type: String, required: true, trim: true, maxlength: 120 },
  hospital: { type: String, required: true, trim: true, maxlength: 160 },
  blood: { type: String, required: true, enum: bloodGroups },
  units: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  urgency: { type: String, required: true, enum: urgencies },
  requiredDate: { type: String, required: true, validate: { validator: value => isDateOnly(value) && value >= localDateString(), message: 'Required date must be a valid date on or after today.' } },
  contactPerson: { type: String, required: true, trim: true, maxlength: 120 },
  contactPhone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 24,
    validate: { validator: value => /^[+]?[\d\s().-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15, message: 'Enter a valid contact phone number (7–15 digits).' },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, select: false },
}, { timestamps: true, versionKey: false })

export default mongoose.model('BloodRequest', requestSchema)
