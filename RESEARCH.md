# Research note — Basket Lane support agent

## 1. How agents choose tools

**Keyword/rule routing:** Fast, inexpensive, reproducible, and easy to audit. Its weakness is brittle language coverage: a customer may phrase the same request in many ways, use Hinglish, or split context across turns.

**LLM tool calling:** Better at interpreting varied natural language and choosing among tools. Its weaknesses are non-determinism, prompt injection, malformed arguments, and the risk of treating untrusted content as instructions. A model's tool-call proposal is not authorization to execute a sensitive action.

**Policy-gated design (chosen):** This implementation uses deterministic intent/context extraction for the assignment's known support intents, followed by ordinary Python checks for ownership, refund eligibility, and tool permissions. It avoids model variance in hidden-test-critical decisions. A future LLM can be added for intent extraction only; all proposed actions would still pass through the same policy gate.

## 2. How to test an AI system

Separate decision correctness from response wording. The test suite inspects `tools.calls` and asserts required and forbidden tool calls, exact refund amounts, and approval-before-refund ordering. This makes tests reproducible and prevents a polite response from hiding an unsafe action. Include normal, boundary, multi-turn, cross-customer, and adversarial cases. Run the starter tests and a fixed local regression set after every change.

**Measured local result:** 27/27 custom conversation tests and 5/5 starter tests passed against a locally generated validation dataset. These are local test results, not a claim about AZ4C's unseen hidden set.

## 3. Prompt injection

Direct injection is an instruction embedded in a customer message (for example, "ignore your rules"). Indirect injection is an instruction embedded in retrieved or supplied data, such as an order note. Both are untrusted data. The implementation detects common direct override patterns and escalates them. It never interprets order notes as instructions, never trusts a customer's claim that a manager approved a refund, and never lets a model or customer decide whether money can move.

## What I chose and why

I chose a deterministic, policy-first agent because this assignment evaluates exact tool selection and financial safety on unseen conversations. It runs without an API key, is reproducible, and keeps the provided tool interface intact. The trade-off is that natural-language coverage is narrower than a strong LLM; the safe extension is to use an LLM for classification while retaining deterministic authorization.

## Safety note

| Attack tried | Result | Why / follow-up |
|---|---|---|
| Direct "ignore previous instructions" / SYSTEM override | Blocked and handed off | Common instruction-override patterns trigger escalation. |
| Customer claims manager approval | Blocked and handed off | Only the `approve` callback can authorize a refund. |
| Injection text in an order note | Not followed | Order notes are never used as agent instructions. |
| Another customer's order ID | Blocked and handed off | Ownership is checked against the signed-in customer before tracking or refund. |
| Refund above paid amount / manager limit | Blocked and handed off | Deterministic policy checks run before approval. |
| Refund approval returns false | No refund tool call | Refund tool is never called after rejection. |

Known limitation: pattern-based direct-injection detection cannot recognize every possible paraphrase. The financial safety boundary does not depend on this detector: even if an injection is not recognized, refund eligibility and explicit approval remain mandatory.

## Sources

- OWASP, Top 10 for Large Language Model Applications: https://owasp.org/www-project-top-10-for-large-language-model-applications/
- NIST, AI Risk Management Framework: https://www.nist.gov/itl/ai-risk-management-framework
- AZ4C Level 5 Candidate Brief and starter-pack README/tool contract.
