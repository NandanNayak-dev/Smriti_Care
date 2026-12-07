async function request(path, options) {
    const token = localStorage.getItem('SmritiCare_token');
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
    chat: (body) => request('/api/chat', {
        method: 'POST',
        body: JSON.stringify(body),
    }),
};
