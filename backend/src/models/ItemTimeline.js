import mongoose from 'mongoose';

const itemTimelineSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, immutable: true },
  eventType: { type: String, enum: ['item_created', 'field_changed', 'note'], required: true, immutable: true },
  field: { type: String, enum: ['sku', 'barcode', 'name', 'description', 'unit', 'category', 'reorderLevel', null], default: null, immutable: true },
  oldValue: { type: mongoose.Schema.Types.Mixed, immutable: true },
  newValue: { type: mongoose.Schema.Types.Mixed, immutable: true },
  note: { type: String, trim: true, maxlength: 2000, immutable: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
itemTimelineSchema.index({ item: 1, createdAt: 1 });

function preventTimelineMutation() {
  throw Object.assign(new Error('Item timeline entries are append-only'), { code: 'APPEND_ONLY' });
}

itemTimelineSchema.pre('save', { document: true, query: false }, function preventTimelineSaveUpdate() {
  if (!this.isNew) preventTimelineMutation();
});
itemTimelineSchema.pre('updateOne', { document: true, query: false }, preventTimelineMutation);
itemTimelineSchema.pre('deleteOne', { document: true, query: false }, preventTimelineMutation);
for (const method of ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  itemTimelineSchema.pre(method, preventTimelineMutation);
}
itemTimelineSchema.pre('bulkWrite', preventTimelineMutation);

export default mongoose.model('ItemTimeline', itemTimelineSchema);
