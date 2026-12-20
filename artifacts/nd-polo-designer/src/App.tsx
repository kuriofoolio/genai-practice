import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCreateDesignRequest, type DesignRequest } from '@workspace/api-client-react';
import { ArrowRight, Check, CircleHelp, LockKeyhole } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { EmbroideryText } from '@/components/embroidery-text';
import { PoloFabric } from '@/components/polo-fabric';
import { PoloPurchase } from '@/components/polo-purchase';
import { clearDraft, emptyDraft, loadDraft, saveDraft, type Draft, type PoloColor, type Size, type ThreadColor } from '@/lib/polo-draft';
import { countryPatterns, detectCountryPattern } from '@/lib/country-patterns';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();


const poloOptions: { value: PoloColor; label: string; swatch: string }[] = [
  { value: 'white', label: 'White', swatch: '#f8f7f1' },
  { value: 'royal-blue', label: 'Royal blue', swatch: '#2456c4' },
  { value: 'navy', label: 'Navy', swatch: '#17375d' },
  { value: 'forest-green', label: 'Forest', swatch: '#31624d' },
  { value: 'gold', label: 'Gold', swatch: '#d9ad36' },
  { value: 'black', label: 'Black', swatch: '#22252a' },
  { value: 'red', label: 'Red', swatch: '#cc303a' },
  { value: 'maroon', label: 'Maroon', swatch: '#7b2942' },
  { value: 'sky-blue', label: 'Sky blue', swatch: '#76bce2' },
  { value: 'purple', label: 'Purple', swatch: '#7444a4' },
  { value: 'charcoal', label: 'Charcoal', swatch: '#555d68' },
  { value: 'cream', label: 'Cream', swatch: '#eee2bd' },
];

const threadOptions: { value: ThreadColor; label: string; swatch: string }[] = [
  { value: 'gold', label: 'Heritage gold', swatch: '#c9a33d' },
  { value: 'white', label: 'White', swatch: '#fffdf5' },
  { value: 'navy', label: 'Navy', swatch: '#17375d' },
  { value: 'green', label: 'Green', swatch: '#38664f' },
];

function Home() {
  const request = useCreateDesignRequest();
  const [initial] = useState<Draft>(() => loadDraft() ?? emptyDraft);
  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [poloColor, setPoloColor] = useState<PoloColor>(initial.poloColor);
  const [embroideryText, setEmbroideryText] = useState(initial.embroideryText);
  const [threadColor, setThreadColor] = useState<ThreadColor>(initial.threadColor);
  const [notes, setNotes] = useState(initial.notes);
  const [view, setView] = useState<'front' | 'back'>(initial.view);
  const [size, setSize] = useState<Size | ''>(initial.size);
  const [quantity, setQuantity] = useState(initial.quantity);
  const [locked, setLocked] = useState(false);
  const draft: Draft = { name, email, poloColor, embroideryText, threadColor, notes, view, size, quantity };
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const firstRender = useRef(true);
  const draftKey = JSON.stringify(draft);

  // Persist after real edits only (skip the initial render to avoid saving a stale/empty draft).
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    saveDraft(draftRef.current);
  }, [draftKey]);

  useEffect(() => {
    const flush = () => { if (!firstRender.current) saveDraft(draftRef.current); };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);
  const [submitted, setSubmitted] = useState<DesignRequest | null>(null);
  const selectedPolo = poloOptions.find((option) => option.value === poloColor)!;
  const countryPattern = detectCountryPattern(embroideryText);
  const canSubmit = !locked && name.trim().length > 0 && email.trim().length > 0 && embroideryText.trim().length > 0 && !request.isPending;
  const selectedThread = threadOptions.find((option) => option.value === threadColor)!;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    request.mutate({
      data: {
        name: name.trim(),
        email: email.trim(),
        poloColor,
        embroideryText: embroideryText.trim(),
        threadColor,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      },
    }, {
      onSuccess: (designRequest) => setSubmitted(designRequest),
    });
  }

  function startAnother() {
    setSubmitted(null);
    setName('');
    setEmail('');
    setPoloColor('white');
    setEmbroideryText('');
    setThreadColor('gold');
    setNotes('');
    setSize('');
    setQuantity(1);
    clearDraft();
    request.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="studio-shell">
      <header className="topbar">
        <div className="brand" aria-label="Notre Dame apparel studio">
          <div className="crest" aria-hidden="true">ND</div>
          <div className="brand-copy">
            <strong>Notre Dame</strong>
            <span>Apparel studio</span>
          </div>
        </div>
        <div className="top-note"><CircleHelp size={15} strokeWidth={1.7} /><span>Made for your people, by our design team</span></div>
      </header>

      <main className="main-wrap">
        <section className="intro" aria-labelledby="page-title">
          <p className="eyebrow">A little bit of the Dome, wherever you are</p>
          <h1 id="page-title">Make it yours.</h1>
          <p>Choose a polo, add the words that bring your group together, and send your idea to our campus design team.</p>
        </section>

        <div className="workspace">
          <section className="preview-column" aria-label="Live polo preview">
            <div className="preview-heading">
              <h2>Your design, in the making</h2>
              <span className="preview-pill">Live preview</span>
            </div>
            <div className="mockup-card">
              <div key={`${poloColor}-${view}`} className={`mockup-frame ${view === 'back' ? 'back-view' : ''}`}>
                <PoloFabric
                  src={view === 'front' ? '/images/polo-front-clean.png' : '/images/polo-back.png'}
                  color={selectedPolo.swatch}
                  pattern={countryPattern}
                  label={`${view === 'front' ? 'Front' : 'Back'} of a ${selectedPolo.label.toLowerCase()} polo`}
                />
                <div className="chest-cover" aria-hidden="true">
                  <div className="embroidery-lockup">
                    <span className="embroidery-preview" style={{
                      color: threadOptions.find((option) => option.value === threadColor)?.swatch,
                      fontSize: `${Math.max(8, 14.2 - Math.max(0, embroideryText.length - 12) * 0.35)}px`,
                    }}>
                      <EmbroideryText text={embroideryText} />
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="preview-caption">
              <span>{selectedPolo.label} / left-chest embroidery</span>
              <div className="view-toggle" role="group" aria-label="Preview side">
                <button type="button" aria-pressed={view === 'front'} onClick={() => setView('front')} data-testid="button-preview-front">Front</button>
                <button type="button" aria-pressed={view === 'back'} onClick={() => setView('back')} data-testid="button-preview-back">Back</button>
              </div>
            </div>
            <p className="pattern-caption" aria-live="polite" data-testid="text-country-pattern">
              {countryPattern
                ? `${countryPattern.name} flag-inspired hem · matched from your embroidery text`
                : embroideryText.trim()
                  ? 'No country matched — neutral hem. Try a country name, such as India, Kenya, or Pakistan.'
                  : 'Type a country or supported city to match the hem to its flag colors.'}
            </p>
            <p className="craft-note">A small detail, stitched with care. Every request gets a thoughtful look from our design team.</p>
          </section>

          <section className="form-column" aria-label="Customize and submit your polo">
            {submitted ? (
              <div className="success-panel" role="status" data-testid="status-request-success">
                <div className="success-mark"><Check size={22} strokeWidth={1.8} /></div>
                <p className="eyebrow" style={{ justifyContent: 'center' }}>Your idea is in good hands</p>
                <h2>Request received.</h2>
                <p>Your design request is in the Notre Dame design team’s review queue. They can follow up at <strong>{submitted.email}</strong>.</p>
                <div className="request-reference">
                  <span>Request reference</span>
                  <span>{submitted.id}</span>
                </div>
                <div className="success-detail">
                  <strong>{submitted.embroideryText}</strong> on a <strong>{poloOptions.find((option) => option.value === submitted.poloColor)?.label}</strong> polo, stitched in <strong>{threadOptions.find((option) => option.value === submitted.threadColor)?.label}</strong>.
                  <div>{countryPattern ? `${countryPattern.name} flag-inspired hem.` : 'Neutral geometric hem.'}</div>
                  {submitted.status === 'queued' && <div>Your request is queued for review.</div>}
                </div>
                <button type="button" className="reset-button" onClick={startAnother} data-testid="button-start-another">Create another design</button>
              </div>
            ) : (
              <>
                <div className="form-topline">
                  <div className="form-heading-group">
                    <h2>Build your polo</h2>
                    <span className="step-count">01 — 03</span>
                  </div>
                  <div className="polo-price-tag" aria-label="Polo price: $35 per polo" data-testid="text-polo-price">
                    <strong>$35</strong>
                    <span>per polo</span>
                  </div>
                </div>
                <form onSubmit={handleSubmit}>
                 <fieldset className="buy-fieldset" disabled={locked} aria-busy={locked}>
                  <div className="section-block">
                    <div className="section-title"><span className="step-number">01</span><h3>Choose your polo color</h3><span className="section-help">Select one</span></div>
                    <div className="swatch-row" role="radiogroup" aria-label="Polo color">
                      {poloOptions.map((option) => (
                        <div className="color-option" key={option.value}>
                          <input type="radio" id={`polo-${option.value}`} name="poloColor" value={option.value} checked={poloColor === option.value} onChange={() => setPoloColor(option.value)} data-testid={`input-polo-${option.value}`} />
                          <label htmlFor={`polo-${option.value}`}><span className="color-dot" style={{ background: option.swatch }} />{option.label}</label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="section-block">
                    <div className="section-title"><span className="step-number">02</span><h3>Make it personal</h3><span className="section-help">Left chest</span></div>
                    <label className="field-label" htmlFor="embroidery">Embroidery text</label>
                    <div className="embroidery-row">
                      <input id="embroidery" className="text-input" type="text" value={embroideryText} onChange={(event) => setEmbroideryText(event.target.value.slice(0, 24))} maxLength={24} required placeholder="Your group or chapter" data-testid="input-embroidery-text" />
                      <span className="char-count" aria-live="polite" data-testid="text-character-count">{embroideryText.length} / 24</span>
                    </div>
                    <p className="pattern-help">Only the first N in your text becomes the ND logo; later Ns stay as letters. The hem automatically matches country names and selected cities, including Nairobi for Kenya. Designs use flag-inspired colors, not exact flags.</p>
                    <details className="pattern-help">
                      <summary>Supported countries ({countryPatterns.length})</summary>
                      <p>{countryPatterns.map((country) => country.name).join(', ')}.</p>
                    </details>
                    <div className="thread-row" role="radiogroup" aria-label="Embroidery thread color">
                      {threadOptions.map((option) => (
                        <div className="thread-choice" key={option.value}>
                          <input type="radio" id={`thread-${option.value}`} name="threadColor" value={option.value} checked={threadColor === option.value} onChange={() => setThreadColor(option.value)} data-testid={`input-thread-${option.value}`} />
                          <label htmlFor={`thread-${option.value}`}><span className="thread-dot" style={{ background: option.swatch }} />{option.label}</label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="section-block">
                    <div className="section-title"><span className="step-number">03</span><h3>Where should we reach you?</h3></div>
                    <div className="field-grid">
                      <div>
                        <label className="field-label" htmlFor="name">Your name</label>
                        <input id="name" className="text-input" type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required autoComplete="name" placeholder="First and last name" data-testid="input-name" />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="email">Email address</label>
                        <input id="email" className="text-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required autoComplete="email" placeholder="you@example.com" data-testid="input-email" />
                      </div>
                    </div>
                    <div style={{ marginTop: 15 }}>
                      <label className="field-label" htmlFor="notes">A note for the design team <span style={{ color: '#95988f', fontWeight: 400 }}>· optional</span></label>
                      <textarea id="notes" className="text-area" value={notes} onChange={(event) => setNotes(event.target.value.slice(0, 1000))} maxLength={1000} placeholder="Group size, timing, or anything else we should know..." data-testid="input-notes" />
                    </div>
                  </div>

                  <button type="submit" className="submit-button" disabled={!canSubmit} data-testid="button-submit-request">
                    {request.isPending ? <>Sending your idea…</> : <>Send to the design team <ArrowRight size={16} /></>}
                  </button>
                  <p className="privacy-note"><LockKeyhole size={12} />Your details are only used to follow up on this request.</p>
                  {request.isError && <div className="error-message" role="alert" data-testid="status-request-error">We couldn’t send your request just now. Please check your connection and try again.</div>}
                 </fieldset>
                </form>
                <PoloPurchase
                  draft={draft}
                  poloLabel={selectedPolo.label}
                  poloSwatch={selectedPolo.swatch}
                  threadLabel={selectedThread.label}
                  threadSwatch={selectedThread.swatch}
                  countryPattern={countryPattern ?? null}
                  onSize={setSize}
                  onQuantity={setQuantity}
                  onLockChange={setLocked}
                  persist={() => saveDraft(draftRef.current)}
                />
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="footer">
        <span>Notre Dame apparel studio · A tradition, made personal.</span>
        <span>FOR THE GOOD OF THE ORDER</span>
      </footer>
    </div>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
