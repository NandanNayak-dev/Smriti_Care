import { useState, useEffect } from 'react';
import { Music, X } from 'lucide-react';
import { api } from '@/lib/api';

export default function MusicPlayer() {
  const [open, setOpen] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [patientId, setPatientId] = useState(null);
  const [musicNotice, setMusicNotice] = useState(null);

  const isPatientPage =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/app');

  useEffect(() => {
    if (!isPatientPage) return;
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
  }, [isPatientPage]);

  useEffect(() => {
    if (!isPatientPage || !patientId) return;
    api
      .getMusic(patientId)
      .then((res) => setTracks(res.tracks || []))
      .catch(() => {});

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
  }, [isPatientPage, patientId]);

  if (!isPatientPage) return null;

  return (
    <>
      {musicNotice && (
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
        <div className="flex max-h-[26rem] w-80 flex-col overflow-hidden rounded-2xl border border-line200 bg-surface-card shadow-xl sm:w-96">
          <div className="flex items-center justify-between bg-sky-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Music className="h-5 w-5" />
              <span className="text-base font-bold">Music &amp; Audio</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 hover:bg-white/15"
              aria-label="Close music player"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {tracks.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">
                No audio tracks uploaded yet. Your caregiver can add music from their dashboard.
              </p>
            ) : (
              tracks.map((tr) => (
                <div key={tr.id} className="rounded-xl border border-line200 bg-white p-3">
                  <p className="mb-2 text-sm font-bold text-ink">{tr.title}</p>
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
