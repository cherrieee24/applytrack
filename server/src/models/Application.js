const mongoose = require('mongoose');
const { STATUSES, JOB_TYPES, PRIORITIES, LIMITS } = require('../constants');

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [LIMITS.company, `Company must be at most ${LIMITS.company} characters`],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [LIMITS.role, `Role must be at most ${LIMITS.role} characters`],
    },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    jobType: { type: String, enum: JOB_TYPES, default: 'Internship' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    location: { type: String, trim: true, default: '', maxlength: LIMITS.location },
    link: { type: String, trim: true, default: '', maxlength: LIMITS.link },
    appliedDate: { type: Date, default: Date.now },
    deadline: { type: Date, default: null },
    notes: { type: String, trim: true, default: '', maxlength: LIMITS.notes },
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  // optimisticConcurrency: save() only succeeds if __v still matches what was loaded,
  // so two overlapping PATCHes can't silently overwrite each other (VersionError -> 409).
  { timestamps: true, optimisticConcurrency: true }
);

// Keep an audit trail of every status change (including the initial status).
applicationSchema.pre('save', function recordStatusChange(next) {
  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
  next();
});

applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ company: 1 });

applicationSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('Application', applicationSchema);
