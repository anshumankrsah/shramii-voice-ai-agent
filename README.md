# Shramii Voice AI Agent — Anshuman Kumar

Synthetic text simulation for repair-visit confirmation, scheduling and human handoff. AI-assisted; no real phone calls or customer data.

- [Interactive offline demo](https://anshumankrsah.github.io/shramii-voice-ai-agent/)
- [Complete Python source, documentation, tests and fixtures](Shramii_Voice_AI_Agent_Source.zip)
- [Video walkthrough](demo.mp4) · [Integration design](integration.pdf) · [10 JSONL examples](examples.jsonl)
- [LangSmith success trace](https://aws.smith.langchain.com/public/86e33790-37c0-4aa0-a997-5fd90ecd3d2a/r/01a2bdad-cfd3-758b-8471-c3d02e318571?start_time=2026-12-28T17%3A23%3A34.483639Z) · [LangSmith injected failure trace](https://aws.smith.langchain.com/public/df252d8a-a060-4651-a67d-7ff737a6891d/r/01a2bdad-cfe6-7619-853b-2682fd7c6233?start_time=2026-12-28T17%3A23%3A34.502374Z)
- [Live database and API validation runs](../../actions/workflows/integration-tests.yml) — status and downloadable evidence are in Actions.

## Run the actual Python service

Extract the source ZIP. With Python 3.12:

```bash
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
uvicorn app.web:app --port 8000
```

Open http://localhost:8000 for the live LangGraph demo and custom case form, or http://localhost:8000/docs for API documentation. The GitHub Pages demo is a browser-only rules simulator; it does not call this Python backend.

## Persistence and optional model

Docker Compose provides PostgreSQL 17 and MongoDB 8 for local integration. The Actions workflow uses disposable real database services and verifies scheduling integrity, Mongo documents, idempotency and durable outbox recovery. The original captured evidence used embedded SQL and a Mongo mock; refer to the current CI results for real-server evidence.

The Mistral integration is opt-in: create a Mistral account/API key, store it as repository secret `MISTRAL_API_KEY`, and manually run the integration workflow with `test_mistral` enabled. This sends one synthetic case and may incur provider usage charges. No keys are included and the default public demo is deterministic. Hosted Python deployment and live Mistral validation are separate from GitHub Pages.
