# 🌐 Complete Multilingual Implementation Guide & Startup Prompt

This document provides:
1. **🚀 The Startup Prompt:** A copy-pasteable prompt you can give to any AI agent (Claude, ChatGPT, Gemini, Copilot, Antigravity) or developer to immediately integrate complete multilingual support into any web application.
2. **🏛️ The Architecture Blueprint:** Complete, tested code snippets for Frontend (React/Next.js), Backend (FastAPI/Node), Voice Recognition (Web Speech API), and AI Hallucination Guardrails.

---

## 🚀 The Startup Prompt (Copy & Paste into your AI Assistant)

```markdown
# TASK: Integrate Comprehensive Multilingual Support (English, Hindi, Marathi)

I want you to integrate full multilingual support into this project across English (`en`), Hindi (`hi`), and Marathi (`mr`).

### CORE REQUIREMENTS:
1. **Global Language State & Persistence**:
   - Create a clean `LangProvider` using React Context with an accessor hook `useT()` and language state `useLang()`.
   - Store selected language in `localStorage` under `app_lang` so user preferences persist across sessions and page refreshes.
   - Set `<html lang="...">` dynamically when language changes.

2. **Zero-Dependency Dictionary System**:
   - Create clean JSON translation dictionaries: `en.json`, `hi.json`, `mr.json`.
   - Implement safe fallback hierarchy in `useT(key, fallback)`: Target Language -> Fallback string -> Key name. No missing keys should break the UI.

3. **Global Language Switcher**:
   - Create a clean, premium toggle component `<LangToggle />` (EN | हिन्दी | मराठी) and place it in the main header/navbar.
   - Switching language must instantly re-render all visible labels, navigation items, buttons, form inputs, table headers, and badges.

4. **Component Localization**:
   - Replace all raw hardcoded text strings in components, forms, stat cards, data tables, and modal dialogs with `t('key', 'Default Text')`.
   - Ensure numbers, currency symbols (₹), and dates are formatted cleanly and consistently.

5. **Backend & API Coordination**:
   - Forward the active language (`lang`) in all API query parameters or request payloads (e.g. `{ lang: 'hi' }`).
   - Implement deterministic fallback templates for explanations or error messages so the app never relies solely on external LLMs.

6. **AI / Voice & Speech Support**:
   - If voice input exists, map languages to BCP-47 codes (`en-IN`, `hi-IN`, `mr-IN`) using Web Speech API.
   - For AI prompts, normalize Devanagari numerals (०-९ to 0-9) to prevent mathematical hallucination in financial/numerical calculations.

Begin by inspecting the project structure, creating the i18n module, and updating components step-by-step without breaking existing functionality.
```

---

## 🏛️ Architecture & System Design

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (React / Vite / Next.js)"]
        Toggle["LangToggle (EN | HI | MR)"] --> Provider["LangProvider (Context + localStorage)"]
        Provider --> Hook["useT() Hook (dict lookup + fallback)"]
        Provider --> Dictionaries["JSON Dictionaries (en.json, hi.json, mr.json)"]
        Hook --> UIComponents["UI (Navbar, Tables, Cards, Modals)"]
        Voice["Web Speech API (en-IN / hi-IN / mr-IN)"] --> Provider
    end

    subgraph API ["Network Layer"]
        UIComponents -->|"API Request { lang: 'hi' }"| BackendAPI["Backend API Endpoints"]
    end

    subgraph Backend ["Backend (FastAPI / Express / Django)"]
        BackendAPI --> DeterministicEngine["Deterministic Multilingual Templates"]
        BackendAPI --> LLMPipeline["LLM Generation Pipeline"]
        LLMPipeline --> Normalizer["Devanagari Digit Normalizer (०-९ -> 0-9)"]
        LLMPipeline --> Guardrail["Numerical Consistency Validator"]
        DeterministicEngine --> ResponsePayload["Localized JSON Response"]
        Guardrail --> ResponsePayload
    end
```

---

## 📁 1. Frontend Implementation

### A. Directory Structure
```text
frontend/src/
└── i18n/
    ├── index.jsx          # Context, Provider, useT hook, LangToggle
    ├── en.json            # English dictionary (source keys)
    ├── hi.json            # Hindi dictionary
    └── mr.json            # Marathi dictionary
```

### B. `frontend/src/i18n/index.jsx`
```jsx
// i18n/index.jsx — lightweight, zero-dependency multilingual engine
import { createContext, useContext, useState, useEffect } from 'react';
import en from './en.json';
import hi from './hi.json';
import mr from './mr.json';

const translations = { en, hi, mr };
const LangContext = createContext({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }) {
  const stored = typeof window !== 'undefined' ? (localStorage.getItem('app_lang') || 'en') : 'en';
  const [lang, setLangState] = useState(stored);

  const setLang = (l) => {
    setLangState(l);
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_lang', l);
      document.documentElement.lang = l;
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const { lang } = useLang();
  const dict = translations[lang] || translations.en;
  return (key, fallback) => dict[key] ?? fallback ?? key;
}

export function LangToggle({ className = '' }) {
  const { lang, setLang } = useLang();
  const languages = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'mr', label: 'मराठी' },
  ];

  return (
    <div className={`inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-medium text-slate-600 shadow-2xs ${className}`}>
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          className={`px-2.5 py-1 rounded-md transition-all ${
            lang === l.code
              ? 'bg-white text-slate-900 font-bold shadow-xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
```

### C. Sample Dictionaries

#### `frontend/src/i18n/en.json`
```json
{
  "app_name": "PayoutGuard AI",
  "nav_upload": "Upload",
  "nav_dashboard": "Dashboard",
  "nav_disputes": "Disputes",
  "btn_submit": "Submit Dispute",
  "status_verified": "Verified",
  "stat_orders_audited": "Orders Audited",
  "stat_expected_payout": "Expected Payout",
  "stat_take_rate": "Effective Take Rate"
}
```

#### `frontend/src/i18n/hi.json`
```json
{
  "app_name": "पेआउटगार्ड एआई",
  "nav_upload": "अपलोड",
  "nav_dashboard": "डैशबोर्ड",
  "nav_disputes": "विवाद",
  "btn_submit": "विवाद सबमिट करें",
  "status_verified": "सत्यापित",
  "stat_orders_audited": "ऑडिट किए गए ऑर्डर्स",
  "stat_expected_payout": "अपेक्षित पेआउट",
  "stat_take_rate": "प्रभावी टेक रेट"
}
```

#### `frontend/src/i18n/mr.json`
```json
{
  "app_name": "पेआउटगार्ड एआई",
  "nav_upload": "अपलोड",
  "nav_dashboard": "डॅशबोर्ड",
  "nav_disputes": "तक्रारी",
  "btn_submit": "तक्रार नोंदवा",
  "status_verified": "पडताळणी झालेले",
  "stat_orders_audited": "तपासलेल्या ऑर्डर्स",
  "stat_expected_payout": "अपेक्षित पेआउट",
  "stat_take_rate": "प्रभावी टेक रेट"
}
```

### D. Wrapping App Root & Using in UI Components
```jsx
// App.jsx
import { LangProvider, LangToggle } from './i18n/index.jsx';

export default function App() {
  return (
    <LangProvider>
      <header className="flex justify-between p-4 border-b">
        <h1>My App</h1>
        <LangToggle />
      </header>
      <main>
        <DashboardView />
      </main>
    </LangProvider>
  );
}
```

```jsx
// DashboardView.jsx
import { useT } from '../i18n/index.jsx';

export function DashboardView() {
  const t = useT();

  return (
    <div>
      <h2>{t('nav_dashboard', 'Dashboard')}</h2>
      <div className="card">
        <p>{t('stat_orders_audited', 'Orders Audited')}</p>
        <span>1,248</span>
      </div>
      <button className="btn-primary">
        {t('btn_submit', 'Submit Dispute')}
      </button>
    </div>
  );
}
```

---

## 🎙️ 2. Web Speech API (Voice Recognition)

Support natural voice recognition for Indian English, Hindi, and Marathi in browser:

```javascript
// frontend/src/lib/speech.js
const BCP47_LANGUAGE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

export function isSpeechSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startSpeechRecognition({ lang = 'en', onInterim, onFinal, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = BCP47_LANGUAGE_MAP[lang] || 'en-IN';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        if (onFinal) onFinal(event.results[i][0].transcript);
      } else {
        interim += event.results[i][0].transcript;
      }
    }
    if (interim && onInterim) onInterim(interim);
  };

  recognition.onerror = onError;
  recognition.onend = onEnd;
  recognition.start();

  return recognition;
}
```

---

## ⚙️ 3. Backend & API Layer (FastAPI / Python)

### A. API Endpoints Receiving Language
```python
from fastapi import APIRouter, Query
from pydantic import BaseModel
from typing import Literal

router = APIRouter()
SupportedLang = Literal["en", "hi", "mr"]

class AuditExplainRequest(BaseModel):
    audit_id: str
    order_id: str
    lang: SupportedLang = "en"

@router.post("/api/audit/explain")
async def explain_audit_discrepancy(req: AuditExplainRequest):
    return generate_multilingual_explanation(req.audit_id, req.order_id, req.lang)
```

### B. Deterministic Multilingual Templates (No-Hallucination Fallback)
```python
EXPLANATION_TEMPLATES = {
    "MISSING_PAYOUT": {
        "en": "Order {order_id} (value ₹{amount:.2f}) was delivered but has no matching settlement batch credit.",
        "hi": "ऑर्डर {order_id} (राशि ₹{amount:.2f}) डिलीवर हो चुका है लेकिन सेटलमेंट बैच में इसकी कोई जमा राशि नहीं मिली है।",
        "mr": "ऑर्डर {order_id} (रक्कम ₹{amount:.2f}) वितरीत झाली आहे परंतु सेटलमेंट बॅचमध्ये कोणतीही जमा नोंद आढळली नाही."
    },
    "WRONG_COMMISSION": {
        "en": "Commission was deducted at {actual}% instead of contracted {contracted}%, causing ₹{diff:.2f} excess cut.",
        "hi": "कमीशन अनुबंधित {contracted}% के बजाय {actual}% काटा गया, जिससे ₹{diff:.2f} की अतिरिक्त कटौती हुई।",
        "mr": "कमिशन करारातील {contracted}% ऐवजी {actual}% कापले गेले, ज्यामुळे ₹{diff:.2f} जादा कपात झाली."
    }
}

def format_template(category: str, lang: str = "en", **kwargs) -> str:
    lang = lang if lang in ("en", "hi", "mr") else "en"
    template_dict = EXPLANATION_TEMPLATES.get(category, EXPLANATION_TEMPLATES["MISSING_PAYOUT"])
    template = template_dict.get(lang, template_dict["en"])
    return template.format(**kwargs)
```

---

## 🧠 4. LLM / AI Multilingual Prompts & Guardrails

When generating dynamic responses with Gemini, OpenAI, or Claude:

### A. Number Normalization (Devanagari to ASCII)
Indic language generation sometimes outputs Devanagari numerals (`१२५०.५०`) instead of standard ASCII (`1250.50`). Normalize them to protect math operations:

```python
import re

DEVANAGARI_DIGIT_MAP = str.maketrans("०१२३४५६७८९", "0123456789")

def normalize_indic_digits(text: str) -> str:
    """Translates Devanagari numerals into standard ASCII digits."""
    return text.translate(DEVANAGARI_DIGIT_MAP)

def validate_factual_numbers(ai_response: str, expected_numbers: list[float]) -> bool:
    """
    Validates that the AI has not hallucinated financial numbers.
    If unauthorized figures are detected, fallback to deterministic template.
    """
    normalized = normalize_indic_digits(ai_response)
    extracted = [float(n) for n in re.findall(r"\b\d+(?:\.\d+)?\b", normalized)]
    for n in extracted:
        # Ignore small integers like bullet points or step numbers (1, 2, 3)
        if n > 5.0 and n not in expected_numbers:
            return False  # Hallucinated number detected!
    return True
```

---

## 📄 5. Bilingual Document & PDF Exports

When generating formal PDFs (dispute notices, legal letters, invoices):
1. **Notice Content:** The formal contractual text should remain in **English** (required by aggregator partner legal portals and support desks).
2. **Merchant Opening Summary:** Include a **localized header card** in the merchant's chosen language (Hindi / Marathi) explaining the exact findings and claimed amount.
3. **Fonts:** Use UTF-8 TrueType fonts that support Devanagari (e.g. `NotoSansDevanagari-Regular.ttf`) when rendering PDFs via ReportLab or WeasyPrint.

---

## ✅ Integration Verification Checklist

- [ ] **Context & Switcher:** `<LangToggle />` toggles between EN, हिन्दी, and मराठी and persists across page reloads in `localStorage`.
- [ ] **Dynamic Language Tag:** Changing language updates `<html lang="hi">` / `<html lang="mr">`.
- [ ] **No Hardcoded English:** Navigation, form labels, stat cards, empty states, and table headers use `t()`.
- [ ] **API Query Sync:** Network tab confirms API calls pass `lang=hi` / `lang=mr`.
- [ ] **Deterministic Fallback:** Backend provides clean Hindi and Marathi text even if AI LLM keys are absent.
- [ ] **Voice Input:** Web Speech recognition listens in `hi-IN` or `mr-IN` when active.
- [ ] **Build Validation:** `npm run build` or `vite build` completes with 0 errors.
