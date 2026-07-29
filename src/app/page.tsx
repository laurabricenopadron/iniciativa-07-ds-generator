"use client";

import React, { useState, useEffect } from "react";
import { GOOGLE_FONTS, loadGoogleFont } from "@/lib/googleFonts";
import { deriveDisplay } from "@/lib/derive";
import { PREVIEW_COMPONENTS, WebsitePreview } from "@/lib/previewComponents";

interface SavedProject {
  id: number;
  project_name: string;
  brand_inputs: Record<string, unknown>;
  tokens: DesignSystemTokens;
  created_at: string;
}

interface Token {
  $value: string;
  $type: string;
}

interface NeutralTokens {
  "100": Token;
  "200": Token;
  "300": Token;
  "400": Token;
  "500": Token;
}

interface ColorTokens {
  primary: Token;
  "on-primary": Token;
  "primary-container": Token;
  secondary: Token;
  "on-secondary": Token;
  surface: Token;
  "on-surface": Token;
  success: Token;
  warning: Token;
  error: Token;
  neutral: NeutralTokens;
}

interface TypographyScale {
  display: Token;
  headline: Token;
  title: Token;
  body: Token;
  label: Token;
}

interface TypographyTokens {
  fontFamily: Token;
  scale: TypographyScale;
}

interface RadiusTokens {
  button: Token;
  input: Token;
  card: Token;
  badge: Token;
}

interface DesignSystemTokens {
  color: ColorTokens;
  typography: TypographyTokens;
  radius: RadiusTokens;
}

interface ContrastReportItem {
  textColor: string;
  backgroundColor: string;
  ratio: string;
  passed: boolean;
}

interface ContrastReport {
  primaryPair: ContrastReportItem;
  secondaryPair: ContrastReportItem;
  surfacePair: ContrastReportItem;
}

// --- Client-side contrast utilities ---
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  let clean = hex.replace(/^#/, "");
  if (clean.length === 3) clean = clean.split("").map((c) => c + c).join("");
  if (clean.length !== 6) return null;
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function getLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(c1: string, c2: string): number {
  const l1 = getLuminance(c1);
  const l2 = getLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}


const SHAPE_PRESETS_UI = [
  { id: "sharp", name: "Sharp", label: "0px", radius: "0" },
  { id: "soft", name: "Soft", label: "6px", radius: "6px" },
  { id: "rounded", name: "Rounded", label: "12px", radius: "12px" },
  { id: "full", name: "Full round", label: "pill", radius: "999px" },
] as const;

export default function Home() {
  // Navigation states: 'input' | 'loading' | 'results' | 'error'
  const [screen, setScreen] = useState<"input" | "loading" | "results" | "error">("input");
  const [errorMessage, setErrorMessage] = useState("");
  const [isMock, setIsMock] = useState(false);
  const [rateLimited, setRateLimited] = useState<string[]>([]);

  // Form states
  const [activeTab, setActiveTab] = useState<"existing" | "new">("existing");
  const [primaryColor, setPrimaryColor] = useState("#3741c8");
  const [secondaryColor, setSecondaryColor] = useState("#91217d");
  const [selectedFont, setSelectedFont] = useState("Plus Jakarta Sans");
  const [brandDescription, setBrandDescription] = useState("");
  const [shapePreset, setShapePreset] = useState("soft");
  // Auth states
  const [user, setUser] = useState<{ id: number; username: string } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  // Output design system state
  const [tokens, setTokens] = useState<DesignSystemTokens | null>(null);
  const [contrastReport, setContrastReport] = useState<ContrastReport | null>(null);

  // Save project modal & status states
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveProjectName, setSaveProjectName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // History projects state
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  const fetchProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (data.success && Array.isArray(data.projects)) {
        setSavedProjects(data.projects);
      } else {
        setSavedProjects([]);
      }
    } catch (err) {
      console.error("Error al obtener el historial de proyectos:", err);
      setSavedProjects([]);
    } finally {
      setIsLoadingProjects(false);
    }
  };
  // Check if user is logged in on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      }
    };
    checkAuth();
  }, []);

  const handleLogin = async () => {
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setShowLoginModal(false);
        setLoginUsername("");
        setLoginPassword("");
        setLoginError("");
      } else {
        setLoginError(data.error || "Error al iniciar sesión");
      }
    } catch {
      setLoginError("Error de conexión");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setSavedProjects([]);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };
  useEffect(() => {
    loadGoogleFont(selectedFont);
  }, [selectedFont]);
  useEffect(() => {
    if (screen === "results" && user) {
      fetchProjects();
    }
  }, [screen, user]);


  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveProjectName.trim() || !tokens) return;

    if (!user) {
      setIsSaveModalOpen(false);
      setShowLoginModal(true);
      return;
    }

    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const response = await fetch("/api/save-project", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          project_name: saveProjectName,
          brand_inputs: {
            tipo: activeTab === "existing" ? "Marca Existente" : "Marca Nueva",
            primaryColor,
            secondaryColor,
            fontFamily: selectedFont,
            shapePreset,
            brandDescription,
          },
          tokens,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSaveFeedback({ type: "success", message: "✓ Proyecto guardado" });
        fetchProjects();
        setTimeout(() => {
          setIsSaveModalOpen(false);
          setSaveProjectName("");
        }, 1500);
      } else if (response.status === 401) {
        setUser(null);
        setSavedProjects([]);
        setIsSaveModalOpen(false);
        setShowLoginModal(true);
      } else {
        setSaveFeedback({ type: "error", message: data.error || "Error al guardar el proyecto." });
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Error al guardar el proyecto.";
      setSaveFeedback({ type: "error", message: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setScreen("loading");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tipo: activeTab === "existing" ? "Marca Existente" : "Marca Nueva",
          primaryColor,
          secondaryColor,
          fontFamily: selectedFont,
          shapePreset,
          brandDescription,
        }),
      });

      const data = await response.json();

      if (data.success && data.tokens) {
        setTokens(data.tokens);
        setContrastReport(data.contrastReport || null);
        setIsMock(!!data.isMock);
        setRateLimited(Array.isArray(data.rateLimited) ? data.rateLimited : []);
        setScreen("results");
      } else {
        setErrorMessage(data.error || "Ocurrió un error al generar el sistema.");
        setScreen("error");
      }
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Error al realizar la petición.";
      setErrorMessage(msg);
      setScreen("error");
    }
  };

  const handleExportJSON = () => {
    if (!tokens) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(tokens, null, 2)
    )}`;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", "design-tokens.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleExportProjectJSON = (projectTokens: DesignSystemTokens) => {
    if (!projectTokens) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(projectTokens, null, 2)
    )}`;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", "design-tokens.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleReset = () => {
    setScreen("input");
    setTokens(null);
    setContrastReport(null);
  };

  const loginModal = showLoginModal ? (
    <div className="ovl" role="dialog" aria-modal="true" aria-label="Iniciar sesión">
      <div className="modal">
        <h3>Iniciar sesión</h3>
        <p className="lead">Accedé para guardar tus design systems y verlos después.</p>

        {loginError && <div className="msg err">{loginError}</div>}

        <label className="field">
          <span>Usuario</span>
          <input
            type="text"
            value={loginUsername}
            onChange={(e) => setLoginUsername(e.target.value)}
            placeholder="Ej: laura"
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            autoFocus
          />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            placeholder="••••••"
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
        </label>

        <div className="acts">
          <button type="button" className="pill" onClick={() => { setShowLoginModal(false); setLoginError(""); }}>
            Cancelar
          </button>
          <button type="button" className="btn-dark" onClick={handleLogin}>
            Entrar
            <span className="arrow" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M3 8h9M9 5l3 3-3 3" /></svg>
            </span>
          </button>
        </div>
      </div>
    </div>
  ) : null;

  // RENDER: Loading screen
  if (screen === "loading") {
    return (
      <div className="wrap">
        <div className="bar">
          <span className="wordmark">Design Gen</span>
          <div className="mid">
            <strong>Generando</strong>
            <span className="dots"><i className="on" /><i /></span>
          </div>
        </div>
        <div className="state">
          <div className="halo"><div className="spin" /></div>
          <h2>Sintetizando tu sistema de diseño…</h2>
          <p>
            La IA está derivando los roles de color semánticos, validando los ratios de
            contraste WCAG AA y configurando los bordes del preset seleccionado.
          </p>
        </div>
      </div>
    );
  }

  // RENDER: Error screen
  if (screen === "error") {
    return (
      <div className="wrap">
        <div className="bar">
          <span className="wordmark">Design Gen</span>
          <div className="mid">
            <strong>Sin resultado</strong>
            <span className="dots"><i className="on" /><i /></span>
          </div>
        </div>
        <div className="state">
          <div className="halo err">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ui-orange-txt)" strokeWidth={1.8}>
              <path d="M12 8.5v5M12 16.5v.6" /><circle cx="12" cy="12" r="9" />
            </svg>
          </div>
          <h2>No pudimos generar el sistema</h2>
          <p>{errorMessage || "No pudimos conectarnos con el servicio para procesar el sistema de diseño."}</p>
          <div style={{ marginTop: 24 }}>
            <button type="button" className="btn-dark" onClick={handleReset}>
              Volver a intentar
              <span className="arrow" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M3 8h9M9 5l3 3-3 3" /></svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDER: Results screen
  if (screen === "results" && tokens) {
    const resultFontFamily = tokens.typography.fontFamily.$value;
    loadGoogleFont(resultFontFamily);

    const semanticColors = [
      { name: "primary", token: tokens.color.primary, label: "Color Primario" },
      { name: "on-primary", token: tokens.color["on-primary"], label: "Sobre Primario" },
      { name: "primary-container", token: tokens.color["primary-container"], label: "Contenedor Primario" },
      { name: "secondary", token: tokens.color.secondary, label: "Color Secundario" },
      { name: "on-secondary", token: tokens.color["on-secondary"], label: "Sobre Secundario" },
      { name: "surface", token: tokens.color.surface, label: "Superficie" },
      { name: "on-surface", token: tokens.color["on-surface"], label: "Sobre Superficie" },
      { name: "success", token: tokens.color.success, label: "Éxito (Fijo)" },
      { name: "warning", token: tokens.color.warning, label: "Alerta (Fijo)" },
      { name: "error", token: tokens.color.error, label: "Error (Fijo)" },
    ];

    const neutralColors = [
      { name: "neutral.100", token: tokens.color.neutral["100"], label: "Gris 100" },
      { name: "neutral.200", token: tokens.color.neutral["200"], label: "Gris 200" },
      { name: "neutral.300", token: tokens.color.neutral["300"], label: "Gris 300" },
      { name: "neutral.400", token: tokens.color.neutral["400"], label: "Gris 400" },
      { name: "neutral.500", token: tokens.color.neutral["500"], label: "Gris 500" },
    ];
    const tk = deriveDisplay(tokens) as React.CSSProperties;
    const wcag: Record<string, { ratio: string; passed: boolean } | undefined> = {
      primary: contrastReport?.primaryPair,
      secondary: contrastReport?.secondaryPair,
      surface: contrastReport?.surfacePair,
    };

    const saveModal = isSaveModalOpen ? (
      <div className="ovl" role="dialog" aria-modal="true" aria-label="Guardar proyecto">
        <form
          className="modal"
          onSubmit={(e) => { handleSaveProject(e); }}
        >
          <h3>Guardar proyecto</h3>
          <p className="lead">Ponele un nombre para reconocerlo después en tu historial.</p>
          {saveFeedback && <div className={`msg ${saveFeedback.type === "success" ? "ok" : "err"}`}>{saveFeedback.message}</div>}
          <label className="field">
            <span>Nombre del proyecto</span>
            <input
              value={saveProjectName}
              onChange={(e) => setSaveProjectName(e.target.value)}
              placeholder="Ej: Marca Norte — v1"
              autoFocus
            />
          </label>
          <div className="acts">
            <button type="button" className="pill" onClick={() => setIsSaveModalOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-dark" disabled={isSaving || !saveProjectName.trim()}>
              {isSaving ? "Guardando…" : "Guardar"}
              <span className="arrow" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M3 8h9M9 5l3 3-3 3" /></svg>
              </span>
            </button>
          </div>
        </form>
      </div>
    ) : null;

    return (
      <div className="wrap wrap-wide">
        {loginModal}
        {saveModal}
        {saveFeedback && !isSaveModalOpen && (
          <div className="toast"><div className={`msg ${saveFeedback.type === "success" ? "ok" : "err"}`} style={{ margin: 0 }}>{saveFeedback.message}</div></div>
        )}

        <div className="bar">
          <span className="wordmark">Design Gen</span>
          <div className="mid">
            <strong>Sistema generado</strong>
            <span className="dots"><i /><i className="on" /></span>
          </div>
          {user ? (
            <div className="who">
              <span>Hola, <b>{user.username}</b></span>
              <button type="button" onClick={handleLogout}>Cerrar sesión</button>
            </div>
          ) : (
            <button type="button" className="pill pill-cap" onClick={() => setShowLoginModal(true)}>Iniciar sesión</button>
          )}
        </div>

        {/* ── cabecera de resultado ── */}
        <div className="head">
          <div>
            <h1>Design System Generado</h1>
            <p className="sub">
              Tipografía: <b>{resultFontFamily}</b> &nbsp;|&nbsp; Preset: <b>{shapePreset.toUpperCase()}</b>
              {isMock && <> &nbsp;|&nbsp; <b style={{ color: "var(--ui-orange-txt)" }}>Modo local</b></>}
            </p>
            {(isMock || rateLimited.length > 0) && (
              <div className="notice">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 2.8l7.2 12.6H2.8z" /><path d="M10 7.8v3.9M10 13.7v.6" />
                </svg>
                <span>
                  {isMock
                    ? "Este sistema lo generó el motor local, no la IA. Revisá la cuota de la API antes de mostrarlo."
                    : `Cuota agotada en ${rateLimited.length === 1 ? "un modelo" : `${rateLimited.length} modelos`} (${rateLimited.join(", ")}). Se usó un modelo alternativo de la cadena.`}
                </span>
              </div>
            )}
          </div>
          <div className="acts">
            <button type="button" className="pill" onClick={handleReset}>Volver a generar</button>
            <button
              type="button" className="pill"
              onClick={() => {
                if (!user) { setShowLoginModal(true); return; }
                setSaveFeedback(null); setIsSaveModalOpen(true);
              }}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M8 11V3M5 6l3-3 3 3M2.5 11.5v1a1 1 0 001 1h9a1 1 0 001-1v-1" /></svg>
              Guardar proyecto
            </button>
            {user && (
              <button
                type="button" className="pill"
                onClick={() => document.getElementById("historial")?.scrollIntoView({ behavior: "smooth" })}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="8" cy="8" r="6.2" /><path d="M8 4.6V8l2.3 2.3" />
                </svg>
                Historial
                {savedProjects.length > 0 && <b style={{ fontWeight: 700 }}>· {savedProjects.length}</b>}
              </button>
            )}
            <button
              type="button" className="pill"
              onClick={() => document.getElementById("guia")?.scrollIntoView({ behavior: "smooth" })}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}><circle cx="8" cy="8" r="6.2" /><path d="M8 7.2v4M8 5.1v.6" /></svg>
              Instrucciones
            </button>
            <button type="button" className="btn-dark" onClick={handleExportJSON}>
              Exportar JSON
              <span className="arrow" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.9v6.9M5.1 7l2.9 2.9L10.9 7M3.6 12.6h8.8" /></svg>
              </span>
            </button>
          </div>
        </div>

        {/* ── dos columnas: los --tk-* viven solo acá adentro ── */}
        <div className="cols" style={tk}>
          <div className="col">
            <div className="stack stack-flap">
              <div className="flap"><span>Componentes</span></div>
              <div className="card">
                <span className="tag">Vista previa de componentes</span>
                <p className="lead">Renderizados en vivo con los tokens generados.</p>
                {PREVIEW_COMPONENTS.map((c) => (
                  <div className="cmp" key={c.id}>
                    <div className="lbl">
                      <span>{c.label}</span>
                      {c.radiusKey && <code>{tokens.radius[c.radiusKey].$value}</code>}
                    </div>
                    {c.render()}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col">
            <div className="stack stack-flap">
              <div className="flap"><span>Paleta</span></div>
            <div className="card">
              <span className="tag">Paleta de colores</span>
              <p className="lead">Colores con roles semánticos y contrastes WCAG AA validados.</p>
              <div className="pal">
                {semanticColors.map((c) => {
                  const w = wcag[c.name];
                  return (
                    <div className="sw" key={c.name}>
                      <span className="box" style={{ background: c.token.$value }} />
                      <span className="nm">{c.label}</span>
                      <span className="hx">{c.token.$value.toLowerCase()}</span>
                      {w && (
                        <span className={`wc${w.passed ? "" : " no"}`}>
                          WCAG AA {w.passed ? "✓" : "✗"} {w.ratio}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            </div>

            <div className="card">
              <span className="tag">Escala de neutros</span>
              <p className="lead">Cinco pasos derivados para fondos, bordes y texto secundario.</p>
              <div className="neu">
                {neutralColors.map((n) => <span className="n" key={n.name} style={{ background: n.token.$value }} />)}
              </div>
              <div className="neu-lbl">
                {neutralColors.map((n) => (
                  <div key={n.name}><b>{n.label}</b><span>{n.token.$value.toLowerCase()}</span></div>
                ))}
              </div>
            </div>

            <div className="stack stack-flap">
              <div className="flap"><span>Tipografía</span></div>
            <div className="card">
              <span className="tag">Escala tipográfica</span>
              <p className="lead">Dimensiones de texto calculadas para uso responsive.</p>
              <div className="scale">
                {([
                  { k: "display", cls: "s-display", txt: "Aa" },
                  { k: "headline", cls: "s-headline", txt: "Encabezado Principal" },
                  { k: "title", cls: "s-title", txt: "Título de sección o subtítulo" },
                  { k: "body", cls: "s-body", txt: "Este texto representa el cuerpo general de los párrafos e interfaces del sistema de diseño, optimizado para lectura larga." },
                  { k: "label", cls: "s-label", txt: "Etiqueta / Detalle de componente" },
                ] as const).map((s) => (
                  <div className="scl" key={s.k}>
                    <span className="tok">{s.k}: {tokens.typography.scale[s.k].$value}</span>
                    <span className={`txt ${s.cls}`}>{s.txt}</span>
                  </div>
                ))}
              </div>
            </div>
            </div>
            <div className="stack stack-flap">
              <div className="flap"><span>Ejemplo</span></div>
              <div className="card">
                <span className="tag">Ejemplo de aplicación</span>
                <p className="lead">Una web genérica armada con tus tokens, para ver cómo conviven en una pantalla real. Es solo una muestra de uso: no forma parte del sistema ni se exporta a Figma.</p>
                <WebsitePreview />
              </div>
            </div>
          </div>
        </div>

        {/* ── guía de uso ── */}
        <div className="guide-head" id="guia">
          <span className="tag">Guía de uso</span>
          <h2>Cómo llevar tu design system a Figma</h2>
          <p>Seguí estos 5 pasos para que tus componentes se creen en Figma con tu marca aplicada.</p>
        </div>

        <div className="steps">
          <div className="step">
            <div className="top"><span className="no">1</span><h3>Descargá tu JSON</h3></div>
            <p>Hacé clic en <b>Exportar JSON</b>. Se descarga un archivo con todos tus tokens.</p>
            <div className="callout">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M10 2.6l7.4 13H2.6z" /><path d="M10 7.6v4M10 13.6v.6" /></svg>
              <p>Verificá que el archivo se llame <code>design-tokens.json</code>. Si tu navegador le agrega un número (ej. <code>design-tokens (2).json</code>), borrá los anteriores para que Figma lo reconozca bien.</p>
            </div>
          </div>

          <div className="step">
            <div className="top"><span className="no">2</span><h3>Abrí el template en Figma</h3></div>
            <p>Duplicá el template desde Figma Community para tener tu propia copia con los componentes ya armados.</p>
            <a className="pill" href="https://www.figma.com/community/file/1661151496205629619" target="_blank" rel="noopener noreferrer">
              Abrir template en Figma Community
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M6 3H3.5v9.5H13V10M9.5 3H13v3.5M13 3L7.5 8.5" /></svg>
            </a>
          </div>

          <div className="step">
            <div className="top"><span className="no">3</span><h3>Instalá el plugin</h3></div>
            <p>Usá el plugin gratuito <b>Design Tokens Manager</b> dentro de Figma para importar tus tokens.</p>
            <a className="pill" href="https://www.figma.com/community/plugin/1263743870981744253/design-tokens-manager" target="_blank" rel="noopener noreferrer">
              Ver plugin
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M6 3H3.5v9.5H13V10M9.5 3H13v3.5M13 3L7.5 8.5" /></svg>
            </a>
          </div>

          <div className="step">
            <div className="top"><span className="no">4</span><h3>Importá tu JSON</h3></div>
            <p>Abrí el plugin, pestaña <b>Import</b>, <b>JSON Files</b>, y cargá tu archivo. Los componentes del template se re-tematizan solos con tu marca.</p>
          </div>

          <div className="step wide">
            <div className="top"><span className="no">5</span><h3>Aplicá la tipografía</h3></div>
            <p>Seleccioná todos los textos del template (<code>Cmd + A</code>) y cambiá la fuente a <b>{resultFontFamily}</b>.</p>
          </div>
        </div>

        {/* ── historial ── */}
        {user && (
          <div className="card" id="historial">
            <span className="tag">Tu historial</span>
            <p className="lead">
              {isLoadingProjects
                ? "Cargando tus proyectos…"
                : savedProjects.length === 0
                  ? "Todavía no guardaste ningún sistema. Usá «Guardar proyecto» y va a aparecer acá."
                  : `${savedProjects.length} ${savedProjects.length === 1 ? "sistema guardado" : "sistemas guardados"}.`}
            </p>
            <div className="hist">
              {savedProjects.map((proj) => {
                const c = proj.tokens?.color;
                return (
                  <div className="hcard" key={proj.id}>
                    <span className="hnm">{proj.project_name}</span>
                    <span className="sws">
                      <i style={{ background: c?.primary?.$value || "#4648D4" }} />
                      <i style={{ background: c?.secondary?.$value || "#10B981" }} />
                      <i style={{ background: c?.["primary-container"]?.$value || "#E0E7FF" }} />
                      <i style={{ background: c?.surface?.$value || "#FAFAFE" }} />
                    </span>
                    <button type="button" className="pill" onClick={() => handleExportProjectJSON(proj.tokens)}>
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}><path d="M8 3v8M5 8l3 3 3-3" /></svg>
                      Exportar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <footer>
          <p>Diseñado por Laura Briceño Padrón · Programa AI Baufest</p>
          <p className="mono">v1.0 — 2026</p>
        </footer>
      </div>
    );
  }
  // RENDER: Inputs Form (landing page default)
  const primaryValid = /^#[0-9a-fA-F]{6}$/.test(primaryColor);
  const secondaryValid = /^#[0-9a-fA-F]{6}$/.test(secondaryColor);

  return (
    <div className="wrap">
      {loginModal}

      {/* ── barra ── */}
      <div className="bar">
        <span className="wordmark">Design Gen</span>
        <div className="mid">
          <strong>Nuevo sistema</strong>
          <span className="dots"><i className="on" /><i /></span>
        </div>
        {user ? (
          <div className="who">
            <span>Hola, <b>{user.username}</b></span>
            <button type="button" onClick={handleLogout}>Cerrar sesión</button>
          </div>
        ) : (
          <button type="button" className="pill pill-cap" onClick={() => setShowLoginModal(true)}>
            Iniciar sesión
          </button>
        )}
      </div>

      {/* ── hero ── */}
      <section className="hero">
        <h1>
          Tu marca, convertida
          <span className="h-l2">en sistema</span>
        </h1>
        <p>
          <span className="em">Definís dos colores y una tipografía</span>, y Design Gen deriva{" "}
          <span className="dim">la paleta semántica completa, la escala tipográfica y los componentes,</span>{" "}
          con cada token validado contra WCAG AA{" "}
          <span className="dim">antes de que lo exportes a Figma.</span>
        </p>
      </section>

      <form className="stack" onSubmit={handleGenerate}>
        <div className="flap"><span>Tokens</span></div>

        <div className="panel">
          <div className="tabs" role="tablist">
            <button
              type="button" role="tab" aria-selected={activeTab === "existing"}
              onClick={() => setActiveTab("existing")}
            >
              Tengo mi marca
            </button>
            <button
              type="button" role="tab" aria-selected={activeTab === "new"}
              onClick={() => setActiveTab("new")}
            >
              Marca nueva
            </button>
          </div>

          <div className="split">
          <div>
          {activeTab === "existing" ? (
            <>
              <div className="sec"><h2>Colores de marca</h2><span className="line" /></div>

              <div className="grid2">
                {([
                  { key: "p", cls: "g-orange", tag: "Color primario", n: "01", value: primaryColor, set: setPrimaryColor, valid: primaryValid },
                  { key: "s", cls: "g-lav", tag: "Color secundario", n: "02", value: secondaryColor, set: setSecondaryColor, valid: secondaryValid },
                ] as const).map((f) => (
                  <div key={f.key} className={`cbox ${f.cls}`}>
                    <div className="head-row"><span className="tag">{f.tag}</span><span className="n">{f.n}</span></div>
                    <div className={`chip${f.valid ? "" : " invalid"}`}>
                      <input
                        type="color"
                        className="dot"
                        value={f.valid ? f.value : "#000000"}
                        onChange={(e) => f.set(e.target.value)}
                        aria-label={`Elegir ${f.tag.toLowerCase()} con el selector`}
                      />
                      <input
                        value={f.value}
                        onChange={(e) => f.set(e.target.value)}
                        aria-label={`Hex del ${f.tag.toLowerCase()}`}
                        aria-invalid={!f.valid}
                        spellCheck={false}
                      />
                      <button
                        type="button" className="circ" aria-label="Copiar hex"
                        onClick={() => navigator.clipboard?.writeText(f.value)}
                      >
                        ⧉
                      </button>
                    </div>
                    {f.valid ? (
                      (() => {
                        const r = getContrastRatio(f.value, "#FFFFFF");
                        return (
                          <div className="ratio">
                            <span className="big">{r.toFixed(2)}</span>
                            <span className="cap">contraste sobre blanco</span>
                            <span className={r >= 4.5 ? "pass" : "fail"}>{r >= 4.5 ? "✓ AA" : "✗ AA"}</span>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="ratio">
                        <span className="cap">Hex inválido — usá 6 dígitos, ej. #3741C8</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="sec"><h2>Describí tu marca</h2><span className="line" /></div>
              <div className="tbox">
                <span className="tag" style={{ color: "var(--ui-ink-mid)" }}>Personalidad y rubro</span>
                <textarea
                  value={brandDescription}
                  onChange={(e) => setBrandDescription(e.target.value)}
                  placeholder="Ej: estudio de arquitectura sustentable, sobrio y cálido, con foco en materiales naturales."
                  rows={4}
                  style={{
                    width: "100%", marginTop: 14, resize: "vertical",
                    border: 0, borderRadius: "var(--ui-r-sm)", padding: "16px 18px",
                    font: '400 14.5px/1.6 "Plus Jakarta Sans", sans-serif',
                    color: "var(--ui-ink)", background: "var(--ui-card)",
                  }}
                />
                <p style={{ margin: "12px 2px 0", fontSize: 12.5, color: "var(--ui-dim)", lineHeight: 1.5 }}>
                  La IA deriva los dos colores base y la tipografía a partir de esta descripción.
                </p>
              </div>
            </>
          )}

          <div className="sec"><h2>Preset de bordes</h2><span className="line" /></div>

          <div className="presets" role="radiogroup" aria-label="Preset de bordes">
            {SHAPE_PRESETS_UI.map((p) => (
              <div
                key={p.id}
                className="preset"
                role="radio"
                aria-checked={shapePreset === p.id}
                tabIndex={0}
                onClick={() => setShapePreset(p.id)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") { e.preventDefault(); setShapePreset(p.id); }
                }}
              >
                <span className="mk"><svg viewBox="0 0 12 12"><path d="M2 6.4l2.6 2.6L10 3.4" /></svg></span>
                <span className="shape" style={{ borderRadius: p.radius }} />
                <span className="nm">{p.name}</span>
                <span className="vl">{p.label}</span>
              </div>
            ))}
          </div>
          </div>

          <div>
          <div className="sec"><h2>Tipografía</h2><span className="line" /></div>

          <div className="tbox">
            <div className="tgrid">
              <div>
                <span className="tag" style={{ color: "var(--ui-ink-mid)" }}>Familia principal</span>
                <label className="select">
                  <select
                    value={selectedFont}
                    onChange={(e) => { setSelectedFont(e.target.value); loadGoogleFont(e.target.value); }}
                    aria-label="Tipografía principal"
                  >
                    {GOOGLE_FONTS.map((font) => <option key={font} value={font}>{font}</option>)}
                  </select>
                </label>
                <ul className="facts">
                  <li><span>Fuentes disponibles</span><b className="mono">{GOOGLE_FONTS.length}</b></li>
                  <li><span>Origen</span><b>Google Fonts</b></li>
                  <li><span>Caracteres</span><b>Latin ext.</b></li>
                </ul>
              </div>
              <div className="specs">
                <div className="spec">
                  <span className="sample sz-xl" style={{ fontFamily: `"${selectedFont}", sans-serif` }}>Sistema de diseño</span>
                  <span className="meta">display · weight 700 · tracking −0.04em</span>
                </div>
                <div className="spec">
                  <span className="sample sz-lg" style={{ fontFamily: `"${selectedFont}", sans-serif` }}>Paleta semántica</span>
                  <span className="meta">título · weight 600 · tracking −0.02em</span>
                </div>
                <div className="spec">
                  <span className="sample sz-body" style={{ fontFamily: `"${selectedFont}", sans-serif` }}>
                    Así se lee un párrafo largo con la tipografía y el interlineado que va a tener tu sistema.
                  </span>
                  <span className="meta">cuerpo · weight 400 · line-height 1.6</span>
                </div>
              </div>
            </div>
          </div>

          </div>
          </div>

          <div className="close">
            <p>Vas a poder revisar y ajustar cada token antes de exportarlo.</p>
            <button type="submit" className="btn-dark btn-dark-lg" disabled={!primaryValid || !secondaryValid}>
              Generar sistema
              <span className="arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </form>

      <footer>
        <p>Diseñado por Laura Briceño Padrón · Programa AI Baufest</p>
        <p className="mono">v1.0 — 2026</p>
      </footer>
    </div>
  );
}