import mongoose, { Schema } from 'mongoose';
const caregiverSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    displayName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['family', 'asha', 'clinician'], default: 'family' },
    phone: { type: String, default: null },
    caregiverKey: { type: String, required: true, index: true },
    pinHash: { type: String, default: '' },
}, { timestamps: true });
const patientSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    caregiverId: { type: String, required: true, index: true },
    displayName: { type: String, required: true },
    ageYears: { type: Number, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    educationYears: { type: Number, default: 0 },
    primaryLanguage: { type: String, default: 'en' },
    sessionDurationMinutes: { type: Number, default: 15 },
    isActive: { type: Boolean, default: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    currentDifficulty: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });
const reminderScheduleSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    label: { type: String, required: true },
    timeOfDay: { type: String, required: true },
    daysOfWeek: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    isActive: { type: Boolean, default: true },
    audioDataUrl: { type: String, default: null },
}, { timestamps: true });
const memoryBankEntrySchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    photoDataUrl: { type: String, default: null },
}, { timestamps: true });
const gameSessionSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    startedAt: { type: String, required: true },
    endedAt: { type: String, default: null },
}, { timestamps: true });

//after december 2nd week
const telemetryEventSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    sessionId: { type: String, required: true, index: true },
    patientId: { type: String, required: true, index: true },
    gameType: { type: String, required: true },
    difficulty: { type: Number, default: 1 },
    accuracy: { type: Number, default: 0 },
    reactionTimeMs: { type: Number, default: 0 },
    completed: { type: Boolean, default: true },
    recordedAt: { type: String, required: true },
}, { timestamps: true });
const alertSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    caregiverId: { type: String, required: true, index: true },
    severity: { type: String, enum: ['info', 'warning', 'urgent'], default: 'info' },
    message: { type: String, required: true },
    acknowledged: { type: Boolean, default: false },
}, { timestamps: true });
const familyNoteSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    authorName: { type: String, required: true },
    message: { type: String, required: true },
    surfaced: { type: Boolean, default: false },
}, { timestamps: true });
const musicTrackSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    audioDataUrl: { type: String, required: true },
}, { timestamps: true });
export const CaregiverModel = mongoose.model('Caregiver', caregiverSchema);
export const PatientModel = mongoose.model('Patient', patientSchema);
export const ReminderScheduleModel = mongoose.model('ReminderSchedule', reminderScheduleSchema);
export const MemoryBankEntryModel = mongoose.model('MemoryBankEntry', memoryBankEntrySchema);
export const GameSessionModel = mongoose.model('GameSession', gameSessionSchema);
export const TelemetryEventModel = mongoose.model('TelemetryEvent', telemetryEventSchema);
export const AlertModel = mongoose.model('Alert', alertSchema);
export const FamilyNoteModel = mongoose.model('FamilyNote', familyNoteSchema);
export const MusicTrackModel = mongoose.model('MusicTrack', musicTrackSchema);
