import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, Lock, Mail, User } from 'lucide-react';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';
export default function CaregiverLoginPage() {
    const navigate = useNavigate();
    const [mode, setMode] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const res = mode === 'signup'
                ? await api.signup({ displayName: name, email, password })
                : await api.login({ email, password });
            localStorage.setItem('smrithicare_token', res.token);
            localStorage.setItem('smrithicare_caregiver', JSON.stringify(res.caregiver));
            navigate('/caregiver/dashboard');
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Authentication failed.');
        }
        finally {
            setBusy(false);
        }
    };
    return (<main className="flex min-h-dvh flex-col bg-surface px-5 py-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 text-xl font-medium text-ink">
          <img src={appIcon} alt="" className="h-7 w-7"/>
          SmritiCare
        </Link>
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4"/>
          Switch role
        </Link>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <div className="rounded-2xl border border-line200/80 bg-surface-card p-8 shadow-lg">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary-dark">
              <HeartHandshake className="h-6 w-6"/>
            </span>
            <h1 className="mt-4 text-2xl font-medium text-ink">
              {mode === 'login' ? 'Caregiver Login' : 'Create Caregiver Account'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {mode === 'login'
            ? 'Sign in to manage care, reminders, and progress.'
            : 'Set up your caregiver account in seconds.'}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-surface-muted p-1">
            <button type="button" onClick={() => {
            setMode('login');
            setError('');
        }} className={`rounded-lg py-2 text-sm font-bold transition ${mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
              Log in
            </button>
            <button type="button" onClick={() => {
            setMode('signup');
            setError('');
        }} className={`rounded-lg py-2 text-sm font-bold transition ${mode === 'signup' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            {mode === 'signup' ? (<div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-bold text-ink">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-ink-muted"/>
                  <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="min-h-12 w-full rounded-control border border-line200 bg-white pr-4 pl-11 text-base text-ink focus:border-primary-dark focus:outline-none"/>
                </div>
              </div>) : null}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-bold text-ink">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-ink-muted"/>
                <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-h-12 w-full rounded-control border border-line200 bg-white pr-4 pl-11 text-base text-ink focus:border-primary-dark focus:outline-none"/>
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-bold text-ink">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-ink-muted"/>
                <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="min-h-12 w-full rounded-control border border-line200 bg-white pr-4 pl-11 text-base text-ink focus:border-primary-dark focus:outline-none"/>
              </div>
            </div>

            {error ? (<p className="rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-sm font-medium text-danger">
                {error}
              </p>) : null}

            <button type="submit" disabled={busy} className="mt-2 flex min-h-12 w-full items-center justify-center rounded-control bg-primary px-6 py-3 text-base font-bold text-ink-inverse shadow-sm transition hover:bg-primary-dark disabled:opacity-50">
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </main>);
}
