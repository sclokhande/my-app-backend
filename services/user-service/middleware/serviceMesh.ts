import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

const INTERNAL_SERVICE_SECRET = process.env.INTERNAL_SERVICE_SECRET || 'default_secret';

/**
 * Service Mesh Security Middleware
 * Verifies that the request originated from a trusted internal service (e.g. Gateway)
 */
export const serviceMeshAuth = (req: Request, res: Response, next: NextFunction) => {
  // In development, we might want to allow direct access for testing
  // But for "Service Mesh" implementation, we enforce it.
  const serviceId = req.headers['x-internal-service-id'];
  const serviceToken = req.headers['x-internal-service-token'];

  if (!serviceId || !serviceToken) {
    return res.status(401).json({ 
      error: 'Access Denied: Request must originate from the Service Mesh Gateway.' 
    });
  }

  // Verify the signature
  const expectedToken = crypto
    .createHmac('sha256', INTERNAL_SERVICE_SECRET)
    .update(String(serviceId))
    .digest('hex');

  if (serviceToken !== expectedToken) {
    return res.status(403).json({ 
      error: 'Security Breach: Invalid Service Mesh Signature detected.' 
    });
  }

  next();
};
