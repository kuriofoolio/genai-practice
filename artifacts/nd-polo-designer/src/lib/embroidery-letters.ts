/** Keep the original text, replacing only its first N (case-insensitively). */
export function embroideryLetters(text: string) {
  const characters = Array.from(text);
  const firstN = characters.findIndex((character) => character.toUpperCase() === 'N');
  return characters.map((character, index) => ({
    character,
    isLogo: index === firstN,
  }));
}
