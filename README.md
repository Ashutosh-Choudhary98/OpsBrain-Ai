# OpsBrain AI

**Industrial Knowledge Intelligence Platform** — Transform fragmented operational documents, maintenance records, SOPs, and incident reports into a unified AI-powered intelligence system.

![OpsBrain AI](https://img.shields.io/badge/AI-Gemini%20%2B%20LangChain-blue) ![Stack](https://img.shields.io/badge/Stack-MERN%20%2B%20ChromaDB%20%2B%20Neo4j-green) ![License](https://img.shields.io/badge/License-MIT-purple)

## Overview

OpsBrain AI is an enterprise-grade SaaS platform designed for industrial organizations. It acts as a **Unified Asset & Operations Brain**, combining:

- **Multi-Agent AI Architecture** — 7 specialized agents orchestrated for document intelligence, RCA, compliance, maintenance, and executive insights
- **RAG-Powered Copilot** — Natural language Q&A with source citations and confidence scores
- **Knowledge Graph** — Interactive visualization of assets, incidents, SOPs, and maintenance relationships
- **Predictive Maintenance** — Asset health scores, failure probability, and risk heatmaps
- **Compliance Intelligence** — Audit-ready reports and violation tracking
- **Document Intelligence** — PDF/DOCX/TXT/XLSX/Image processing with OCR, chunking, and semantic indexing

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    React + Vite Frontend                     │
│  Dashboard │ Copilot │ Graph │ Assets │ Compliance │ RCA    │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST API
┌─────────────────────────┴───────────────────────────────────┐
│                   Express.js Backend                           │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐  │
│  │ Multi-Agent │  │  Document    │  │  Auth (JWT/RBAC)    │  │
│  │ Orchestrator│  │  Pipeline    │  │  Admin/Manager/     │  │
│  │ 7 Agents    │  │  Parse→OCR→  │  │  Engineer/Auditor   │  │
│  └──────┬──────┘  │  Chunk→Embed │  └─────────────────────┘  │
│         │         └──────┬───────┘                             │
│  ┌──────┴────────────────┴──────────────────────────────────┐ │
│  │              AI Layer (Gemini + LangChain)                │ │
│  └──────┬────────────────┬────────────────┬─────────────────┘ │
└─────────┼────────────────┼────────────────┼───────────────────┘
          │                │                │
   ┌──────┴──────┐  ┌─────┴─────┐  ┌──────┴──────┐
   │  MongoDB    │  │ ChromaDB  │  │   Neo4j     │
   │  (Primary)  │  │ (Vectors) │  │  (Graph)    │
   └─────────────┘  └───────────┘  └─────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (or Docker)
- Optional: ChromaDB, Neo4j, Gemini API key

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment

```bash
cp .env.example .env
# Add your GEMINI_API_KEY for full AI capabilities
```

### 3. Start Infrastructure (Optional)

```bash
docker-compose up -d
```

### 4. Seed Demo Data

```bash
npm run seed
```

### 5. Run Development Servers

```bash
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api

### Demo Login

| Email | Role | Password |
|-------|------|----------|
| admin@opsbrain.ai | Admin | demo123 |
| manager@opsbrain.ai | Manager | demo123 |
| engineer@opsbrain.ai | Engineer | demo123 |
| auditor@opsbrain.ai | Auditor | demo123 |

## Modules

| Module | Description |
|--------|-------------|
| Executive Dashboard | KPIs, charts, AI insights, real-time alerts |
| AI Expert Copilot | RAG Q&A with voice support, citations, multi-agent routing |
| Document Intelligence | Drag-drop upload, OCR, classification, semantic indexing |
| Knowledge Graph | React Flow visualization with search and filters |
| Root Cause Analysis | AI-powered failure investigation with evidence |
| Predictive Maintenance | Health scores, failure probability, work orders |
| Compliance Intelligence | Scores, violations, audit-ready PDF export |
| Lessons Learned | Pattern detection and prevention suggestions |
| Incident Center | Timeline, AI analysis, severity tracking |
| Asset Intelligence | Health monitoring, recommendations, heatmap |
| Smart Search | Semantic, hybrid, keyword, and graph search |
| Executive Brief | One-click AI presentation mode |

## AI Agents

1. **Document Intelligence Agent** — Classification, extraction, indexing
2. **Knowledge Graph Agent** — Entity relationship discovery
3. **Compliance Agent** — Regulatory analysis and gap detection
4. **Root Cause Agent** — Failure investigation and evidence correlation
5. **Maintenance Agent** — Predictive maintenance recommendations
6. **Incident Intelligence Agent** — Trend analysis and severity prediction
7. **Executive Summary Agent** — C-level briefings and risk summaries

## Tech Stack

**Frontend:** React, Vite, TailwindCSS, Framer Motion, React Flow, Recharts, Lucide Icons

**Backend:** Node.js, Express.js, MongoDB, JWT Auth

**AI:** Google Gemini API, LangChain

**Data:** ChromaDB (vectors), Neo4j (knowledge graph)

**Documents:** PDF Parse, Mammoth (DOCX), Tesseract (OCR), XLSX

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/login` | Authentication |
| `GET /api/dashboard` | Executive dashboard data |
| `POST /api/ai/chat` | AI Copilot conversation |
| `POST /api/ai/search` | Smart search |
| `POST /api/ai/executive-brief` | Generate executive brief |
| `GET /api/graph` | Knowledge graph data |
| `POST /api/documents/upload` | Document upload & processing |
| `GET /api/assets/heatmap` | Asset risk heatmap |
| `GET /api/maintenance/predictive` | Predictive maintenance |
| `GET /api/compliance/analysis` | Compliance analysis |
| `POST /api/incidents/:id/rca` | Root cause analysis |
| `POST /api/reports/lessons-learned` | Lessons learned engine |

## Demo Mode

The platform works without external services in **demo mode**:
- Intelligent fallback responses when Gemini API is not configured
- In-memory vector store when ChromaDB is unavailable
- Default knowledge graph when Neo4j is unavailable
- Rich pre-seeded industrial demo data

## License

MIT
