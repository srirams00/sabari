const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { SERVER_ROOT } = require('../config/database');
const AppError = require('../utils/AppError');
const { validateImageFileMagicBytes } = require('../utils/fileHelper');

const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_SUBDIRS = new Set(['profiles', 'covers', 'portfolios']);

function createImageUploader(subdir, fieldName = 'image') {
  if (!ALLOWED_SUBDIRS.has(subdir)) {
    throw new Error(`Invalid upload subdirectory: ${subdir}`);
  }

  const destDir = path.resolve(SERVER_ROOT, 'uploads', subdir);
  fs.mkdirSync(destDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(destDir, { recursive: true });
      cb(null, destDir);
    },
    filename: (_req, file, cb) => {
      const canonicalExt = ALLOWED_MIME_TO_EXT[file.mimetype] || '.jpg';
      const uniqueName = `${crypto.randomUUID()}${canonicalExt}`;
      cb(null, uniqueName);
    },
  });

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TO_EXT[file.mimetype] || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(
        new AppError('Only JPEG, PNG, and WebP image files are allowed.', 400),
        false
      );
    }
    return cb(null, true);
  };

  const maxFileSize = Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;

  const upload = multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  }).single(fieldName);

  const validateMagicBytes = (req, _res, next) => {
    if (!req.file) {
      return next();
    }

    try {
      const detected = validateImageFileMagicBytes(req.file.path);
      if (!detected || !ALLOWED_MIME_TO_EXT[detected.mime]) {
        fs.unlinkSync(req.file.path);
        return next(
          new AppError(
            'Invalid image contents. File signature must be JPEG, PNG, or WebP.',
            400
          )
        );
      }

      req.uploadedImagePath = `/uploads/${subdir}/${req.file.filename}`;
      return next();
    } catch {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return next(new AppError('Failed to validate uploaded image file.', 400));
    }
  };

  return [upload, validateMagicBytes];
}

module.exports = {
  createImageUploader,
};
