const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory Ledger DB (Mocking Hyperledger Fabric State)
const ledger = [];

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

// Middleware to simulate RBAC based on headers
const requireRole = (roles) => (req, res, next) => {
  const userRole = req.headers['x-user-role'];
  if (!userRole || !roles.includes(userRole)) {
    return res.status(403).json({ error: "Access Denied: Insufficient Permissions" });
  }
  next();
};

// 1. Ingestion Endpoint (Admin/System)
app.post('/api/transactions', requireRole(['admin']), (req, res) => {
  const { from_account_id, to_account_id, amount, purpose } = req.body;
  
  // Simulate ML Pipeline Flagging
  // If amount > 500k, flag as anomalous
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
  res.status(201).json(tx);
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

// 4. Update Transaction Status (Auditor)
app.put('/api/transactions/:tx_id/status', requireRole(['auditor']), (req, res) => {
  const tx = ledger.find(t => t.tx_id === req.params.tx_id);
  if (!tx) return res.status(404).json({ error: "Transaction not found" });
  
  tx.status = req.body.status;
  if(req.body.annotation) {
    tx.auditor_annotation = req.body.annotation;
  }
  res.json(tx);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Blockchain mockup server running on http://localhost:${PORT}`);
});
