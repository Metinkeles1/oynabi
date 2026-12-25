import localFont from "next/font/local";

// Türkçe harfler iki dosyaya bölünür (ş ve ğ "latin-ext" içindedir), bu yüzden her yazı tipi iki
// parçadır. Yedek yazı tipi yalnızca ikinci parçaya eklenir; yoksa ş ve ğ yedekten gelir.
const sans = localFont({
  src: [
    { path: "../../node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-sans-latin",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+2000-206F, U+20AC, U+2122" }],
});

const sansExt = localFont({
  src: [
    { path: "../../node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-ext-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-ext-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-sans-ext",
  declarations: [{ prop: "unicode-range", value: "U+0100-0130, U+0132-02BA, U+20BA" }],
});

const display = localFont({
  src: "../../node_modules/@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-800-normal.woff2",
  weight: "800",
  variable: "--font-display-latin",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+2000-206F, U+20AC, U+2122" }],
});

const displayExt = localFont({
  src: "../../node_modules/@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-ext-800-normal.woff2",
  weight: "800",
  variable: "--font-display-ext",
  declarations: [{ prop: "unicode-range", value: "U+0100-0130, U+0132-02BA, U+20BA" }],
});

export const fontVariables = [sans, sansExt, display, displayExt].map((font) => font.variable).join(" ");
