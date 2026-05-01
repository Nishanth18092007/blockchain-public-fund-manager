# Public Fund Transparency Architecture

This plan outlines the creation of the Public Fund Transparency platform within the current directory. Given the scope of the architectural design, we will build a functional prototype that demonstrates the core requirements: role-based access control (RBAC), simulated immutable ledger transactions, public-facing redacted views, and an AI/ML anomaly detection mock.

## User Review Required
> [!IMPORTANT]
> Please review the technology choices and scope. To keep the application portable and easy to run without heavy infrastructure (like a full Kubernetes cluster and Hyperledger Fabric nodes), this prototype will simulate the blockchain and ML components using a Node.js backend and local storage, while fully implementing the web dashboards and API specifications.

## Open Questions
> [!WARNING]
> 1. Do you want to initialize a full framework (like Next.js/React) for the dashboards, or should I stick to Vanilla HTML/JS/CSS as per standard guidelines? (I will plan for Vanilla HTML/CSS/JS for immediate execution unless you prefer a framework).
> 2. Should I include an Express.js backend to serve the API, or mock the API layer entirely within the frontend for a purely browser-based demo?

## Proposed Changes

We will build the solution using Vanilla HTML/CSS/JS for the frontend and a Node.js (Express) backend.

### Backend & API
We will implement the OpenAPI specification designed previously.
#### [NEW] `server/server.js`
- Express.js server providing endpoints for Ingestion, Query, Auth, and ML simulation.
- In-memory database simulating the permissioned ledger.
#### [NEW] `package.json`
- Node dependencies (express, cors, etc.)

### Smart Contracts (Reference)
Reference implementations of the blockchain components.
#### [NEW] `contracts/StateAnchor.sol`
- Solidity contract for public anchoring.
#### [NEW] `chaincode/FundLedger.js`
- Fabric chaincode reference for transaction ingestion and RBAC validation.

### Frontend Dashboards
A multi-role dashboard system (Admin, Auditor, Public) built with premium Vanilla CSS.
#### [NEW] `index.html` (Entry Point)
- Landing page and role-selector (Login simulation).
#### [NEW] `css/styles.css` & `css/dashboard.css`
- Modern, dynamic design system with glassmorphism, smooth gradients, and micro-animations.
#### [NEW] `js/app.js` & `js/api.js`
- Core application logic and API interactions.
#### [NEW] `dashboards/public.html`
- Redacted transaction views and Merkle proof downloads.
#### [NEW] `dashboards/auditor.html`
- Full transaction history, AI/ML flagged alerts, and threshold decryption simulations.
#### [NEW] `dashboards/admin.html`
- Organization metadata management and policy overview.

## Verification Plan

### Automated Tests
- We will write a lightweight test script (`tests/test.js`) to verify the API endpoints (ingestion, RBAC, ML alert generation).

### Manual Verification
- We will start the local server and verify the frontend UI manually, ensuring that the Public view properly redacts PII, the Auditor view correctly displays SHAP/ML flags, and the UI meets premium design aesthetics.
