# PayoutGuard AI

> **“Every Order Accounted For. Every Deduction Explained. Every Dispute Evidence-Backed.”**

PayoutGuard AI is a modern, responsive, full-stack financial auditing SaaS platform built specifically for multi-outlet restaurants operating on food delivery aggregators like Zomato and Swiggy. It eliminates settlement uncertainty by reconciling order statements against bank settlements and contractual commercial terms with mathematical precision.

---

## 1. Problem Statement & Solution

### The Problem
Restaurants fulfill thousands of online orders every month across multiple delivery platforms. However, platform settlement statements:
- Deduct variable commissions (20–30%), payment gateway charges (2%), fixed tech fees, customer discounts, refund clawbacks, delivery charges, and 18% GST.
- Are delivered in fragmented, multi-page CSV/XLSX files with varying column headers.
- Frequently contain unaccounted deductions, commission overcharges, omitted order payouts, duplicate fee deductions, and cross-period adjustments.
- Manual Excel reconciliation is laborious, error-prone, and rarely backed by sufficient proof to submit successful dispute claims.

### The PayoutGuard AI Solution
PayoutGuard AI transforms settlement verification into a transparent, evidence-backed workflow:
1. **Automated Report Normalization:** Ingests Zomato and Swiggy order reports and settlement statements, automatically normalizing column aliases.
2. **Deterministic Reconciliation Engine:** Calculates contractual expected payouts down to the rupee using Python `Decimal` arithmetic—never letting an LLM hallucinate financial figures.
3. **The Money Trail (Signature Feature):** Constructs an evidence-backed, 10-step arithmetic proof for every single transaction, showing exactly why a variance occurred and citing source file row numbers.
4. **Cross-Settlement Intelligence:** Matches delayed payouts and subsequent credit adjustments across settlement cycles (e.g., an apparent underpayment in Batch 1 resolved by an offset in Batch 2).
5. **Investigation Prioritization Engine:** Ranks discrepancies on a 0–100 scale using transparent factors: financial amount, evidentiary completeness, age, and dispute submission cutoff windows.
6. **Dispute Claim Generator & Exporter:** Drafts professional dispute letters citing verified facts and calculations, with one-click export to plain text or print.
7. **AI Copilot (Database Grounded):** An integrated financial assistant that answers questions grounded directly in stored database transactions and commercial contract clauses.

---

## 2. Technology Stack

### Frontend
- **Framework:** React 18+ with TypeScript & Vite
- **Styling:** Tailwind CSS with a curated FinTech palette (Navy, Slate, White, Emerald, Amber, Rose)
- **Icons:** Lucide React
- **Analytics & Charts:** Recharts (responsive bar, area, and pie charts)
- **Routing:** React Router v6
- **Forms & Validation:** React Hook Form & Zod
- **API Client:** Supabase JS Client & typed fetch client with Bearer auth

### Backend
- **Framework:** Python 3.14+ / FastAPI (REST API with OpenAPI documentation)
- **Data Validation & Schemas:** Pydantic v2
- **ORM & Database Client:** SQLAlchemy 2.0 with connection pooling
- **File Parsing & Normalization:** Pandas & openpyxl
- **Financial Arithmetic:** Python `Decimal` (quantized to 2 decimal places with Banker's Rounding)
- **Testing:** Pytest & FastAPI TestClient

### Database & Storage
- **Primary Database:** Supabase PostgreSQL with relational foreign keys, check constraints, and composite indexes
- **Security:** PostgreSQL Row Level Security (RLS) enforcing tenant isolation via `restaurant_members`
- **File Storage:** Private Supabase Storage bucket (`payoutguard-reports`)

---

## 3. Relational Database Schema & Tenant Isolation

All business data is organized around workspaces and outlets. Access is verified exclusively by checking user membership in `restaurant_members`, preventing unauthorized cross-workspace queries.

```mermaid
erDiagram
    PROFILES ||--o{ RESTAURANT_MEMBERS : belongs_to
    RESTAURANTS ||--o{ RESTAURANT_MEMBERS : has
    RESTAURANTS ||--o{ OUTLETS : operates
    RESTAURANTS ||--o{ COMMERCIAL_TERMS : defines
    RESTAURANTS ||--o{ AUDIT_RUNS : executes
    OUTLETS ||--o{ ORDERS : receives
    AUDIT_RUNS ||--o{ ORDERS : audits
    RESTAURANTS ||--o{ SETTLEMENTS : receives
    SETTLEMENTS ||--o{ SETTLEMENT_LINES : contains
    AUDIT_RUNS ||--o{ DISCREPANCIES : flags
    ORDERS ||--o| DISCREPANCIES : results_in
    DISCREPANCIES ||--o{ DISCREPANCY_EVIDENCE : supported_by
    DISCREPANCIES ||--o| DISPUTES : claims
    DISPUTES ||--o{ DISPUTE_STATUS_HISTORY : tracks
```

---

## 4. Quickstart & Installation Instructions

### Prerequisites
- Node.js v18+ and npm
- Python 3.11+ (Python 3.14 supported)
- Git

### Step 1: Clone and Configure Environment
```bash
git clone <repository-url>
cd payoutguard-ai
copy .env.example .env
```

### Step 2: Backend Setup
```bash
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend test suite
pytest -v

# Start FastAPI server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
The FastAPI documentation will be available at: `http://localhost:8000/docs`

### Step 3: Frontend Setup
In a new terminal window:
```bash
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
The web application will open at: `http://localhost:5173`

---

## 5. Synthetic Demo Workspace & Test Scenarios

PayoutGuard AI includes a **1-click synthetic demo workspace** representing *Biryani & Bowls Co.* with two outlets:
- `Indiranagar Flagship` (Code: `BLR-IND-01`)
- `Koramangala Cloud Kitchen` (Code: `BLR-KOR-02`)

### 10 Representative Test Scenarios

| Case ID | Order ID | Scenario | Classification | Variance | Resolution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Case 1** | `ORD-DEMO-001` | Standard Delivered Order | `reconciled` | ₹0.00 | Perfectly matched contractual 20% commission & 2% PG fee |
| **Case 2** | `ORD-DEMO-002` | Commission Rate Overcharge | `verified_mismatch` | ₹141.60 | Platform deducted 30% instead of 20% (+ GST). Flagged for dispute. |
| **Case 3** | `ORD-DEMO-003` | Missing Order Settlement | `verified_mismatch` | ₹629.34 | Order delivered but omitted from settlement statement. |
| **Case 4** | `ORD-DEMO-004` | Partial Settlement | `potential_discrepancy` | ₹528.30 | Partial payment credited; remaining balance tracked. |
| **Case 5** | `ORD-DEMO-005` | Delayed Settlement Window | `pending_settlement` | ₹0.00 | **False alarm:** Placed on cutoff date, within T+3 to T+7 cycle. |
| **Case 6** | `ORD-DEMO-006` | Duplicate Settlement Line | `verified_mismatch` | ₹259.60 | Order ID appeared twice in deductions ledger. |
| **Case 7** | `ORD-DEMO-007` | Cancellation Penalty Burden | `verified_mismatch` | ₹165.20 | Contract specifies 50% food prep fee; 100% penalty deducted. |
| **Case 8** | `ORD-DEMO-008` | Cross-Settlement Credit | `reconciled` | ₹0.00 | Initial underpayment in Batch 1 offset by credit line in Batch 2. |
| **Case 9** | `ORD-DEMO-009` | Missing Commercial Clause | `insufficient_evidence` | ₹568.76 | Special festival campaign without mapped commission clause. |
| **Case 10** | `ORD-DEMO-010` | Arbitrary Tech Fee | `verified_mismatch` | ₹500.00 | Deducted unidentified infrastructure recovery fee without order ID. |

### Resetting Demo Data
Click **"Reset Demo Data"** in the top navigation bar at any time to re-seed these exact 10 scenarios with reproducible calculation proofs.

---

## 6. Running Tests & Benchmark Suite

### Running Pytest Unit & API Tests
```bash
cd backend
venv\Scripts\pytest -v
```
**Test Results:**
- `test_payout_arithmetic_precision`: **PASSED** (Decimal arithmetic verified)
- `test_fixed_fee_and_net_merchandise_basis`: **PASSED** (Net merchandise basis verified)
- `test_missing_commercial_terms`: **PASSED** (Insufficient evidence handling)
- `test_money_trail_verified_mismatch`: **PASSED** (10-step Money Trail generated)
- `test_cross_period_settlement_resolution`: **PASSED** (Cross-settlement intelligence)
- `test_prioritization_engine`: **PASSED** (0–100 priority score calculated)
- `test_clean_decimal`: **PASSED** (Commas, currency symbols, and parenthesized negatives)
- `test_normalize_header`: **PASSED** (Zomato and Swiggy column aliases)
- `test_csv_validation_with_duplicate`: **PASSED** (Duplicate order ID warning)
- `test_health_endpoint`: **PASSED**
- `test_auth_login`: **PASSED**
- `test_analytics_summary`: **PASSED**
- `test_discrepancies_and_money_trail`: **PASSED**
- `test_disputes_lifecycle_and_export`: **PASSED**
- `test_copilot_grounded_query`: **PASSED**
- `test_copilot_largest_discrepancies`: **PASSED**

**Overall Pass Rate: 16/16 (100%)**

### Running the Transparent Evaluation Benchmark (Section 14.F)
```bash
cd backend
venv\Scripts\python evaluation_suite.py
```
**Benchmark Output:**
```
======================================================================
PAYOUTGUARD AI — RECONCILIATION ENGINE BENCHMARK EVALUATION
Dataset: Labelled Synthetic Multi-Outlet Dataset (10 Test Cases)
======================================================================
Total Cases Evaluated:       10
Planted Discrepancies:       7
Correctly Detected (TP):     7
Correctly Rejected (TN):     3
False Positives (FP):        0
False Negatives (FN):        0
Classification Exact Match:  10/10 (100.0%)
Precision:                   100.0%
Recall:                      100.0%
F1 Score:                    1.000
Total Processing Time:       24.36 ms (2.44 ms/order)
======================================================================
NOTE: All metrics represent synthetic benchmark results.
======================================================================
```

---

## 7. API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health status |
| `POST` | `/api/auth/login` | Authenticate or enter demo session |
| `GET` | `/api/auth/me` | Current authenticated user profile |
| `GET` | `/api/workspaces` | List authorized restaurant workspaces |
| `POST` | `/api/workspaces/demo/reset` | One-click reset demo workspace |
| `GET` | `/api/outlets` | Outlets for active restaurant workspace |
| `GET` | `/api/terms` | Commercial contracts and versioned fee rules |
| `POST` | `/api/audits/validate` | Validate uploaded order or settlement CSV/XLSX |
| `POST` | `/api/audits/run` | Execute deterministic reconciliation engine |
| `GET` | `/api/audits` | List historical audit runs |
| `GET` | `/api/transactions` | Query orders with pagination, search, and status |
| `GET` | `/api/discrepancies` | Investigation queue sorted by priority score |
| `GET` | `/api/discrepancies/{id}/money-trail` | **Signature Feature:** 10-step Money Trail & proofs |
| `POST` | `/api/disputes` | Create dispute draft from flagged discrepancy |
| `GET` | `/api/disputes` | List claims with status filter |
| `PATCH` | `/api/disputes/{id}` | Update claim text or transition status |
| `GET` | `/api/disputes/{id}/export` | Export formal claim letter as plain text |
| `GET` | `/api/analytics/summary` | Dashboard metrics, take rates, and trends |
| `POST` | `/api/copilot/query` | Database-grounded AI Copilot assistant |
| `GET` | `/api/demo/sample-files` | Download sample CSV files for testing |

---

## 8. Known Limitations & Future Roadmap

1. **Direct Aggregator APIs:** In this prototype, reports are uploaded as exported CSV/XLSX statements and dispute claims are prepared manually for platform portal submission. Direct API integrations with Zomato Partner API and Swiggy Partner API can be enabled once developer partner API keys are issued.
2. **Automated OCR for Invoices:** Current implementation parses tabular CSV and XLSX files. Future updates can incorporate multimodal OCR for scanned PDF payment advices.
3. **Automated Dispute Webhook Callbacks:** Automatic updates when platforms accept or settle disputed line items via webhook ingestion.

---

## 9. License

MIT License. Built for hackathon evaluation and production financial reconciliation.
