const fs = require('fs');
const path = require('path');
const { SERVER_ROOT } = require('../config/database');

const UPLOADS_ROOT = path.resolve(SERVER_ROOT, 'uploads');

/**
 * Verify actual file signature (magic bytes) for JPEG, PNG, and WebP images.
 * Prevents spoofed MIME types or disguised executable uploads.
 */
function detectImageTypeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }

  return null;
}

/**
 * Validate a saved file on disk by reading its header magic bytes.
 */
function validateImageFileMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, header, 0, 16, 0);
    return detectImageTypeFromBuffer(header.subarray(0, bytesRead));
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Safely delete an uploaded file if its relative path belongs inside server/uploads/.
 */
function deleteLocalUpload(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') return false;
  if (!relativePath.startsWith('/uploads/')) return false;

  const trimmed = relativePath.replace(/^\/+/, '');
  const resolved = path.resolve(SERVER_ROOT, trimmed);

  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
    return false;
  }

  try {
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      fs.unlinkSync(resolved);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

module.exports = {
  UPLOADS_ROOT,
  detectImageTypeFromBuffer,
  validateImageFileMagicBytes,
  deleteLocalUpload,
};
