/**
 * Derivaciones SOLO PARA MOSTRAR.
 *
 * Nada de lo que se calcula acá es un token del sistema generado ni se
 * exporta al JSON. Son los valores que la vista previa necesita para
 * dibujar fondos de alerta y chips, equivalentes a lo que en Figma se
 * resuelve poniendo el mismo color con opacidad baja sobre la capa.
 *
 * El generador, los tokens y el JSON exportado no dependen de este archivo.
 */

const clamp = (v: number, lo = 0, hi = 255) => Math.min(hi, Math.max(lo, v));

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace("#", "").trim();
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
  return [0, 2, 4].map((i) => parseInt(full.substr(i, 2), 16) || 0) as [number, number, number];
}

function rgbToHex(rgb: number[]): string {
  return "#" + rgb.map((v) => clamp(Math.round(v)).toString(16).padStart(2, "0")).join("");
}

function relLuminance(hex: string): number {
  const v = hexToRgb(hex).map((x) => {
    const s = x / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

/** Ratio de contraste WCAG entre dos hex. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [relLuminance(a), relLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Equivale a color-mix(in srgb, color pct%, #fff): interpolación lineal
 * en sRGB. Devuelve un hex literal, no una expresión CSS.
 */
export function mixOverWhite(hex: string, pct: number): string {
  return rgbToHex(hexToRgb(hex).map((v) => v * pct + 255 * (1 - pct)));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  const l = (mx + mn) / 2;
  const s = d === 0 ? 0 : l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  if (d !== 0) {
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): number[] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

/**
 * Oscurece `base` conservando tono y saturación hasta alcanzar `target`
 * de contraste contra `bg`. Es lo que resuelve que el texto de una alerta
 * sea legible sobre su propio wash, sin elegir el color a ojo.
 */
export function readableOn(bg: string, base: string, target = 4.5): string {
  if (contrast(base, bg) >= target) return base;
  const [h, s] = rgbToHsl(...hexToRgb(base));
  const [, , l0] = rgbToHsl(...hexToRgb(base));
  for (let l = l0; l >= 0; l -= 0.01) {
    const candidate = rgbToHex(hslToRgb(h, s, l));
    if (contrast(candidate, bg) >= target) return candidate;
  }
  return "#000000";
}

export interface DisplayVars {
  [key: string]: string;
}

type Tok = { $value: string };

/**
 * Forma mínima que necesita la derivación. Se declara acá en vez de importar
 * el tipo de la app para que este módulo no dependa del generador.
 */
interface TokenColorLike {
  color: {
    primary: Tok;
    "on-primary": Tok;
    "primary-container": Tok;
    secondary: Tok;
    "on-secondary": Tok;
    surface: Tok;
    "on-surface": Tok;
    success: Tok;
    warning: Tok;
    error: Tok;
    neutral: { "100": Tok; "200": Tok; "300": Tok; "400": Tok; "500": Tok };
  };
  typography: {
    fontFamily: Tok;
    scale: { display: Tok; headline: Tok; title: Tok; body: Tok; label: Tok };
  };
  radius: { button: Tok; input: Tok; card: Tok; badge: Tok };
}

/**
 * Único puente estado → CSS. Convierte los tokens generados en el mapa de
 * custom properties --tk-* que consume la vista previa, y agrega los
 * derivados de display (washes y sus textos legibles).
 */
export function deriveDisplay(t: TokenColorLike): DisplayVars {
  const c = t.color;
  const wash = {
    success: mixOverWhite(c.success.$value, 0.1),
    warning: mixOverWhite(c.warning.$value, 0.12),
    error: mixOverWhite(c.error.$value, 0.1),
    secondary: mixOverWhite(c.secondary.$value, 0.12),
  };

  return {
    "--tk-primary": c.primary.$value,
    "--tk-on-primary": c["on-primary"].$value,
    "--tk-primary-container": c["primary-container"].$value,
    "--tk-secondary": c.secondary.$value,
    "--tk-on-secondary": c["on-secondary"].$value,
    "--tk-surface": c.surface.$value,
    "--tk-on-surface": c["on-surface"].$value,
    "--tk-success": c.success.$value,
    "--tk-warning": c.warning.$value,
    "--tk-error": c.error.$value,

    "--tk-gray-100": c.neutral["100"].$value,
    "--tk-gray-200": c.neutral["200"].$value,
    "--tk-gray-300": c.neutral["300"].$value,
    "--tk-gray-400": c.neutral["400"].$value,
    "--tk-gray-500": c.neutral["500"].$value,

    "--tk-r-button": t.radius.button.$value,
    "--tk-r-input": t.radius.input.$value,
    "--tk-r-card": t.radius.card.$value,
    "--tk-r-badge": t.radius.badge.$value,

    "--tk-display": t.typography.scale.display.$value,
    "--tk-headline": t.typography.scale.headline.$value,
    "--tk-title": t.typography.scale.title.$value,
    "--tk-body": t.typography.scale.body.$value,
    "--tk-label": t.typography.scale.label.$value,

    "--tk-font": `"${t.typography.fontFamily.$value}"`,

    "--tk-wash-success": wash.success,
    "--tk-wash-warning": wash.warning,
    "--tk-wash-error": wash.error,
    "--tk-wash-secondary": wash.secondary,
    "--tk-on-wash-success": readableOn(wash.success, c.success.$value),
    "--tk-on-wash-warning": readableOn(wash.warning, c.warning.$value),
    "--tk-on-wash-error": readableOn(wash.error, c.error.$value),
    "--tk-on-wash-secondary": readableOn(wash.secondary, c.secondary.$value),

    // Bordes de las alertas: el mismo color al 28% sobre blanco. Visible sin
    // competir con el texto, como en el template de Figma.
    "--tk-edge-success": mixOverWhite(c.success.$value, 0.28),
    "--tk-edge-warning": mixOverWhite(c.warning.$value, 0.3),
    "--tk-edge-error": mixOverWhite(c.error.$value, 0.28),
  };
}
