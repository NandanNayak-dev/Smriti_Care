async function request(path, options) {
    const token = localStorage.getItem('smrithicare_token');
    const res = await fetch(path, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options?.headers || {}),
        },
    });
    const text = await res.text();
    let data = {};
    if (text) {
        try {
            data = JSON.parse(text);
        }
        catch {
            throw new Error(res.ok
                ? 'Invalid JSON response from server.'
                : `Server error (${res.status}): ${res.statusText || 'Unexpected response'}`);
        }
    }
    else if (!res.ok) {
        throw new Error(`Server unreachable or returned an empty response (${res.status}). Make sure the backend server is running.`);
    }
    if (!res.ok) {
        throw new Error(data.error || 'Request failed');
    }
    return data;
}
export const api = {
    health: () => request('/api/health'),
    signup: (body) => request('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    login: (body) => request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    connectPatient: (caregiverKey, displayName) => request('/api/patient/connect', {
        method: 'POST',
        body: JSON.stringify({ caregiverKey, displayName }),
    }),
    getPatients: (caregiverId) => request(`/api/patients?caregiverId=${encodeURIComponent(caregiverId)}`),
    updatePatientStatus: (id, status) => request(`/api/patients/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
    }),
    createPatient: (body) => request('/api/patients', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    getPatientDetails: (id) => request(`/api/patients/${encodeURIComponent(id)}`),
    addMemory: (patientId, body) => request('/api/memories', {
        method: 'POST',
        body: JSON.stringify({ patientId, ...body }),
    }),
    getMusic: (patientId) => request(`/api/patients/${encodeURIComponent(patientId)}/music`),
    addMusic: (patientId, body) => request('/api/music', {
        method: 'POST',
        body: JSON.stringify({ patientId, ...body }),
    }),
    deleteMusic: (id) => request(`/api/music/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    }),
    sendReminder: (body) => request('/api/reminders', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    recordTelemetry: (body) => request('/api/telemetry', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    chat: (body) => request('/api/chat', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
    translate: (text, lang) => request('/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text, lang }),
    }),
};
export function logGameResult({ gameType, difficulty = 1, accuracy = 100, reactionTimeMs = 0, completed = true }) {
    try {
        const raw = localStorage.getItem('smrithicare_patient');
        if (!raw)
            return;
        const patient = JSON.parse(raw);
        if (!patient?.id)
            return;
        api.recordTelemetry({
            sessionId: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            patientId: patient.id,
            gameType,
            difficulty,
            accuracy,
            reactionTimeMs,
            completed,
            recordedAt: new Date().toISOString(),
        }).catch(() => { });
    }
    catch {
        // ignore
    }
}
