import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema({
  staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', required: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedAt: { type: Date, default: Date.now },
});
assignmentSchema.index({ staff: 1, location: 1 }, { unique: true });
assignmentSchema.index({ location: 1, staff: 1 });

export default mongoose.model('StaffLocationAssignment', assignmentSchema);
