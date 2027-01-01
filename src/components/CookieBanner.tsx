import { Cookie, Settings2, X } from 'lucide-react';
import { useState } from 'react';
import type { CookiePreferences } from '../lib/legal';

interface CookieBannerProps {
  initialPrefs: CookiePreferences | null;
  forceOpen?: boolean;
  onSave: (prefs: { preferences: boolean; analytics: boolean }) => void;
  onOpenPolicy: () => void;
  onClose?: () => void;
}

export function CookieBanner({
  initialPrefs,
  forceOpen = false,
  onSave,
  onOpenPolicy,
  onClose,
}: CookieBannerProps) {
  const [configuring, setConfiguring] = useState(forceOpen);
  const [preferences, setPreferences] = useState(initialPrefs?.preferences ?? true);
  const [analytics, setAnalytics] = useState(initialPrefs?.analytics ?? false);

  return (
    <aside
      className="cookie-banner"
      role="region"
      aria-label="Aviso y preferencias de cookies"
    >
      <div className="cookie-banner-inner">
        <div className="cookie-copy">
          <div className="cookie-title-row">
            <Cookie size={18} aria-hidden="true" />
            <strong>Privacidad y cookies</strong>
            {forceOpen && onClose && (
              <button
                type="button"
                className="cookie-close-btn"
                onClick={onClose}
                aria-label="Cerrar preferencias de cookies"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <p>
            Usamos únicamente almacenamiento esencial para tu carrito y tus preferencias de
            pantalla. <strong>No activamos analítica ni publicidad</strong> sin tu permiso.{' '}
            <button type="button" className="inline-link-btn" onClick={onOpenPolicy}>
              Ver política de cookies y terceros
            </button>
            .
          </p>
        </div>

        {configuring && (
          <div className="cookie-options">
            <label className="cookie-option">
              <input type="checkbox" checked disabled />
              <span>
                <strong>Esenciales (siempre activas)</strong> — Carrito de compras y tu elección de
                cookies.
              </span>
            </label>
            <label className="cookie-option">
              <input
                type="checkbox"
                checked={preferences}
                onChange={(e) => setPreferences(e.target.checked)}
              />
              <span>
                <strong>Preferencias de interfaz</strong> — Recuerda si prefieres modo claro u
                oscuro.
              </span>
            </label>
            <label className="cookie-option">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              <span>
                <strong>Analítica (opcional)</strong> — Actualmente no hay rastreadores cargados;
                desactivada por defecto.
              </span>
            </label>
          </div>
        )}

        <div className="cookie-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSave({ preferences: false, analytics: false })}
          >
            Solo necesarias
          </button>

          {configuring ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onSave({ preferences, analytics })}
            >
              Guardar selección
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfiguring(true)}
            >
              <Settings2 size={15} />
              Configurar
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSave({ preferences: true, analytics: true })}
          >
            Aceptar todas
          </button>
        </div>
      </div>
    </aside>
  );
}
