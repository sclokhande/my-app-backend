import { Model } from 'sequelize';

declare global {
  namespace Express {
    interface Request {
      userId?: number;
      username?: string;
      role?: string;
      org_id?: number;
      org_name?: string;
      permissions?: string[];
      tenant?: any; // Represents dynamically generated Sequelize mapping instance models (User, Invitation)
    }
  }
}
// Required to treat this file as a module resolving the global scope
export {};
