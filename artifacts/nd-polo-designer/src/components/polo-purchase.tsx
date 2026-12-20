import { useEffect, useMemo, useRef, useState } from 'react';
import { useCreatePoloCheckout, useGetPoloCatalog, type PoloVariant } from '@workspace/api-client-react';
import { ArrowLeft, ArrowRight, Info, RefreshCw, ShieldCheck } from 'lucide-react';
import { EmbroideryText } from '@/components/embroidery-text';
import type { CountryPattern } from '@/lib/country-patterns';
import {
  EMAIL_RE, PURCHASABLE_COLORS, SIZES, formatMoney, isSafeCheckoutUrl, navigateSameTab,
  type Draft, type Size,
} from '@/lib/polo-draft';

type Props = {
  draft: Draft;
  poloLabel: string;
  poloSwatch: string;
  threadLabel: string;
  threadSwatch: string;
  countryPattern: CountryPattern | null;
  onSize: (s: Size) => void;
  onQuantity: (q: number) => void;
  onLockChange: (locked: boolean) => void;
  persist: () => boolean;
};

function errStatus(e: unknown): number | null {
  const s = (e as { status?: unknown } | null)?.status;
  return typeof s === 'number' ? s : null;
}

export function PoloPurchase({ draft, poloLabel, poloSwatch, threadLabel, threadSwatch, countryPattern, onSize, onQuantity, onLockChange, persist }: Props) {
  const catalog = useGetPoloCatalog();
  const checkout = useCreatePoloCheckout();
  const lockRef = useRef(false);
  const [step, setStep] = useState<'choose' | 'review'>('choose');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const [qtyText, setQtyText] = useState(String(draft.quantity));
  const resetCheckout = checkout.reset;

  // Browser Back can restore this page from the back/forward cache with its
  // pre-navigation "pending" state intact. Unlock it without creating a cart.
  useEffect(() => {
    function restoreAfterNavigation() {
      lockRef.current = false;
      setPending(false);
      setPendingUrl(null);
      onLockChange(false);
      resetCheckout();
    }
    window.addEventListener('pageshow', restoreAfterNavigation);
    return () => window.removeEventListener('pageshow', restoreAfterNavigation);
  }, [onLockChange, resetCheckout]);

  const purchasable = (PURCHASABLE_COLORS as readonly string[]).includes(draft.poloColor);
  const data = catalog.data;
  const colorVariants = useMemo<PoloVariant[]>(
    () => (data?.variants ?? []).filter((v) => v.color.toLowerCase() === draft.poloColor),
    [data, draft.poloColor],
  );
  const variant = draft.size ? colorVariants.find((v) => v.size === draft.size) : undefined;
  const displayVariant = variant ?? colorVariants[0];
  const stock = variant && variant.available ? variant.stock : 0;
  const maxQty = Math.min(50, stock);
  const unit = variant ? Number(variant.amount) : NaN;
  const validQuantity = /^\d{1,2}$/.test(qtyText) && Number(qtyText) === draft.quantity &&
    draft.quantity >= 1 && draft.quantity <= maxQty;
  const subtotal = Number.isFinite(unit) && validQuantity ? unit * draft.quantity : NaN;
  const hemCountry = countryPattern?.name ?? 'Neutral geometric';
  const hemColors = countryPattern ? countryPattern.colors.slice(0, 6).join(',') : '#81878b';

  const problems: string[] = [];
  if (!draft.name.trim()) problems.push('Add your name.');
  if (!EMAIL_RE.test(draft.email.trim())) problems.push('Enter a valid email address.');
  if (!draft.embroideryText.trim()) problems.push('Add embroidery text.');
  if (!/^\d{1,2}$/.test(qtyText) || Number(qtyText) < 1 || Number(qtyText) > 50) {
    problems.push('Enter a whole quantity from 1 to 50.');
  }
  if (!draft.size) problems.push('Choose a size.');
  else if (!variant || !variant.available || stock < 1) problems.push('That size is sold out in this color.');
  else if (draft.quantity < 1 || draft.quantity > maxQty) problems.push(`Quantity must be between 1 and ${maxQty}.`);

  function setQty(text: string) {
    setQtyText(text);
    const n = Number(text);
    if (/^\d{1,2}$/.test(text) && Number.isInteger(n) && n >= 1 && n <= 50) onQuantity(n);
  }

  function lock(on: boolean) {
    lockRef.current = on;
    setPending(on);
    onLockChange(on);
  }

  async function handoff() {
    if (lockRef.current || problems.length || !variant || !draft.size) return;
    lock(true);
    setError(null);
    setPendingUrl(null);
    try {
      const res = await checkout.mutateAsync({
        data: {
          variantId: variant.id,
          size: draft.size,
          quantity: draft.quantity,
          design: {
            name: draft.name.trim(),
            email: draft.email.trim(),
            poloColor: draft.poloColor,
            embroideryText: draft.embroideryText,
            threadColor: draft.threadColor,
            ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
          },
          hemCountry,
          hemColors,
        },
      });
      if (!res || !isSafeCheckoutUrl(res.checkoutUrl)) {
        setError('Shopify returned a checkout link we could not verify, so we stopped here. Your design is still on this page.');
        lock(false);
        return;
      }
      if (!persist()) {
        setPendingUrl(res.checkoutUrl);
        setError('We could not save your draft in this browser. If you continue to Shopify, using Back may not restore your design.');
        lock(false);
        return;
      }
      navigateSameTab(res.checkoutUrl);
    } catch (e) {
      const status = errStatus(e);
      if (status === 409) {
        setError('Stock changed while you were reviewing. We refreshed availability — check your size and quantity.');
        void catalog.refetch();
        setStep('choose');
      } else if (status === 400 || status === 422) {
        setError('Some details were not accepted. Check your name, email, embroidery and quantity, then try again.');
      } else {
        setError('We could not reach Shopify just now. Nothing was charged and your design is kept here. Try again when ready.');
      }
      lock(false);
    }
  }

  if (!purchasable) {
    return (
      <div className="buy-panel" data-testid="panel-buy-unavailable">
        <div className="buy-head"><span className="eyebrow">Buy now</span></div>
        <p className="buy-muted">{poloLabel} is available for design requests only. Buy now is offered in Black, Red, White, Gold and Maroon.</p>
      </div>
    );
  }

  if (catalog.isLoading) {
    return (
      <div className="buy-panel" aria-busy="true" data-testid="status-catalog-loading">
        <div className="buy-head"><span className="eyebrow">Buy now</span></div>
        <div className="skeleton" style={{ width: '40%' }} />
        <div className="size-row">{SIZES.map((s) => <div key={s} className="skeleton size-skel" />)}</div>
        <div className="skeleton" style={{ width: '65%' }} />
      </div>
    );
  }

  if (catalog.isError || !data) {
    return (
      <div className="buy-panel" data-testid="status-catalog-error">
        <div className="buy-head"><span className="eyebrow">Buy now</span></div>
        <div className="error-message" role="alert">We could not load current prices and stock from Shopify.</div>
        <button type="button" className="reset-button" onClick={() => void catalog.refetch()} disabled={catalog.isFetching} data-testid="button-retry-catalog">
          <RefreshCw size={12} /> {catalog.isFetching ? 'Retrying…' : 'Try again'}
        </button>
      </div>
    );
  }

  const modeNote = data.checkoutMode === 'preview'
    ? 'Checkout setup preview: live payment readiness has not been verified. Do not enter real card details while testing.'
    : 'Payment, shipping and taxes are completed on Shopify.';

  return (
    <div className="buy-panel" data-testid="panel-buy">
      <div className="buy-head">
        <span className="eyebrow">Buy now · {step === 'choose' ? 'Size & quantity' : 'Review'}</span>
        <span className={`mode-pill ${data.checkoutMode}`} data-testid="text-checkout-mode">{data.checkoutMode === 'preview' ? 'Preview mode' : 'Live checkout'}</span>
      </div>

      {step === 'choose' ? (
        <fieldset disabled={pending} className="buy-fieldset">
          <legend className="field-label">Size · {poloLabel}</legend>
          <div className="size-row" role="radiogroup" aria-label="Size">
            {SIZES.map((s) => {
              const v = colorVariants.find((x) => x.size === s);
              const out = !v || !v.available || v.stock < 1;
              return (
                <div className="size-option" key={s}>
                  <input type="radio" id={`size-${s}`} name="size" checked={draft.size === s} disabled={out} onChange={() => onSize(s)} data-testid={`input-size-${s}`} />
                  <label htmlFor={`size-${s}`}>{s}</label>
                </div>
              );
            })}
          </div>
          <div className="qty-line">
            <div>
              <label className="field-label" htmlFor="quantity">Quantity</label>
              <div className="qty-control">
                <button type="button" onClick={() => setQty(String(Math.max(1, draft.quantity - 1)))} aria-label="Decrease quantity" data-testid="button-qty-down">-</button>
                <input id="quantity" inputMode="numeric" className="text-input" value={qtyText} onChange={(e) => setQty(e.target.value)} aria-invalid={!/^\d{1,2}$/.test(qtyText) || Number(qtyText) < 1 || Number(qtyText) > maxQty} data-testid="input-quantity" />
                <button type="button" onClick={() => setQty(String(Math.min(maxQty || 50, draft.quantity + 1)))} aria-label="Increase quantity" data-testid="button-qty-up">+</button>
              </div>
            </div>
            <dl className="price-block">
              <div><dt>Each</dt><dd data-testid="text-unit-price">{displayVariant ? formatMoney(displayVariant.amount, displayVariant.currency) : '$35.00'}</dd></div>
              <div><dt>Subtotal</dt><dd data-testid="text-subtotal">{variant && Number.isFinite(subtotal) ? formatMoney(subtotal, variant.currency) : '—'}</dd></div>
            </dl>
          </div>
          <p className="buy-muted" data-testid="text-stock">
            {variant ? (stock > 0 ? `${stock} in stock for ${draft.size}` : `${draft.size} is sold out`) : 'Pick a size to see stock.'}
            {catalog.isFetching && ' · refreshing'}
          </p>
          {problems.length > 0 && <ul className="buy-problems" data-testid="list-buy-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          <button type="button" className="buy-button" disabled={problems.length > 0} onClick={() => { setError(null); setStep('review'); }} data-testid="button-review-order">
            Review before Shopify <ArrowRight size={15} />
          </button>
        </fieldset>
      ) : (
        <div className="review" data-testid="panel-review">
          <dl className="review-list">
            <div><dt>Embroidery</dt><dd className="review-stitch" style={{ color: threadSwatch === '#fffdf5' ? '#35465d' : threadSwatch }} data-testid="text-review-embroidery"><EmbroideryText text={draft.embroideryText} /></dd></div>
            <div><dt>Exact text</dt><dd className="mono" data-testid="text-review-exact">"{draft.embroideryText}"</dd></div>
            <div><dt>Thread</dt><dd>{threadLabel}</dd></div>
            <div><dt>Polo</dt><dd><span className="color-dot" style={{ background: poloSwatch }} />{poloLabel}</dd></div>
            <div><dt>Hem</dt><dd data-testid="text-review-hem">
              <span className="hem-chips">{hemColors.split(',').map((c, i) => <span key={`${c}-${i}`} style={{ background: c }} />)}</span>
              {countryPattern ? `${hemCountry} flag-inspired` : hemCountry}
            </dd></div>
            <div><dt>Size</dt><dd data-testid="text-review-size">{draft.size}</dd></div>
            <div><dt>Quantity</dt><dd data-testid="text-review-quantity">{draft.quantity}</dd></div>
            <div><dt>Each</dt><dd>{variant ? formatMoney(variant.amount, variant.currency) : '—'}</dd></div>
            <div className="review-total"><dt>Subtotal</dt><dd data-testid="text-review-subtotal">{variant && Number.isFinite(subtotal) ? formatMoney(subtotal, variant.currency) : '—'}</dd></div>
            <div><dt>Contact</dt><dd>{draft.name.trim()} · {draft.email.trim()}</dd></div>
          </dl>
          <p className="buy-note"><Info size={13} /><span>{modeNote} Shipping and taxes are calculated on Shopify. Creating the cart is not a payment or order confirmation.</span></p>
          {problems.length > 0 && <ul className="buy-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          <div className="review-actions">
            <button type="button" className="reset-button" disabled={pending} onClick={() => { setError(null); setPendingUrl(null); setStep('choose'); }} data-testid="button-edit-order">
              <ArrowLeft size={12} /> Edit
            </button>
            <button type="button" className="buy-button" disabled={pending || problems.length > 0} onClick={() => void handoff()} data-testid="button-continue-shopify">
              {pending ? 'Preparing your Shopify cart…' : <>Continue to Shopify <ShieldCheck size={15} /></>}
            </button>
          </div>
          <p className="privacy-note">To change color, text or contact details, edit the form above; this review updates as you type.</p>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert" data-testid="status-checkout-error">
          {error}
          {pendingUrl && (
            <button type="button" className="inline-link" onClick={() => navigateSameTab(pendingUrl)} data-testid="button-continue-unsaved">Continue to Shopify anyway</button>
          )}
        </div>
      )}
    </div>
  );
}
