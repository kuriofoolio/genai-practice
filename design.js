export const FONTS = {
  classic: { name: 'Classic Serif', family: 'Georgia, serif', description: 'Timeless & distinguished' },
  modern: { name: 'Modern Sans', family: 'Arial, sans-serif', description: 'Clean & understated' },
  script: { name: 'Signature Script', family: "'Brush Script MT', 'Segoe Script', cursive", description: 'Personal & expressive' },
  varsity: { name: 'Varsity Block', family: "'Courier New', monospace", description: 'Bold & collegiate' },
};
export const POLOS = { navy: '#182b43', forest: '#244b40', cream: '#e7e2d6' };
export const THREADS = { gold: '#d9b66b', ivory: '#f6f1e5', navy: '#182b43' };
export const INITIAL_DESIGN = { text: 'ND', font: 'classic', polo: 'navy', thread: 'gold' };

export function validateDesign(design) {
  if (!design || typeof design.text !== 'string' || !design.text.trim()) return 'Add your embroidery text before submitting.';
  if (design.text.trim().length > 18) return 'Keep your embroidery to 18 characters or fewer.';
  if (!/^[A-Za-z0-9 .&’'\-]+$/.test(design.text.trim())) return 'Use English letters, numbers, spaces, or . & ’ \' - for this prototype.';
  if (!FONTS[design.font] || !POLOS[design.polo] || !THREADS[design.thread]) return 'Choose one of the available fonts and colors.';
  if (design.polo === 'navy' && design.thread === 'navy') return 'Choose a lighter thread so your embroidery is visible on the navy polo.';
  if (design.polo === 'cream' && design.thread === 'ivory') return 'Choose a darker thread so your embroidery is visible on the cream polo.';
  return '';
}

// Wizard-of-Oz: curated rules illustrate a future AI styling assistant. No model is called.
export function suggestFont(occasion) {
  const suggestions = {
    everyday: { font: 'modern', reason: 'Modern Sans keeps everyday embroidery simple and easy to read.' },
    formal: { font: 'classic', reason: 'Classic Serif gives your polo a more traditional, dressed-up feel.' },
    personal: { font: 'script', reason: 'Signature Script adds a handwritten feel to a personal piece.' },
    team: { font: 'varsity', reason: 'Varsity Block brings a bold, collegiate feel to team embroidery.' },
  };
  return suggestions[occasion] || null;
}

export function createSubmission(design, id = globalThis.crypto.randomUUID(), date = new Date()) {
  const error = validateDesign(design);
  if (error) throw new Error(error);
  return { id: `ND-${id}`, submittedAt: date.toISOString(), status: 'prototype-only', ...design, text: design.text.trim() };
}
