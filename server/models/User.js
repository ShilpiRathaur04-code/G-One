import mongoose from 'mongoose'

const roles = ['Donor', 'Hospital', 'Patient', 'Blood Bank', 'Admin']

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: roles },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false })

export default mongoose.model('User', userSchema)
