import mongoose from 'mongoose';

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
    },
    jobRole: {
      type: String,
      required: true,
    },
    experienceLevel: {
      type: String,
      required: true,
    },
    aiSessionId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
    },
    qaHistory: [
      {
        questionNumber: Number,
        question: String,
        answer: String,
        timestamp: Date,
        answeredAt: Date,
      },
    ],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: Date,
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });
export default mongoose.model('InterviewSession', interviewSessionSchema);
