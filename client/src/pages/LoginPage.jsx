import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, HeartHandshake } from 'lucide-react';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';
export default function LoginPage() {
    const navigate = useNavigate();
    const [role, setRole] = useState(null);
    const [patientName, setPatientName] = useState('');
    const [keyInput, setKeyInput] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const connectPatient = async () => {
        setError('');
        if (!patientName.trim()) {
            setError('Please enter your name.');
            return;
        }
        if (keyInput.length !== 4) {
            setError('Please enter a 4-digit key.');
            return;
        }
        setBusy(true);
        try {
            const res = await api.connectPatient(keyInput, patientName.trim());
            localStorage.setItem('smrithicare_caregiver', JSON.stringify(res.caregiver));
            if (res.patient) {
                localStorage.setItem('smrithicare_patient', JSON.stringify(res.patient));
            }
            navigate('/app');
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Could not connect.');
        }
        finally {
            setBusy(false);
        }
    };
    if (role === 'patient') {
        return (<main className="flex min-h-dvh flex-col bg-paper50 px-5 py-8">
        <p className="flex items-center gap-2.5 text-xl font-medium text-ink950">
          <img src={appIcon} alt="" className="h-7 w-7"/>
          SmritiCare
        </p>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-medium text-ink950">Who is your caregiver?</h1>
          <p className="mt-3 text-lg text-ink700">Enter your name and the 4-digit key from your caregiver to connect.</p>
          <div className="mt-8 flex flex-col gap-5">
            <input type="text" value={patientName} onChange={(e) => {
                setPatientName(e.target.value);
                setError('');
            }} placeholder="Your name" className="min-h-14 w-full rounded-control border-2 border-ink700/60 bg-white px-4 py-3 text-lg text-ink950 focus:border-terra600 focus:outline-none"/>
            <input type="text" inputMode="numeric" maxLength={4} value={keyInput} onChange={(e) => {
                setKeyInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setError('');
            }} placeholder="0000" className="min-h-16 w-full rounded-control border-2 border-ink700/60 bg-white px-4 py-3 text-center font-mono text-3xl font-bold tracking-[0.5em] text-ink950 focus:border-terra600 focus:outline-none"/>
            {error ? (<p className="rounded-card border border-danger/30 bg-danger/10 p-4 text-base text-danger">{error}</p>) : null}
            <button type="button" disabled={busy || keyInput.length !== 4 || !patientName.trim()} onClick={connectPatient} className="flex min-h-14 w-full items-center justify-center rounded-control bg-terra600 px-6 py-3 text-lg font-bold text-paper50 hover:bg-terra700 disabled:opacity-50">
              {busy ? 'Connecting…' : 'Connect'}
            </button>
            <button type="button" onClick={() => setRole(null)} className="self-start text-base font-bold text-terra700 underline underline-offset-4">
              Back
            </button>
          </div>
        </div>
      </main>);
    }
    return (<main className="flex min-h-dvh flex-col bg-paper50 px-5 py-8">
      <p className="flex items-center gap-2.5 text-xl font-medium text-ink950">
        <img src={appIcon} alt="" className="h-7 w-7"/>
        SmritiCare
      </p>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-10">
        <div className="text-center">
          <h1 className="text-4xl font-medium tracking-tight text-ink950 md:text-5xl">
            Who is using SmritiCare?
          </h1>
          <p className="mt-3 text-lg text-ink700">Choose your role to continue.</p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <button type="button" onClick={() => setRole('patient')} className="group flex flex-col justify-between rounded-2xl bg-terra600 p-7 text-left text-paper50 shadow-md transition hover:-translate-y-0.5 hover:bg-terra700 hover:shadow-lg">
            <div>
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-paper50">
                <Brain className="h-7 w-7"/>
              </span>
              <h2 className="mt-6 text-2xl font-bold">I am a patient</h2>
              <p className="mt-2 text-base text-paper50/90">
                Play memory games &amp; see reminders
              </p>
            </div>
            <span className="mt-8 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-paper50/90">
              Continue <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1"/>
            </span>
          </button>

          <button type="button" onClick={() => navigate('/caregiver/login')} className="group flex flex-col justify-between rounded-2xl border-2 border-line200 bg-white p-7 text-left text-ink950 shadow-sm transition hover:-translate-y-0.5 hover:border-terra600 hover:shadow-lg">
            <div>
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-terra600/10 text-terra600">
                <HeartHandshake className="h-7 w-7"/>
              </span>
              <h2 className="mt-6 text-2xl font-bold">I am a caregiver</h2>
              <p className="mt-2 text-base text-ink700">
                Manage care, reminders &amp; progress
              </p>
            </div>
            <span className="mt-8 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-terra600">
              Continue <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1"/>
            </span>
          </button>
        </div>
      </div>
    </main>);
}
