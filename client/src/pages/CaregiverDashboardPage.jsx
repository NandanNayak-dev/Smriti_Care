import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';

export default function CaregiverDashboardPage() {
  const navigate = useNavigate();
  const [caregiver, setCaregiver] = useState(null);
  const [patients, setPatients] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const raw = localStorage.getItem('SmritiCare_caregiver');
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

  if (!caregiver) return null;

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
                localStorage.removeItem('SmritiCare_token');
                localStorage.removeItem('SmritiCare_caregiver');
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

                      <div className="flex items-center gap-2">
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
        </div>
      </main>
    </div>
  );
}
