import swaggerJsdoc from 'swagger-jsdoc';
import path from 'path';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MyApp Multi-Tenant API',
      version: '1.0.0',
      description: 'Dynamic RBAC & Database-per-Tenant Orchestration API Documentation',
    },
    servers: [
      {
        url: 'http://localhost:8000/api',
        description: 'Gateway Tunnel (Port 8000)',
      },
      {
        url: 'http://localhost:5001',
        description: 'User Service Direct (Port 5001)',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // Ensure we use absolute paths so the scanner finds our routes even when started from the root
  apis: [
    path.join(__dirname, '../routes/*.ts'),
    path.join(__dirname, '../server.ts')
  ],
};

const specs = swaggerJsdoc(options);
export default specs;
