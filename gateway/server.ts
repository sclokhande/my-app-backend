import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());

// Log all incoming traffic for debugging
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[GATEWAY] ${req.method} ${req.originalUrl}`);
  next();
});

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:5001';

// Documentation Proxy
app.use('/api-docs', createProxyMiddleware({
  target: USER_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: { '^/api-docs': '/api-docs' }
}));

// Global API Tunnel for everything else
app.use('/api', createProxyMiddleware({
  target: USER_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: { '^/api': '' },
  on: {
    proxyReq: (proxyReq, req: any, res) => {
      if (req.body) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    }
  }
}));

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'OK', service: 'Gateway' });
});

app.listen(PORT, () => {
  console.log(`API Gateway online at 8000. Roles specifically mapped to /roles.`);
});
