/**
 * Helpers for staging unsaved landing-page edits in sessionStorage so that
 * the live preview iframe (/p/:slug?preview=1) can render them before save.
 */

export interface PreviewSection {
  section_type: string;
  title: string | null;
  content: Record<string, any>;
  is_active: boolean;
  sort_order: number;
}

const keyFor = (productId: string) => `landing-preview:${productId}`;

export const setPreviewSections = (productId: string, sections: PreviewSection[]) => {
  try {
    sessionStorage.setItem(keyFor(productId), JSON.stringify(sections));
  } catch {
    /* quota / disabled storage — ignore */
  }
};

export const getPreviewSections = (productId: string): PreviewSection[] | null => {
  try {
    const raw = sessionStorage.getItem(keyFor(productId));
    if (!raw) return null;
    return JSON.parse(raw) as PreviewSection[];
  } catch {
    return null;
  }
};

export const clearPreviewSections = (productId: string) => {
  try {
    sessionStorage.removeItem(keyFor(productId));
  } catch {
    /* ignore */
  }
};

export const PREVIEW_RELOAD_MESSAGE = 'landing-preview-reload';
