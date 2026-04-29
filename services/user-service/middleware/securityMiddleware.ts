import { Request, Response, NextFunction } from 'express';

export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const sanitizeValue = (val: any): any => {
    if (typeof val === 'string') {
      // Basic string sanitization: trim and remove potential script tags
      return val.trim().replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "");
    }
    if (Array.isArray(val)) {
      return val.map(sanitizeValue);
    }
    if (typeof val === 'object' && val !== null) {
      const sanitizedObj: any = {};
      for (const key in val) {
        sanitizedObj[key] = sanitizeValue(val[key]);
      }
      return sanitizedObj;
    }
    return val;
  };

  const sanitizeObject = (obj: any) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        obj[key] = sanitizeValue(obj[key]);
      }
    }
  };

  sanitizeObject(req.body);
  sanitizeObject(req.query);
  sanitizeObject(req.params);

  next();
};
