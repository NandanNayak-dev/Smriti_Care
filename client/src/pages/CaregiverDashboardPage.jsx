import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, Flame, Image, Mic, Music, Plus, Send, Square, Trash2, X } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';

const GAME_LABELS = {
  'match-pairs': 'Match Pairs',
  'color-sequence': 'Color Seq',
  'memory-blocks': 'Memory Blocks',
  'path-match': 'Path Match',
  'quick-tap': 'Quick Tap',
  'fish-trace': 'Fish Trace',
  'frog-leap': 'Frog Leap',
};

const GAME_COLORS = {
  'match-pairs': '#e11d48',
  'color-sequence': '#7c3aed',
  'memory-blocks': '#f59e0b',
  'path-match': '#0f766e',
  'quick-tap': '#eab308',
  'fish-trace': '#0284c7',
  'frog-leap': '#16a34a',
};

export default function CaregiverDashboardPage() {
  const navigate = useNavigate();
  const [caregiver, setCaregiver] = useState(null);
  const [patients, setPatients] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [telemetry, setTelemetry] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [reminderTarget, setReminderTarget] = useState(null);
  const [reminderText, setReminderText] = useState('');
  const [reminderAudio, setReminderAudio] = useState('');
  const [recordingFor, setRecordingFor] = useState(null); // 'reminder' | 'music' | null
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderSentMsg, setReminderSentMsg] = useState('');
  const [memoryTarget, setMemoryTarget] = useState(null);
  const [memories, setMemories] = useState([]);
  const [memoryTitle, setMemoryTitle] = useState('');
  const [memoryCategory, setMemoryCategory] = useState('Family');
  const [memoryDesc, setMemoryDesc] = useState('');
  const [memoryPhoto, setMemoryPhoto] = useState('');
  const [savingMemory, setSavingMemory] = useState(false);
  const [memoryError, setMemoryError] = useState('');
  const [musicTarget, setMusicTarget] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [musicTitle, setMusicTitle] = useState('');
  const [musicAudio, setMusicAudio] = useState('');
  const [savingMusic, setSavingMusic] = useState(false);
  const [musicError, setMusicError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('smrithicare_caregiver');
    if (!raw) {
      navigate('/caregiver/login');
      return;
    }
    const parsed = JSON.parse(raw);
    setCaregiver(parsed);
    api.getPatients(parsed.id).then((res) => setPatients(res.patients)).catch(() => {});
  }, [navigate]);

  const handleStatusChange = async (patientId, status) => {
    setUpdatingId(patientId);
    try {
      const res = await api.updatePatientStatus(patientId, status);
      setPatients((prev) => prev.map((p) => (p.id === patientId ? res.patient : p)));
    } finally {
      setUpdatingId(null);
    }
  };

  const viewProgress = async (patient) => {
    setSelectedPatient(patient);
    setLoadingProgress(true);
    try {
      const res = await api.getPatientDetails(patient.id);
      setTelemetry(res.telemetry || []);
    } catch {
      setTelemetry([]);
    } finally {
      setLoadingProgress(false);
    }
  };

  const startRecording = async (target) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            if (target === 'reminder') setReminderAudio(reader.result);
            if (target === 'music') setMusicAudio(reader.result);
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingFor(target);
    } catch {
      // microphone permission denied or unavailable
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecordingFor(null);
  };

  const handleSendReminder = async (e) => {
    e.preventDefault();
    if (!reminderTarget || (!reminderText.trim() && !reminderAudio)) return;
    setSendingReminder(true);
    setReminderSentMsg('');
    try {
      await api.sendReminder({
        patientId: reminderTarget.id,
        label: reminderText.trim() || 'Voice Reminder',
        type: 'instant',
        audioDataUrl: reminderAudio || null,
      });
      setReminderSentMsg(`Reminder sent to ${reminderTarget.displayName}!`);
      setReminderText('');
      setReminderAudio('');
    } finally {
      setSendingReminder(false);
    }
  };

  const openMemoryBank = async (patient) => {
    setMemoryTarget(patient);
    try {
      const res = await api.getPatientDetails(patient.id);
      setMemories(res.memories || []);
    } catch {
      setMemories([]);
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMemoryPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!memoryTarget || !memoryTitle.trim()) return;
    setSavingMemory(true);
    setMemoryError('');
    try {
      const res = await api.addMemory(memoryTarget.id, {
        title: memoryTitle.trim(),
        category: memoryCategory,
        description: memoryDesc.trim(),
        photoDataUrl: memoryPhoto || null,
      });
      setMemories((prev) => [res.memory, ...prev]);
      setMemoryTitle('');
      setMemoryDesc('');
      setMemoryPhoto('');
    } catch (err) {
      setMemoryError(err instanceof Error ? err.message : 'Could not save memory.');
    } finally {
      setSavingMemory(false);
    }
  };

  const openMusicPanel = async (patient) => {
    setMusicTarget(patient);
    setMusicError('');
    try {
      const res = await api.getMusic(patient.id);
      setTracks(res.tracks || []);
    } catch {
      setTracks([]);
    }
  };

  const handleAudioSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMusicAudio(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddMusic = async (e) => {
    e.preventDefault();
    if (!musicTarget || !musicTitle.trim() || !musicAudio) return;
    setSavingMusic(true);
    setMusicError('');
    try {
      const res = await api.addMusic(musicTarget.id, {
        title: musicTitle.trim(),
        audioDataUrl: musicAudio,
      });
      setTracks((prev) => [res.track, ...prev]);
      setMusicTitle('');
      setMusicAudio('');
    } catch (err) {
      setMusicError(err instanceof Error ? err.message : 'Could not upload audio.');
    } finally {
      setSavingMusic(false);
    }
  };

  const handleDeleteMusic = async (trackId) => {
    try {
      await api.deleteMusic(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
    } catch {
      // ignore
    }
  };

  // Build GitHub-style 12-week (84 days) activity grid & streaks
  const countsByDay = new Map();
  telemetry.forEach((item) => {
    if (!item.recordedAt) return;
    const dayKey = new Date(item.recordedAt).toISOString().slice(0, 10);
    countsByDay.set(dayKey, (countsByDay.get(dayKey) || 0) + 1);
  });

  const today = new Date();
  const days84 = Array.from({ length: 84 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (83 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, count: countsByDay.get(key) || 0 };
  });

  let currentStreak = 0;
  for (let i = days84.length - 1; i >= 0; i--) {
    if (days84[i].count > 0) {
      currentStreak++;
    } else if (i < days84.length - 1) {
      break;
    }
  }

  let longestStreak = 0;
  let running = 0;
  for (const d of days84) {
    if (d.count > 0) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  const weeks = Array.from({ length: 12 }, (_, w) => days84.slice(w * 7, w * 7 + 7));

  if (!caregiver) return null;

  const totalGames = telemetry.length;
  const clearedCount = telemetry.filter((t) => (t.accuracy ?? 0) >= 100).length;
  const fumbledCount = totalGames - clearedCount;
  const avgAccuracy =
    totalGames > 0 ? Math.round(telemetry.reduce((sum, t) => sum + (t.accuracy || 0), 0) / totalGames) : 0;

  // Build chronological multi-line data: each attempt has a key for its gameType
  const chronological = [...telemetry].slice(0, 20).reverse();
  const activeGameTypes = Array.from(new Set(chronological.map((item) => item.gameType)));
  const chartData = chronological.map((item, idx) => ({
    name: `#${idx + 1} (Lv ${item.difficulty ?? 1})`,
    [item.gameType]: item.accuracy ?? 0,
  }));

  return (
    <div className="flex min-h-dvh bg-surface text-ink">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line200 bg-surface-card md:flex">
        <Link to="/caregiver/dashboard" className="flex h-20 items-center gap-2.5 px-6 text-xl font-medium">
          <img src={appIcon} alt="" className="h-7 w-7" />
          SmritiCare
        </Link>
        <nav className="flex flex-1 flex-col gap-1 px-3 pt-2">
          <Link to="/caregiver/dashboard" className="rounded-control bg-primary/10 px-3.5 py-3 text-base font-bold text-primary-dark">
            Dashboard
          </Link>
          <Link to="/app" className="rounded-control px-3.5 py-3 text-base text-ink hover:bg-surface-muted">
            Patient View
          </Link>
        </nav>
        <div className="border-t border-line200 px-5 py-4">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">Caregiver Key</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-primary-dark">{caregiver.caregiverKey}</p>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-medium">Welcome, {caregiver.displayName}</h1>
              <p className="mt-1 text-base text-ink-muted">
                Share your 4-digit key <strong className="font-mono text-primary-dark">{caregiver.caregiverKey}</strong> with your patient. Approve or reject connection requests below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('smrithicare_token');
                localStorage.removeItem('smrithicare_caregiver');
                navigate('/caregiver/login');
              }}
              className="rounded-control border border-line200 bg-white px-4 py-2 text-sm font-bold text-ink hover:bg-surface-muted"
            >
              Log out
            </button>
          </header>

          <section className="rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-sm">
            <h2 className="text-xl font-medium">Patient Requests ({patients.length})</h2>
            <div className="mt-4 divide-y divide-line200">
              {patients.length === 0 ? (
                <p className="py-4 text-ink-muted">
                  No patients have connected yet. Share your 4-digit key ({caregiver.caregiverKey}) with your patient.
                </p>
              ) : (
                patients.map((p) => {
                  const status = p.status || 'pending';
                  return (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <p className="text-lg font-bold">{p.displayName}</p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                              status === 'approved'
                                ? 'bg-emerald-100 text-emerald-700'
                                : status === 'rejected'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <p className="text-sm text-ink-muted">{p.sessionDurationMinutes} min sessions</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {status === 'approved' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setReminderTarget(p);
                                setReminderSentMsg('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-control border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100"
                            >
                              <Bell className="h-4 w-4" />
                              Send Reminder
                            </button>
                            <button
                              type="button"
                              onClick={() => openMusicPanel(p)}
                              className="inline-flex items-center gap-1.5 rounded-control border border-sky-300 bg-sky-50 px-3.5 py-2 text-sm font-bold text-sky-800 hover:bg-sky-100"
                            >
                              <Music className="h-4 w-4" />
                              Music
                            </button>
                            <button
                              type="button"
                              onClick={() => openMemoryBank(p)}
                              className="inline-flex items-center gap-1.5 rounded-control border border-violet-300 bg-violet-50 px-3.5 py-2 text-sm font-bold text-violet-800 hover:bg-violet-100"
                            >
                              <Image className="h-4 w-4" />
                              Memory Bank
                            </button>
                            <button
                              type="button"
                              onClick={() => viewProgress(p)}
                              className="inline-flex items-center gap-1.5 rounded-control border border-primary/40 bg-primary/10 px-3.5 py-2 text-sm font-bold text-primary-dark hover:bg-primary/20"
                            >
                              <BarChart3 className="h-4 w-4" />
                              View Progress
                            </button>
                          </>
                        )}
                        {status !== 'approved' && (
                          <button
                            type="button"
                            disabled={updatingId === p.id}
                            onClick={() => handleStatusChange(p.id, 'approved')}
                            className="rounded-control bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Allow
                          </button>
                        )}
                        {status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={updatingId === p.id}
                            onClick={() => handleStatusChange(p.id, 'rejected')}
                            className="rounded-control border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {reminderTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
              <section className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-amber-300/80 bg-surface-card p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium">Send Instant Reminder — {reminderTarget.displayName}</h2>
                  <p className="text-sm text-ink-muted">
                    This pops up immediately on {reminderTarget.displayName}&apos;s screen without refreshing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReminderTarget(null)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                  aria-label="Close reminder form"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSendReminder} className="mt-4 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={reminderText}
                  onChange={(e) => setReminderText(e.target.value)}
                  placeholder="Type a reminder or tap the mic to record…"
                  className="min-h-12 flex-1 rounded-control border border-line200 bg-white px-4 py-2 text-base text-ink focus:border-primary-dark focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => (recordingFor === 'reminder' ? stopRecording() : startRecording('reminder'))}
                  title={recordingFor === 'reminder' ? 'Stop recording' : 'Record voice reminder'}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
                    recordingFor === 'reminder'
                      ? 'animate-pulse border-rose-500 bg-rose-500 text-white'
                      : 'border-line200 bg-white text-ink hover:bg-surface-muted'
                  }`}
                >
                  {recordingFor === 'reminder' ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                <button
                  type="submit"
                  disabled={sendingReminder || (!reminderText.trim() && !reminderAudio)}
                  className="inline-flex min-h-12 items-center gap-2 rounded-control bg-primary px-6 text-base font-bold text-ink-inverse hover:bg-primary-dark disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {sendingReminder ? 'Sending…' : 'Send Now'}
                </button>
              </form>
              {reminderAudio && (
                <div className="mt-3 flex items-center gap-3">
                  <audio controls src={reminderAudio} className="h-9" />
                  <button
                    type="button"
                    onClick={() => setReminderAudio('')}
                    title="Remove recording"
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
              {reminderSentMsg && (
                <p className="mt-3 text-sm font-bold text-emerald-700">{reminderSentMsg}</p>
              )}
              </section>
            </div>
          )}

          {musicTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
              <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-sky-300/80 bg-surface-card p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium">Music &amp; Audio — {musicTarget.displayName}</h2>
                  <p className="text-sm text-ink-muted">
                    Upload calming music or voice notes. They appear immediately in {musicTarget.displayName}&apos;s music player.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMusicTarget(null)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                  aria-label="Close music panel"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleAddMusic} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  placeholder="Track title (e.g. Morning Flute)"
                  className="min-h-11 rounded-control border border-line200 bg-white px-3.5 text-sm text-ink focus:border-primary-dark focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioSelect}
                    className="min-w-0 flex-1 text-sm text-ink-muted file:mr-3 file:rounded-control file:border-0 file:bg-sky-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-sky-800"
                  />
                  <button
                    type="button"
                    onClick={() => (recordingFor === 'music' ? stopRecording() : startRecording('music'))}
                    title={recordingFor === 'music' ? 'Stop recording' : 'Record voice'}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${
                      recordingFor === 'music'
                        ? 'animate-pulse border-rose-500 bg-rose-500 text-white'
                        : 'border-line200 bg-white text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {recordingFor === 'music' ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                </div>
                {musicAudio && (
                  <div className="flex items-center gap-3 sm:col-span-2">
                    <audio controls src={musicAudio} className="h-9" />
                    <button
                      type="button"
                      onClick={() => setMusicAudio('')}
                      title="Remove recording"
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {musicError && (
                  <p className="text-sm font-medium text-rose-600 sm:col-span-2">{musicError}</p>
                )}
                <button
                  type="submit"
                  disabled={savingMusic || !musicTitle.trim() || !musicAudio}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-bold text-ink-inverse hover:bg-primary-dark disabled:opacity-50 sm:col-span-2"
                >
                  <Plus className="h-4 w-4" />
                  {savingMusic ? 'Uploading…' : 'Upload Audio'}
                </button>
              </form>

              {tracks.length > 0 && (
                <div className="mt-6 space-y-3">
                  {tracks.map((tr) => (
                    <div key={tr.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line200 bg-white p-3.5">
                      <span className="text-sm font-bold text-ink">{tr.title}</span>
                      <div className="flex items-center gap-2">
                        <audio controls src={tr.audioDataUrl} className="h-9 max-w-full" />
                        <button
                          type="button"
                          onClick={() => handleDeleteMusic(tr.id)}
                          title="Delete audio"
                          className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </section>
            </div>
          )}

          {memoryTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
              <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-violet-300/80 bg-surface-card p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium">Memory Bank — {memoryTarget.displayName}</h2>
                  <p className="text-sm text-ink-muted">
                    Add familiar family photos and stories for {memoryTarget.displayName} to browse.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMemoryTarget(null)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                  aria-label="Close memory bank"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleAddMemory} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={memoryTitle}
                  onChange={(e) => setMemoryTitle(e.target.value)}
                  placeholder="Title (e.g. Granddaughter Maya)"
                  className="min-h-11 rounded-control border border-line200 bg-white px-3.5 text-sm text-ink focus:border-primary-dark focus:outline-none"
                />
                <select
                  value={memoryCategory}
                  onChange={(e) => setMemoryCategory(e.target.value)}
                  className="min-h-11 rounded-control border border-line200 bg-white px-3.5 text-sm text-ink focus:border-primary-dark focus:outline-none"
                >
                  <option value="Family">Family</option>
                  <option value="Place">Place</option>
                  <option value="Event">Event</option>
                </select>
                <input
                  type="text"
                  value={memoryDesc}
                  onChange={(e) => setMemoryDesc(e.target.value)}
                  placeholder="Short note or story (optional)"
                  className="min-h-11 rounded-control border border-line200 bg-white px-3.5 text-sm text-ink focus:border-primary-dark focus:outline-none sm:col-span-2"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="text-sm text-ink-muted file:mr-3 file:rounded-control file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-bold file:text-primary-dark"
                />
                {memoryPhoto && (
                  <img src={memoryPhoto} alt="Preview" className="h-20 w-20 rounded-lg border border-line200 object-cover" />
                )}
                {memoryError && (
                  <p className="text-sm font-medium text-rose-600 sm:col-span-2">{memoryError}</p>
                )}
                <button
                  type="submit"
                  disabled={savingMemory || !memoryTitle.trim()}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-bold text-ink-inverse hover:bg-primary-dark disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {savingMemory ? 'Saving…' : 'Add Memory'}
                </button>
              </form>

              {memories.length > 0 && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {memories.map((m) => (
                    <div key={m.id} className="overflow-hidden rounded-xl border border-line200 bg-white">
                      {m.photoDataUrl && (
                        <img src={m.photoDataUrl} alt={m.title} className="h-40 w-full object-cover" />
                      )}
                      <div className="p-3.5">
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">
                          {m.category}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-ink">{m.title}</h3>
                        {m.description && <p className="mt-1 text-sm text-ink-muted">{m.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              </section>
            </div>
          )}

          {selectedPatient && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
              <section className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium">
                    Performance &amp; Records — {selectedPatient.displayName}
                  </h2>
                  <p className="text-sm text-ink-muted">Accuracy and game activity across recent sessions.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                  aria-label="Close progress"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {loadingProgress ? (
                <p className="py-8 text-center text-ink-muted">Loading performance records…</p>
              ) : (
                <div className="mt-6 space-y-6">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Total Attempts</p>
                      <p className="mt-1 text-2xl font-bold text-ink">{totalGames}</p>
                    </div>
                    <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Cleared / Fumbled</p>
                      <p className="mt-1 text-xl font-bold text-ink">
                        <span className="text-emerald-700">{clearedCount} Cleared</span>
                        {' · '}
                        <span className="text-rose-600">{fumbledCount} Fumbled</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Overall Accuracy</p>
                      <p className="mt-1 text-2xl font-bold text-primary-dark">{avgAccuracy}%</p>
                    </div>
                  </div>

                  {chartData.length === 0 ? (
                    <p className="rounded-xl border border-line200 bg-surface-muted/30 p-6 text-center text-ink-muted">
                      No game records yet. Have {selectedPatient.displayName} play a game to see performance graphs here.
                    </p>
                  ) : (
                    <>
                      <div className="h-72 w-full rounded-xl border border-line200 bg-white p-4">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Legend />
                            {activeGameTypes.map((gameType) => (
                              <Line
                                key={gameType}
                                type="monotone"
                                dataKey={gameType}
                                name={GAME_LABELS[gameType] || gameType}
                                stroke={GAME_COLORS[gameType] || '#0f766e'}
                                strokeWidth={2.5}
                                dot={{ r: 4 }}
                                connectNulls
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="rounded-xl border border-line200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="text-base font-bold text-ink">Daily Activity &amp; Streaks</h3>
                            <p className="text-xs text-ink-muted">Last 12 weeks of game activity</p>
                          </div>
                          <div className="flex items-center gap-4 text-sm font-bold">
                            <span className="inline-flex items-center gap-1.5 text-amber-600">
                              <Flame className="h-4 w-4" />
                              Current Streak: {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                            </span>
                            <span className="text-emerald-700">
                              Best: {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
                          {weeks.map((week, wIdx) => (
                            <div key={wIdx} className="flex flex-col gap-1.5">
                              {week.map((day) => {
                                const color =
                                  day.count === 0
                                    ? 'bg-slate-100'
                                    : day.count <= 2
                                      ? 'bg-emerald-200'
                                      : day.count <= 4
                                        ? 'bg-emerald-400'
                                        : 'bg-emerald-600';
                                return (
                                  <div
                                    key={day.key}
                                    title={`${day.key}: ${day.count} ${day.count === 1 ? 'game' : 'games'}`}
                                    className={`h-4 w-4 rounded-xs border border-black/5 ${color}`}
                                  />
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-line200 text-xs uppercase text-ink-muted">
                              <th className="py-2 pr-4">Game</th>
                              <th className="py-2 pr-4">Level</th>
                              <th className="py-2 pr-4">Accuracy</th>
                              <th className="py-2 pr-4">Reaction</th>
                              <th className="py-2">Recorded</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line200">
                            {telemetry.slice(0, 10).map((item) => (
                              <tr key={item.id}>
                                <td className="py-2.5 pr-4 font-medium">
                                  {GAME_LABELS[item.gameType] || item.gameType}
                                </td>
                                <td className="py-2.5 pr-4">{item.difficulty}</td>
                                <td className="py-2.5 pr-4 font-bold text-primary-dark">{item.accuracy}%</td>
                                <td className="py-2.5 pr-4">
                                  {item.reactionTimeMs > 0 ? `${item.reactionTimeMs} ms` : '—'}
                                </td>
                                <td className="py-2.5 text-ink-muted">
                                  {new Date(item.recordedAt).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
