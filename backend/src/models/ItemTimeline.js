import mongoose from 'mongoose';

const itemTimelineSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, immutable: true },
  eventType: { type: String, enum: ['item_created', 'field_changed', 'note'], required: true, immutable: true },
  field: { type: String, enum: ['name', 'category', 'reorderLevel', null], default: null, immutable: true },
  oldValue: { type: mongoose.Schema.Types.Mixed, immutable: true },
  newValue: { type: mongoose.Schema.Types.Mixed, immutable: true },
  note: { type: String, trim: true, maxlength: 2000, immutable: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
itemTimelineSchema.index({ item: 1, createdAt: 1 });

export default mongoose.model('ItemTimeline', itemTimelineSchema);
