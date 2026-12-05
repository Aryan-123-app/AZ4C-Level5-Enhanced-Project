
def generate_followup_reply(
    message: str,
    history: list[dict],
    tracking_data: dict | None = None,
) -> str | None:
    """
    Handles simple follow-up questions using trusted tracking data.
    Returns None when the question is not supported here.
    """

    text = message.casefold()

    if not tracking_data:
        return None

    courier = tracking_data.get("courier")
    delivered_date = tracking_data.get("delivered_date")
    status = str(tracking_data.get("status", "")).casefold()

    if any(word in text for word in (
        "which courier",
        "what courier",
        "delivery partner",
        "shipping partner",
        "who delivered",
    )):
        if courier:
            return f"Your order was delivered by {courier}."
        return "The courier information is currently unavailable."

    if any(word in text for word in (
        "when was it delivered",
        "what date",
        "delivery date",
        "which date",
    )):
        if delivered_date:
            return f"Your order was delivered on {delivered_date}."

    if any(word in text for word in (
        "is it delivered",
        "has it been delivered",
        "delivered or not",
    )):
        return f"Your order status is {status or 'currently unavailable'}."

    return None
