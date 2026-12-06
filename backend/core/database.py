
import sqlite3
from pathlib import Path

# Store the database in the project root.
BASE_DIR = Path(__file__).resolve().parents[2]
DATABASE_PATH = BASE_DIR / "nexusai.db"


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
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id)
                    REFERENCES conversations(id)
                    ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_messages_conversation
            ON messages(conversation_id);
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
            SELECT created_at
            FROM messages
            WHERE id = ?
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
                    SELECT content
                    FROM messages
                    WHERE conversation_id = c.id
                    ORDER BY id ASC
                    LIMIT 1
                ) AS first_message,
                (
                    SELECT COUNT(*)
                    FROM messages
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
