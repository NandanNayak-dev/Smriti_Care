import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyCheck, Palette, LayoutGrid, Route, Zap, Fish, Footprints, Volume2, VolumeX, RefreshCw, Bell, Flame } from 'lucide-react';
import appIcon from '@/appicon.png';
import { api } from '@/lib/api';
import { LANGUAGE_LABELS } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import MatchPairsGame from '@/components/games/MatchPairsGame';
import ColorSequenceGame from '@/components/games/ColorSequenceGame';
import MemoryBlocksGame from '@/components/games/MemoryBlocksGame';
import PathMatchGame from '@/components/games/PathMatchGame';
import QuickTapGame from '@/components/games/QuickTapGame';
import FishTraceGame from '@/components/games/FishTraceGame';
import FrogLeapGame from '@/components/games/FrogLeapGame';
const GAME_ICONS = {
    'match-pairs': CopyCheck,
    'color-sequence': Palette,
    'memory-blocks': LayoutGrid,
    'path-match': Route,
    'quick-tap': Zap,
    'fish-trace': Fish,
    'frog-leap': Footprints,
};
const GAME_ICON_STYLES = {
    'match-pairs': 'bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm',
    'color-sequence': 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm',
    'memory-blocks': 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm',
    'path-match': 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm',
    'quick-tap': 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-sm',
    'fish-trace': 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-sm',
    'frog-leap': 'bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-sm',
};
const GAME_IDS = ['match-pairs', 'color-sequence', 'memory-blocks', 'path-match', 'quick-tap', 'fish-trace', 'frog-leap'];
export default function PatientHomePage() {
    const { lang, setLang, voiceEnabled, setVoiceEnabled, t, speakText } = useLanguage();
    const [caregiver, setCaregiver] = useState(null);
    const [patient, setPatient] = useState(null);
    const [activeGame, setActiveGame] = useState(null);
    const [checkingStatus, setCheckingStatus] = useState(false);
    const [incomingReminder, setIncomingReminder] = useState(null);
    const [memories, setMemories] = useState([]);

    const refreshStatus = async (patientId) => {
        setCheckingStatus(true);
        try {
            const res = await api.getPatientDetails(patientId);
            if (res.patient) {
                setPatient(res.patient);
                localStorage.setItem('smrithicare_patient', JSON.stringify(res.patient));
            }
            if (res.memories) {
                setMemories(res.memories);
            }
        }
        catch {
            // ignore
        }
        finally {
            setCheckingStatus(false);
        }
    };

    useEffect(() => {
        const cRaw = localStorage.getItem('smrithicare_caregiver');
        const pRaw = localStorage.getItem('smrithicare_patient');
        if (cRaw)
            setCaregiver(JSON.parse(cRaw));
        if (pRaw) {
            const parsed = JSON.parse(pRaw);
            setPatient(parsed);
            if (parsed?.id) {
                refreshStatus(parsed.id);
            }
        }
    }, []);
    useEffect(() => {
        if (!patient?.id)
            return;
        const source = new EventSource(`/api/patients/${encodeURIComponent(patient.id)}/events`);
        source.onmessage = async (event) => {
            try {
                const payload = JSON.parse(event.data);
                if (payload.type === 'status' && payload.patient) {
                    setPatient(payload.patient);
                    localStorage.setItem('smrithicare_patient', JSON.stringify(payload.patient));
                    if (payload.status !== 'approved') {
                        setActiveGame(null);
                    }
                }
                if (payload.type === 'memory' && payload.memory) {
                    setMemories((prev) => [payload.memory, ...prev]);
                }
                if (payload.type === 'reminder' && payload.reminder) {
                    let spokenLabel = payload.reminder.label;
                    if (!payload.reminder.audioDataUrl && lang !== 'en') {
                        try {
                            const tr = await api.translate(spokenLabel, lang);
                            if (tr?.translated) spokenLabel = tr.translated;
                        }
                        catch {
                            // fallback to original
                        }
                    }
                    setIncomingReminder({ ...payload.reminder, label: spokenLabel });
                    if (!payload.reminder.audioDataUrl) {
                        speakText(spokenLabel);
                    }
                }
            }
            catch {
                // ignore
            }
        };
        return () => source.close();
    }, [patient?.id, lang, speakText]);
    const renderGame = () => {
        const back = () => setActiveGame(null);
        switch (activeGame) {
            case 'match-pairs':
                return <MatchPairsGame onBack={back}/>;
            case 'color-sequence':
                return <ColorSequenceGame onBack={back}/>;
            case 'memory-blocks':
                return <MemoryBlocksGame onBack={back}/>;
            case 'path-match':
                return <PathMatchGame onBack={back}/>;
            case 'quick-tap':
                return <QuickTapGame onBack={back}/>;
            case 'fish-trace':
                return <FishTraceGame onBack={back}/>;
            case 'frog-leap':
                return <FrogLeapGame onBack={back}/>;
            default:
                return null;
        }
    };
    return (<main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-canvas px-5 pt-4 pb-10">
      {incomingReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-white p-6 text-center shadow-2xl">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Bell className="h-7 w-7" />
            </span>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-amber-700">
              Reminder from {caregiver?.displayName || 'Caregiver'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-ink">{incomingReminder.label}</h2>
            {incomingReminder.audioDataUrl && (
              <div className="mt-4">
                <audio controls src={incomingReminder.audioDataUrl} className="mx-auto h-10 w-full" />
              </div>
            )}
            {incomingReminder.timeOfDay && (
              <p className="mt-1 text-sm text-ink-muted">{incomingReminder.timeOfDay}</p>
            )}
            <button
              type="button"
              onClick={() => setIncomingReminder(null)}
              className="mt-6 min-h-12 w-full rounded-control bg-primary px-6 py-2.5 text-base font-bold text-ink-inverse hover:bg-primary-dark"
            >
              Got it
            </button>
          </div>
        </div>
      )}
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2.5 text-xl font-medium text-ink">
          <img src={appIcon} alt="" className="h-7 w-7"/>
          SmritiCare
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-control border border-line200 bg-surface-card p-0.5">
            {['en', 'hi', 'kn'].map((code) => (<button key={code} type="button" onClick={() => setLang(code)} className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${lang === code ? 'bg-primary text-ink-inverse' : 'text-ink-muted hover:text-ink'}`}>
                {LANGUAGE_LABELS[code]}
              </button>))}
          </div>

          <button type="button" onClick={() => setVoiceEnabled(!voiceEnabled)} title={voiceEnabled ? t.voiceOn : t.voiceOff} className={`inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-bold transition ${voiceEnabled
            ? 'border-primary/40 bg-primary/10 text-primary-dark'
            : 'border-line200 bg-surface-card text-ink-muted'}`}>
            {voiceEnabled ? <Volume2 className="h-4 w-4"/> : <VolumeX className="h-4 w-4"/>}
            {voiceEnabled ? t.voiceOn : t.voiceOff}
          </button>

          <Link
            to="/app/activity"
            className="inline-flex items-center gap-1.5 rounded-control border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            <Flame className="h-4 w-4" />
            Activity
          </Link>
          <Link to="/caregiver/dashboard" className="rounded-control px-3 py-1.5 text-sm font-bold text-ink-muted underline underline-offset-4 hover:bg-surface-muted hover:text-ink">
            {caregiver?.displayName ? `${t.caregiver}: ${caregiver.displayName}` : t.caregiver}
          </Link>
        </div>
      </header>

      {patient && patient.status !== 'approved' ? (
        <section className="mt-8 rounded-2xl border border-line200/80 bg-surface-card p-8 text-center shadow-sm">
          <h1 className="text-2xl font-medium text-ink">
            {patient.status === 'rejected'
              ? 'Access Not Approved'
              : 'Waiting for Caregiver Approval'}
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            {patient.status === 'rejected'
              ? 'Your caregiver has not approved this connection request.'
              : `Hi ${patient.displayName}, please ask your caregiver (${caregiver?.displayName || 'your caregiver'}) to allow your request on their dashboard.`}
          </p>
          {patient.status !== 'rejected' && (
            <button
              type="button"
              disabled={checkingStatus}
              onClick={() => refreshStatus(patient.id)}
              className="mt-6 inline-flex items-center gap-2 rounded-control bg-primary px-5 py-2.5 text-sm font-bold text-ink-inverse hover:bg-primary-dark disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${checkingStatus ? 'animate-spin' : ''}`} />
              {checkingStatus ? 'Checking…' : 'Refresh Status'}
            </button>
          )}
        </section>
      ) : activeGame ? (<section className="mt-6 rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-sm">
          {renderGame()}
        </section>) : (<>
          <section className="mt-8 rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-sm">
            <h1 className="text-3xl font-medium text-ink">
              {t.hello}
              {patient?.displayName ? `, ${patient.displayName}` : ''}
            </h1>
            <p className="mt-2 text-lg text-ink-muted">{t.patientSubtitle}</p>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            {GAME_IDS.map((id) => {
                const Icon = GAME_ICONS[id];
                const gameText = t.games[id];
                return (<button key={id} type="button" onClick={() => setActiveGame(id)} className="flex flex-col items-start rounded-2xl border border-line200/80 bg-surface-card p-5 text-left shadow-sm transition hover:border-primary/50 hover:shadow-md">
                  <div className="flex w-full items-center justify-between">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${GAME_ICON_STYLES[id]}`}>
                      <Icon className="h-6 w-6"/>
                    </span>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-dark">
                      {gameText.badge}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-medium text-ink">{gameText.title}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{gameText.description}</p>
                </button>);
            })}
          </section>

          {memories.length > 0 && (
            <section className="mt-8 rounded-2xl border border-line200/80 bg-surface-card p-6 shadow-sm">
              <h2 className="text-2xl font-medium text-ink">Memory Bank</h2>
              <p className="mt-1 text-sm text-ink-muted">Tap a memory card to hear it read aloud.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {memories.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => speakText(`${m.title}. ${m.description || ''}`)}
                    className="overflow-hidden rounded-xl border border-line200 bg-white text-left shadow-xs transition hover:border-primary/50 hover:shadow-md"
                  >
                    {m.photoDataUrl && (
                      <img src={m.photoDataUrl} alt={m.title} className="h-44 w-full object-cover" />
                    )}
                    <div className="p-4">
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">
                        {m.category}
                      </span>
                      <h3 className="mt-2 text-lg font-bold text-ink">{m.title}</h3>
                      {m.description && <p className="mt-1 text-sm text-ink-muted">{m.description}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>)}
    </main>);
}
