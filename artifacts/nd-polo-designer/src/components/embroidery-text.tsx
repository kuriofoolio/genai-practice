import { embroideryLetters } from '../lib/embroidery-letters';

/** Replace only the first typed N with the ND mark without changing stored text. */
export function EmbroideryText({ text }: { text: string }) {
  return (
    <>
      {embroideryLetters(text).map(({ character, isLogo }, index) =>
        isLogo ? (
          <span
            key={index}
            className="nd-embroidery-letter"
            role="img"
            aria-label="N represented by the ND logo"
            data-testid="img-nd-embroidery-mark"
          />
        ) : character,
      )}
    </>
  );
}
