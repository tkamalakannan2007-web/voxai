# VoxShield AI

> **Tagline:** Detect. Verify. Prevent.  
> **SIH Problem:** SIH26104 — AI-Powered Real-Time Detection and Prevention of Voice Cloning Impersonation Attacks

VoxShield AI is an enterprise-grade AI voice security platform designed to detect synthetic, cloned, or deepfake audio in real-time, verify speaker identity, execute risk-based prevention workflows, and mitigate voice impersonation attacks.

---

## 🌟 Key Features

- **Microphone & Audio Upload**: Live audio capture directly in browser or upload WAV/MP3 files.
- **Chunk-based Near-Real-Time Analysis**: 2–4s sliding window inference with rolling authenticity scores.
- **Deepfake Classification & Confidence**: Real/Bonafide vs Synthetic/Spoof classification with dynamic confidence scoring.
- **Spectrogram & Waveform Visualization**: Visual frequency analysis with suspicious region highlighting.
- **Speaker Verification**: Pretrained embedding comparison (ECAPA-TDNN) for speaker identity matching.
- **Risk Decision Engine**: Configurable security decision rules (LOW, MEDIUM, HIGH, CRITICAL).
- **Mock Call Security Screen**: Real-time interactive incoming call defense simulator.
- **Incident & Detection History**: Complete database-backed logging, search, filtering, and snippet playback.
- **Synthetic Voice Lab**: Multi-source generalization evaluation across TTS engines and voice conversion models.
- **Professional Neumorphism UI**: Cybersecurity aesthetic featuring soft raised/inset surfaces and clear risk semantics.

---

## 🏗 Architecture

```
                    VOXSHIELD AI
                         |
                         v
                  AUDIO INPUT
             /                    \
        MICROPHONE              FILE
             |                 WAV/MP3
             \                    /
                      |
                      v
              AUDIO PREPROCESSOR
                      |
             +--------+---------+
             |                  |
             v                  v
       DEEPFAKE MODEL      SPEAKER MODEL
             |                  |
             v                  v
       SYNTHETIC SCORE     SIMILARITY SCORE
             |                  |
             +--------+---------+
                      |
                      v
                 RISK ENGINE
                      |
            +---------+---------+
            |         |         |
           LOW      MEDIUM     HIGH
            |         |         |
          ALLOW     VERIFY     ALERT
                                |
                                v
                     PREVENTION WORKFLOW
                                |
                                v
                      INCIDENT LOGGING
                                |
                                v
                         DASHBOARD
                                |
                                v
                     OPTIONAL LLM EXPLANATION
```

---

## 🚀 Quick Start & Setup

### Prerequisites
- Python 3.10+ (Python 3.14 compatible)
- Node.js 18+ & npm
- PostgreSQL (Optional, defaults to SQLite for local development)

### 1. Environment Setup
```bash
cp .env.example .env
```

### 2. Backend Setup
```bash
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

pip install -r backend/requirements.txt
```

### 3. Run Backend
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 🧪 Testing & Validation

Run phase verification script:
```bash
python scripts/run_phase0_checks.py
```

Run PyTorch Model Contract Test:
```bash
python ml/contract_check.py
```

---

## ⚖ Ethics & Safety

VoxShield AI is strictly designed for **defensive voice security, authentication, and forensic detection**. It does not generate synthetic voices or facilitate social engineering attacks.

