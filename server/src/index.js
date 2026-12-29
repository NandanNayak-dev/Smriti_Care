import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { CaregiverModel, PatientModel, ReminderScheduleModel, MemoryBankEntryModel, GameSessionModel, TelemetryEventModel, AlertModel, FamilyNoteModel, MusicTrackModel, } from './models/index.js';
const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET || 'smrithicare-dev-jwt-secret';
const MONGODB_URI = process.env.MONGODB_URI || '';
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '25mb' }));
// Health check
app.get('/api/health', (_req, res) => {
    res.json({
        ok: true,
        db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
    });
});
// AI Chatbot (Groq)
app.post('/api/chat', async (req, res) => {
    try {
        const { message, role = 'patient', lang = 'en', history = [] } = req.body;
        if (!message || !String(message).trim()) {
            res.status(400).json({ error: 'Message is required.' });
            return;
        }
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            res.status(500).json({ error: 'GROQ_API_KEY is not configured.' });
            return;
        }
        const langName = lang === 'hi' ? 'Hindi' : lang === 'kn' ? 'Kannada' : 'English';
        const systemPrompt =
            role === 'caregiver'
                ? `You are SmrithiCare Assistant, a compassionate AI helper for dementia caregivers. Give clear, practical, empathetic advice on daily care, routines, and using SmrithiCare. Reply in ${langName}. Keep responses concise and easy to read.`
                : `You are SmrithiCare Assistant, a warm, gentle AI companion for someone with mild dementia. Speak simply, kindly, and reassuringly. Help them with the memory games (Match the Pairs, Color Sequence, Memory Blocks, Path Match, Quick Tap, Fish Trace, Frog Leap) or daily encouragement. Reply in ${langName}. Keep responses short and friendly.`;
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: String(message).trim() },
        ];
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-20b',
                messages,
                temperature: 0.6,
                max_tokens: 300,
            }),
        });
        const data = await groqRes.json();
        if (!groqRes.ok) {
            res.status(502).json({ error: data.error?.message || 'AI service error.' });
            return;
        }
        const reply = data.choices?.[0]?.message?.content?.trim() || 'I am here to help.';
        res.json({ reply });
    }
    catch {
        res.status(500).json({ error: 'Failed to reach AI assistant.' });
    }
});
app.post('/api/translate', async (req, res) => {
    try {
        const { text, lang } = req.body;
        if (!text || !lang || lang === 'en') {
            res.json({ translated: text || '' });
            return;
        }
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            res.json({ translated: text });
            return;
        }
        const targetLang = lang === 'hi' ? 'Hindi' : lang === 'kn' ? 'Kannada' : 'English';
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-20b',
                messages: [
                    {
                        role: 'system',
                        content: `Translate the following short caregiver reminder into natural ${targetLang}. Return ONLY the translated sentence, nothing else.`,
                    },
                    { role: 'user', content: String(text) },
                ],
                temperature: 0.2,
                max_tokens: 120,
            }),
        });
        const data = await groqRes.json();
        const translated = data.choices?.[0]?.message?.content?.trim() || text;
        res.json({ translated });
    }
    catch {
        res.json({ translated: req.body?.text || '' });
    }
});
app.get('/api/tts', async (req, res) => {
    try {
        const text = String(req.query.text || '').trim();
        const lang = String(req.query.lang || 'en');
        if (!text) {
            res.status(400).end();
            return;
        }
        const tl = lang === 'hi' ? 'hi' : lang === 'kn' ? 'kn' : 'en';
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text.slice(0, 200))}`;
        const ttsRes = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
        });
        if (!ttsRes.ok) {
            res.status(502).end();
            return;
        }
        res.setHeader('Content-Type', 'audio/mpeg');
        const buf = Buffer.from(await ttsRes.arrayBuffer());
        res.send(buf);
    }
    catch {
        res.status(500).end();
    }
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
// Patient: Connect using 4-digit caregiver key + patient name
app.post('/api/patient/connect', async (req, res) => {
    try {
        const { caregiverKey, displayName } = req.body;
        if (!displayName || !String(displayName).trim()) {
            res.status(400).json({ error: 'Please enter your name.' });
            return;
        }
        const caregiver = await CaregiverModel.findOne({ caregiverKey: String(caregiverKey).trim() });
        if (!caregiver) {
            res.status(404).json({ error: 'No caregiver found with that 4-digit key.' });
            return;
        }
        const trimmedName = String(displayName).trim();
        let patient = await PatientModel.findOne({
            caregiverId: caregiver.id,
            displayName: trimmedName,
        });
        if (!patient) {
            patient = await PatientModel.create({
                id: crypto.randomUUID(),
                caregiverId: caregiver.id,
                displayName: trimmedName,
                ageYears: 70,
                status: 'pending',
            });
        }
        res.json({
            caregiver: {
                id: caregiver.id,
                displayName: caregiver.displayName,
                caregiverKey: caregiver.caregiverKey,
            },
            patient,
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
app.patch('/api/patients/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        if (!['approved', 'rejected', 'pending'].includes(status)) {
            res.status(400).json({ error: 'Invalid status.' });
            return;
        }
        const patient = await PatientModel.findOneAndUpdate(
            { id: req.params.id },
            { status },
            { new: true },
        );
        if (!patient) {
            res.status(404).json({ error: 'Patient not found.' });
            return;
        }
        pushToPatient(patient.id, { type: 'status', status: patient.status, patient });
        res.json({ patient });
    }
    catch {
        res.status(500).json({ error: 'Could not update patient status.' });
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
// SSE streams per patientId for instant reminders
const patientStreams = new Map();
function pushToPatient(patientId, payload) {
    const streams = patientStreams.get(patientId);
    if (!streams)
        return;
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const res of streams) {
        res.write(data);
    }
}
app.get('/api/patients/:id/events', (req, res) => {
    const patientId = req.params.id;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    if (!patientStreams.has(patientId)) {
        patientStreams.set(patientId, new Set());
    }
    patientStreams.get(patientId).add(res);
    const heartbeat = setInterval(() => {
        res.write(': ping\n\n');
    }, 25000);
    req.on('close', () => {
        clearInterval(heartbeat);
        patientStreams.get(patientId)?.delete(res);
    });
});
// Reminders
app.post('/api/reminders', async (req, res) => {
    const reminder = await ReminderScheduleModel.create({
        id: req.body.id || crypto.randomUUID(),
        patientId: req.body.patientId,
        type: req.body.type || 'instant',
        label: req.body.label || 'Voice Reminder',
        timeOfDay: req.body.timeOfDay || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isActive: true,
        audioDataUrl: req.body.audioDataUrl || null,
    });
    pushToPatient(reminder.patientId, { type: 'reminder', reminder });
    res.status(201).json({ reminder });
});
// Memory Bank
app.post('/api/memories', async (req, res) => {
    const memory = await MemoryBankEntryModel.create({
        id: req.body.id || crypto.randomUUID(),
        ...req.body,
    });
    pushToPatient(memory.patientId, { type: 'memory', memory });
    res.status(201).json({ memory });
});
// Music Tracks
app.get('/api/patients/:id/music', async (req, res) => {
    const tracks = await MusicTrackModel.find({ patientId: req.params.id }).sort({ createdAt: -1 });
    res.json({ tracks });
});
app.post('/api/music', async (req, res) => {
    try {
        const { patientId, title, audioDataUrl } = req.body;
        if (!patientId || !title || !audioDataUrl) {
            res.status(400).json({ error: 'Patient, title, and audio file are required.' });
            return;
        }
        const track = await MusicTrackModel.create({
            id: crypto.randomUUID(),
            patientId,
            title: String(title).trim(),
            audioDataUrl,
        });
        pushToPatient(track.patientId, { type: 'music', track });
        res.status(201).json({ track });
    }
    catch {
        res.status(500).json({ error: 'Could not save music track.' });
    }
});
app.delete('/api/music/:id', async (req, res) => {
    try {
        const track = await MusicTrackModel.findOneAndDelete({ id: req.params.id });
        if (!track) {
            res.status(404).json({ error: 'Track not found.' });
            return;
        }
        pushToPatient(track.patientId, { type: 'music-delete', trackId: track.id });
        res.json({ ok: true });
    }
    catch {
        res.status(500).json({ error: 'Could not delete music track.' });
    }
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
