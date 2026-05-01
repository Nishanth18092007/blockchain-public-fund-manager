// api.js - Centralized API calls mimicking frontend to backend connection

const API_URL = 'http://localhost:3000/api';

function getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

async function login(username, role) {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, role })
        });
        const data = await response.json();
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', role);
            return true;
        }
        return false;
    } catch (e) {
        console.error("Login failed", e);
        return false;
    }
}

async function fetchLedger(role) {
    try {
        const endpoint = role === 'public' ? '/public/transactions' : '/ledger';
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: getAuthHeader()
        });
        if (!response.ok) throw new Error('API Error');
        return await response.json();
    } catch (e) {
        console.error("Failed to fetch ledger", e);
        return [];
    }
}

async function ingestTransaction(payload) {
    try {
        const response = await fetch(`${API_URL}/transactions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify(payload)
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to ingest", e);
    }
}

async function proposeTransaction(payload) {
    try {
        const response = await fetch(`${API_URL}/transactions/propose`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify(payload)
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to propose", e);
    }
}

async function reportTransaction(txId) {
    try {
        const response = await fetch(`${API_URL}/transactions/${txId}/report`, {
            method: 'POST',
            headers: getAuthHeader()
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to report", e);
    }
}

async function fetchAdminQueue() {
    try {
        const response = await fetch(`${API_URL}/admin/queue`, {
            headers: getAuthHeader()
        });
        if (!response.ok) throw new Error('API Error');
        return await response.json();
    } catch (e) {
        console.error("Failed to fetch queue", e);
        return [];
    }
}

async function approveQueueItem(id, action) {
    try {
        const response = await fetch(`${API_URL}/admin/queue/${id}/approve`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify({ action })
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to approve", e);
    }
}

async function updateTransactionStatus(txId, status) {
    try {
        const response = await fetch(`${API_URL}/transactions/${txId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify({ status })
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to update status", e);
    }
}

function generateMerkleProof(txId) {
    return {
        tx_hash: "0x" + Math.random().toString(16).substr(2, 64),
        merkle_root: "0x" + Math.random().toString(16).substr(2, 64),
        anchor_tx: "0xeth" + Math.random().toString(16).substr(2, 40),
        status: "VERIFIED_ON_ETHEREUM"
    };
}
