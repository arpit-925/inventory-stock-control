import mongoose from 'mongoose';

const alertStateSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, unique: true },
  isDismissed: { type: Boolean, default: false },
  dismissedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  dismissedAt: { type: Date, default: null },
  lastAboveReorderAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model('AlertState', alertStateSchema);
