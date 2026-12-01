import crypto from 'node:crypto';

export function now() { return new Date().toISOString(); }

export function log(area, message, extra) {
  const stamp = new Date().toLocaleString('pt-BR', { hour12: false });
  console.log(`[${stamp}] [${area}] ${message}${extra ? ' ' + JSON.stringify(extra) : ''}`);
}

export function conciseError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\s+/g, ' ').trim().slice(0, 500);
}

export function safeName(value, fallback = 'item') {
  return String(value || fallback)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || fallback;
}

export function newId() { return crypto.randomUUID(); }

export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json'
};

export const UPLOAD_TYPES = new Map([
  ['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/webp', 'webp'], ['image/gif', 'gif'], ['image/bmp', 'bmp'],
  ['video/mp4', 'mp4'], ['application/pdf', 'pdf']
]);
