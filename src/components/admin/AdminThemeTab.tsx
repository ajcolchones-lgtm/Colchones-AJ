import { Check, Palette, RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';
import { saveSiteSettings } from '../../lib/api';
import { DEFAULT_THEME, FONT_PAIRINGS, THEME_PRESETS } from '../../lib/theme';
import type { FontPairing, SiteSettings, ThemeConfig } from '../../types';

interface AdminThemeTabProps {
  settings: SiteSettings;
  onPreviewTheme: (theme: ThemeConfig) => void;
  onSaved: (settings: SiteSettings) => void;
  onToast: (message: string, isError?: boolean) => void;
}

const COLOR_GROUPS: {
  title: string;
  items: { key: keyof ThemeConfig; label: string }[];
}[] = [
  {
    title: 'Marca y botones',
    items: [
      { key: 'primary', label: 'Color principal' },
      { key: 'primaryHover', label: 'Principal (hover)' },
      { key: 'buttonText', label: 'Texto en botones' },
      { key: 'secondary', label: 'Color secundario' },
      { key: 'accent', label: 'Acento y ofertas' },
      { key: 'whatsappColor', label: 'Botón WhatsApp' },
    ],
  },
  {
    title: 'Fondos y textos',
    items: [
      { key: 'bg', label: 'Fondo general' },
      { key: 'surface', label: 'Fondo tarjetas / modales' },
      { key: 'surfaceAlt', label: 'Fondo alterno y marco fotos' },
      { key: 'text', label: 'Texto principal' },
      { key: 'textMuted', label: 'Texto secundario' },
      { key: 'border', label: 'Líneas y bordes' },
    ],
  },
  {
    title: 'Encabezado, anuncios y pie',
    items: [
      { key: 'announcementBg', label: 'Fondo barra de anuncio' },
      { key: 'announcementText', label: 'Texto barra de anuncio' },
      { key: 'headerBg', label: 'Fondo encabezado' },
      { key: 'headerText', label: 'Texto encabezado' },
      { key: 'footerBg', label: 'Fondo pie de página' },
      { key: 'footerText', label: 'Texto pie de página' },
    ],
  },
];

export function AdminThemeTab({
  settings,
  onPreviewTheme,
  onSaved,
  onToast,
}: AdminThemeTabProps) {
  const [theme, setTheme] = useState<ThemeConfig>({ ...settings.theme });
  const [saving, setSaving] = useState(false);

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    const next = { ...theme, ...patch };
    setTheme(next);
    onPreviewTheme(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await saveSiteSettings({ ...settings, theme });
      onSaved(updated);
      onToast('Colores y tipografía guardados para toda la página.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo guardar el tema.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <h2>Paletas rápidas con un clic</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
              Aplica una combinación profesional y luego ajusta cada color si quieres.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => updateTheme({ ...DEFAULT_THEME })}
            >
              <RotateCcw size={14} />
              Restaurar original
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving}
            >
              <Save size={14} />
              {saving ? 'Guardando…' : 'Guardar colores'}
            </button>
          </div>
        </div>

        <div className="presets-grid">
          {THEME_PRESETS.map((preset) => {
            const isMatch =
              theme.primary.toLowerCase() === preset.theme.primary.toLowerCase() &&
              theme.bg.toLowerCase() === preset.theme.bg.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                className="preset-card"
                onClick={() => updateTheme({ ...preset.theme })}
                style={{
                  borderColor: isMatch ? 'var(--color-primary)' : undefined,
                }}
              >
                <div className="preset-swatches">
                  {[
                    preset.theme.bg,
                    preset.theme.primary,
                    preset.theme.secondary,
                    preset.theme.accent,
                  ].map((color, idx) => (
                    <span
                      key={idx}
                      className="preset-swatch"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  {isMatch && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        display: 'inline-flex',
                        alignItems: 'center',
                        color: 'var(--color-primary)',
                      }}
                    >
                      <Check size={16} />
                    </span>
                  )}
                </div>
                <span className="preset-name">{preset.name}</span>
                <span className="preset-sub">{preset.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="admin-card">
        <h2>Tipografía y modo predeterminado</h2>
        <div className="presets-grid">
          {(Object.keys(FONT_PAIRINGS) as FontPairing[]).map((key) => {
            const f = FONT_PAIRINGS[key];
            const active = theme.fontPairing === key;
            return (
              <button
                key={key}
                type="button"
                className="preset-card"
                style={{ borderColor: active ? 'var(--color-primary)' : undefined }}
                onClick={() => updateTheme({ fontPairing: key })}
              >
                <span
                  style={{
                    fontFamily: f.display,
                    fontSize: '1.25rem',
                    fontWeight: 600,
                  }}
                >
                  {f.label}
                </span>
                <span className="preset-sub">{f.description}</span>
              </button>
            );
          })}
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={theme.darkModeDefault}
            onChange={(e) => updateTheme({ darkModeDefault: e.target.checked })}
          />
          Iniciar la tienda en modo oscuro por defecto
        </label>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Palette size={19} />
          <h2>Personalizar cada color de la página</h2>
        </div>

        {COLOR_GROUPS.map((group) => (
          <div key={group.title} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <h3
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.84rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--color-text-muted)',
              }}
            >
              {group.title}
            </h3>
            <div className="color-fields-grid">
              {group.items.map(({ key, label }) => {
                const value = String(theme[key] ?? '#000000');
                return (
                  <div key={key} className="field">
                    <label>{label}</label>
                    <div className="color-input-row">
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
                        onChange={(e) => updateTheme({ [key]: e.target.value })}
                        aria-label={label}
                      />
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => updateTheme({ [key]: e.target.value })}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={16} />
            {saving ? 'Guardando…' : 'Guardar todos los colores'}
          </button>
        </div>
      </div>
    </div>
  );
}
