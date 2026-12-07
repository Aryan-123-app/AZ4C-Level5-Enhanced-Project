import os
import logging
import uuid
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from support.tools import DATA, ToolBox

from support.agent import handle
from support.tools import ToolBox

from backend.core.database import (
    initialize_database,
    create_conversation,
    save_message,
    get_conversation,
    list_conversations,
    delete_conversation,
    create_refund_request,
)



from backend.services.conversation_service import generate_followup_reply
from backend.api.admin import router as admin_router


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="NexusAI",
    description="AI-powered customer support platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173"
    ).split(",")
    if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_router)


@app.on_event("startup")
async def startup():
    initialize_database()

    import json

    orders_path = DATA / "orders.json"
    exists = orders_path.exists()
    size = orders_path.stat().st_size if exists else -1

    count = -1
    has_test_order = False

    if exists:
        orders = json.loads(orders_path.read_text(encoding="utf-8"))
        count = len(orders)
        has_test_order = any(
            order.get("order_id") == "BL-94834"
            for order in orders
        )

    logging.info(
        "DATA_DIAGNOSTIC path=%s exists=%s size=%s count=%s has_test_order=%s",
        DATA,
        exists,
        size,
        count,
        has_test_order,
    )

class ChatRequest(BaseModel):
    conversation_id: str | None = None
    message: str = Field(min_length=1, max_length=2000)


@app.get("/")
def root():
    return {
        "application": "NexusAI",
        "status": "running",
        "version": "1.0.0",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/api/chat")
def chat(request: ChatRequest):
    try:
        # Temporary demo identity.
        # Replace with authenticated identity before production.
        customer_email = os.getenv(
            "DEMO_CUSTOMER_EMAIL",
            "vivaan.reddy@example.com"
        )

        conversation_id = request.conversation_id

        if conversation_id is None:
            conversation_id = str(uuid.uuid4())
            create_conversation(conversation_id, customer_email)

        history = get_conversation(
            conversation_id,
            customer_email,
        )

        if history is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found.",
            )

        # Save the incoming customer message.
        user_created_at = save_message(
            conversation_id,
            "user",
            request.message,
        )

        history.append({
            "role": "user",
            "content": request.message,
            "created_at": user_created_at,
        })

        tools = ToolBox.from_data(customer_email)

        
        queued_refunds = []

        def queue_refund_for_admin(approval_request):
            refund_request = create_refund_request(
                customer_email=customer_email,
                conversation_id=conversation_id,
                order_id=approval_request["order_id"],
                amount=approval_request["amount"],
                reason=approval_request["reason"],
            )

            queued_refunds.append(refund_request)
            
            # Never approve automatically. The agent will not issue
            # the refund until an admin reviews the request.
            return False

        result = handle(
            conversation=history,
            tools=tools,
            approve=queue_refund_for_admin,
        )
        for call in tools.calls:
            if call.get("tool") == "lookup_order":
                lookup_args = call.get("args", {})
                lookup_result = call.get("result")

                found = (
                    isinstance(lookup_result, dict)
                    and not lookup_result.get("error")
                )

                owner_matches = (
                    found
                    and str(lookup_result.get("customer_email", ""))
                    .strip()
                    .casefold()
                    == tools.customer.strip().casefold()
                )

                logging.info(
                    "ORDER_DIAGNOSTIC order_id=%s found=%s owner_matches=%s",
                    lookup_args.get("order_id"),
                    found,
                    owner_matches,
                )

        reply = result.get(
            "reply",
            "I couldn't process your request.",
        )

        if queued_refunds:
            reply = (
                "Your refund request has been submitted for admin "
                "review. No refund has been issued yet. "
                "You will be notified once it has been reviewed."
            )


        # Handle simple follow-up questions using verified order data.
        tracking_data = None

        if any(
            phrase in request.message.casefold()
            for phrase in (
                "which courier",
                "what courier",
                "delivery partner",
                "shipping partner",
                "who delivered",
            )
        ):
            import re

            order_id_match = re.search(
                r"\bBL\s*[-#]?\s*(\d{5})\b",
                " ".join(message["content"] for message in history),
                re.IGNORECASE,
            )

            if order_id_match:
                order_id = f"BL-{order_id_match.group(1)}"
                order = tools.lookup_order(order_id)

                if (
                    isinstance(order, dict)
                    and not order.get("error")
                    and str(order.get("customer_email", "")).casefold()
                    == customer_email.casefold()
                ):
                    tracking_data = tools.track_delivery(order_id)

        followup_reply = generate_followup_reply(
            message=request.message,
            history=history,
            tracking_data=tracking_data,
        )

        if followup_reply:
            reply = followup_reply

        # Save the AI response.
        assistant_created_at = save_message(
            conversation_id,
            "assistant",
            reply,
        )

        return {
            "conversation_id": conversation_id,
            "reply": reply,
            "user_created_at": user_created_at,
            "assistant_created_at": assistant_created_at,
            "actions": [
                call.get("tool")
                for call in tools.calls
                if isinstance(call, dict) and call.get("tool")
            ],
            "status": "success",
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("NexusAI chat request failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to process your request. Please try again.",
        )


@app.get("/api/conversations/{conversation_id}")
def conversation_history(conversation_id: str):
    # Temporary demo identity.
    customer_email = os.getenv(
        "DEMO_CUSTOMER_EMAIL",
        "vivaan.reddy@example.com"
    )

    history = get_conversation(
        conversation_id,
        customer_email,
    )

    if history is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found.",
        )

    return {
        "conversation_id": conversation_id,
        "messages": history,
    }

@app.get("/api/conversations")
def conversations_list():
    customer_email = os.getenv(
        "DEMO_CUSTOMER_EMAIL",
        "vivaan.reddy@example.com"
    )

    conversations = list_conversations(customer_email)

    return {
        "conversations": conversations,
        "total": len(conversations),
    }
    
    
@app.delete("/api/conversations/{conversation_id}")
def remove_conversation(conversation_id: str):
    customer_email = os.getenv(
        "DEMO_CUSTOMER_EMAIL",
        "vivaan.reddy@example.com"
    )

    deleted = delete_conversation(
        conversation_id,
        customer_email,
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found.",
        )

    return {
        "message": "Conversation deleted successfully.",
        "conversation_id": conversation_id,
    }