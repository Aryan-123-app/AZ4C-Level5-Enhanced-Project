
@'
# NexusAI — AI-Powered Customer Support Platform

NexusAI is an AI-powered customer support platform built with FastAPI, React, and TypeScript. It helps customers track orders, request refunds, and access conversational support while giving administrators a dashboard to monitor conversations and review refund requests.

## Features

### Customer Support
- AI-powered conversational support interface.
- Order tracking and refund assistance.
- Conversation history and saved messages.
- Customer support escalation and human handoff.
- Prompt-injection and order-ownership safeguards.

### Admin Dashboard
- Secure admin login using JWT authentication.
- Dashboard statistics for conversations, customers, and messages.
- Recent conversation activity.
- Refund request management.
- Approve or reject pending refund requests.
- Refund status and audit-log tracking.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic |
| Database | SQLite |
| Authentication | JWT, Argon2 password hashing |
| Testing | Pytest |
| Icons | Lucide React |

## Project Structure

```text
az4c_l5/
├── backend/
│   ├── api/
│   │   └── admin.py
│   ├── core/
│   │   ├── database.py
│   │   └── security.py
│   ├── services/
│   └── main.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   │   └── admin/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── support/
├── tests/
├── data/
├── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Aryan-123-app/AZ4C-Level5-Enhanced-Project.git
cd AZ4C-Level5-Enhanced-Project/az4c_l5
```

Use the actual repository root if the project files are located directly in the cloned directory.

### 2. Set up the backend

Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install -r requirements.txt
```

Configure the environment variables in a local `.env` file:

```env
JWT_SECRET_KEY=your_secure_secret_key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
ADMIN_EMAIL=admin@nexusai.local
ADMIN_PASSWORD_HASH=your_argon2_password_hash
```

Use a properly generated Argon2 password hash for the admin password. Never commit `.env` or real secrets.

Ensure the required local challenge data files are available in the `data/` directory. Customer and order data are not included in the repository.

Start the backend:

```powershell
python -m uvicorn backend.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

### 4. Access the Admin Dashboard

Open:

```text
http://localhost:5173/admin
```

Sign in using the admin email and password configured for your local backend environment.

The admin dashboard is available at:

```text
http://localhost:5173/admin/dashboard
```

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/admin/auth/login` | Admin login |
| GET | `/api/admin/auth/me` | Get authenticated admin |
| GET | `/api/admin/dashboard` | Dashboard statistics |
| GET | `/api/admin/conversations` | List conversations |
| GET | `/api/admin/conversations/{id}` | Get conversation details |
| GET | `/api/admin/customers` | List customers |
| GET | `/api/admin/refunds` | List refund requests |
| POST | `/api/admin/refunds/{id}/approve` | Approve a refund request |
| POST | `/api/admin/refunds/{id}/reject` | Reject a refund request |

Admin endpoints require a valid JWT access token, except the login endpoint.

## Testing

Run the backend test suite from the project root:

```powershell
python -m pytest -v
```

Build the frontend for production:

```powershell
cd frontend
npm run build
```

The original challenge test suite currently passes all 32 tests.

## Refund Workflow

1. A customer requests a refund through the support interface.
2. The backend evaluates the request using the challenge's refund rules.
3. Eligible requests requiring review are recorded as pending.
4. An administrator reviews the request in the dashboard.
5. The administrator approves or rejects the request.
6. The decision and relevant audit information are stored in the database.

**Demo limitation:** Refund approval updates the application's recorded status only. It does not connect to a payment gateway or transfer actual money.

## Security and Limitations

- Admin endpoints use JWT authentication.
- Admin passwords are verified using Argon2 hashing.
- Customer order ownership and refund-policy checks are enforced by the support agent.
- Local environment secrets and customer data should not be committed.
- The current customer interface uses a demonstration customer identity and local data.
- This project is a demonstration application and is not intended for production deployment without additional authentication, authorization, monitoring, and operational security controls.

## Author

**Aryan Patade**

GitHub: [Aryan-123-app](https://github.com/Aryan-123-app)

Project: [AZ4C Level 5 Enhanced Project](https://github.com/Aryan-123-app/AZ4C-Level5-Enhanced-Project)
'@ | Set-Content README.md -Encoding UTF8
