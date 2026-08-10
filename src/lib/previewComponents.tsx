import type { ReactNode } from "react";

/**
 * Catálogo de la vista previa.
 *
 * Cada entrada se renderiza sola dentro de un bloque .cmp con su etiqueta y,
 * si corresponde, el radio aplicado. Agregar un componente al sistema es
 * agregar una entrada acá — no hay markup repetido en la página.
 *
 * REGLA: ningún render puede leer una variable --ui-* ni un hex literal.
 * Todo color, radio y tipografía sale de las --tk-*, que se inyectan en el
 * contenedor desde el estado.
 */
export interface PreviewComponent {
  id: string;
  label: string;
  /** Clave del objeto radius cuyo valor se muestra junto a la etiqueta. */
  radiusKey?: "button" | "input" | "card" | "badge";
  render: () => ReactNode;
}

const Check = () => (
  <svg viewBox="0 0 12 12">
    <path d="M2 6.4l2.6 2.6L10 3.4" />
  </svg>
);

const Chevron = () => (
  <svg className="tk-dd-caret" viewBox="0 0 12 12">
    <path d="M2.6 4.4l3.4 3.4 3.4-3.4" />
  </svg>
);

export const PREVIEW_COMPONENTS: PreviewComponent[] = [
  {
    id: "button",
    label: "Botón",
    radiusKey: "button",
    render: () => (
      <div className="tk-btns">
        <button type="button" className="tk-btn">Primario</button>
        <button type="button" className="tk-btn is-sec">Secundario</button>
        <button type="button" className="tk-btn is-out">Outline</button>
        <button type="button" className="tk-btn is-destr">Destructivo</button>
      </div>
    ),
  },
  {
    id: "input",
    label: "Input",
    radiusKey: "input",
    render: () => (
      <input className="tk-input" placeholder="Ingresa tu correo electrónico..." aria-label="Correo electrónico" readOnly />
    ),
  },
  {
    id: "dropdown",
    label: "Dropdown",
    radiusKey: "input",
    render: () => (
      <div className="tk-dds">
        <div className="tk-dd">
          <span className="tk-dd-lbl">Dropdown</span>
          <button type="button" className="tk-dd-field">
            <span>Figma</span>
            <Chevron />
          </button>
        </div>
        <div className="tk-dd is-open">
          <span className="tk-dd-lbl">Dropdown</span>
          <button type="button" className="tk-dd-field is-open">
            <span>Figma</span>
            <Chevron />
          </button>
          <div className="tk-dd-menu">
            <span className="tk-dd-opt">Framer</span>
            <span className="tk-dd-opt">Sketch</span>
            <span className="tk-dd-opt">InVision Studio</span>
            <span className="tk-dd-opt is-sel">Figma</span>
            <span className="tk-dd-opt">Adobe XD</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "card",
    label: "Card",
    radiusKey: "card",
    render: () => (
      <div className="tk-card">
        <h4>Título de la Tarjeta</h4>
        <p>Este componente se renderiza dinámicamente aplicando las propiedades y tokens derivados por la inteligencia artificial.</p>
      </div>
    ),
  },
  {
    id: "media-card",
    label: "Media Card",
    radiusKey: "card",
    render: () => (
      <div className="tk-mc">
        <div className="tk-mc-media" />
        <div className="tk-mc-text">
          <h4>Rediseño del portal</h4>
          <span className="sub">Fase de exploración</span>
          <p>Tres tableros de referencia listos para revisión de stakeholders antes del corte de sprint.</p>
        </div>
        <div className="tk-mc-acts">
          <button type="button" className="tk-btn is-sec">Secundario</button>
          <button type="button" className="tk-btn">Primario</button>
        </div>
      </div>
    ),
  },
  {
    id: "modal",
    label: "Modal",
    radiusKey: "card",
    render: () => (
      <div className="tk-modal">
        <svg className="tk-modal-ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <path d="M10 2.6l7.4 13H2.6z" /><path d="M10 7.6v4M10 13.6v.6" />
        </svg>
        <h4>Eliminar cuenta</h4>
        <p>Vas a eliminar tu cuenta &quot;Principal&quot;. Esta acción no se puede deshacer.</p>
        <div className="tk-btns">
          <button type="button" className="tk-btn is-out">No, mantenerla</button>
          <button type="button" className="tk-btn is-destr">Sí, eliminar</button>
        </div>
      </div>
    ),
  },
  {
    id: "badge",
    label: "Badge",
    radiusKey: "badge",
    render: () => (
      <div className="tk-badges">
        <span className="tk-badge" style={{ background: "var(--tk-success)" }}>Completado</span>
        <span className="tk-badge" style={{ background: "var(--tk-error)" }}>Error</span>
        <span className="tk-badge" style={{ background: "var(--tk-secondary)" }}>Secundario</span>
      </div>
    ),
  },
  {
    id: "toggle",
    label: "Toggle / Switch",
    render: () => (
      <div className="tk-row">
        <span className="tk-toggle on"><span className="tk-track"><i /></span>Activado</span>
        <span className="tk-toggle off"><span className="tk-track"><i /></span>Desactivado</span>
      </div>
    ),
  },
  {
    id: "check",
    label: "Checkbox & Radio",
    render: () => (
      <>
        <div className="tk-row">
          <span className="tk-check on"><span className="tk-box"><Check /></span>Opción seleccionada</span>
          <span className="tk-check"><span className="tk-box"><Check /></span>Sin seleccionar</span>
        </div>
        <div className="tk-row">
          <span className="tk-check on"><span className="tk-radio"><i /></span>Radio activo</span>
          <span className="tk-check"><span className="tk-radio"><i /></span>Radio inactivo</span>
        </div>
      </>
    ),
  },
  {
    id: "avatar",
    label: "Avatar",
    render: () => (
      <div className="tk-avs">
        <span className="tk-av" style={{ background: "var(--tk-primary)", color: "var(--tk-on-primary)" }}>LP</span>
        <span className="tk-av" style={{ background: "var(--tk-secondary)", color: "var(--tk-on-secondary)" }}>AB</span>
        <span className="tk-av" style={{ background: "var(--tk-primary-container)", color: "var(--tk-primary)" }}>CD</span>
        <span className="tk-av" style={{ background: "var(--tk-gray-200)", color: "var(--tk-gray-500)" }}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <circle cx="10" cy="7.2" r="3" />
            <path d="M4.6 16.5c.6-2.7 2.8-4.2 5.4-4.2s4.8 1.5 5.4 4.2" />
          </svg>
        </span>
      </div>
    ),
  },
  {
    id: "alert",
    label: "Alert / Notificación",
    render: () => (
      <>
        <div className="tk-alert ok">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <circle cx="10" cy="10" r="8" /><path d="M6.4 10.3l2.4 2.4 4.8-5" />
          </svg>
          <div><strong>Operación exitosa</strong><span>Los cambios se guardaron correctamente.</span></div>
        </div>
        <div className="tk-alert warn">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <path d="M10 2.6l7.4 13H2.6z" /><path d="M10 7.6v4M10 13.6v.6" />
          </svg>
          <div><strong>Atención</strong><span>Tu sesión expira en 5 minutos.</span></div>
        </div>
        <div className="tk-alert err">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <circle cx="10" cy="10" r="8" /><path d="M7.4 7.4l5.2 5.2M12.6 7.4l-5.2 5.2" />
          </svg>
          <div><strong>Error</strong><span>No se pudo procesar la solicitud.</span></div>
        </div>
      </>
    ),
  },
  {
    id: "tabs",
    label: "Tabs",
    render: () => (
      <div className="tk-tabs" role="tablist">
        <button role="tab" aria-selected="true" type="button">General</button>
        <button role="tab" aria-selected="false" type="button">Configuración</button>
        <button role="tab" aria-selected="false" type="button">Permisos</button>
      </div>
    ),
  },
  {
    id: "chip",
    label: "Tag / Chip",
    render: () => (
      <div className="tk-chips">
        <span className="tk-chip p">Diseño UX <button type="button" aria-label="Quitar Diseño UX">✕</button></span>
        <span className="tk-chip s">Frontend <button type="button" aria-label="Quitar Frontend">✕</button></span>
        <span className="tk-chip add">+ Agregar</span>
      </div>
    ),
  },
  {
    id: "progress",
    label: "Progress Bar",
    render: () => (
      <>
        <div className="tk-prog">
          <div className="top"><b>Progreso del proyecto</b><em style={{ color: "var(--tk-primary)" }}>72%</em></div>
          <div className="tk-bar"><i style={{ width: "72%", background: "var(--tk-primary)" }} /></div>
        </div>
        <div className="tk-prog">
          <div className="top"><b>Almacenamiento</b><em style={{ color: "var(--tk-success)" }}>35%</em></div>
          <div className="tk-bar"><i style={{ width: "35%", background: "var(--tk-success)" }} /></div>
        </div>
      </>
    ),
  },
  {
    id: "separator",
    label: "Separator",
    render: () => (
      <div className="tk-sep">
        Contenido de arriba
        <hr />
        Contenido de abajo
      </div>
    ),
  },
  {
    id: "tooltip",
    label: "Tooltip",
    render: () => (
      <div className="tk-tips">
        <span className="tk-tip dark">Tooltip informativo</span>
        <span className="tk-tip pri">Tooltip primario</span>
      </div>
    ),
  },
  {
    id: "skeleton",
    label: "Skeleton / Loading",
    render: () => (
      <div className="tk-skel">
        <div className="r1">
          <span className="av" />
          <span className="stackl">
            <span className="ln" style={{ width: "52%" }} />
            <span className="ln" style={{ width: "74%" }} />
          </span>
        </div>
        <span className="ln" style={{ width: "96%", display: "block", marginBottom: 9 }} />
        <span className="ln" style={{ width: "80%", display: "block" }} />
      </div>
    ),
  },
];

/**
 * Maqueta de sitio ficticio.
 *
 * No es un componente del sistema ni se exporta a Figma: es un ejemplo de
 * aplicación para que se vea cómo conviven los tokens en una pantalla real.
 * Igual que el resto de la vista previa, solo lee variables --tk-*.
 */
export const WebsitePreview = () => (
  <div className="mock">
    <div className="mock-nav">
      <span className="mock-logo">Acme</span>
      <span className="mock-links">
        <span className="on">Productos</span><span>Precios</span><span>Soporte</span>
      </span>
      <span className="mock-av">LP</span>
      <button type="button" className="mock-btn">Empezar</button>
    </div>

    <div className="mock-hero">
      <span className="mock-eyebrow">Plataforma</span>
      <h4>Todo tu equipo, en un mismo lugar</h4>
      <p>Organizá el trabajo, seguí el progreso y entregá a tiempo, sin planillas sueltas.</p>
      <div className="mock-cta">
        <button type="button" className="mock-btn">Crear cuenta</button>
        <button type="button" className="mock-btn is-out">Ver demo</button>
      </div>
    </div>

    <div className="mock-section">
      <div className="mock-section-head">
        <span className="mock-section-title">Tus proyectos</span>
        <button type="button" className="tk-dd-field mock-dd">
          <span>Ordenar: Recientes</span>
          <Chevron />
        </button>
      </div>
      <div className="mock-cards">
        <div className="mock-card">
          <div className="mock-card-top">
            <span className="mock-ico" />
            <span className="mock-badge">Activo</span>
          </div>
          <b>Rediseño del portal</b>
          <span>12 de 18 tareas completas</span>
          <div className="mock-bar"><i style={{ width: "67%" }} /></div>
        </div>

        <div className="mock-card">
          <div className="mock-card-top">
            <span className="mock-ico" />
            <span className="mock-badge warn">En pausa</span>
          </div>
          <b>Migración de datos</b>
          <span>Retomar el 12 de agosto</span>
          <div className="mock-bar"><i style={{ width: "30%", background: "var(--tk-warning)" }} /></div>
          <button type="button" className="mock-btn is-destr mock-card-action">Eliminar proyecto</button>
        </div>

        <div className="mock-card">
          <b>Equipo</b>
          <span>4 personas asignadas</span>
          <div className="mock-avs">
            <i className="a1">LP</i><i className="a2">AB</i><i className="a3">CD</i><i className="a4">+2</i>
          </div>
          <span className="mock-chip">Diseño UX</span>
        </div>
      </div>
    </div>

    <div className="mock-section is-example">
      <div className="mock-section-head">
        <span className="mock-section-title">Modal · Confirmación destructiva</span>
      </div>
      <p className="mock-section-hint">Así se ve la confirmación al eliminar un proyecto.</p>
      <div className="mock-modal-demo">
        <div className="tk-modal">
          <svg className="tk-modal-ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <path d="M10 2.6l7.4 13H2.6z" /><path d="M10 7.6v4M10 13.6v.6" />
          </svg>
          <h4>Eliminar proyecto</h4>
          <p>Vas a eliminar &quot;Migración de datos&quot;. No se puede deshacer.</p>
          <div className="tk-btns">
            <button type="button" className="tk-btn is-out">Cancelar</button>
            <button type="button" className="tk-btn is-destr">Eliminar</button>
          </div>
        </div>
      </div>
    </div>

    <div className="mock-section">
      <div className="mock-section-head">
        <span className="mock-section-title">Actualización destacada</span>
      </div>
      <div className="tk-mc">
        <div className="tk-mc-media" />
        <div className="tk-mc-text">
          <h4>Nueva versión del sistema</h4>
          <span className="sub">Notas de la versión 2.4</span>
          <p>Roles de color actualizados y nuevos componentes listos para producción.</p>
        </div>
        <div className="tk-mc-acts">
          <button type="button" className="tk-btn is-sec">Ver cambios</button>
          <button type="button" className="tk-btn">Actualizar ahora</button>
        </div>
      </div>
    </div>

    <div className="mock-foot">
      <span>© 2026 Acme</span>
      <span className="mock-dots"><i /><i /><i /></span>
    </div>
  </div>
);
