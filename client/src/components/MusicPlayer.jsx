import { useState, useEffect, useRef } from 'react';
import { Mic, Music, Plus, Square, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';

export default function MusicPlayer() {
  const [open, setOpen] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [patientId, setPatientId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [musicNotice, setMusicNotice] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [audioDataUrl, setAudioDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const isPatientPage = pathname.startsWith('/app');
  const isCaregiverPage = pathname.startsWith('/caregiver/dashboard');

  useEffect(() => {
    if (!isPatientPage && !isCaregiverPage) return;

    if (isPatientPage) {
      const syncPatient = () => {
        try {
          const raw = localStorage.getItem('smrithicare_patient');
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (parsed?.id && parsed.status === 'approved') {
            setPatientId(parsed.id);
          }
        } catch {
          // ignore
        }
      };
      syncPatient();
      const interval = setInterval(syncPatient, 3000);
      return () => clearInterval(interval);
    }

    if (isCaregiverPage) {
      try {
        const raw = localStorage.getItem('smrithicare_caregiver');
        if (!raw) return;
        const cg = JSON.parse(raw);
        if (cg?.id) {
          api.getPatients(cg.id).then((res) => {
            const approved = (res.patients || []).filter((p) => p.status === 'approved');
            setPatients(approved);
            if (approved.length > 0 && !patientId) {
              setPatientId(approved[0].id);
            }
          }).catch(() => {});
        }
      } catch {
        // ignore
      }
    }
  }, [isPatientPage, isCaregiverPage, patientId]);

  useEffect(() => {
    if ((!isPatientPage && !isCaregiverPage) || !patientId) return;
    api
      .getMusic(patientId)
      .then((res) => setTracks(res.tracks || []))
      .catch(() => {});

    if (!isPatientPage) return;
    const source = new EventSource(`/api/patients/${encodeURIComponent(patientId)}/events`);
    source.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'music' && payload.track) {
          setTracks((prev) => [payload.track, ...prev]);
          setMusicNotice(payload.track);
        }
        if (payload.type === 'music-delete' && payload.trackId) {
          setTracks((prev) => prev.filter((t) => t.id !== payload.trackId));
        }
      } catch {
        // ignore
      }
    };
    return () => source.close();
  }, [isPatientPage, isCaregiverPage, patientId]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAudioDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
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
          if (typeof reader.result === 'string') setAudioDataUrl(reader.result);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      // ignore
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!patientId || !title.trim() || !audioDataUrl) return;
    setSaving(true);
    try {
      const res = await api.addMusic(patientId, {
        title: title.trim(),
        audioDataUrl,
      });
      setTracks((prev) => [res.track, ...prev]);
      setTitle('');
      setAudioDataUrl('');
      setShowUpload(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (trackId) => {
    try {
      await api.deleteMusic(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
    } catch {
      // ignore
    }
  };

  if (!isPatientPage && !isCaregiverPage) return null;

  return (
    <>
      {isPatientPage && musicNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border-2 border-sky-400 bg-sky-50 p-6 text-center shadow-2xl">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-sky-700">
              <Music className="h-7 w-7" />
            </span>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-sky-700">
              New Music Uploaded
            </p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Caregiver uploaded &ldquo;{musicNotice.title}&rdquo;
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Would you like to open the Music Player and listen now?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setMusicNotice(null)}
                className="min-h-11 flex-1 rounded-control border border-sky-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-sky-100/60"
              >
                Not now
              </button>
              <button
                type="button"
                onClick={() => {
                  setMusicNotice(null);
                  setOpen(true);
                }}
                className="min-h-11 flex-1 rounded-control bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"
              >
                Open Music
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fixed right-22 bottom-5 z-50">
        {open ? (
          <div className="flex max-h-[28rem] w-80 flex-col overflow-hidden rounded-2xl border border-line200 bg-surface-card shadow-xl sm:w-96">
            <div className="flex items-center justify-between bg-sky-600 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Music className="h-5 w-5" />
                <span className="text-base font-bold">Music &amp; Audio</span>
              </div>
              <div className="flex items-center gap-1">
                {isCaregiverPage && patientId && (
                  <button
                    type="button"
                    onClick={() => setShowUpload((s) => !s)}
                    title="Upload or record audio"
                    className="rounded-lg p-1 hover:bg-white/15"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 hover:bg-white/15"
                  aria-label="Close music player"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {isCaregiverPage && patients.length > 1 && (
              <div className="border-b border-line200 bg-white px-4 py-2">
                <select
                  value={patientId || ''}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-control border border-line200 px-2.5 py-1.5 text-xs font-bold text-ink"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isCaregiverPage && showUpload && (
              <form onSubmit={handleUpload} className="space-y-2.5 border-b border-line200 bg-sky-50/50 p-3.5">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Track title (e.g. Morning Flute)"
                  className="w-full rounded-control border border-line200 bg-white px-3 py-2 text-xs text-ink focus:border-sky-600 focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileSelect}
                    className="min-w-0 flex-1 text-xs text-ink-muted file:mr-2 file:rounded-control file:border-0 file:bg-sky-100 file:px-2.5 file:py-1.5 file:text-xs file:font-bold file:text-sky-800"
                  />
                  <button
                    type="button"
                    onClick={recording ? stopRecording : startRecording}
                    title={recording ? 'Stop recording' : 'Record voice'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
                      recording
                        ? 'animate-pulse border-rose-500 bg-rose-500 text-white'
                        : 'border-line200 bg-white text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  </button>
                </div>
                {audioDataUrl && <audio controls src={audioDataUrl} className="h-8 w-full" />}
                <button
                  type="submit"
                  disabled={saving || !title.trim() || !audioDataUrl}
                  className="w-full rounded-control bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {saving ? 'Uploading…' : 'Upload Audio'}
                </button>
              </form>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {tracks.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-muted">
                  {isCaregiverPage
                    ? 'No audio tracks yet. Click + above to upload or record.'
                    : 'No audio tracks uploaded yet. Your caregiver can add music from their dashboard.'}
                </p>
              ) : (
                tracks.map((tr) => (
                  <div key={tr.id} className="rounded-xl border border-line200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">{tr.title}</p>
                      {isCaregiverPage && (
                        <button
                          type="button"
                          onClick={() => handleDelete(tr.id)}
                          title="Delete audio"
                          className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <audio controls src={tr.audioDataUrl} className="h-9 w-full" />
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-600 text-white shadow-lg transition hover:scale-105 hover:bg-sky-700"
            aria-label="Open Music Player"
          >
            <Music className="h-6 w-6" />
          </button>
        )}
      </div>
    </>
  );
}
