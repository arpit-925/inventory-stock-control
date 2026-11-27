import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 64 },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  unit: { type: String, required: true, trim: true, maxlength: 32 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  reorderLevel: { type: Number, required: true, min: 0, default: 0 },
  isArchived: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
itemSchema.index({ name: 1 });
itemSchema.index({ category: 1, isArchived: 1 });

export default mongoose.model('Item', itemSchema);
