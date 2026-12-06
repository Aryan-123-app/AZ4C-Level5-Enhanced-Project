import os
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]

DATABASE_PATH = Path(
    os.getenv("DATABASE_PATH", str(BASE_DIR / "nexusai.db"))
)
DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    with get_connection() as connection:
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                customer_email TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversations(id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS refund_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_email TEXT NOT NULL,
                conversation_id TEXT NOT NULL,
                order_id TEXT NOT NULL,
                amount REAL NOT NULL CHECK(amount > 0),
                reason TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending', 'processed', 'rejected', 'failed')),
                reviewer_email TEXT,
                refund_id TEXT,
                failure_reason TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversations(id)
                    ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS refund_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                refund_request_id INTEGER NOT NULL,
                action TEXT NOT NULL,
                actor_email TEXT NOT NULL,
                details TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (refund_request_id)
                    REFERENCES refund_requests(id)
                    ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_refund_requests_status
            ON refund_requests(status);

            CREATE INDEX IF NOT EXISTS idx_refund_requests_customer
            ON refund_requests(customer_email);

            CREATE INDEX IF NOT EXISTS idx_refund_audit_request
            ON refund_audit_logs(refund_request_id);
        """)


def create_conversation(conversation_id, customer_email):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO conversations (id, customer_email)
            VALUES (?, ?)
            """,
            (conversation_id, customer_email),
        )


def save_message(conversation_id, role, content):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO messages (conversation_id, role, content)
            VALUES (?, ?, ?)
            """,
            (conversation_id, role, content),
        )

        message_id = cursor.lastrowid

        message = connection.execute(
            """
            SELECT created_at FROM messages WHERE id = ?
            """,
            (message_id,),
        ).fetchone()

        connection.execute(
            """
            UPDATE conversations
            SET updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (conversation_id,),
        )

        return message["created_at"]


def get_conversation(conversation_id, customer_email):
    with get_connection() as connection:
        conversation = connection.execute(
            """
            SELECT id FROM conversations
            WHERE id = ? AND customer_email = ?
            """,
            (conversation_id, customer_email),
        ).fetchone()

        if conversation is None:
            return None

        messages = connection.execute(
            """
            SELECT role, content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY id ASC
            """,
            (conversation_id,),
        ).fetchall()

        return [dict(message) for message in messages]


def list_conversations(customer_email):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                c.id,
                c.created_at,
                c.updated_at,
                (
                    SELECT content FROM messages
                    WHERE conversation_id = c.id
                    ORDER BY id ASC LIMIT 1
                ) AS first_message,
                (
                    SELECT COUNT(*) FROM messages
                    WHERE conversation_id = c.id
                ) AS message_count
            FROM conversations c
            WHERE c.customer_email = ?
            ORDER BY c.updated_at DESC
            """,
            (customer_email,),
        ).fetchall()

        return [dict(row) for row in rows]


def delete_conversation(conversation_id, customer_email):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            DELETE FROM conversations
            WHERE id = ? AND customer_email = ?
            """,
            (conversation_id, customer_email),
        )

        return cursor.rowcount > 0


def create_refund_request(
    customer_email,
    conversation_id,
    order_id,
    amount,
    reason,
):
    with get_connection() as connection:
        existing = connection.execute(
            """
            SELECT id FROM refund_requests
            WHERE customer_email = ?
              AND order_id = ?
              AND status = 'pending'
            LIMIT 1
            """,
            (customer_email, order_id),
        ).fetchone()

        if existing:
            row = connection.execute(
                "SELECT * FROM refund_requests WHERE id = ?",
                (existing["id"],),
            ).fetchone()
            return dict(row)

        cursor = connection.execute(
            """
            INSERT INTO refund_requests (
                customer_email, conversation_id, order_id, amount, reason
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (customer_email, conversation_id, order_id, amount, reason),
        )

        refund_request_id = cursor.lastrowid

        connection.execute(
            """
            INSERT INTO refund_audit_logs (
                refund_request_id, action, actor_email, details
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                refund_request_id,
                "submitted",
                customer_email,
                "Refund request submitted for admin review.",
            ),
        )

        row = connection.execute(
            "SELECT * FROM refund_requests WHERE id = ?",
            (refund_request_id,),
        ).fetchone()

        return dict(row)


def get_refund_request(refund_request_id):
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM refund_requests WHERE id = ?",
            (refund_request_id,),
        ).fetchone()

        return dict(row) if row else None


def list_refund_requests(status=None, search=None, limit=50, offset=0):
    with get_connection() as connection:
        conditions = []
        params = []

        if status:
            conditions.append("r.status = ?")
            params.append(status)

        if search:
            conditions.append(
                """
                (
                    r.customer_email LIKE ?
                    OR r.order_id LIKE ?
                    OR CAST(r.id AS TEXT) LIKE ?
                )
                """
            )
            pattern = f"%{search}%"
            params.extend([pattern, pattern, pattern])

        where_clause = (
            "WHERE " + " AND ".join(conditions)
            if conditions else ""
        )

        total = connection.execute(
            f"""
            SELECT COUNT(*) FROM refund_requests r {where_clause}
            """,
            params,
        ).fetchone()[0]

        rows = connection.execute(
            f"""
            SELECT r.* FROM refund_requests r
            {where_clause}
            ORDER BY r.created_at DESC, r.id DESC
            LIMIT ? OFFSET ?
            """,
            params + [limit, offset],
        ).fetchall()

        return {
            "total": total,
            "items": [dict(row) for row in rows],
        }


def get_refund_audit_logs(refund_request_id):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT * FROM refund_audit_logs
            WHERE refund_request_id = ?
            ORDER BY id ASC
            """,
            (refund_request_id,),
        ).fetchall()

        return [dict(row) for row in rows]


def update_refund_request(
    refund_request_id,
    status,
    reviewer_email,
    refund_id=None,
    failure_reason=None,
):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE refund_requests
            SET status = ?,
                reviewer_email = ?,
                refund_id = ?,
                failure_reason = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND status = 'pending'
            """,
            (
                status,
                reviewer_email,
                refund_id,
                failure_reason,
                refund_request_id,
            ),
        )

        return cursor.rowcount == 1


def add_refund_audit_log(
    refund_request_id,
    action,
    actor_email,
    details=None,
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO refund_audit_logs (
                refund_request_id, action, actor_email, details
            )
            VALUES (?, ?, ?, ?)
            """,
            (refund_request_id, action, actor_email, details),
        )
