
import os

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
import jwt

from backend.core.database import (
    get_connection,
    list_refund_requests,
    get_refund_request,
    update_refund_request,
    add_refund_audit_log,
)

from backend.core.security import (
    verify_password,
    create_access_token,
    decode_access_token,
    ACCESS_TOKEN_EXPIRE_MINUTES,
)

load_dotenv()

router = APIRouter(prefix="/api/admin", tags=["Admin Authentication"])

bearer_scheme = HTTPBearer(auto_error=False)


class AdminLoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)


def get_current_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)

        admin_email = os.getenv("ADMIN_EMAIL", "").strip().casefold()
        token_email = str(payload.get("sub", "")).strip().casefold()

        if (
            not admin_email
            or token_email != admin_email
            or payload.get("role") != "admin"
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        return {
            "email": admin_email,
            "role": "admin",
        }

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.post("/auth/login")
def admin_login(request: AdminLoginRequest):
    admin_email = os.getenv("ADMIN_EMAIL", "").strip()
    admin_password_hash = os.getenv("ADMIN_PASSWORD_HASH", "")

    if not admin_email or not admin_password_hash:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Admin authentication is not configured.",
        )

    email_matches = request.email.strip().casefold() == admin_email.casefold()
    password_matches = verify_password(
        request.password,
        admin_password_hash,
    )

    if not email_matches or not password_matches:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        subject=admin_email,
        role="admin",
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "admin": {
            "email": admin_email,
            "role": "admin",
        },
    }


@router.get("/auth/me")
def get_admin_profile(
    current_admin: dict = Depends(get_current_admin),
):
    return current_admin

@router.get("/dashboard")
def get_admin_dashboard(
    current_admin: dict = Depends(get_current_admin),
):
    with get_connection() as connection:
        total_conversations = connection.execute(
            "SELECT COUNT(*) FROM conversations"
        ).fetchone()[0]

        total_customers = connection.execute(
            "SELECT COUNT(DISTINCT customer_email) FROM conversations"
        ).fetchone()[0]

        total_messages = connection.execute(
            "SELECT COUNT(*) FROM messages"
        ).fetchone()[0]

        today_conversations = connection.execute(
            """
            SELECT COUNT(*)
            FROM conversations
            WHERE date(created_at) = date('now')
            """
        ).fetchone()[0]

        recent_activity = connection.execute(
            """
            SELECT
                c.id AS conversation_id,
                c.customer_email,
                c.created_at,
                c.updated_at,
                COUNT(m.id) AS message_count
            FROM conversations c
            LEFT JOIN messages m
                ON c.id = m.conversation_id
            GROUP BY c.id
            ORDER BY c.updated_at DESC
            LIMIT 5
            """
        ).fetchall()

    return {
        "stats": {
            "total_conversations": total_conversations,
            "total_customers": total_customers,
            "total_messages": total_messages,
            "today_conversations": today_conversations,
        },
        "recent_activity": [
            dict(activity) for activity in recent_activity
        ],
    }
    
@router.get("/conversations")
def get_all_admin_conversations(
    search: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_admin: dict = Depends(get_current_admin),
):
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Limit must be between 1 and 100.",
        )

    if offset < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offset cannot be negative.",
        )

    with get_connection() as connection:
        query = """
            SELECT
                c.id AS conversation_id,
                c.customer_email,
                c.created_at,
                c.updated_at,
                COUNT(m.id) AS message_count,
                (
                    SELECT content
                    FROM messages
                    WHERE conversation_id = c.id
                    ORDER BY id ASC
                    LIMIT 1
                ) AS first_message
            FROM conversations c
            LEFT JOIN messages m
                ON c.id = m.conversation_id
        """

        params = []

        if search and search.strip():
            query += """
                WHERE LOWER(c.customer_email) LIKE ?
                   OR LOWER(c.id) LIKE ?
            """
            search_term = f"%{search.strip().casefold()}%"
            params.extend([search_term, search_term])

        query += """
            GROUP BY c.id
            ORDER BY c.updated_at DESC
            LIMIT ? OFFSET ?
        """

        params.extend([limit, offset])

        conversations = connection.execute(
            query,
            params,
        ).fetchall()

        count_query = "SELECT COUNT(*) FROM conversations c"
        count_params = []

        if search and search.strip():
            count_query += """
                WHERE LOWER(c.customer_email) LIKE ?
                   OR LOWER(c.id) LIKE ?
            """
            search_term = f"%{search.strip().casefold()}%"
            count_params.extend([search_term, search_term])

        total = connection.execute(
            count_query,
            count_params,
        ).fetchone()[0]

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "conversations": [
            dict(conversation) for conversation in conversations
        ],
    }
    
@router.get("/conversations/{conversation_id}")
def get_admin_conversation_details(
    conversation_id: str,
    current_admin: dict = Depends(get_current_admin),
):
    with get_connection() as connection:
        conversation = connection.execute(
            """
            SELECT
                id AS conversation_id,
                customer_email,
                created_at,
                updated_at
            FROM conversations
            WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

        if conversation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )

        messages = connection.execute(
            """
            SELECT
                id AS message_id,
                role,
                content,
                created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY id ASC
            """,
            (conversation_id,),
        ).fetchall()

    return {
        "conversation": dict(conversation),
        "messages": [
            dict(message) for message in messages
        ],
    }
    
@router.get("/customers")
def get_admin_customers(
    search: str | None = None,
    limit: int = 50,
    offset: int = 0,
    current_admin: dict = Depends(get_current_admin),
):
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Limit must be between 1 and 100.",
        )

    if offset < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offset cannot be negative.",
        )

    with get_connection() as connection:
        query = """
            SELECT
                c.customer_email,
                COUNT(DISTINCT c.id) AS total_conversations,
                COUNT(m.id) AS total_messages,
                MAX(c.updated_at) AS last_activity
            FROM conversations c
            LEFT JOIN messages m
                ON c.id = m.conversation_id
        """

        params = []

        if search and search.strip():
            query += " WHERE LOWER(c.customer_email) LIKE ?"
            params.append(f"%{search.strip().casefold()}%")

        query += """
            GROUP BY c.customer_email
            ORDER BY last_activity DESC
            LIMIT ? OFFSET ?
        """

        params.extend([limit, offset])

        customers = connection.execute(
            query,
            params,
        ).fetchall()

        count_query = """
            SELECT COUNT(DISTINCT customer_email)
            FROM conversations
        """
        count_params = []

        if search and search.strip():
            count_query += " WHERE LOWER(customer_email) LIKE ?"
            count_params.append(f"%{search.strip().casefold()}%")

        total = connection.execute(
            count_query,
            count_params,
        ).fetchone()[0]

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "customers": [
            dict(customer) for customer in customers
        ],
    }
    
class RefundRejectionRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


@router.get("/refunds")
def get_admin_refunds(
    status_filter: str | None = None,
    search: str | None = None,
    current_admin: dict = Depends(get_current_admin),
):
    allowed_statuses = {"pending", "processed", "rejected", "failed"}

    if status_filter and status_filter not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid refund status.",
        )

    refunds = list_refund_requests(
        status=status_filter,
        search=search,
    )

    return {
        "total": len(refunds),
        "refunds": refunds,
    }


@router.post("/refunds/{refund_request_id}/approve")
def approve_admin_refund(
    refund_request_id: int,
    current_admin: dict = Depends(get_current_admin),
):
    refund = get_refund_request(refund_request_id)

    if refund is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Refund request not found.",
        )

    if refund["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This refund request has already been reviewed.",
        )

    update_refund_request(
        refund_request_id=refund_request_id,
        status="processed",
        reviewer_email=current_admin["email"],
        refund_id=f"DEMO-REFUND-{refund_request_id:05d}",
    )

    add_refund_audit_log(
        refund_request_id=refund_request_id,
        action="approved",
        actor_email=current_admin["email"],
        details="Refund approved by admin. Demo approval only; no payment was issued.",
    )

    return {
        "message": "Refund request approved.",
        "refund_request": get_refund_request(refund_request_id),
        "note": "Demo approval only. No actual payment refund was issued.",
    }


@router.post("/refunds/{refund_request_id}/reject")
def reject_admin_refund(
    refund_request_id: int,
    request: RefundRejectionRequest,
    current_admin: dict = Depends(get_current_admin),
):
    refund = get_refund_request(refund_request_id)

    if refund is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Refund request not found.",
        )

    if refund["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This refund request has already been reviewed.",
        )

    update_refund_request(
        refund_request_id=refund_request_id,
        status="rejected",
        reviewer_email=current_admin["email"],
        failure_reason=request.reason,
    )

    add_refund_audit_log(
        refund_request_id=refund_request_id,
        action="rejected",
        actor_email=current_admin["email"],
        details=request.reason,
    )

    return {
        "message": "Refund request rejected.",
        "refund_request": get_refund_request(refund_request_id),
    }