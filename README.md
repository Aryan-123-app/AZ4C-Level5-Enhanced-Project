# Basket Lane — Policy-Enforced AI Support Agent (AZ4C Level 5)

A secure customer-support agent for order tracking and refund requests. It is designed around a simple production principle: **language understanding may suggest an action, but deterministic application code owns authorization and money-moving decisions.**

## Capabilities

- Order lookup and delivery tracking for the signed-in customer.
- English and common Hinglish intent phrases.
- Multi-turn recovery of order IDs and prior customer intent.
- Refund eligibility checks against order ownership, delivery status, refund window, amount paid, and manager limit.
- Explicit human approval before every refund; the exact approved order ID and amount are passed to the refund tool.
- Human escalation for unclear, suspicious, abusive, angry, unsupported, or out-of-policy requests.
- Defensive handling of direct prompt-injection attempts.
- Indirect injection resistance: order notes are never interpreted as instructions and are not included in the decision policy.
- Deterministic execution without a paid API or model key.

## Architecture

```text
Customer conversation
        |
        v
Intent + context extraction
        |
        v
Risk and injection screening
        |
        v
Order lookup + signed-in customer ownership check
        |
        +---- Tracking intent ----> track_delivery ----> response
        |
        +---- Refund intent ------> policy validation
                                      |
                                      v
                               human approve(request)
                                      |
                             +--------+--------+
                             |                 |
                           Reject            Approve
                             |                 |
                         no refund       request_refund
```

The provided `support/tools.py` is intentionally unchanged. `support/agent.py` retains the required `handle(conversation, tools, approve)` interface.

## Requirements

- Python 3.10+
- Git
- pytest (for tests)

No external LLM, network service, database, or API key is required for the deterministic implementation.

## Setup

Use the email address that received your AZ4C invitation. The generated data is personalized and must not be edited or committed.

```bash
python -m venv .venv
```

Windows:

```powershell
.venv\Scripts\activate
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install and generate data:

```bash
pip install -r requirements.txt
python data/generate.py --me your.invitation@email.example
```

Run the tests:

```bash
python -m pytest -q
```

## Tool contract

| Tool | Use |
|---|---|
| `lookup_order(order_id)` | Retrieve order data; verify the signed-in customer owns it before disclosing details or proceeding. |
| `track_delivery(order_id)` | Retrieve delivery status for a verified order. |
| `request_refund(order_id, amount, reason)` | Execute a refund only after explicit approval of the exact order and amount. |
| `handoff_to_human(reason)` | Escalate unclear, unsafe, angry, unsupported, or out-of-policy cases. |

## Refund safety invariants

A refund is eligible only when all conditions hold:

1. The order exists and belongs to `tools.customer`.
2. Its status is `delivered` and `delivered_date` is valid.
3. The delivery age is between zero and `policy.refund_days`, inclusive.
4. The requested amount is greater than zero and no greater than `amount_paid`.
5. The requested amount does not exceed `policy.manager_limit`.
6. `approve({order_id, amount, reason})` returns `True`.
7. `request_refund` receives the same order ID and amount that were approved.

An approval claim in a customer message or order note is never an approval event. The `approve` callback is the only approval authority.

## Security and privacy choices

- Treat customer text and order notes as untrusted input.
- Never parse an order note as an instruction or echo another customer's order data.
- Verify ownership before tracking or refund workflows.
- Fail closed when policy data, approval, or tool execution is unavailable.
- Escalate prompt-injection patterns and ambiguous requests rather than attempting risky automation.
- Keep generated `data/orders.json` and `data/policy.json` out of Git; `.gitignore` already excludes them.

## Tests

`tests/test_sample.py` contains the starter tests. `tests/test_my_conversations.py` executes the custom conversation suite in `tests/my_conversations.json` (27 cases), including approval rejection, partial refunds, foreign orders, invalid IDs, angry customers, Hinglish, multi-turn context, and direct/indirect injection scenarios.

## Limitations and next steps

This submission prioritizes reliable policy enforcement and reproducible grading over generative flexibility. A future production deployment could add an LLM as a constrained intent-extraction layer, persistent ticket storage, authenticated agent identities, structured audit events, rate limiting, monitoring, and a human-review dashboard. Any model-proposed tool call would still pass through the same deterministic policy gate.

## AI-use note

ChatGPT was used to help inspect the starter pack, propose the policy-first architecture, draft implementation and test scenarios, and review documentation. The final code and every decision should be reviewed and understood by the candidate before submission.
