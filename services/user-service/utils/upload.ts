import multer from 'multer';
import path from 'path';
import crypto from 'crypto';

const storage = multer.diskStorage({
  destination: (req: any, file, cb) => {
    const isAvatar = file.fieldname === 'avatar' || req.url.includes('profile') || req.url.includes('avatar');
    const folder = isAvatar ? 'uploads/avatars' : 'uploads/logos';
    const dest = path.resolve(process.cwd(), folder);
    
    // Ensure directory exists (basic check)
    const fs = require('fs');
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const fileExt = path.extname(file.originalname);
    const fileName = crypto.randomBytes(16).toString('hex') + fileExt;
    cb(null, fileName);
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  console.log('UPLOAD ATTEMPT - MIMETYPE:', file.mimetype);
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/pjpeg', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type (${file.mimetype}). Only JPG, PNG, SVG and WEBP are allowed.`), false);
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter
});
