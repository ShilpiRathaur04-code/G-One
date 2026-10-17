import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { isDateOnly, localDateString } from '../utils/dates.js'

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const batchSchema = new mongoose.Schema({
  id: {
    type: String,
    unique: true,
    default: () => `BATCH-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`,
  },
  group: { type: String, required: true, enum: bloodGroups },
  units: { type: Number, required: true, min: 1, max: 10000, validate: Number.isInteger },
  collectedOn: { type: String, required: true, validate: { validator: value => isDateOnly(value) && value <= localDateString(), message: 'Collection date must be a valid date no later than today.' } },
  expiresOn: { type: String, required: true, validate: { validator: isDateOnly, message: 'Expiry date must be a valid YYYY-MM-DD date.' } },
}, {
  timestamps: true,
  versionKey: false,
  validateBeforeSave: true,
})

batchSchema.pre('validate', function validateDates() {
  if (isDateOnly(this.collectedOn) && isDateOnly(this.expiresOn) && this.expiresOn < this.collectedOn) {
    this.invalidate('expiresOn', 'Expiry date cannot be before the collection date.')
  }
})

export default mongoose.model('BloodInventoryBatch', batchSchema)
