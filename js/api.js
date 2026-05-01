// api.js - Centralized API calls mimicking frontend to backend connection

const API_URL = 'http://localhost:3000/api';

async function fetchLedger(role) {
    try {
        const endpoint = role === 'public' ? '/public/transactions' : '/ledger';
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
                'x-user-role': role
            }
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
                'x-user-role': 'admin'
            },
            body: JSON.stringify(payload)
        });
        return await response.json();
    } catch (e) {
        console.error("Failed to ingest", e);
    }
}

function generateMerkleProof(txId) {
    // Mock proof generation for public verification
    return {
        tx_hash: "0x" + Math.random().toString(16).substr(2, 64),
        merkle_root: "0x" + Math.random().toString(16).substr(2, 64),
        anchor_tx: "0xeth" + Math.random().toString(16).substr(2, 40),
        status: "VERIFIED_ON_ETHEREUM"
    };
}
