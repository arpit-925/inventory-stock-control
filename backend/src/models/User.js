import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['manager', 'staff'], required: true },
  isInitialManager: { type: Boolean, default: false, select: false, immutable: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Public registration is only for the first manager. This unique partial index
// makes that invariant atomic even on MongoDB deployments without transactions.
userSchema.index({ isInitialManager: 1 }, {
  unique: true,
  partialFilterExpression: { isInitialManager: true },
  name: 'one_initial_manager',
});

export default mongoose.model('User', userSchema);
