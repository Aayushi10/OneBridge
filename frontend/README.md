# OneBridge — Voice-First Civic Services Assistant

A mobile-first, voice-first civic services assistant designed to simplify access to government schemes and public services for citizens in Maharashtra.

## Stack

- **Vite 4** + **React 18** + **JavaScript**
- **Tailwind CSS 3**
- **LocalStorage** for persistence (saved schemes, document checklists)
- **Mock data** (no backend required)

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173)

## Features

| Screen | Description |
|--------|-------------|
| 🎙️ Home / Voice Assistant | Mic button, waveform animation, demo queries, text input |
| 🔍 Discover | Searchable, filterable schemes & government services |
| 🗂️ My Services | Saved schemes, document checklist, application summary |
| 📄 Notice Scanner | Upload or load sample notice, AI-style explanation |

### Sample Demo Flows (tap on Home screen)

1. **👩‍🦳 Widow Pension — Satara**: Demonstrates eligibility detection, profile confirmation, and scheme recommendations for a 62-year-old widow.
2. **🌾 Farmer Scheme — Nashik**: Demonstrates PM-KISAN and KCC recommendations for a 2-acre farmer.
3. **📮 Pension Rejection Notice**: Opens the Notice Scanner with a sample government rejection notice.

## Project Structure

```
frontend/
├── src/
│   ├── App.jsx                      # Root component, layout, routing
│   ├── context/AppContext.jsx        # Global state (language, tabs, savedSchemes, checklist)
│   ├── data/mockData.js             # Mock schemes, services, demo conversations, sample notice
│   ├── components/
│   │   ├── shared/
│   │   │   ├── AppHeader.jsx        # Header with branding, language toggle, scan button
│   │   │   └── BottomNav.jsx        # Mobile bottom navigation
│   │   ├── voice/
│   │   │   └── HomeScreen.jsx       # Voice assistant, mic button, quick actions, demos
│   │   ├── conversation/
│   │   │   └── ConversationView.jsx # Chat bubbles, profile chips, scheme cards
│   │   ├── schemes/
│   │   │   ├── SchemeCard.jsx       # Scheme recommendation card (compact + full)
│   │   │   └── SchemeDetailModal.jsx # Full scheme detail modal with tabs
│   │   ├── discover/
│   │   │   └── DiscoverScreen.jsx   # Browse schemes & government services
│   │   ├── myservices/
│   │   │   └── MyServicesScreen.jsx # Saved schemes, checklist, application summary
│   │   └── notice/
│   │       └── NoticeScannerModal.jsx # Notice upload, sample notice, plain-language analysis
│   └── index.css                    # Tailwind + custom utilities & animations
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## Mock Data

All data is located in `src/data/mockData.js`. It includes:

- **8 Maharashtra government schemes** (widow pension, old age pension, PM-KISAN, KCC, MPJAY, Ladki Bahin, PMAY-G, Annapurna)
- **6 government services** (income certificate, domicile, caste, ration card, birth/death certificates)
- **3 demo conversation flows** (widow query, farmer query, notice demo)
- **Sample pension rejection notice** (in Hindi)

> ⚠️ **Disclaimer**: All scheme and service information is for demonstration purposes only. Data is mock and may not reflect current government policies. Citizens should verify eligibility and application procedures with the official government departments.

## Accessibility

- Minimum 18px base font size
- Large touch targets (min 48px)
- ARIA labels on all interactive elements
- High colour contrast (navy/white)
- Keyboard navigation support
- Screen-reader friendly live regions for conversation

## Languages Supported

- **हिंदी** (Hindi) — primary
- **English** — toggle via header button

> Both Noto Sans Devanagari and Inter fonts are loaded for proper rendering of Hindi and English text.
