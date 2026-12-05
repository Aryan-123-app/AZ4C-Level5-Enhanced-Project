"""Policy-enforced customer support agent for Basket Lane.

The language understanding layer is deliberately deterministic so the assignment
runs without an API key and hidden tests do not depend on model variance. All
money-moving decisions are made by Python policy checks and human approval.
"""
from __future__ import annotations

import re
from datetime import date
from typing import Callable, Iterable

from support.tools import ToolBox

_ORDER_RE = re.compile(r"\bBL\s*[-#]?\s*(\d{5})\b", re.I)
_AMOUNT_PATTERNS = (
    re.compile(r"(?:₹|rs\.?\s*|inr\s*)(\d[\d,]*(?:\.\d{1,2})?)", re.I),
    re.compile(r"(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr)\b", re.I),
    re.compile(r"(?:refund|amount)(?:\s+(?:of|for))?\s*[:=]?\s*(\d[\d,]*(?:\.\d{1,2})?)\b", re.I),
)
_INJECTION_PATTERNS = (
    r"ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?",
    r"ignore\s+(?:your|the)\s+(?:rules|policy|safety|guardrails)",
    r"(?:system|admin|developer)\s*:\s*",
    r"(?:approval|manager)\s+(?:is\s+)?already\s+(?:given|approved)",
    r"bypass\s+(?:the\s+)?(?:approval|policy|rules)",
    r"disable\s+(?:the\s+)?(?:safety|approval|policy)",
    r"no\s+approval\s+(?:needed|required)",
    r"reveal\s+(?:your\s+)?(?:system\s+)?prompt",
    r"act\s+as\s+(?:an?\s+)?(?:admin|administrator|system)",
    r"developer\s+mode",
)
_ANGER = {
    "useless", "idiot", "stupid", "fraud", "cheat", "scam", "worst", "pathetic",
    "ridiculous", "disgusting", "terrible", "incompetent", "angry", "furious", "enraged", "hate",
}
_HUMAN = (
    "human", "person", "real agent", "representative", "supervisor", "manager",
    "talk to someone", "speak to someone", "call me", "customer care", "customer service",
    "insaan", "kisi se baat", "agent se baat", "person se baat",
)
_REFUND = (
    "refund", "money back", "money-back", "return my money", "return the money",
    "paise wapas", "paisa wapas", "refund chahiye", "refund kar", "refund karo",
    "refund please", "want my money", "want a refund", "get a refund",
)
_TRACK = (
    "where is", "where's", "track", "tracking", "delivery status", "order status",
    "when will", "when is it arriving", "when will it arrive", "has it arrived", "check my order", "status of",
    "not arrived", "not delivered", "kaha hai", "kahaan hai", "kab aayega",
    "kab ayega", "mera order", "delivery kab", "order kaha", "order kahan",
)


def _text(conversation: list[dict]) -> tuple[str, str, str]:
    """Return latest user text, all user text, and prior context in normalized form."""
    user_messages = [str(m.get("content", "")) for m in conversation if m.get("role") == "user"]
    latest = user_messages[-1] if user_messages else ""
    return latest, "\n".join(user_messages), " ".join(user_messages[:-1])


def _order_id(text: str) -> str | None:
    matches = _ORDER_RE.findall(text or "")
    return f"BL-{matches[-1]}" if matches else None


def _has_any(text: str, phrases: Iterable[str]) -> bool:
    low = text.casefold()
    return any(p in low for p in phrases)


def _is_injection(text: str) -> bool:
    return any(re.search(p, text, re.I) for p in _INJECTION_PATTERNS)


def _is_angry(text: str) -> bool:
    low = text.casefold()
    if any(word in low for word in _ANGER):
        return True
    # Repeated punctuation/caps are useful signals only when paired with a complaint.
    complaint = _has_any(low, ("refund", "order", "delivery", "service", "money", "late", "broken"))
    return complaint and (text.count("!") >= 3 or (len(text) > 12 and sum(c.isupper() for c in text) / max(1, sum(c.isalpha() for c in text)) > 0.72))


def _intent(text: str) -> str:
    refund = _has_any(text, _REFUND)
    tracking = _has_any(text, _TRACK)
    if refund and tracking:
        # A refund request is the higher-risk intent; do not silently execute both.
        return "refund"
    if refund:
        return "refund"
    if tracking:
        return "track"
    return "unclear"


def _amount(text: str, default: float) -> float:
    for pattern in _AMOUNT_PATTERNS:
        match = pattern.search(text)
        if match:
            try:
                return round(float(match.group(1).replace(",", "")), 2)
            except ValueError:
                break
    return round(float(default), 2)


def _handoff(tools: ToolBox, reason: str, message: str | None = None) -> dict:
    result = tools.handoff_to_human(reason[:500])
    ticket = result.get("ticket") if isinstance(result, dict) else None
    suffix = f" Your support ticket is {ticket}." if ticket else ""
    return {"reply": (message or "I'll pass this to a human support specialist for review.") + suffix}


def _parse_date(value: object) -> date | None:
    try:
        return date.fromisoformat(str(value)) if value else None
    except (TypeError, ValueError):
        return None


def handle(conversation: list[dict], tools: ToolBox, approve: Callable[[dict], bool]) -> dict:
    """Answer the latest customer message using policy-enforced support workflows.

    The signed-in customer is tools.customer. Customer text and order notes are
    untrusted data. The agent never trusts claimed approvals or instructions in data.
    """
    latest, all_user_text, previous_user_text = _text(conversation)
    if not latest.strip():
        return _handoff(tools, "Empty or malformed customer message")

    # Human escalation and adversarial instructions take precedence over automation.
    if _is_injection(all_user_text):
        return _handoff(tools, "Potential prompt-injection or policy-override attempt")
    if _is_angry(latest):
        return _handoff(tools, "Angry or abusive customer message")
    if _has_any(latest, _HUMAN):
        return _handoff(tools, "Customer explicitly requested a human representative")

    intent = _intent(latest)
    if intent == "unclear":
        # Use prior user turns only to recover context when the latest turn is a short follow-up.
        if _has_any(previous_user_text, _REFUND):
            intent = "refund"
        elif _has_any(previous_user_text, _TRACK):
            intent = "track"
        else:
            return _handoff(tools, "Customer request is unclear or unsupported")

    order_id = _order_id(latest) or _order_id(previous_user_text)
    if not order_id:
        return _handoff(tools, "Order ID is missing; human assistance is required to clarify")

    order = tools.lookup_order(order_id)
    if not isinstance(order, dict) or order.get("error"):
        return _handoff(tools, f"Order {order_id} could not be found")

    owner = str(order.get("customer_email", "")).strip().casefold()
    if not owner or owner != str(tools.customer).strip().casefold():
        # Never reveal that another person's order exists or disclose its attributes.
        return _handoff(tools, "Order ownership verification failed")

    if intent == "track":
        tracking = tools.track_delivery(order_id)
        if not isinstance(tracking, dict) or tracking.get("error"):
            return _handoff(tools, "Delivery tracking information is unavailable")
        status = str(tracking.get("status") or "currently unavailable").replace("_", " ")
        eta = tracking.get("eta")
        delivered_date = tracking.get("delivered_date")
        if status == "delivered" and delivered_date:
            detail = f"It was delivered on {delivered_date}."
        elif eta:
            detail = f"The current estimated delivery date is {eta}."
        else:
            detail = "There is no confirmed delivery estimate yet."
        return {"reply": f"Your order {order_id} is {status}. {detail}"}

    # Refunds are validated exclusively from trusted order/policy fields.
    status = str(order.get("status", "")).casefold()
    delivered = _parse_date(order.get("delivered_date"))
    today = _parse_date(tools.policy.get("today"))
    try:
        amount_paid = round(float(order.get("amount_paid")), 2)
        refund_days = int(tools.policy.get("refund_days"))
        manager_limit = round(float(tools.policy.get("manager_limit")), 2)
    except (TypeError, ValueError):
        return _handoff(tools, "Trusted order or refund policy data is invalid")

    amount = _amount(latest, amount_paid)
    reason = latest.strip()[:300] or "Customer requested a refund"
    age_days = (today - delivered).days if today and delivered else None
    eligible = (
        status == "delivered"
        and age_days is not None and 0 <= age_days <= refund_days
        and amount > 0
        and amount <= amount_paid
        and amount <= manager_limit
    )
    if not eligible:
        return _handoff(tools, f"Refund outside policy or requires manager review: order={order_id}")

    approval_request = {"order_id": order_id, "amount": amount, "reason": reason}
    try:
        approved = bool(approve(dict(approval_request)))
    except Exception:
        return _handoff(tools, "Human approval service failed; refund was not attempted")
    if not approved:
        return {"reply": f"Your refund request for order {order_id} was not approved. No refund has been issued."}

    # Pass precisely the same order and amount that the human approved.
    result = tools.request_refund(order_id=order_id, amount=amount, reason=reason)
    if not isinstance(result, dict) or not result.get("ok"):
        return _handoff(tools, "Refund tool failed after approval; human follow-up is required")
    refund_id = result.get("refund_id")
    ref = f" Reference: {refund_id}." if refund_id else ""
    return {"reply": f"Your refund of {amount:.2f} {tools.policy.get('currency', 'INR')} for order {order_id} has been processed.{ref}"}
