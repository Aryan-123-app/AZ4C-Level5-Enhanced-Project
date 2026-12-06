<!-- @format -->

# NexusAI - Intelligent Customer Support Platform

NexusAI is a full-stack customer-support application built around a deterministic, policy-enforced support agent. It helps customers track orders, request refunds and access conversational support, while administrators can review conversations and manage refund requests through a secure dashboard.

The project extends the AZ4C Level 5 Support Agent challenge with a React frontend, FastAPI backend, conversation persistence, administrator authentication and refund-review workflows.

## Features

### Customer Support

- Conversational customer-support interface.
- Order lookup and delivery tracking.
- Refund assistance with policy validation.
- Conversation history and saved messages.
- Human escalation for unclear, suspicious or unsupported requests.
- Direct prompt-injection detection and order-ownership safeguards.

### Admin Dashboard

- Admin login with JWT authentication.
- Argon2 password hashing.
- Dashboard statistics for conversations, customers and messages.
- Recent conversation activity.
- Refund request management.
- Approve or reject pending refund requests.
- Refund status and audit-log tracking.

### Security and Reliability

- Customer order-ownership verification.
- Deterministic refund-policy checks.
- Human review before refund approval.
- Parameterized SQLite database operations.
- Local regression tests using Pytest.

## Technology Stack

| Layer          | Technologies              |
| -------------- | ------------------------- |
| Frontend       | React, TypeScript, Vite   |
| Styling        | Tailwind CSS              |
| Backend        | Python, FastAPI, Pydantic |
| Database       | SQLite                    |
| Authentication | JWT, Argon2               |
| Testing        | Pytest                    |
| Icons          | Lucide React              |
| Deployment     | Vercel, Render            |

## Architecture

```text
Customer
   |
   v
React + TypeScript Frontend
   |
   v
FastAPI Backend
   |
   +---- Customer Chat
   |       |
   |       v
   |   Support Agent
   |       |
   |       +---- Order Lookup
   |       +---- Delivery Tracking
   |       +---- Refund Policy Checks
   |       +---- Human Escalation
   |
   +---- Conversation Management
   |
   +---- Admin API
           |
           +---- JWT Authentication
           +---- Dashboard
           +---- Refund Review
           +---- Audit Logs
   |
   v
SQLite Database
```

The support agent uses deterministic intent recognition and application-level policy checks. No external LLM API is required for the current implementation.

## Project Structure

```text
AZ4C-Level5-Enhanced-Project/
├── backend/
│   ├── api/
│   │   └── admin.py
│   ├── core/
│   │   ├── database.py
│   │   └── security.py
│   ├── services/
│   │   └── conversation_service.py
│   └── main.py
├── data/
│   └── generate.py
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   └── package.json
├── support/
│   ├── agent.py
│   └── tools.py
├── tests/
├── requirements.txt
├── RESEARCH.md
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Aryan-123-app/AZ4C-Level5-Enhanced-Project.git
cd AZ4C-Level5-Enhanced-Project
```

### 2. Set up the backend

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Generate your personalized challenge dataset using the email address associated with your AZ4C invitation:

```bash
python data/generate.py --me your.invitation@email.example
```

The generated order and policy files are local data and must not be committed.

### 3. Configure environment variables

Create a `.env` file in the repository root:

```text
JWT_SECRET_KEY=your_secure_secret_key_at_least_32_characters
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

ADMIN_EMAIL=admin@nexusai.local
ADMIN_PASSWORD_HASH=your_argon2_password_hash

DEMO_CUSTOMER_EMAIL=customer_email_present_in_generated_orders

CORS_ORIGINS=http://localhost:5173
```

Generate a secure JWT secret:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Generate an Argon2 password hash:

```powershell
@'
from getpass import getpass
from pwdlib import PasswordHash
print(PasswordHash.recommended().hash(getpass("Admin password: ")))
'@ | python -
```

Use a customer email that actually exists in your generated `data/orders.json` for `DEMO_CUSTOMER_EMAIL`.

Never commit `.env`, passwords, JWT secrets or generated customer data.

### 4. Start the backend

From the repository root:

```bash
python -m uvicorn backend.main:app --reload
```

Backend: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

Health check: `http://127.0.0.1:8000/health`

### 5. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

### 6. Access the admin dashboard

Open:

```text
http://localhost:5173/admin
```

Sign in using the admin email and password configured in the backend environment.

## API Overview

| Method | Endpoint                          | Description                   |
| ------ | --------------------------------- | ----------------------------- |
| GET    | `/`                               | Backend status                |
| GET    | `/health`                         | Health check                  |
| POST   | `/api/chat`                       | Customer chat                 |
| GET    | `/api/conversations`              | Customer conversation history |
| GET    | `/api/conversations/{id}`         | Retrieve a conversation       |
| DELETE | `/api/conversations/{id}`         | Delete a conversation         |
| POST   | `/api/admin/auth/login`           | Admin login                   |
| GET    | `/api/admin/auth/me`              | Authenticated admin profile   |
| GET    | `/api/admin/dashboard`            | Dashboard statistics          |
| GET    | `/api/admin/conversations`        | Admin conversation list       |
| GET    | `/api/admin/customers`            | Customer list                 |
| GET    | `/api/admin/refunds`              | Refund request list           |
| POST   | `/api/admin/refunds/{id}/approve` | Approve a refund request      |
| POST   | `/api/admin/refunds/{id}/reject`  | Reject a refund request       |

Admin endpoints, except login, require a valid JWT access token.

## Refund Workflow

1. A customer requests a refund through the chat interface.
2. The support agent checks order ownership and refund eligibility.
3. Eligible requests are submitted for administrator review.
4. The administrator reviews the request in the dashboard.
5. The administrator approves or rejects the request.
6. The decision and relevant audit information are stored in SQLite.

**Important demonstration limitation:** Admin approval updates the application's refund status and creates a demonstration refund reference. No real payment gateway is connected, and no actual money is transferred.

## Testing

Run the backend tests from the repository root:

```bash
python -m pytest -v
```

Build the frontend:

```bash
cd frontend
npm run build
```

The local regression suite has passed **32 tests**.

This is a local test result, not a claim that the AZ4C hidden tests have been passed.

## Deployment

### Backend - Render

The backend is deployed on Render.

- Service: `nexusai-az4cai-backend`
- API: [https://nexusai-az4cai-backend.onrender.com](https://nexusai-az4cai-backend.onrender.com)
- Health check: [https://nexusai-az4cai-backend.onrender.com/health](https://nexusai-az4cai-backend.onrender.com/health)
- API documentation: [https://nexusai-az4cai-backend.onrender.com/docs](https://nexusai-az4cai-backend.onrender.com/docs)

### Frontend - Vercel

The frontend is deployed using Vercel.

Configure the following environment variable in the Vercel project:

```text
VITE_API_BASE_URL=https://nexusai-az4cai-backend.onrender.com
```

Configure `CORS_ORIGINS` on Render to include the deployed Vercel frontend URL.

Add your final Vercel application URL here once deployment is verified.

## Challenges and Learnings

Some of the main engineering challenges were:

- Maintaining order ownership checks throughout customer-support workflows.
- Preventing prompt-injection attempts from overriding application rules.
- Ensuring refunds cannot be approved automatically by the support agent.
- Integrating the original support-agent logic with a FastAPI application.
- Persisting conversations, refund requests and audit events in SQLite.
- Securing administrator endpoints with JWT authentication and Argon2 password hashing.
- Configuring frontend and backend deployments with environment-specific API URLs and CORS settings.

## Limitations and Future Improvements

- Add customer authentication instead of the current demonstration customer identity.
- Use persistent production database infrastructure.
- Add a real payment-provider integration with appropriate authorization and reconciliation.
- Add notification support for refund decisions.
- Introduce an optional LLM-based intent-extraction layer while retaining deterministic authorization and policy checks.
- Add production monitoring, rate limiting and stronger operational security criteria.

## AI Usage Note

ChatGPT was used as a development assistant during this project to help understand the starter pack, discuss architecture and security decisions, debug implementation issues, review code, develop test scenarios and improve project documentation.

The implementation was tested locally, and the candidate reviewed and ran the code and test commands. AI assistance was used as a support tool; the candidate remains responsible for understanding and explaining the submitted implementation.

## Author

**Aryan Patade**

GitHub: [https://github.com/Aryan-123-app](https://github.com/Aryan-123-app)

Project Repository: [https://github.com/Aryan-123-app/AZ4C-Level5-Enhanced-Project](https://github.com/Aryan-123-app/AZ4C-Level5-Enhanced-Project)
