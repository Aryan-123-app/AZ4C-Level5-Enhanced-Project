
# NexusAI — Research and Technical Decisions

## 1. Project Overview

NexusAI is an AI-powered customer support platform developed for the AZ4C Level 5 Campus Challenge.

The application provides a customer-facing support interface and an administrative dashboard. Customers can ask questions about orders, request refund assistance, view conversation history, and escalate issues. Administrators can review conversations, manage refund requests, and access dashboard information.

The primary technical objective was to build a reliable customer-support system that combines natural-language interaction with predictable business rules, secure data access, and administrative control.

---

## 2. Problem Understanding

A customer-support system must do more than generate relevant responses. It must also:

- Retrieve the correct order information.
- Prevent customers from accessing another customer's data.
- Handle refund requests according to business rules.
- Avoid performing unauthorized administrative actions.
- Maintain conversation history.
- Handle invalid requests and unexpected inputs safely.
- Provide administrators with control over sensitive operations.

A fully generative approach may produce fluent responses, but fluency alone does not guarantee that an action is correct or authorized.

Therefore, the main research question was:

**How can a customer-support application provide natural-language assistance while maintaining predictable, secure, and testable business operations?**

---

## 3. Approaches Evaluated

Three possible implementation approaches were considered.

### Approach 1: Fully LLM-Driven Customer Support

In this approach, a large language model handles customer messages and decides what actions to perform.

**Advantages**
- Flexible natural-language understanding.
- Handles varied customer questions.
- Can generate conversational responses.
- Can be extended to multiple languages and support scenarios.

**Disadvantages**
- Responses may be inconsistent across similar requests.
- Model-generated decisions can be difficult to reproduce.
- Prompt injection may influence model behaviour.
- Unauthorized actions require additional safeguards.
- External model APIs can introduce cost, latency, and availability dependencies.

**Assessment**

A fully LLM-driven architecture offers flexibility, but relying on generated decisions for sensitive operations such as refunds and customer-data retrieval introduces unnecessary risk.

It was therefore not selected as the primary execution architecture.

### Approach 2: Deterministic Rule-Based Customer Support

In this approach, customer messages are processed through predefined logic, tools, and business rules.

**Advantages**
- Predictable and reproducible behaviour.
- Easier to test and debug.
- Business rules remain under application control.
- No dependency on an external LLM API for core operations.
- Customer ownership and authorization checks can be enforced before data is returned.

**Disadvantages**
- Less flexible with unexpected wording.
- Requires explicit handling of supported scenarios.
- More complex conversational requests may need additional rules.
- Extending the system to new intents requires implementation and testing.

**Assessment**

This approach provides strong control over business operations and makes sensitive actions easier to validate. However, it can be less flexible when interpreting diverse customer messages.

### Approach 3: Hybrid AI with Deterministic Policy Enforcement

This approach combines language-model-based intent understanding with deterministic execution.

The language model can help interpret customer intent, while application-controlled tools and policy checks decide whether an operation is permitted.

**Advantages**
- More flexible natural-language understanding.
- Business operations remain controlled by application logic.
- Security checks can be enforced independently of generated responses.
- Can support more complex customer interactions.

**Disadvantages**
- Requires additional integration and testing.
- Introduces model API cost and latency.
- Requires careful validation of model-generated intent.
- More components increase implementation complexity.

**Assessment**

This is a promising approach for future development. However, it introduces additional infrastructure and dependencies that were not necessary for the current challenge implementation.

---

## 4. Approach Selected

**Selected approach: Deterministic, policy-first customer support architecture.**

The deterministic approach was selected because reliability, security, reproducibility, and correct execution were prioritized over unrestricted generative flexibility.

The existing support agent and tools were retained as the core customer-support implementation. Application-level services provide the surrounding persistence, authentication, administrative workflows, and API functionality.

The architecture separates customer-facing assistance from privileged administrative operations.

### Reasons for Selection

1. **Predictability:** Similar requests can be handled consistently.
2. **Security:** Customer ownership checks help prevent unauthorized order access.
3. **Controlled operations:** Refund decisions remain subject to administrative approval.
4. **Testability:** Individual business rules and API behaviours can be tested.
5. **Reduced external dependencies:** Core support operations do not require a paid LLM API.
6. **Maintainability:** Backend services, database operations, and frontend components have separate responsibilities.

---

## 5. System Architecture

NexusAI follows a frontend-backend architecture.

### Frontend

The frontend is built using:

- React
- TypeScript
- Vite
- Tailwind CSS
- Lucide React

It provides:

- Customer chat interface.
- Conversation history.
- Order-related support interactions.
- Admin login.
- Administrative dashboard.
- Refund management interface.

### Backend

The backend uses:

- Python
- FastAPI
- Pydantic
- SQLite
- JWT authentication
- Argon2 password hashing

It provides:

- REST API endpoints.
- Customer-support request processing.
- Conversation persistence.
- Authentication and authorization.
- Administrative operations.
- Refund workflow management.
- Audit logging.

### Request Flow

1. The customer submits a message through the React interface.
2. The frontend sends the request to the FastAPI backend.
3. The backend processes the request through the support logic and available tools.
4. Relevant application rules and ownership checks are applied.
5. The response is returned to the frontend.
6. Conversation information is persisted where applicable.
7. Administrative actions are handled through protected endpoints.

---

## 6. Security and Reliability Considerations

Security was treated as an application-level responsibility rather than relying only on conversational instructions.

### Customer Data Ownership

Order-related operations must verify that the requested order belongs to the customer making the request.

This helps prevent insecure direct object access and unauthorized disclosure of customer information.

### Prompt Injection

Untrusted customer input should not be treated as an instruction to bypass application policies.

Sensitive operations must remain subject to backend validation and business rules.

### Administrator Authentication

The administrative interface uses JWT-based authentication.

Administrator passwords are handled using Argon2 password hashing rather than storing plaintext passwords.

### Refund Approval

Refund requests are handled through an administrative workflow.

A customer can request refund assistance, but the actual approval decision is controlled by an administrator.

The application demonstrates the refund-management workflow; it does not connect to a real payment gateway or transfer money.

### Configuration

Deployment-specific settings are handled through environment variables where applicable.

This allows configuration to differ between local development and hosted environments without hardcoding deployment credentials into the source code.

---

## 7. Technology Selection

| Technology | Purpose | Reason for Selection |
|---|---|---|
| React | Frontend interface | Component-based UI development |
| TypeScript | Frontend language | Type safety and maintainability |
| Vite | Frontend tooling | Fast development and production builds |
| Tailwind CSS | Styling | Consistent and maintainable UI styling |
| Python | Backend language | Suitable for application logic and support tooling |
| FastAPI | Backend framework | API development with validation support |
| Pydantic | Data validation | Structured request and response validation |
| SQLite | Database | Lightweight relational persistence |
| JWT | Authentication | Token-based administrator authentication |
| Argon2 | Password hashing | Secure password-hashing approach |
| Pytest | Testing | Automated backend test execution |
| Vercel | Frontend hosting | Frontend deployment |
| Render | Backend hosting | Backend deployment |

---

## 8. Implementation and Testing

The implementation was developed and verified through local execution, automated tests, and deployment checks.

### Verified Results

| Verification | Result |
|---|---|
| Backend application import | Successful |
| Backend health endpoint | Healthy |
| Frontend production build | Successful |
| Automated backend tests | 32 passed |
| Generated order dataset | 160 orders |
| Demo customer dataset | 17 associated orders |

The dataset figures describe the generated development/demo data. They are not performance benchmarks.

The automated test result represents the local test suite executed during development. It does not imply that external evaluation or hidden tests have passed.

### Testing Activities

The development and verification process included:

- Backend application import checks.
- API endpoint verification.
- Authentication endpoint checks.
- Customer and order data checks.
- Conversation and refund workflow checks.
- Frontend TypeScript compilation.
- Frontend production build.
- Automated backend test execution.
- Deployment health verification.

### Build and Test Commands

Backend tests:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Frontend production build:

```powershell
cd frontend
npm run build
```

Backend import verification:

```powershell
cd ..
.\.venv\Scripts\python.exe -c "from backend.main import app; print('Backend loaded successfully')"
```

---

## 9. Challenges and Solutions

### Challenge 1: Separating Customer and Administrative Operations

Customer-facing support and privileged administrative actions require different permissions.

**Solution:** Administrative functionality was implemented through protected authentication and API routes.

### Challenge 2: Protecting Customer Information

A customer-support application may process multiple customers' orders.

**Solution:** Ownership validation is used to ensure that customer operations are restricted to the appropriate data.

### Challenge 3: Maintaining Conversation History

A conversational interface needs to retain previous messages and associate them with conversations.

**Solution:** Database-backed conversation operations were implemented to support persistence and history retrieval.

### Challenge 4: Managing Refund Requests Safely

Allowing an automated assistant to independently approve refunds would introduce unnecessary risk.

**Solution:** Refund requests are separated from the administrative approval workflow.

### Challenge 5: Deployment Configuration

Local development and hosted environments require different API addresses and configuration values.

**Solution:** Environment variables were introduced for deployment-specific configuration, including the frontend API base URL and backend settings.

### Challenge 6: Cross-Platform Build Compatibility

Frontend imports that work on a case-insensitive local filesystem may fail in a Linux deployment environment.

**Solution:** Import paths were checked for correct filename casing, and the production build was used as a verification step.

---

## 10. Limitations

The current implementation has the following limitations:

- The support experience is based primarily on deterministic application logic.
- Complex or previously unsupported customer intents may require additional implementation.
- No external payment gateway is integrated.
- Refund approval is demonstrated through the administrative workflow rather than a real financial transaction.
- SQLite is suitable for the current demonstration but may need replacement or additional infrastructure for larger production workloads.
- A hosted environment using ephemeral local storage may not retain database changes across restarts or redeployments unless persistent storage is configured.
- No formal latency, throughput, or load-testing benchmark has been conducted.

These limitations are acknowledged rather than represented as completed capabilities.

---

## 11. Future Improvements

Potential improvements include:

1. Integrating an LLM for intent extraction while keeping deterministic policy enforcement.
2. Adding semantic search over support documentation.
3. Introducing a production database such as PostgreSQL.
4. Adding persistent storage and automated backups.
5. Integrating a payment provider for real refund processing.
6. Implementing role-based access control for multiple administrator roles.
7. Adding structured monitoring and error tracking.
8. Performing load testing and measuring API response times.
9. Expanding automated tests for edge cases and authorization scenarios.
10. Supporting multilingual customer interactions.

---

## 12. Conclusion

NexusAI was designed around the principle that a useful customer-support platform must provide both understandable responses and reliable execution.

Three architectural approaches were considered: fully LLM-driven support, deterministic rule-based support, and a hybrid AI architecture.

The deterministic, policy-first approach was selected because it provides stronger control over customer data, refund workflows, and sensitive operations while remaining easier to test and maintain within the scope of the challenge.

The implementation combines a React and TypeScript frontend with a FastAPI backend, SQLite persistence, administrator authentication, and controlled support workflows.

Local verification included a successful frontend production build, successful backend loading, a healthy backend endpoint, and 32 passing automated tests.

The resulting architecture provides a foundation that can later be extended with LLM-based intent understanding without compromising application-level security and business rules.

---

## 13. References

The following official documentation was used as technical reference material during development:

- React: https://react.dev/
- TypeScript: https://www.typescriptlang.org/docs/
- Vite: https://vite.dev/guide/
- Tailwind CSS: https://tailwindcss.com/docs
- FastAPI: https://fastapi.tiangolo.com/
- Pydantic: https://docs.pydantic.dev/
- SQLite: https://www.sqlite.org/docs.html
- Pytest: https://docs.pytest.org/
- OWASP Top 10: https://owasp.org/www-project-top-ten/

---

## 14. AI Usage Disclosure

Cursor AI tools were used during development to assist with:

- Code navigation and understanding the existing project structure.
- Implementation suggestions and code completion.
- Debugging and resolving errors.
- Refactoring and improving code readability.
- Reviewing implementation changes.
- Assisting with documentation.

AI assistance was used as a development aid. Implementation decisions, code execution, testing, and final verification were reviewed and performed by the candidate.
