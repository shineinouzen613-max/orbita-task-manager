const AVATAR_KEY_PREFIX = 'orbit_avatar_photo_v1_';
export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024; // 5 MB input cap before compression
export const MAX_AVATAR_DIMENSION = 256;

export function getAvatarStorageKey(uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'local-guest';
  return `${AVATAR_KEY_PREFIX}${safeUid}`;
}

export function loadStoredAvatar(uid: string): string | null {
  try {
    const val = window.localStorage.getItem(getAvatarStorageKey(uid));
    if (val && val.startsWith('data:image/')) {
      return val;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function saveStoredAvatar(uid: string, dataUrl: string): boolean {
  try {
    window.localStorage.setItem(getAvatarStorageKey(uid), dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function clearStoredAvatar(uid: string): void {
  try {
    window.localStorage.removeItem(getAvatarStorageKey(uid));
  } catch {
    // Ignore storage delete errors
  }
}

export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Please choose an image file (PNG, JPG, WebP, or GIF).';
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return 'Image must be smaller than 5 MB.';
  }
  return null;
}

/**
 * Center-crops and compresses an uploaded image file to a compact square JPEG data URL
 * so profile images load instantaneously and fit safely in localStorage.
 */
export async function processAvatarFile(file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to load image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('That file could not be decoded as an image.'));
    el.src = rawDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = MAX_AVATAR_DIMENSION;
  canvas.height = MAX_AVATAR_DIMENSION;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }

  const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = ((img.naturalWidth || img.width) - side) / 2;
  const sy = ((img.naturalHeight || img.height) - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, 0, 0, MAX_AVATAR_DIMENSION, MAX_AVATAR_DIMENSION);

  return canvas.toDataURL('image/jpeg', 0.86);
}
