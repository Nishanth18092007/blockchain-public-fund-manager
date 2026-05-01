const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory Ledger DB (Mocking Hyperledger Fabric State)
const ledger = [];
const adminQueue = []; // Queue for Auditor proposals, Public reports, and AI alerts


// Seed Data
ledger.push({
  tx_id: uuidv4(),
  timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
  from_account_id: "Dept_of_Education",
  to_account_id: "vendor_789 (ABC Supplies)",
  amount: 250000,
  status: "PAID",
  signatures: ["sig_admin1", "sig_auditor1"],
  is_anomalous: false
});

// Mock Authentication
app.post('/api/auth/login', (req, res) => {
  const { username, role } = req.body;
  if (!username || !role) return res.status(400).json({ error: "Username and role required" });
  
  // Return a mock token (in a real app, this would be a JWT)
  const token = `mock-token-${role}-${username}`;
  res.json({ token, role, username });
});

// Middleware to simulate RBAC based on token
const requireRole = (roles) => (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer mock-token-')) {
    return res.status(401).json({ error: "Unauthorized: Please log in" });
  }
  
  const userRole = authHeader.split('-')[2]; // extracts role from 'mock-token-role-user'
  if (!userRole || !roles.includes(userRole)) {
    return res.status(403).json({ error: "Access Denied: Insufficient Permissions" });
  }
  next();
};

// 1. Ingestion Endpoint (Admin/System)
app.post('/api/transactions', requireRole(['admin']), (req, res) => {
  const { from_account_id, to_account_id, amount, purpose } = req.body;
  
  // Simulate ML Pipeline Flagging
  const is_anomalous = amount > 500000;
  
  const tx = {
    tx_id: uuidv4(),
    timestamp: new Date().toISOString(),
    from_account_id,
    to_account_id,
    amount,
    purpose,
    status: is_anomalous ? "FLAGGED" : "CREATED",
    signatures: ["system_sig"],
    is_anomalous,
    ml_explainability: is_anomalous ? {
      score: 0.94,
      reasons: ["Amount exceeds historical mean by 3.2x", "Unusual purpose code"]
    } : null
  };
  
  ledger.push(tx);

  // If AI flags it, report it to the Admin queue immediately
  if (is_anomalous) {
    adminQueue.push({
      id: uuidv4(),
      type: 'AI_ALERT',
      tx_id: tx.tx_id,
      details: tx,
      timestamp: new Date().toISOString()
    });
  }

  res.status(201).json(tx);
});

// 1b. Auditor Propose/Update Endpoint
app.post('/api/transactions/propose', requireRole(['auditor']), (req, res) => {
  const { tx_id, from_account_id, to_account_id, amount, purpose } = req.body;
  
  const proposal = {
    id: uuidv4(),
    type: 'AUDITOR_PROPOSAL',
    proposed_tx: {
      tx_id: tx_id || uuidv4(),
      timestamp: new Date().toISOString(),
      from_account_id,
      to_account_id,
      amount,
      purpose,
      status: "PENDING_ADMIN_APPROVAL",
      signatures: ["auditor_sig"]
    },
    timestamp: new Date().toISOString(),
    is_update: !!tx_id
  };

  adminQueue.push(proposal);
  res.status(201).json({ message: "Proposal sent to Admin for approval", proposal });
});

// 2. Query Ledger (Auditor - Full Access)
app.get('/api/ledger', requireRole(['auditor', 'admin']), (req, res) => {
  res.json(ledger);
});

// 3. Query Public Dashboard (Public - Redacted View)
app.get('/api/public/transactions', requireRole(['public', 'auditor', 'admin']), (req, res) => {
  // Redact PII / sensitive fields
  const redactedLedger = ledger.map(tx => ({
    tx_id: tx.tx_id,
    timestamp: tx.timestamp,
    status: tx.status,
    amount: tx.amount, // Public can see amount but not recipient identity
    from_account_id: tx.from_account_id,
    to_account_id: "*** REDACTED (Hash: " + Buffer.from(tx.to_account_id).toString('base64').substring(0,8) + ") ***"
  }));
  res.json(redactedLedger);
});

// 3b. Update Transaction Status (Auditor)
app.put('/api/transactions/:tx_id/status', requireRole(['auditor']), (req, res) => {
  const tx = ledger.find(t => t.tx_id === req.params.tx_id);
  if (!tx) return res.status(404).json({ error: "Transaction not found" });
  
  tx.status = req.body.status;
  res.json({ message: "Status updated successfully", tx });
});

// 4. Public Report Endpoint
app.post('/api/transactions/:tx_id/report', requireRole(['public']), (req, res) => {
  const tx = ledger.find(t => t.tx_id === req.params.tx_id);
  if (!tx) return res.status(404).json({ error: "Transaction not found" });

  adminQueue.push({
    id: uuidv4(),
    type: 'PUBLIC_REPORT',
    tx_id: tx.tx_id,
    timestamp: new Date().toISOString(),
    message: "A citizen has flagged this transaction as suspicious."
  });

  res.json({ message: "Report successfully submitted to Admin." });
});

// 5. Admin Queue (Fetch all alerts/proposals/reports)
app.get('/api/admin/queue', requireRole(['admin']), (req, res) => {
  res.json(adminQueue);
});

// 6. Admin Approve/Reject Queue Item
app.put('/api/admin/queue/:id/approve', requireRole(['admin']), (req, res) => {
  const { action } = req.body; // 'APPROVE' or 'REJECT' (or 'ACKNOWLEDGE')
  const itemIndex = adminQueue.findIndex(q => q.id === req.params.id);
  
  if (itemIndex === -1) return res.status(404).json({ error: "Item not found in queue" });
  
  const item = adminQueue[itemIndex];
  
  if (item.type === 'AUDITOR_PROPOSAL' && action === 'APPROVE') {
    if (item.is_update) {
      const existingTxIndex = ledger.findIndex(t => t.tx_id === item.proposed_tx.tx_id);
      if(existingTxIndex !== -1) {
         ledger[existingTxIndex] = { ...ledger[existingTxIndex], ...item.proposed_tx, status: "UPDATED" };
      }
    } else {
      item.proposed_tx.status = "CREATED";
      ledger.push(item.proposed_tx);
    }
  } else if (item.type === 'AI_ALERT' && action === 'APPROVE') {
      const tx = ledger.find(t => t.tx_id === item.tx_id);
      if (tx) {
          tx.status = "APPROVED";
      }
  } else if (item.type === 'AI_ALERT' && action === 'REJECT') {
      const tx = ledger.find(t => t.tx_id === item.tx_id);
      if (tx) {
          tx.status = "REJECTED";
      }
  }

  // Remove from queue after processing
  adminQueue.splice(itemIndex, 1);
  res.json({ message: `Item ${action}D successfully` });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Blockchain mockup server running on http://localhost:${PORT}`);
});
