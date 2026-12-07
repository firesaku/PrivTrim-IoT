import { loadFont } from "@remotion/fonts";
import { staticFile, delayRender, continueRender } from "remotion";
export const SANS = "Source Sans 3";
export const MONO = "JetBrains Mono";
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const GREEK = "U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF";
const h = delayRender("fonts");
Promise.all([
  ...["400", "600", "700"].flatMap((w) => [
    loadFont({ family: SANS, url: staticFile(`fonts/source-sans-3-latin-${w}-normal.woff2`), weight: w, unicodeRange: LATIN }),
    loadFont({ family: SANS, url: staticFile(`fonts/source-sans-3-greek-${w}-normal.woff2`), weight: w, unicodeRange: GREEK }),
  ]),
  ...["400", "700"].map((w) => loadFont({ family: MONO, url: staticFile(`fonts/jetbrains-mono-latin-${w}-normal.woff2`), weight: w, unicodeRange: LATIN })),
]).then(() => continueRender(h));
// CSS font-family values (quoted: a family name ending in a digit is invalid unquoted)
export const SANS_CSS = `"${SANS}"`;
export const MONO_CSS = `"${MONO}"`;
