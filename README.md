# my-app-backend: Microservices API

A multi-tenant backend infrastructure consisting of an API Gateway and specialized microservices.

## 📁 Repository Structure

- `/gateway`: Express-based API Gateway that handles routing and proxying.
- `/services/user-service`: The core service for authentication, RBAC, and multi-tenant management.

## 🚀 Quick Start

1. Install all dependencies:
   ```bash
   npm install && cd gateway && npm install && cd ../services/user-service && npm install
   ```

2. Configure your environment:
   - Create `.env` files in `/gateway` and `/services/user-service`.
   - Use the templates provided in the setup guide.

3. Start the entire stack:
   ```bash
   npm start
   ```

## 📖 Detailed Documentation

For a deep dive into configuration, database migrations, and architecture, please refer to the:
👉 [**BACKEND_SETUP.md**](./BACKEND_SETUP.md)

## 🛠 Tech Stack

- **Node.js & TypeScript**: Core runtime.
- **Express**: Web framework.
- **Sequelize**: ORM for PostgreSQL.
- **JWT**: Secure authentication.
- **http-proxy-middleware**: Gateway routing logic.

---
© 2026 my-app-backend Development Team
