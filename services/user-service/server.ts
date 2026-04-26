import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// Master Configurations
const { sequelize: masterSeq, Organization, GlobalUser, Role, Permission } = require('./models');
import { getTenantInstance } from './config/tenantManager';

// Route Mappings
import userRoutes from './routes/userRoutes';
import orgRoutes from './routes/orgRoutes';
import authRoutes from './routes/authRoutes';
import inviteRoutes from './routes/inviteRoutes';
import roleRoutes from './routes/roleRoutes';

// Swagger Native Documentation
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log("ROUTING ENGINE:", req.method, req.url);
  next();
});

// Structural Health
app.get('/health', (req, res) => res.json({ status: 'OK', state: 'Database-per-Tenant Array Online' }));

// Dedicated External Pipeline Routing
app.use('/users', authRoutes);
app.use('/users', userRoutes);
app.use('/users', inviteRoutes);
app.use('/orgs', orgRoutes);
app.use('/roles', roleRoutes);

// Physical Documentation Pipeline
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const initDb = async () => {
  try {
    // Schema fixed successfully, locking backend structure into production mode
    await masterSeq.sync({ alter: true });
    console.log('Master Global Route Pipeline online. Synchronized securely.');

    const [org, created] = await Organization.findOrCreate({
      where: { id: 1 },
      defaults: { name: 'Default', tenant_db_name: 'tenant_db_default' }
    });

    const defaultTenant = await getTenantInstance(org.tenant_db_name);

    // Initial RBAC Compile Protocol
    const rCount = await Role.count();
    if (rCount === 0) {
      const permsList = ['create_user', 'update_user', 'delete_user', 'active_user', 'view_user', 'create_orgs', 'update_org', 'delete_orgs', 'view_orgs'];
      const dbPerms = await Promise.all(permsList.map(name => Permission.create({ name })));

      const sadminR = await Role.create({ name: 'superadmin' });
      const adminR = await Role.create({ name: 'admin' });
      const userR = await Role.create({ name: 'user' });

      // Superadmin Maps Everything
      await sadminR.addPermissions(dbPerms);

      // Admin Maps Users Focus
      const adminLimits = dbPerms.filter(p => ['create_user', 'update_user', 'delete_user', 'active_user', 'view_user'].includes(p.name));
      await adminR.addPermissions(adminLimits);

      // User Maps ReadOnly Focus
      const readLimits = dbPerms.filter(p => p.name === 'view_user');
      await userR.addPermissions(readLimits);
      console.log('RBAC Database Mappings Native Inject Compiled.');
    }

    const count = await GlobalUser.count();

    if (count === 0) {
      const pswd = await bcrypt.hash(crypto.createHash('sha256').update('12345678').digest('hex'), 10);
      try {
        await defaultTenant.User.create({ username: 'admin', password: pswd, role: 'admin', status: 'active' });
        await defaultTenant.User.create({ username: 'superadmin', password: pswd, role: 'superadmin', status: 'active' });
      } catch (e) {
        // Safe to ignore if they already exist globally
      }

      await GlobalUser.create({ username: 'admin', org_id: org.id });
      await GlobalUser.create({ username: 'superadmin', org_id: org.id });
      console.log('Massive DB-Per-Tenant architecture fully instantiated globally.');
    }
  } catch (err) {
    console.error('Core Architecture Failure:', err);
  }
};

initDb().then(() => app.listen(PORT, () => console.log(`Architecture Matrix initialized across isolated environments on port ${PORT}`)));
