import mongoose from 'mongoose';

// This serializes writers per item inside MongoDB transactions. It is a version
// counter only; stock on hand is always calculated from Movement records.
const inventoryGuardSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, unique: true },
  version: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('InventoryGuard', inventoryGuardSchema);
