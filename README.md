# Shramii Voice AI Agent

**Anshuman Kumar · AI/ML internship assignment**

This text simulation handles ten repair visits, three technicians and four waiting customers. It uses synthetic data throughout. No phone calls are placed.

## Review the submission

- [Download the Python project and test fixtures](Shramii_Voice_AI_Agent_Source.zip) · [Try the browser simulator](https://anshumankrsah.github.io/shramii-voice-ai-agent/)
- [Three-minute walkthrough](demo.mp4) · [One-page integration design](integration.pdf) · [Ten bilingual training examples](examples.jsonl)
- [LangSmith success trace](https://aws.smith.langchain.com/public/86e33790-37c0-4aa0-a997-5fd90ecd3d2a/r/01a2bdad-cfd3-758b-8471-c3d02e318571?start_time=2026-12-28T17%3A23%3A34.483639Z) · [LangSmith injected failure trace](https://aws.smith.langchain.com/public/df252d8a-a060-4651-a67d-7ff737a6891d/r/01a2bdad-cfe6-7619-853b-2682fd7c6233?start_time=2026-12-28T17%3A23%3A34.502374Z)
- [Database and API validation](https://github.com/anshumankrsah/shramii-voice-ai-agent/actions/runs/52675538072) ran 26 tests with PostgreSQL and MongoDB. The schedule query returned 10 distinct technician slots and the review query returned 8 documents.

The browser simulator uses rules. To review the Python implementation, extract the project ZIP, then open a terminal in the folder containing `requirements.txt`. With Python 3.12 in a fresh virtual environment, run

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python -m app.cli --mode rules --out results
python -m uvicorn app.web:app --port 8000
```

Visit [the local service](http://localhost:8000) or [the API docs](http://localhost:8000/docs). Database tests require the services described in the project's README. The default batch runs without credentials.

## How a call moves through the graph

```mermaid
flowchart TD
    A[Calling agent] -->|Confirm or reschedule| B[Detail agent]
    A -->|Cancel, opt out, wrong key or no answer| D[Decision agent]
    B -->|Question| C[Retrieve FAQ and price evidence]
    B -->|Structured details| D
    C --> D
    D -->|Clear outcome| E[Update schedule]
    D -->|Review required| F[Queue human handoff]
    F --> G[Reconcile released slots]
    E --> G
    G --> H[Offer slots to eligible waiting customers]
```

LangChain formats the extraction prompt and validates the response against a Pydantic schema. The decision agent checks explicit time evidence and safety flags before allocating a slot. Offers to waiting customers stay tentative.

## Required scenarios

| Customer input | Decision in the repeatable rules run |
| --- | --- |
| 1. Presses 7 | Log the invalid key and hold the slot for follow-up. |
| 2. No answer | Record no answer and keep the visit unconfirmed. |
| 3. Confirms, then says they will be away | Release the slot and queue rescheduling. |
| 4. Gives a vague time after lunch | Hold the slot and request a definite time. |
| 5. Requests a full slot | Keep the existing hold and request alternatives. |
| 6. Reports a burning smell | Prioritize urgent human review. |
| 7. Asks for an unknown repair price | Hand off without inventing a price. |
| 8. Requests no more calls | Suppress future calls and queue non-call review. |

For a separate local check, seven synthetic requests ran on Mistral through Ollama on CPU. Replaying the captured responses through the Python graph reproduced all eight expected decisions and both controls. The graph discarded a guessed 14:00 slot for the vague after-lunch request.

The ZIP includes detailed outcomes in `artifacts/test_case_results.json`, a Hindi confirmation and a cancellation control. The public traces show a successful run and a deliberately injected failure for testing.

## Data and consistency

PostgreSQL stores customers, visits, technician assignments, call responses and the waiting list. Transactions and a unique technician/date/slot constraint prevent double-booking. MongoDB stores the variable-length transcript, extracted details and decision history for each call. The SQL outbox supports replay after a document write fails. See `db/schema.sql`, `db/schedule.sql` and `db/mongo_queries.js` inside the archive.

## Optional local Mistral

Start Ollama and check `ollama list`. The following PowerShell commands use the local model on CPU, which also works on systems with CUDA initialization errors. If the tag is missing, install it with `ollama pull mistral`.

```powershell
$env:OLLAMA_MODEL = "mistral:latest"
$env:OLLAMA_CPU_ONLY = "1"
python -m tools.verify_ollama
python -m app.cli --mode ollama --out results-local
```

Local mode sends synthetic prompts only to the loopback Ollama server. The hosted Mistral adapter is optional and requires separate API access.

AI coding tools assisted with implementation and tests.

