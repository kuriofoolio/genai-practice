import { FONTS, POLOS, THREADS, INITIAL_DESIGN, validateDesign, suggestFont, createSubmission } from './design.js';

const form = document.querySelector('#design-form');
const textInput = document.querySelector('#embroidery-text');
const error = document.querySelector('#design-error');
const dialog = document.querySelector('#receipt');
let submission;
let recommendation;
const titleCase = value => value[0].toUpperCase() + value.slice(1);
const getDesign = () => Object.fromEntries(new FormData(form));

function render() {
  const design = getDesign();
  const text = design.text.trim();
  const embroidery = document.querySelector('#embroidery');
  embroidery.textContent = text;
  embroidery.setAttribute('font-family', FONTS[design.font].family);
  embroidery.setAttribute('font-style', design.font === 'script' ? 'italic' : 'normal');
  embroidery.setAttribute('font-size', Math.min(29, 105 / Math.max(text.length * .69, 1)));
  embroidery.setAttribute('fill', THREADS[design.thread]);
  document.querySelector('#polo-body').setAttribute('fill', POLOS[design.polo]);
  document.querySelectorAll('.collar').forEach(el => el.setAttribute('fill', POLOS[design.polo]));
  document.querySelector('#character-count').textContent = `${design.text.length} / 18`;
  document.querySelector('#preview-caption').textContent = `${titleCase(design.polo)} / ${titleCase(design.thread)} embroidery`;
  document.querySelector('#polo-desc').textContent = `${titleCase(design.polo)} polo with ${design.thread} ${text || 'empty'} embroidery in ${FONTS[design.font].name}.`;
  error.textContent = '';
  textInput.removeAttribute('aria-invalid');
}
form.addEventListener('input', render);
form.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  form.reset();
  textInput.value = INITIAL_DESIGN.text;
  recommendation = null;
  document.querySelector('#suggestion').textContent = 'Try a curated suggestion, then make it your own.';
  document.querySelector('#apply-suggestion').hidden = true;
  render();
});
document.querySelector('#occasion').addEventListener('change', () => {
  recommendation = null;
  document.querySelector('#suggestion').textContent = 'Choose “Suggest a font” for this occasion.';
  document.querySelector('#apply-suggestion').hidden = true;
});
document.querySelector('#suggest').addEventListener('click', () => {
  recommendation = suggestFont(document.querySelector('#occasion').value);
  document.querySelector('#suggestion').textContent = `${recommendation.reason} This is a prewritten suggestion, not a live AI response.`;
  document.querySelector('#apply-suggestion').hidden = false;
});
document.querySelector('#apply-suggestion').addEventListener('click', () => {
  if (!recommendation) return;
  form.elements.font.value = recommendation.font;
  render();
  document.querySelector('#suggestion').textContent = `${FONTS[recommendation.font].name} applied. You can still choose another font.`;
  document.querySelector('#apply-suggestion').hidden = true;
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const design = getDesign();
  const message = validateDesign(design);
  if (message) {
    error.textContent = message;
    if (!design.text.trim() || /characters|English/.test(message)) {
      textInput.setAttribute('aria-invalid', 'true');
      textInput.focus();
    } else error.scrollIntoView({ block: 'nearest' });
    return;
  }
  submission = createSubmission(design);
  const values = {
    'Design reference': submission.id,
    'Embroidery': submission.text,
    'Font': FONTS[submission.font].name,
    'Polo / thread': `${titleCase(submission.polo)} / ${titleCase(submission.thread)}`,
    'Submitted': new Date(submission.submittedAt).toLocaleString(),
  };
  const details = document.querySelector('#receipt-details');
  details.replaceChildren();
  for (const [label, value] of Object.entries(values)) {
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = value;
    details.append(term, description);
  }
  document.querySelector('#download-status').textContent = '';
  dialog.showModal();
});
document.querySelector('#edit-design').addEventListener('click', () => dialog.close());
document.querySelector('#download').addEventListener('click', () => {
  if (!submission) return;
  const receipt = { ...submission, fontName: FONTS[submission.font].name, notice: 'Prototype only. Not sent to a supplier and not a production order.' };
  const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url; link.download = `${submission.id}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector('#download-status').textContent = 'Your design receipt download has started.';
});
render();
