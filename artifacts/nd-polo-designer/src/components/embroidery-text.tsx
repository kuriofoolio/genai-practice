/** Replace each typed N with the ND mark without changing the stored text. */
export function EmbroideryText({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((character, index) =>
        character.toUpperCase() === 'N' ? (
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
