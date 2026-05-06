import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

// Master Configurations
const { sequelize: masterSeq, Organization, GlobalUser, Role, Permission } = require('./models');
import { getTenantInstance } from './config/tenantManager';

// Route Mappings
import userRoutes from './routes/userRoutes';
import orgRoutes from './routes/orgRoutes';
import authRoutes from './routes/authRoutes';
import inviteRoutes from './routes/inviteRoutes';
import roleRoutes from './routes/roleRoutes';
import auditRoutes from './routes/auditRoutes';

// Swagger Native Documentation
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';

import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import hpp from 'hpp';
import { sanitizeInput } from './middleware/securityMiddleware';
import { auditLogger } from './middleware/auditLogger';
import { serviceMeshAuth } from './middleware/serviceMesh';

const app = express();
const PORT = process.env.PORT || 5001;

// OWASP Security Hardening
app.use(helmet()); // Secure HTTP headers
app.use(hpp());    // Prevent HTTP Parameter Pollution
app.use(sanitizeInput); // Custom sanitization logic

// Rate Limiting: Mitigation against Brute Force & DoS
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes.'
});
app.use('/users/login', limiter); // Targeted limiting on sensitive endpoints

app.use(cors());
app.use(express.json({ limit: '10kb' })); // Limit body size to prevent Large Payload attacks

app.use((req, res, next) => {
  console.log("ROUTING ENGINE:", req.method, req.url);
  next();
});

app.use(auditLogger);

// Static File Hosting for Logos
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
const logosDir = path.join(uploadsDir, 'logos');
if (!fs.existsSync(logosDir)) fs.mkdirSync(logosDir);
const avatarsDir = path.join(uploadsDir, 'avatars');
if (!fs.existsSync(avatarsDir)) fs.mkdirSync(avatarsDir);

app.use('/', (req, res, next) => {
  if (req.url.startsWith('/logos') || req.url.startsWith('/avatars')) {
    console.log(`[STATIC] Matching request for: ${req.url}`);
  }
  next();
}, express.static(uploadsDir, {
  setHeaders: (res) => {
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }
}));

// Service Mesh Security Layer
// Only allow requests that are signed by the Gateway
app.use(serviceMeshAuth);

// Structural Health
app.get('/health', (req, res) => res.json({ status: 'OK', state: 'Database-per-Tenant Array Online' }));

// Dedicated External Pipeline Routing
app.use('/users', authRoutes);
app.use('/users', userRoutes);
app.use('/users', inviteRoutes);
app.use('/orgs', orgRoutes);
app.use('/roles', roleRoutes);
app.use('/audit', auditRoutes);

// Physical Documentation Pipeline
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const initDb = async () => {
  try {
    // Schema fixed successfully, locking backend structure into production mode
    await masterSeq.sync();
    console.log('Master Global Route Pipeline online. Synchronized securely.');

    const [org, created] = await Organization.findOrCreate({
      where: { id: 1 },
      defaults: { name: 'Default', tenant_db_name: 'tenant_db_default' }
    });

    const defaultTenant = await getTenantInstance(org.tenant_db_name);

    // Initial RBAC Compile Protocol
    const rCount = await Role.count();
    if (rCount === 0) {
      const permsList = [
        'create_org_user', 'create_user', 'update_org_user', 'update_user', 'delete_org_user', 'delete_user', 'view_org_user', 'view_user',
        'create_role', 'update_role', 'delete_role', 'view_role',
        'create_permission', 'update_permission', 'view_permission',
        'create_orgs', 'update_org', 'delete_orgs', 'view_orgs',
        'view_audit_logs'
      ];
      const dbPerms = await Promise.all(permsList.map(name => Permission.create({ name })));

      const sadminR = await Role.create({ name: 'superadmin' });

      // Superadmin Maps Everything
      await sadminR.addPermissions(dbPerms);
      console.log('RBAC Database Mappings Native Inject Compiled. Superadmin established with full spectrum access.');
    }

    const count = await GlobalUser.count();

    if (count === 0) {
      const pswd = await bcrypt.hash(crypto.createHash('sha256').update('12345678').digest('hex'), 10);
      try {
        await defaultTenant.User.create({ username: 'superadmin', password: pswd, role: 'superadmin', status: 'active' });
      } catch (e) {
        // Safe to ignore if they already exist globally
      }

      await GlobalUser.create({ username: 'superadmin', org_id: org.id });
      console.log('Massive DB-Per-Tenant architecture fully instantiated globally. Superadmin ready.');
    }

    // Ensure view_audit_logs is assigned to superadmin if it exists
    const auditPerm = await Permission.findOne({ where: { name: 'view_audit_logs' } });
    const sadminRole = await Role.findOne({ where: { name: 'superadmin' } });
    if (auditPerm && sadminRole) {
      const hasPerm = await sadminRole.hasPermission(auditPerm);
      if (!hasPerm) {
        await sadminRole.addPermission(auditPerm);
        console.log('Permission view_audit_logs assigned to superadmin role manually.');
      }
    }
  } catch (err) {
    console.error('Core Architecture Failure:', err);
  }
};

initDb().then(() => app.listen(PORT, () => console.log(`Architecture Matrix initialized across isolated environments on port ${PORT}`)));
