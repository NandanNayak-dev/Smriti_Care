import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Flame } from 'lucide-react';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';

export default function PatientActivityPage() {
  const [patient, setPatient] = useState(null);
  const [telemetry, setTelemetry] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem('smrithicare_patient');
    if (!raw) {
      setLoading(false);
      return;
    }
    const parsed = JSON.parse(raw);
    setPatient(parsed);
    if (parsed?.id) {
      api
        .getPatientDetails(parsed.id)
        .then((res) => setTelemetry(res.telemetry || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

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

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-canvas px-5 pt-4 pb-10">
      <header className="flex min-h-16 items-center justify-between gap-4">
        <p className="flex items-center gap-2.5 text-xl font-medium text-ink">
          <img src={appIcon} alt="" className="h-7 w-7" />
          SmritiCare
        </p>
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 rounded-control border border-line200 bg-surface-card px-3.5 py-1.5 text-sm font-bold text-ink hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Games
        </Link>
      </header>

      <section className="mt-6 rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-sm">
        <h1 className="text-2xl font-medium text-ink">
          {patient?.displayName ? `${patient.displayName}'s Activity` : 'Your Activity'}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">Play games daily to build your streak!</p>

        {loading ? (
          <p className="py-8 text-center text-ink-muted">Loading activity…</p>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Current Streak</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-2xl font-bold text-amber-600">
                  <Flame className="h-5 w-5" />
                  {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                </p>
              </div>
              <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Best Streak</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
                </p>
              </div>
              <div className="rounded-xl border border-line200 bg-surface-muted/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Games Played</p>
                <p className="mt-1 text-2xl font-bold text-ink">{telemetry.length}</p>
              </div>
            </div>

            <div className="rounded-xl border border-line200 bg-white p-4">
              <h2 className="text-base font-bold text-ink">Last 12 Weeks</h2>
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
          </div>
        )}
      </section>
    </main>
  );
}
