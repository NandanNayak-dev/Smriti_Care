import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { CaregiverModel, PatientModel, ReminderScheduleModel, MemoryBankEntryModel, GameSessionModel, TelemetryEventModel, AlertModel, FamilyNoteModel, } from './models/index.js';
const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET || 'smrithicare-dev-jwt-secret';
const MONGODB_URI = process.env.MONGODB_URI || '';
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
// Health check
app.get('/api/health', (_req, res) => {
    res.json({
        ok: true,
        db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
    });
});
// Auth: Caregiver Sign Up
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { displayName, email, password, role } = req.body;
        if (!displayName || !email || !password) {
            res.status(400).json({ error: 'Name, email, and password are required.' });
            return;
        }
        const normalizedEmail = String(email).trim().toLowerCase();
        const existing = await CaregiverModel.findOne({ email: normalizedEmail });
        if (existing) {
            res.status(409).json({ error: 'An account with this email already exists.' });
            return;
        }
        const passwordHash = await bcrypt.hash(String(password), 10);
        const id = crypto.randomUUID();
        const caregiverKey = String(Math.floor(1000 + Math.random() * 9000));
        const caregiver = await CaregiverModel.create({
            id,
            displayName: String(displayName).trim(),
            email: normalizedEmail,
            passwordHash,
            role: role || 'family',
            caregiverKey,
        });
        const token = jwt.sign({ caregiverId: caregiver.id, email: caregiver.email }, JWT_SECRET, { expiresIn: '30d' });
        res.status(201).json({
            token,
            caregiver: {
                id: caregiver.id,
                displayName: caregiver.displayName,
                email: caregiver.email,
                role: caregiver.role,
                caregiverKey: caregiver.caregiverKey,
            },
        });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to create account.' });
    }
});
// Auth: Caregiver Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'Email and password are required.' });
            return;
        }
        const normalizedEmail = String(email).trim().toLowerCase();
        const caregiver = await CaregiverModel.findOne({ email: normalizedEmail });
        if (!caregiver) {
            res.status(401).json({ error: 'No account found for that email.' });
            return;
        }
        const valid = await bcrypt.compare(String(password), caregiver.passwordHash);
        if (!valid) {
            res.status(401).json({ error: 'Incorrect password.' });
            return;
        }
        const token = jwt.sign({ caregiverId: caregiver.id, email: caregiver.email }, JWT_SECRET, { expiresIn: '30d' });
        res.json({
            token,
            caregiver: {
                id: caregiver.id,
                displayName: caregiver.displayName,
                email: caregiver.email,
                role: caregiver.role,
                caregiverKey: caregiver.caregiverKey,
            },
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to sign in.' });
    }
});
// Patient: Connect using 4-digit caregiver key
app.post('/api/patient/connect', async (req, res) => {
    try {
        const { caregiverKey } = req.body;
        const caregiver = await CaregiverModel.findOne({ caregiverKey: String(caregiverKey).trim() });
        if (!caregiver) {
            res.status(404).json({ error: 'No caregiver found with that 4-digit key.' });
            return;
        }
        const patients = await PatientModel.find({ caregiverId: caregiver.id, isActive: true });
        res.json({
            caregiver: {
                id: caregiver.id,
                displayName: caregiver.displayName,
                caregiverKey: caregiver.caregiverKey,
            },
            patients,
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to connect.' });
    }
});
// Patients CRUD
app.get('/api/patients', async (req, res) => {
    const { caregiverId } = req.query;
    const filter = caregiverId ? { caregiverId: String(caregiverId) } : {};
    const patients = await PatientModel.find(filter).sort({ createdAt: -1 });
    res.json({ patients });
});
app.post('/api/patients', async (req, res) => {
    try {
        const patient = await PatientModel.create({
            id: req.body.id || crypto.randomUUID(),
            ...req.body,
        });
        res.status(201).json({ patient });
    }
    catch {
        res.status(400).json({ error: 'Could not create patient.' });
    }
});
app.get('/api/patients/:id', async (req, res) => {
    const patient = await PatientModel.findOne({ id: req.params.id });
    if (!patient) {
        res.status(404).json({ error: 'Patient not found.' });
        return;
    }
    const reminders = await ReminderScheduleModel.find({ patientId: patient.id });
    const memories = await MemoryBankEntryModel.find({ patientId: patient.id });
    const sessions = await GameSessionModel.find({ patientId: patient.id }).sort({ startedAt: -1 }).limit(20);
    const telemetry = await TelemetryEventModel.find({ patientId: patient.id }).sort({ recordedAt: -1 }).limit(50);
    res.json({ patient, reminders, memories, sessions, telemetry });
});
// Reminders
app.post('/api/reminders', async (req, res) => {
    const reminder = await ReminderScheduleModel.create({
        id: req.body.id || crypto.randomUUID(),
        ...req.body,
    });
    res.status(201).json({ reminder });
});
// Memory Bank
app.post('/api/memories', async (req, res) => {
    const memory = await MemoryBankEntryModel.create({
        id: req.body.id || crypto.randomUUID(),
        ...req.body,
    });
    res.status(201).json({ memory });
});
// Telemetry & Game Sessions
app.post('/api/telemetry', async (req, res) => {
    const event = await TelemetryEventModel.create({
        id: req.body.id || crypto.randomUUID(),
        ...req.body,
    });
    res.status(201).json({ event });
});
// Alerts
app.get('/api/alerts', async (req, res) => {
    const { caregiverId } = req.query;
    const filter = caregiverId ? { caregiverId: String(caregiverId) } : {};
    const alerts = await AlertModel.find(filter).sort({ createdAt: -1 });
    res.json({ alerts });
});
// Family Notes
app.get('/api/family-share/:id', async (req, res) => {
    const patient = await PatientModel.findOne({ id: req.params.id });
    if (!patient) {
        res.status(404).json({ error: 'Patient not found.' });
        return;
    }
    const notes = await FamilyNoteModel.find({ patientId: patient.id }).sort({ createdAt: -1 });
    res.json({ patient, notes });
});
app.post('/api/family-share/:id/notes', async (req, res) => {
    const note = await FamilyNoteModel.create({
        id: crypto.randomUUID(),
        patientId: req.params.id,
        authorName: req.body.authorName || 'Family',
        message: req.body.message,
    });
    res.status(201).json({ note });
});
async function start() {
    if (MONGODB_URI) {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB Atlas');
    }
    else {
        console.warn('MONGODB_URI not set; starting without DB connection');
    }
    app.listen(PORT, () => {
        console.log(`SmrithiCare Express server running on http://localhost:${PORT}`);
    });
}
start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
