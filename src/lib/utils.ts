import type { InventoryBalance } from '../types/database';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(dateStr: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateStr));
}

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function generateVariantSku(productCode: string, color: string, size: string): string {
  const cleanCode = (productCode || 'US').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  const cleanColor = (color || 'STD').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3);
  const cleanSize = (size || 'OS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
  return `${cleanCode}-${cleanColor}-${cleanSize}`;
}

export function getBalanceFromVariant(
  inv?: InventoryBalance | InventoryBalance[] | null
): InventoryBalance | null {
  if (!inv) return null;
  if (Array.isArray(inv)) return inv[0] ?? null;
  return inv;
}

export function exportToCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const str = String(val).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Compress an image file in the browser using Canvas before uploading to Supabase Storage.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxWidth / img.width);
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const ext = file.type === 'image/png' ? 'png' : 'webp';
          const outFile = new File([blob], file.name.replace(/\.[^.]+$/, `.${ext}`), {
            type: file.type === 'image/png' ? 'image/png' : 'image/webp',
          });
          resolve(outFile);
        },
        file.type === 'image/png' ? 'image/png' : 'image/webp',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}
