import mongoose from 'mongoose';

const movementSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, immutable: true },
  type: { type: String, enum: ['receipt', 'issue', 'transfer', 'adjustment'], required: true, immutable: true },
  quantity: { type: Number, required: true, min: Number.EPSILON, immutable: true },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', immutable: true },
  sourceLocation: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', immutable: true },
  destinationLocation: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', immutable: true },
  adjustmentDirection: { type: String, enum: ['increase', 'decrease'], immutable: true },
  reason: { type: String, trim: true, maxlength: 500, immutable: true },
  note: { type: String, trim: true, maxlength: 1000, immutable: true },
  reference: { type: String, trim: true, maxlength: 100, immutable: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

movementSchema.index({ item: 1, createdAt: -1 });
movementSchema.index({ location: 1, createdAt: -1 });
movementSchema.index({ sourceLocation: 1, createdAt: -1 });
movementSchema.index({ destinationLocation: 1, createdAt: -1 });
movementSchema.index({ createdAt: -1, type: 1 });
movementSchema.pre('validate', function validateMovement() {
  if (this.type === 'transfer') {
    if (!this.sourceLocation || !this.destinationLocation) this.invalidate('sourceLocation', 'Transfers require source and destination locations');
    if (String(this.sourceLocation) === String(this.destinationLocation)) this.invalidate('destinationLocation', 'Transfer locations must differ');
  } else if (!this.location) {
    this.invalidate('location', 'This movement type requires a location');
  }
  if (this.type === 'adjustment' && (!this.reason || !this.adjustmentDirection)) this.invalidate('reason', 'Adjustments require a direction and reason');
});

function preventLedgerMutation() {
  throw Object.assign(new Error('Stock movements are append-only'), { code: 'APPEND_ONLY' });
}

movementSchema.pre('save', { document: true, query: false }, function preventMovementSaveUpdate() {
  if (!this.isNew) preventLedgerMutation();
});
movementSchema.pre('updateOne', { document: true, query: false }, preventLedgerMutation);
movementSchema.pre('deleteOne', { document: true, query: false }, preventLedgerMutation);
for (const method of ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'findOneAndDelete']) {
  movementSchema.pre(method, preventLedgerMutation);
}
movementSchema.pre('bulkWrite', preventLedgerMutation);

export default mongoose.model('Movement', movementSchema);
