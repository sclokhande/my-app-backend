# Backend Setup Guide: my-app-backend

This document provides detailed instructions for setting up and running the `my-app-backend` services.

## Architecture Overview

The backend is organized into a microservices architecture:
- **API Gateway**: Entry point for all frontend requests. It handles routing and proxying to specific services.
- **User Service**: Manages authentication, RBAC (Role-Based Access Control), organization data, and multi-tenant database routing.

## Prerequisites

- **Node.js**: v16.x or higher
- **PostgreSQL**: A running instance is required for the global and tenant databases.
- **npm**: v8.x or higher

## Setup Instructions

### 1. Install Dependencies
Install packages at the root and in each service:
```bash
# Root directory
npm install

# Gateway
cd gateway && npm install

# User Service
cd ../services/user-service && npm install
```

### 2. Configure Environment Variables
Each service requires a `.env` file.

#### Gateway (`gateway/.env`)
```env
PORT=8000
USER_SERVICE_URL=http://localhost:8001
```

#### User Service (`services/user-service/.env`)
```env
PORT=8001
DB_HOST=localhost
DB_USER=your_user
DB_PASS=your_password
DB_NAME=global_db
JWT_SECRET=your_jwt_secret
```

### 3. Database Initialization
This project uses a multi-tenant database strategy. You need to initialize both the global router and the tenant databases.

#### Manual SQL Setup
An initial SQL script is provided at the root: `initial_setup.sql`.
1. Create a database named `global_db` and run the "GLOBAL ROUTER" section of the script.
2. Create your master tenant database (e.g., `master_db`) and run the "TENANT DATABASE TEMPLATE" section.
3. Use the "SEED DATA" section to create the initial superadmin user.

#### Automatic Synchronization
The User Service uses Sequelize. On first start, it will attempt to sync models with the database. However, for a complete multi-tenant setup, running the SQL script is recommended to ensure all constraints and tables are correctly placed.

## Running the Services

### Start All Services (Recommended)
From the root directory, run:
```bash
npm start
```
This command concurrently starts the Gateway and the User Service.

### Individual Start
- **Gateway**: `npm run start:gateway`
- **User Service**: `npm run start:user`

## Key Features & Security

- **Multi-Tenancy**: Implements a "database-per-tenant" strategy. The `global_db` routes users to their respective tenant databases.
- **Audit Logging**: All destructive actions are intercepted and logged for compliance.
- **Rate Limiting**: Integrated `express-rate-limit` to prevent brute-force attacks.
- **Security Headers**: Uses `helmet` and `hpp` for HTTP security.
- **Service Mesh Security**: All internal communication is signed and verified via a Shared Secret HMAC protocol.
- **Swagger Documentation**: Available at `/api-docs` (when configured).

## 🔒 Internal Service Authentication (Service Mesh)

To secure communication between microservices, we have implemented a signed-header protocol:
1. **The Gateway** signs every request using a `INTERNAL_SERVICE_SECRET`.
2. **Microservices** use the `serviceMeshAuth` middleware to verify the signature.
3. This prevents unauthorized direct access to microservices, ensuring all traffic must pass through the Gateway's security filters.

## 🏗 Core Technical Patterns

### Multi-Tenant Database Switching
The system uses a **Dynamic Tenant Resolver** middleware.
1. Each request is intercepted by the `tenantResolver.ts`.
2. It identifies the target organization (usually via `org_id` in the request or the JWT token).
3. It dynamically creates or retrieves a Sequelize connection pool for that specific tenant's database.
4. This ensures total data isolation—one tenant's query can never accidentally touch another tenant's data.

### Audit Logging System
The `auditLogger.ts` middleware acts as a global interceptor:
- It captures the `Method`, `Endpoint`, `Payload`, and `Status Code` of every request.
- It automatically masks sensitive fields (like passwords) before saving.
- Logs are stored in the tenant's own `audit_logs` table for compliance and traceability.

### Global vs Tenant Identity
- **GlobalUser**: Stored in the central `global_db`. Used during login to verify the user exists and find their associated organization/database.
- **User**: Stored in the tenant-specific database. Contains the actual profile, hashed password, and roles.

## ➕ Onboarding New Tenants

To manually add a new organization:
1. **Create Database**: Create a new PostgreSQL database (e.g., `company_b_db`).
2. **Apply Schema**: Run the "TENANT DATABASE TEMPLATE" from `initial_setup.sql` on the new database.
3. **Register in Global**: Insert a new record into the `organizations` table in `global_db`:
   ```sql
   INSERT INTO organizations (name, tenant_db_name) VALUES ('Company B', 'company_b_db');
   ```

## 🛡 Security & Best Practices

- **Password Hashing**: Always use `bcrypt` for storage.
- **Input Validation**: Middleware is used to sanitize inputs (`mongo-sanitize`, `xss-clean`).
- **Isolation**: Never perform cross-database joins. Always route via the `tenantResolver`.

---
*Last Updated: May 2026*
