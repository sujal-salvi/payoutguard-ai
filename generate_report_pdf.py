import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            super().showPage()
        super().save()

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(36, 762, "PayoutGuard AI — Complete Technical Analysis & Hackathon Judge Q&A")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 756, 576, 756)
            
        # Footer
        text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 25, text)
        self.drawString(36, 25, "CONFIDENTIAL & PROPRIETARY — PREPARED FOR HACKATHON TECHNICAL DEFENSE")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 35, 576, 35)
        self.restoreState()

def build_pdf(filename="PayoutGuard_AI_Technical_Analysis_and_Judge_QA.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=46,
        bottomMargin=46
    )

    styles = getSampleStyleSheet()
    
    # Custom Palette
    c_primary = colors.HexColor("#0f172a")   # Slate 900
    c_brand = colors.HexColor("#1e293b")     # Slate 800
    c_accent = colors.HexColor("#2563eb")    # Blue 600
    c_emerald = colors.HexColor("#059669")   # Emerald 600
    c_rose = colors.HexColor("#e11d48")      # Rose 600
    c_text = colors.HexColor("#1e293b")      # Text Dark
    c_muted = colors.HexColor("#64748b")     # Text Muted
    c_bg_light = colors.HexColor("#f8fafc")  # Light gray
    c_border = colors.HexColor("#e2e8f0")    # Border

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=c_primary,
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=c_accent,
        spaceAfter=14
    )

    h1_style = ParagraphStyle(
        'Heading1Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=18,
        textColor=c_primary,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=c_accent,
        spaceBefore=10,
        spaceAfter=5,
        keepWithNext=True
    )

    h3_style = ParagraphStyle(
        'Heading3Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=c_brand,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.5,
        textColor=c_text,
        spaceAfter=5
    )

    body_bold = ParagraphStyle(
        'BodyBoldCustom',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=body_style,
        leftIndent=12,
        firstLineIndent=-8,
        spaceAfter=3
    )

    code_style = ParagraphStyle(
        'CodeStyle',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f1f5f9"),
        borderPadding=5,
        spaceAfter=6
    )

    q_style = ParagraphStyle(
        'QuestionStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=c_primary,
        spaceBefore=6,
        spaceAfter=2,
        keepWithNext=True
    )

    ans_style = ParagraphStyle(
        'AnswerStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#334155"),
        spaceAfter=6
    )

    level_title = ParagraphStyle(
        'LevelTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=c_accent
    )

    story = []

    # -------------------------------------------------------------
    # COVER / HEADER
    # -------------------------------------------------------------
    story.append(Paragraph("PAYOUTGUARD AI", title_style))
    story.append(Paragraph("Complete Technical Analysis & Hackathon Judge Q&A Defense Manual", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=c_accent, spaceBefore=0, spaceAfter=10))

    meta_text = (
        "<b>Audience:</b> College Hackathon Competitor & Technical Judges &nbsp;|&nbsp; "
        "<b>Project:</b> PayoutGuard AI &nbsp;|&nbsp; "
        "<b>Stack:</b> React 19 + TypeScript + FastAPI + SQLAlchemy + SQLite/PostgreSQL &nbsp;|&nbsp; "
        "<b>Version:</b> Production Audit Ready"
    )
    story.append(Paragraph(meta_text, body_style))
    story.append(Spacer(1, 10))

    # -------------------------------------------------------------
    # SECTION 1: SYSTEM OVERVIEW & ARCHITECTURAL DEEP-DIVE
    # -------------------------------------------------------------
    story.append(Paragraph("1. Complete Project & Codebase Inspection", h1_style))
    
    p1 = (
        "<b>PayoutGuard AI</b> is an automated financial audit and dispute recovery engine purpose-built for Indian "
        "restaurant owners selling through food delivery aggregators like Zomato and Swiggy. Restaurant owners typically "
        "lose 3% to 7% of net earnings to undetected commission overcharges, miscalculated GST on platform fees, unabsorbed "
        "customer promo discounts, and missing settlement cycles. PayoutGuard AI reconciles food order reports against bank "
        "settlement payouts line by line with mathematical certainty, explains deductions in simple words, and drafts "
        "ready-to-send dispute letters."
    )
    story.append(Paragraph(p1, body_style))

    story.append(Paragraph("Actual Codebase Components Verified:", h2_style))
    story.append(Paragraph("• <b>Frontend Architecture:</b> Built with React 19, TypeScript, and Vite. Features a multi-page dashboard, interactive 10-step money trail visualization, dispute pack manager, commercial terms manager, multi-outlet manager, and an integrated AI Copilot assistant. Styled using Tailwind CSS v3.4 and Recharts v3.10 for data visualization.", bullet_style))
    story.append(Paragraph("• <b>Backend Architecture:</b> High-performance asynchronous REST API built using FastAPI (Python 3.11) and Uvicorn. Implements a modular service-oriented architecture with strict separation between API routing, business logic, deterministic reconciliation, and schema validation.", bullet_style))
    story.append(Paragraph("• <b>Reconciliation Engine:</b> Proprietary 10-step audit service (<code>backend/app/services/reconciliation_service.py</code>) using Python's <code>decimal.Decimal</code> to guarantee exact, zero-rounding financial precision across commissions, gateway charges, GST, and dispute calculations.", bullet_style))
    story.append(Paragraph("• <b>AI Copilot Service:</b> Context-aware financial assistant (<code>backend/app/services/copilot_service.py</code>) featuring intent classification, entity extraction (order numbers, outlet names), multi-turn conversation memory, and grounded responses tied directly to database records.", bullet_style))
    story.append(Paragraph("• <b>File Parsing & Ingestion:</b> Flexible file parser (<code>backend/app/services/file_parser.py</code>) utilizing Pandas and OpenPyXL to ingest, normalize, and validate Zomato order files and Swiggy settlement reports.", bullet_style))
    story.append(Paragraph("• <b>Database Layer:</b> SQLAlchemy 2.0 ORM with 10 relational tables supporting multi-tenant isolation, SQLite for zero-config local development, and PostgreSQL/Supabase compatibility for production deployment.", bullet_style))
    story.append(Paragraph("• <b>Authentication & Security:</b> Stateless JWT tokens (<code>pyjwt</code>) with tenant verification dependencies (<code>verify_restaurant_access</code>) enforcing strict tenant boundaries on every single API endpoint.", bullet_style))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------
    # SECTION 2: TECHNICAL FLOW & REAL USER ACTION TRACE
    # -------------------------------------------------------------
    story.append(Paragraph("2. Complete Technical Flow & Architecture Diagram", h1_style))

    arch_diagram = """
+----------------------------------------------------------------------------------------------------+
|                                    FRONTEND LAYER (React 19 + TypeScript)                         |
|  [Pages: Dashboard | AuditCenter | Transactions | MoneyTrail | Disputes | Outlets | Analytics]     |
|  [Context: WorkspaceContext (Tenant State) | Router: React Router v6 | UI: Tailwind CSS + Recharts]|
+-------------------------------------------------+--------------------------------------------------+
                                                  | HTTP / JSON / Multipart
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                    BACKEND LAYER (FastAPI + Python 3.11)                           |
|  [Routers: /api/auth | /api/audits | /api/transactions | /api/disputes | /api/outlets | /copilot]  |
|  [Security: JWT Bearer Auth + verify_restaurant_access() Multi-Tenant Gatekeeper]                  |
|  [Services:                                                                                        |
|     - FileParserService (Pandas/OpenPyXL Ingestion & Normalization)                                |
|     - ReconciliationEngine (10-Step Deterministic Audit using Decimal.Decimal)                     |
|     - CopilotService (Intent Detection + Entity Extraction + Grounded Answers)                     |
|     - DisputeService (Formal Claim Letter Generation & Package Export)]                            |
+-------------------------------------------------+--------------------------------------------------+
                                                  | SQLAlchemy 2.0 ORM
                                                  v
+----------------------------------------------------------------------------------------------------+
|                                    DATABASE LAYER (SQLite / PostgreSQL)                            |
|  [Tables: restaurants, restaurant_members, outlets, commercial_terms, orders, settlement_records,  |
|           audit_runs, discrepancies, money_trail_steps, discrepancy_evidence, disputes, profiles]  |
+----------------------------------------------------------------------------------------------------+
"""
    story.append(Paragraph(arch_diagram.replace(" ", "&nbsp;").replace("\n", "<br/>"), code_style))

    story.append(Paragraph("The 10-Step Operational Flow:", h2_style))
    flows = [
        "<b>1. User Opens Application:</b> The browser loads <code>index.html</code>, bootstrapped by Vite. <code>WorkspaceProvider</code> runs <code>initSession()</code>, verifying the stored JWT token or logging into the demo session, then fetches active restaurant and outlet details.",
        "<b>2. Frontend Displays Interface:</b> React Router matches the URL route (e.g. <code>/</code>, <code>/audit</code>, <code>/outlets</code>, <code>/copilot</code>). <code>Dashboard.tsx</code> renders KPI summary cards, interactive charts, and actionable discrepancy tables.",
        "<b>3. User Performs an Action:</b> For example, the user uploads an order CSV and platform payout sheet in <code>AuditCenter.tsx</code> and clicks 'Run Audit'.",
        "<b>4. Data Sent via APIs:</b> The frontend <code>apiClient</code> packages the files into a <code>FormData</code> multipart request with the active <code>restaurant_id</code> and JWT Bearer header, sending it to <code>POST /api/audits/upload-and-reconcile</code>.",
        "<b>5. Backend Ingestion & Normalization:</b> FastAPI receives the payload. <code>file_parser.py</code> streams the file into Pandas dataframes, validates headers against expected platform schemas, and normalizes column headers (e.g. mapping 'Order ID' to <code>platform_order_id</code>).",
        "<b>6. Deterministic Mathematical Audit:</b> <code>reconciliation_service.py</code> executes the 10-step audit: compares gross sales, subtracts restaurant-funded promos, applies active contract commission rates, calculates 18% GST on fees, and compares expected payout against actual settlement.",
        "<b>7. Database Persistence:</b> SQLAlchemy records the <code>AuditRun</code>, saves flagged orders into <code>discrepancies</code>, creates 10 <code>money_trail_steps</code> for each order, and attaches evidence references.",
        "<b>8. Response Returned to Frontend:</b> FastAPI serializes the audit summary into a validated Pydantic model (<code>AuditRunOut</code>) and returns HTTP 200 JSON.",
        "<b>9. Results Rendered:</b> React state updates without a full-page reload. The UI displays reconciled orders, total financial leakage, and provides 1-click buttons to inspect the money trail or draft dispute claims.",
        "<b>10. AI Copilot Integration:</b> When a user asks 'Why was my payout cut?', <code>copilot_service.py</code> detects the intent, extracts referenced order numbers, queries actual database facts, and returns a verified explanation with zero hallucination."
    ]
    for f in flows:
        story.append(Paragraph(f, bullet_style))

    story.append(Spacer(1, 10))

    # -------------------------------------------------------------
    # SECTION 3: TECH STACK CHEAT SHEET
    # -------------------------------------------------------------
    story.append(Paragraph("3. Technology Stack Cheat Sheet", h1_style))

    tech_table_data = [
        [Paragraph("<b>Category</b>", body_bold), Paragraph("<b>Technology Used</b>", body_bold), Paragraph("<b>Purpose in One Simple Sentence</b>", body_bold)],
        [Paragraph("Frontend Library", body_style), Paragraph("React 19.2", body_style), Paragraph("Renders reactive, component-based user interfaces and financial dashboards.", body_style)],
        [Paragraph("Frontend Language", body_style), Paragraph("TypeScript 6.0", body_style), Paragraph("Enforces strict compile-time types for financial data structures and API models.", body_style)],
        [Paragraph("Build Tool", body_style), Paragraph("Vite 8.3", body_style), Paragraph("Provides lightning-fast local hot module replacement and production bundling.", body_style)],
        [Paragraph("Styling System", body_style), Paragraph("Tailwind CSS 3.4", body_style), Paragraph("Utility-first CSS framework enabling custom financial design tokens and layouts.", body_style)],
        [Paragraph("Data Visualization", body_style), Paragraph("Recharts 3.10", body_style), Paragraph("Renders interactive SVG charts for revenue trends, fee leakage, and payouts.", body_style)],
        [Paragraph("Iconography", body_style), Paragraph("Lucide React", body_style), Paragraph("Provides lightweight, accessible vector icons for Indian rupee, stores, and audits.", body_style)],
        [Paragraph("Client Routing", body_style), Paragraph("React Router v6", body_style), Paragraph("Manages single-page app layout routing, subpages, and URL synchronization.", body_style)],
        [Paragraph("Backend Framework", body_style), Paragraph("FastAPI 0.115+", body_style), Paragraph("High-performance asynchronous Python REST API framework with automatic OpenAPI docs.", body_style)],
        [Paragraph("ASGI Server", body_style), Paragraph("Uvicorn 0.30+", body_style), Paragraph("Asynchronous web server running FastAPI worker processes efficiently.", body_style)],
        [Paragraph("Data Validation", body_style), Paragraph("Pydantic v2.9", body_style), Paragraph("Strictly validates request and response payloads with runtime schema enforcement.", body_style)],
        [Paragraph("Database ORM", body_style), Paragraph("SQLAlchemy 2.0", body_style), Paragraph("Object-relational mapper abstracting SQL queries, tables, and tenant relationships.", body_style)],
        [Paragraph("Database Engines", body_style), Paragraph("SQLite / PostgreSQL", body_style), Paragraph("Stores restaurant workspaces, commercial contracts, orders, and audit discrepancies.", body_style)],
        [Paragraph("Financial Math", body_style), Paragraph("Python Decimal", body_style), Paragraph("Executes exact fixed-point arithmetic to eliminate floating-point rounding errors.", body_style)],
        [Paragraph("Data Ingestion", body_style), Paragraph("Pandas + OpenPyXL", body_style), Paragraph("Parses and normalizes CSV and Excel spreadsheet files uploaded by restaurants.", body_style)],
        [Paragraph("Authentication", body_style), Paragraph("PyJWT (HMAC-SHA256)", body_style), Paragraph("Signs and verifies stateless JWT tokens encoding tenant identity and role access.", body_style)],
        [Paragraph("Automated Testing", body_style), Paragraph("Pytest + HTTPX", body_style), Paragraph("Runs comprehensive unit and API integration test suites (33/33 tests passing).", body_style)]
    ]

    t_tech = Table(tech_table_data, colWidths=[90, 110, 340])
    t_tech.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_bg_light),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_tech)
    story.append(Spacer(1, 14))

    # -------------------------------------------------------------
    # SECTION 4: 20 MOST IMPORTANT QUESTIONS (3 DIFFICULTY LEVELS)
    # -------------------------------------------------------------
    story.append(Paragraph("4. Top 20 Technical Defense Questions (Three Difficulty Levels)", h1_style))
    story.append(Paragraph("Use these 20 high-yield questions to defend your architecture before technical judges. Learn Level 1 for quick answers, Level 2 for follow-ups, and cite Level 3 as code evidence.", body_style))
    story.append(Spacer(1, 6))

    top20 = [
        {
            "q": "1. What is your technology stack and why did you choose it?",
            "l1": "We use React with TypeScript on the frontend and FastAPI with SQLAlchemy and Python Decimal on the backend.",
            "l2": "React and TypeScript provide a responsive, type-safe interface for complex tables. FastAPI gives us high-speed async processing, and Python's Decimal library eliminates floating-point rounding errors in financial audits.",
            "l3": "Configured in <code>frontend/package.json</code> and <code>backend/requirements.txt</code>; database engine initialized in <code>backend/app/core/database.py</code>."
        },
        {
            "q": "2. Explain your project architecture.",
            "l1": "It is a decoupled client-server architecture with a React SPA talking to a FastAPI REST backend.",
            "l2": "The frontend handles user interactions and visualizations. The backend handles multi-tenant authentication, spreadsheet ingestion, the 10-step mathematical reconciliation engine, and the grounded AI copilot.",
            "l3": "API routes defined in <code>backend/app/api/routers.py</code>; frontend requests routed via <code>frontend/src/lib/api.ts</code>."
        },
        {
            "q": "3. What is the difference between your frontend and backend?",
            "l1": "The frontend renders the interface in the browser, while the backend processes financial logic and securely accesses data.",
            "l2": "Our frontend manages UI state, file upload dropzones, and Recharts graphs. The backend parses files with Pandas, calculates exact rupee deductions, verifies restaurant tenant access, and stores audit records.",
            "l3": "Frontend pages in <code>frontend/src/pages/</code>; backend business services in <code>backend/app/services/</code>."
        },
        {
            "q": "4. Which backend framework does your project use and why?",
            "l1": "We use FastAPI because it is extremely fast, asynchronous, and provides native Pydantic data validation.",
            "l2": "FastAPI automatically generates OpenAPI documentation and supports Python's async/await syntax. Its dependency injection system makes it easy to enforce tenant security on every incoming request.",
            "l3": "FastAPI app instance in <code>backend/app/main.py</code>; route controllers in <code>backend/app/api/routers.py</code>."
        },
        {
            "q": "5. Which database do you use and why?",
            "l1": "We use SQLite for local development and PostgreSQL for production, abstracted through SQLAlchemy 2.0 ORM.",
            "l2": "SQLite allows zero-configuration local setup and fast automated testing. SQLAlchemy provides a database-agnostic ORM layer, allowing seamless migration to PostgreSQL without changing business logic code.",
            "l3": "Database configuration in <code>backend/app/core/database.py</code>; schema definitions in <code>backend/app/models/base.py</code>."
        },
        {
            "q": "6. How does your 10-step mathematical reconciliation engine work?",
            "l1": "It verifies each order through 10 distinct calculations from gross order value to final bank settlement.",
            "l2": "It calculates expected platform commission, payment gateway fees, 18% GST on fees, and restaurant discounts, comparing expected payout against actual payout. Any difference exceeding 1 rupee is flagged.",
            "l3": "Implemented in <code>backend/app/services/reconciliation_service.py</code> in function <code>run_reconciliation()</code>."
        },
        {
            "q": "7. Why do you use Python Decimal instead of standard floats for money?",
            "l1": "Standard floating-point math suffers from binary rounding errors, whereas Decimal guarantees exact penny accuracy.",
            "l2": "In financial auditing, rounding errors like 0.1 plus 0.2 equaling 0.30000000000000004 will cause false discrepancies. Decimal arithmetic ensures every paise is accounted for exactly as banks calculate it.",
            "l3": "Imported as <code>from decimal import Decimal</code> across <code>backend/app/services/reconciliation_service.py</code>."
        },
        {
            "q": "8. How does authentication and multi-tenancy work?",
            "l1": "We use stateless JWT bearer tokens paired with a server-side tenant verification dependency.",
            "l2": "When a user logs in, the backend signs a JWT containing their profile ID. Every secured endpoint calls <code>verify_restaurant_access()</code> to confirm the user belongs to the requested restaurant.",
            "l3": "Security dependency defined in <code>backend/app/core/security.py</code> lines 79-105."
        },
        {
            "q": "9. How does your AI Copilot work without hallucinating financial figures?",
            "l1": "The copilot is deterministic and grounded; it queries real database facts rather than guessing numbers.",
            "l2": "It uses natural language intent detection to understand the question, extracts referenced order or outlet IDs, and queries actual audit records to explain differences using contractual evidence.",
            "l3": "Copilot query logic in <code>backend/app/services/copilot_service.py</code> function <code>handle_copilot_query()</code>."
        },
        {
            "q": "10. How does frontend-to-backend communication work?",
            "l1": "The frontend makes asynchronous HTTP fetch calls using a centralized API client with automatic JWT injection.",
            "l2": "Our <code>apiClient</code> in <code>frontend/src/lib/api.ts</code> attaches Authorization Bearer tokens, handles JSON and multipart data, and translates backend errors into clean user messages.",
            "l3": "Defined in <code>frontend/src/lib/api.ts</code> lines 36-79."
        },
        {
            "q": "11. How do you handle file uploads and format variations?",
            "l1": "We stream files via multipart upload and use Pandas to detect, normalize, and validate column headers.",
            "l2": "Different delivery platforms use different column names like 'Order ID' versus 'Platform Order ID'. Our parser maps these variations into a unified schema and validates required fields before processing.",
            "l3": "Implemented in <code>backend/app/services/file_parser.py</code> in function <code>parse_order_report()</code>."
        },
        {
            "q": "12. What happens if an API or database request fails?",
            "l1": "The backend rolls back transactions and returns structured HTTP error codes, which the frontend displays gracefully.",
            "l2": "SQLAlchemy uses <code>db.rollback()</code> on exceptions to prevent corrupted data. FastAPI returns standard JSON with status codes (400, 403, 404, 500) caught by the frontend with actionable UI banners.",
            "l3": "Session lifecycle managed in <code>backend/app/core/database.py</code> via <code>get_db()</code> generator."
        },
        {
            "q": "13. How do you validate user inputs and API payloads?",
            "l1": "We use Pydantic schemas on the backend and TypeScript interfaces on the frontend.",
            "l2": "Pydantic v2 validates request bodies before controller execution, checking email formats, positive numbers, and UUIDs. Any invalid payload triggers an automatic 422 Unprocessable Entity response.",
            "l3": "Schemas defined in <code>backend/app/schemas/base.py</code> and <code>backend/app/schemas/audit.py</code>."
        },
        {
            "q": "14. How do you protect user data and API keys?",
            "l1": "We store secrets in environment variables and enforce strict database-level tenant isolation.",
            "l2": "API keys and database credentials are read from <code>.env</code> using <code>pydantic-settings</code> and never committed to Git. All database queries filter by <code>restaurant_id</code> to prevent cross-tenant data leaks.",
            "l3": "Settings class in <code>backend/app/core/config.py</code>; template in <code>.env.example</code>."
        },
        {
            "q": "15. How does multi-outlet management work?",
            "l1": "Outlets are individual branch entities linked to a parent restaurant workspace with consolidated and per-branch filters.",
            "l2": "Each outlet tracks its own address, platform IDs, orders, and discrepancies. Restaurant owners can view chain-wide consolidated finances or filter down to a specific branch in one click.",
            "l3": "Outlet model in <code>backend/app/models/base.py</code>; endpoints in <code>backend/app/api/routers.py</code> lines 420-580."
        },
        {
            "q": "16. How does 1-click user shifting work for demos without sign-in barriers?",
            "l1": "The shift-user endpoint instantly provisions or switches to clean isolated workspaces for different owner personas.",
            "l2": "It enables hackathon judges to test either pre-loaded demo data with discrepancies (Sujal) or fresh zero-order workspaces (Priya/Amit) to test file uploads from scratch without password hurdles.",
            "l3": "Endpoint <code>POST /api/auth/shift-user</code> in <code>backend/app/api/routers.py</code> lines 70-140."
        },
        {
            "q": "17. What is your test strategy and coverage?",
            "l1": "We use Pytest and HTTPX with 33 automated tests covering auth, tenant isolation, audits, and outlets.",
            "l2": "Our test suite runs against an in-memory SQLite database, verifying API responses, mathematical reconciliation accuracy, deletion guards on active branches, and copilot query groundedness.",
            "l3": "Test files in <code>backend/tests/test_api.py</code>, <code>test_outlets.py</code>, and <code>test_shift_user.py</code>."
        },
        {
            "q": "18. How do you generate platform dispute claim letters?",
            "l1": "The dispute service formats mathematical evidence into pre-drafted claim letters ready for platform merchant support.",
            "l2": "It pulls the specific order ID, platform transaction reference, contracted rate versus charged rate, and calculated gap into formal merchant claim text that owners can copy or export.",
            "l3": "Implemented in <code>backend/app/api/routers.py</code> lines 1200-1250."
        },
        {
            "q": "19. How is the frontend routed and structured?",
            "l1": "We use React Router v6 layout routing with top-level Outlet components for clean URL synchronization.",
            "l2": "Main pages like Dashboard, Audit, Outlets, and Disputes render inside a common <code>MainLayout</code>. Dedicated routes <code>/copilot</code> and <code>/chatbot</code> automatically trigger the AI assistant drawer on the main view.",
            "l3": "Configured in <code>frontend/src/App.tsx</code> lines 120-155."
        },
        {
            "q": "20. What was your biggest technical challenge during development?",
            "l1": "Handling disparate, inconsistent column headers across platforms while maintaining zero-rounding precision in audits.",
            "l2": "Zomato and Swiggy format their financial settlement sheets completely differently. We designed a normalizer that maps inconsistent fields into a canonical schema and applies rigorous Decimal math rules.",
            "l3": "Solved across <code>backend/app/services/file_parser.py</code> and <code>backend/app/services/reconciliation_service.py</code>."
        }
    ]

    for item in top20:
        story.append(Paragraph(item["q"], q_style))
        story.append(Paragraph(f"<b>Level 1 — Quick Answer:</b> {item['l1']}", ans_style))
        story.append(Paragraph(f"<b>Level 2 — Follow-up Detail:</b> {item['l2']}", ans_style))
        story.append(Paragraph(f"<b>Level 3 — Technical Evidence:</b> {item['l3']}", ans_style))
        story.append(Spacer(1, 4))

    story.append(PageBreak())

    # -------------------------------------------------------------
    # SECTION 5: 50+ HACKATHON JUDGE Q&A (GROUPED A - L)
    # -------------------------------------------------------------
    story.append(Paragraph("5. Complete 50+ Hackathon Judge Technical Q&A Directory", h1_style))
    story.append(Paragraph("Structured into 12 core categories. Every answer is concise (10–25 words), technically accurate, and formatted for rapid spoken recitation.", body_style))
    story.append(Spacer(1, 6))

    qa_groups = [
        ("A. Project Overview & Architecture", [
            ("What is PayoutGuard AI?", "PayoutGuard AI is an automated financial audit platform that detects underpayments and commission overcharges for restaurants selling on Zomato and Swiggy."),
            ("What core problem does it solve?", "It solves restaurant profit leakage caused by hidden platform deductions, promo miscalculations, and missing settlement cycles."),
            ("What is the high-level architecture?", "It uses a decoupled client-server architecture with a React SPA frontend and a high-speed Python FastAPI REST backend."),
            ("Is the application single-tenant or multi-tenant?", "It is multi-tenant; every restaurant workspace and branch is logically isolated by unique tenant IDs in the database."),
            ("What makes your project unique?", "We provide mathematically certified audits using fixed-point Decimal math, paired with grounded, zero-hallucination AI dispute generation.")
        ]),
        ("B. Frontend & UI", [
            ("Why did you choose React 19?", "React provides fast virtual DOM diffing, component reusability, and smooth state updates for complex financial tables."),
            ("Why did you use TypeScript on the frontend?", "TypeScript guarantees static type safety, preventing undefined property errors when handling multi-field financial records."),
            ("How does client-side routing work?", "We use React Router v6 layout routes with Outlet components for instantaneous page transitions without browser reloads."),
            ("Why use Tailwind CSS instead of a component library?", "Tailwind CSS gives us total utility-first control over custom design tokens, dark accents, and responsive financial dashboards."),
            ("How do you render interactive charts?", "We use Recharts, an SVG-based charting library that dynamically binds to our analytics summary state.")
        ]),
        ("C. Backend & Business Logic", [
            ("Why FastAPI instead of Django or Flask?", "FastAPI is much faster, supports native asynchronous concurrency, and automates schema validation through Pydantic."),
            ("What server runs the backend?", "Uvicorn, a lightning-fast ASGI web server built on uvloop and httptools."),
            ("How do you calculate platform commissions?", "We multiply order gross amount by the contracted platform percentage stored in the commercial terms table using Decimal math."),
            ("How do you calculate GST on platform fees?", "We apply an 18% tax strictly to the platform's service fees, exactly matching Indian GST statutory rules."),
            ("What is a verified mismatch versus a timing difference?", "A verified mismatch is an illegal contractual overcharge, while a timing difference represents payouts arriving in a later weekly cycle.")
        ]),
        ("D. Database & Data Management", [
            ("Which ORM do you use?", "SQLAlchemy 2.0, providing robust Python object-to-relational mapping and connection pooling."),
            ("Why use SQLite locally and PostgreSQL in production?", "SQLite requires zero setup for judges and local testing, while PostgreSQL provides robust concurrency for production."),
            ("What are your primary database tables?", "Key tables include restaurants, outlets, commercial_terms, orders, settlement_records, discrepancies, money_trail_steps, and disputes."),
            ("How do you prevent SQL injection?", "SQLAlchemy automatically parameterizes all queries, ensuring untrusted user inputs are never executed as raw SQL commands."),
            ("How are foreign keys structured?", "All operational records reference restaurant_id and outlet_id with cascading constraints to maintain referential integrity.")
        ]),
        ("E. APIs & HTTP Methods", [
            ("What is a REST API?", "A REST API is an architectural interface where clients interact with stateless server resources using standard HTTP verbs."),
            ("When do you use GET versus POST?", "We use GET to retrieve data safely without side effects and POST to create records or initiate audit computations."),
            ("What is the difference between PUT and PATCH?", "PUT completely replaces an existing resource, whereas PATCH updates only the specific fields provided in the request body."),
            ("What does DELETE do in your outlet API?", "DELETE safely checks for existing financial history; if found, it soft-deactivates the branch to preserve audit records."),
            ("What does HTTP status code 422 mean?", "It indicates a Pydantic validation failure where the request structure or data types did not match the expected schema.")
        ]),
        ("F. Frameworks, Libraries & Dependencies", [
            ("What is the role of Pandas in your backend?", "Pandas reads, filters, and normalizes large CSV and Excel spreadsheet files into structured tabular data."),
            ("What is OpenPyXL used for?", "OpenPyXL allows our backend to parse native Microsoft Excel (.xlsx) settlement workbooks uploaded by restaurant owners."),
            ("Why do you need python-multipart?", "It enables FastAPI to parse multipart/form-data payloads when users upload report files from their browsers."),
            ("What is lucide-react used for?", "It provides lightweight, consistent SVG icons representing money, restaurants, alerts, and navigation throughout the frontend."),
            ("What is clsx and tailwind-merge?", "They conditionally join and merge Tailwind CSS class names without causing specificity or style conflict bugs.")
        ]),
        ("G. AI/ML & External Integrations", [
            ("Does your AI hallucinate financial figures?", "No; our Copilot uses grounded intent extraction that retrieves verified facts directly from the database before generating answers."),
            ("How does intent detection work?", "The copilot analyzes query keywords and patterns to classify user intent into greetings, concepts, order details, or branch comparisons."),
            ("How does the Copilot remember previous messages?", "The frontend sends conversation history payloads, allowing the assistant to resolve follow-up context like 'explain that deduction'."),
            ("What external AI APIs are supported?", "The architecture contains configuration hooks for Google Gemini and OpenAI, backed by our deterministic rule-based assistant."),
            ("Can your system export dispute letters?", "Yes; it generates formal dispute claim letters with mathematical calculation breakdowns ready for merchant support.")
        ]),
        ("H. Authentication & Security", [
            ("How are user sessions authenticated?", "Users authenticate via stateless JWT tokens signed using HMAC-SHA256 and sent via the HTTP Authorization Bearer header."),
            ("How do you enforce tenant isolation?", "The verify_restaurant_access dependency checks database membership on every request, blocking unauthorized access with HTTP 403."),
            ("Where are database passwords and secrets stored?", "Secrets are loaded from environment variables using Pydantic Settings and never hardcoded in source code."),
            ("How do you handle CORS?", "FastAPI's CORSMiddleware is configured to permit only trusted frontend origins, methods, and authorization headers."),
            ("What happens if a token expires?", "The client receives an HTTP 401 Unauthorized response and redirects the user to the login screen.")
        ]),
        ("I. Error Handling & Validation", [
            ("How do you validate uploaded files?", "We verify file extensions, MIME types, and ensure all required column headers exist before running audits."),
            ("What happens if an uploaded spreadsheet has missing columns?", "The validator returns an HTTP 400 error listing the exact missing column names so the user can fix their file."),
            ("How do you handle database transaction rollbacks?", "The database session generator wraps requests in try/finally blocks and calls db.rollback() whenever an exception occurs."),
            ("How are frontend errors displayed?", "The UI renders friendly alert banners and toast notifications explaining what went wrong without technical stack traces."),
            ("How do you prevent negative commission rates?", "Pydantic field constraints enforce positive decimal values between 0% and 100% on commercial terms schemas.")
        ]),
        ("J. Deployment & Scalability", [
            ("How do you run the project locally?", "Start FastAPI with uvicorn on port 8000 and run the Vite development server on port 5173."),
            ("How would you deploy the backend in production?", "Inside a Docker container running Uvicorn with Gunicorn process workers deployed on AWS ECS, Render, or Railway."),
            ("How would you deploy the frontend?", "Build optimized static bundles via 'npm run build' and host them on a CDN like Vercel, Netlify, or AWS CloudFront."),
            ("How would you scale file processing for thousands of restaurants?", "Offload file parsing and reconciliation to asynchronous Celery or Redis background worker queues."),
            ("How would you handle database connection pooling in production?", "Use SQLAlchemy's QueuePool with PgBouncer to manage high-concurrency connection pools to PostgreSQL.")
        ]),
        ("K. Technical Challenges & Limitations", [
            ("What was your biggest technical challenge?", "Normalizing disparate spreadsheet schemas from Zomato and Swiggy into a unified, mathematically consistent audit trail."),
            ("How did you solve floating-point inaccuracy?", "By enforcing Python's Decimal library across all calculations, schemas, and database numeric column types."),
            ("What are the current limitations?", "Currently, files must be uploaded manually rather than synced automatically via private aggregator APIs."),
            ("Why can't you sync directly via Zomato/Swiggy APIs?", "Food aggregators do not offer public settlement sync APIs to third-party developers, requiring CSV report ingestion."),
            ("How do you handle multi-currency restaurants?", "The data model supports currency codes, but calculations currently default to Indian Rupees (INR).")
        ]),
        ("L. Future Improvements & Alternatives", [
            ("What would you build next with more time?", "Automated email dispute dispatch directly to platform merchant support and automated POS webhook integrations."),
            ("Could this be rewritten in Go or Rust?", "Yes; the mathematical reconciliation service could be ported to Go or Rust for microsecond-level batch processing."),
            ("How would you add OCR for paper invoices?", "Integrate AWS Textract or Tesseract to extract line items from printed delivery bills and merchant statements."),
            ("Could this expand beyond food delivery?", "Yes; the reconciliation engine can audit Amazon/Flipkart e-commerce marketplaces and ride-hailing platforms like Uber and Ola."),
            ("How will you monetize this product?", "A monthly SaaS subscription based on branch count or a 10% contingency fee on successfully recovered underpayments.")
        ])
    ]

    for cat_title, qas in qa_groups:
        story.append(Paragraph(cat_title, h2_style))
        for q_text, a_text in qas:
            story.append(Paragraph(f"<b>Q: {q_text}</b>", q_style))
            story.append(Paragraph(f"<b>Answer:</b> {a_text}", ans_style))
        story.append(Spacer(1, 4))

    story.append(PageBreak())

    # -------------------------------------------------------------
    # SECTION 6: LAST-MINUTE REVISION SHEET & PITCHES
    # -------------------------------------------------------------
    story.append(Paragraph("6. Last-Minute Presentation Revision Sheet", h1_style))
    story.append(Paragraph("Review these exact pitches and facts immediately before presenting to hackathon judges.", body_style))
    story.append(Spacer(1, 6))

    story.append(Paragraph("The 60-Second Complete Technical Pitch:", h2_style))
    p_60 = (
        "“Judges, restaurant owners selling on Zomato and Swiggy lose 3% to 7% of their revenue to undetected platform "
        "deductions and miscalculated commissions. <b>PayoutGuard AI</b> is an automated financial audit and recovery platform. "
        "Our frontend is built with React 19, TypeScript, and Tailwind CSS, featuring an intuitive 10-step Money Trail and AI Copilot. "
        "Our backend is powered by FastAPI and Python Decimal to guarantee zero-rounding mathematical precision. We ingest CSV and "
        "Excel payout sheets, validate them with Pandas, reconcile every order against contracted commercial terms, flag overcharges, "
        "and auto-generate formal dispute letters. All records are isolated per tenant in our database using SQLAlchemy and JWT security. "
        "PayoutGuard AI transforms accounting chaos into verified cash recovery.”"
    )
    story.append(Paragraph(p_60, body_style))

    story.append(Paragraph("The 30-Second Technology Stack Pitch:", h2_style))
    p_30_tech = (
        "“We chose a modern, type-safe stack: <b>React 19 with TypeScript and Vite</b> on the frontend for lightning-fast UI rendering "
        "and Recharts visualization. Our backend is <b>FastAPI</b> for asynchronous speed and strict Pydantic validation. We use "
        "<b>Python's Decimal library</b> to eliminate floating-point math errors, <b>Pandas</b> for spreadsheet ingestion, and "
        "<b>SQLAlchemy 2.0</b> to interface with SQLite locally and PostgreSQL in production.”"
    )
    story.append(Paragraph(p_30_tech, body_style))

    story.append(Paragraph("The 30-Second Data Flow Pitch:", h2_style))
    p_30_flow = (
        "“A restaurant owner uploads their order sheet and platform settlement payout file. The frontend streams this via multipart REST "
        "to FastAPI. Pandas normalizes column schemas, and our 10-step reconciliation engine calculates exact commissions, gateway fees, "
        "and GST using Python Decimal. Flagged overcharges are saved to the database, instantly updating the React dashboard with visual "
        "money trails and one-click dispute claim letters.”"
    )
    story.append(Paragraph(p_30_flow, body_style))

    story.append(Paragraph("15 Critical Facts to Memorize:", h2_style))
    facts = [
        "1. Frameworks: React 19 on frontend, FastAPI on backend.",
        "2. Languages: TypeScript on frontend, Python 3.11 on backend.",
        "3. Financial Math: We use Python <code>Decimal</code>, NEVER floating-point numbers.",
        "4. Database: SQLite for local judging, PostgreSQL-ready via SQLAlchemy 2.0.",
        "5. Normalization: Pandas handles variations between Zomato and Swiggy CSV headers.",
        "6. Test Suite: 33 automated tests passing cleanly via Pytest.",
        "7. Statutory GST: 18% GST applies strictly to platform service fees, not on food gross.",
        "8. Standard Rates: Zomato/Swiggy typical commission is 20%; payment gateway fee is 2%.",
        "9. Multi-Tenancy: Enforced server-side via <code>verify_restaurant_access()</code> dependency.",
        "10. Authentication: Stateless JWT bearer tokens signed with HMAC-SHA256.",
        "11. Routing: React Router v6 layout routing with <code>/copilot</code> deep link support.",
        "12. AI Strategy: Deterministic grounded intent classification tied directly to DB records.",
        "13. Multi-Outlet: Full support for individual branches and consolidated chain reporting.",
        "14. Personas: 1-click user switcher for judges (Sujal demo vs Priya/Amit scratch accounts).",
        "15. Recovery Action: 1-click formal dispute letter export ready for merchant support."
    ]
    for ft in facts:
        story.append(Paragraph(ft, bullet_style))

    story.append(Spacer(1, 6))
    story.append(Paragraph("10 Trickiest Questions Judges Might Ask & How to Win Them:", h2_style))
    tricky = [
        ("Why didn't you just connect directly to Zomato's API?", "Zomato and Swiggy do not offer public settlement sync APIs to restaurants or developers; CSV and Excel ingestion is the real-world industry standard."),
        ("Why not use an LLM for the entire audit?", "LLMs are probabilistic and hallucinate numbers. Financial audits require 100% legally defensible, deterministic mathematical proof."),
        ("What happens if a restaurant has 100,000 orders?", "We would offload the Pandas reconciliation job to Celery background workers with Redis and partition data by outlet in PostgreSQL."),
        ("How do you prevent Restaurant A from seeing Restaurant B's data?", "Every database query requires a valid JWT session and passes through our verify_restaurant_access dependency."),
        ("What if the platform changes its commission mid-month?", "Our CommercialTerms table supports effective start and end date ranges to audit orders against the exact contract version active on that order date."),
        ("Can you prevent restaurants from losing disputes?", "We attach exact mathematical evidence trails and reference platform UTR transaction codes, giving the merchant indisputable proof."),
        ("Why SQLite instead of full PostgreSQL right now?", "SQLite runs locally out-of-the-box for hackathon evaluation without external database dependencies, but SQLAlchemy allows 1-line switching to PostgreSQL."),
        ("How do you handle customer cancellations?", "Our reconciliation rules verify whether the cancellation was customer-fault or kitchen-fault to confirm if the platform owes compensation."),
        ("Why React 19?", "React 19 provides cutting-edge asset loading, refined hooks, and clean compatibility with modern frontend component architecture."),
        ("How will you make money?", "We charge a monthly subscription per outlet or a 10% contingency fee on money successfully recovered from platforms.")
    ]
    for q_t, a_t in tricky:
        story.append(Paragraph(f"<b>Tricky Q: {q_t}</b>", q_style))
        story.append(Paragraph(f"<b>Winning Answer:</b> {a_t}", ans_style))

    story.append(Spacer(1, 8))
    story.append(Paragraph("Technical Glossary (One-Line Meanings):", h2_style))
    glossary = [
        "• <b>Take Rate:</b> Total percentage of gross revenue deducted by the platform (commissions + fees + taxes).",
        "• <b>UTR Number:</b> Unique Transaction Reference number assigned by banks to track settlement payouts.",
        "• <b>Pydantic:</b> Python library used to parse, validate, and enforce strict type schemas on data.",
        "• <b>SQLAlchemy:</b> Python Object-Relational Mapper (ORM) that translates Python code into SQL queries.",
        "• <b>JWT:</b> JSON Web Token, a compact, URL-safe means of representing signed claims between client and server.",
        "• <b>Vite:</b> Next-generation frontend build tool that serves code via native ES modules for instant updates.",
        "• <b>Pandas:</b> Python data manipulation library used for fast tabular spreadsheet parsing and filtering.",
        "• <b>Decimal Math:</b> Exact fixed-point numeric calculation method that avoids floating-point binary approximation."
    ]
    for g in glossary:
        story.append(Paragraph(g, bullet_style))

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated PDF: {filename}")

if __name__ == "__main__":
    out_file = sys.argv[1] if len(sys.argv) > 1 else "PayoutGuard_AI_Technical_Analysis_and_Judge_QA.pdf"
    build_pdf(out_file)
