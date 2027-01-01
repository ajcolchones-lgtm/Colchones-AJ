import { Cookie, FileText, RotateCcw, Scale, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import { getDefaultLegalTexts, type LegalTabId } from '../lib/legal';
import type { SiteSettings } from '../types';

interface LegalModalProps {
  settings: SiteSettings;
  initialTab: LegalTabId;
  onClose: () => void;
  onOpenCookiePrefs?: () => void;
}

const TABS: { id: LegalTabId; label: string; icon: typeof ShieldCheck }[] = [
  { id: 'privacy', label: 'Privacidad', icon: ShieldCheck },
  { id: 'terms', label: 'Términos', icon: FileText },
  { id: 'refunds', label: 'Cambios y reembolsos', icon: RotateCcw },
  { id: 'cookies', label: 'Cookies y terceros', icon: Cookie },
  { id: 'local', label: 'Leyes e imágenes', icon: Scale },
];

export function LegalModal({
  settings,
  initialTab,
  onClose,
  onOpenCookiePrefs,
}: LegalModalProps) {
  const [tab, setTab] = useState<LegalTabId>(initialTab);
  const { requestClose, closeWithoutBack } = useOverlayHistory('legal', onClose);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  const defaults = getDefaultLegalTexts(settings);
  const privacy = settings.privacy_policy?.trim() || defaults.privacy_policy;
  const terms = settings.terms_conditions?.trim() || defaults.terms_conditions;
  const refunds = settings.refund_policy?.trim() || defaults.refund_policy;
  const cookies = settings.cookies_policy?.trim() || defaults.cookies_policy;
  const thirdParty = settings.third_party_notice?.trim() || defaults.third_party_notice;
  const localLaw = settings.local_law_notice?.trim() || defaults.local_law_notice;
  const imagesRights = settings.images_rights_notice?.trim() || defaults.images_rights_notice;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={requestClose}
    >
      <div className="modal-dialog legal-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn modal-close"
          onClick={requestClose}
          aria-label="Cerrar información legal"
        >
          <X size={18} />
        </button>

        <div className="legal-modal-header">
          <p className="section-kicker">Información legal y transparencia</p>
          <h2 id="legal-modal-title">{settings.legal_name || settings.business_name}</h2>
          <p className="legal-business-meta">
            {settings.tax_id ? `NIT/ID: ${settings.tax_id} · ` : ''}
            {settings.city && settings.city !== settings.country
              ? `${settings.city} · `
              : ''}
            {settings.country || 'Colombia'}
            {settings.email ? ` · ${settings.email}` : ''}
          </p>
        </div>

        <div className="legal-tabs" role="tablist" aria-label="Documentos legales">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`category-pill legal-tab-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="legal-modal-body" role="tabpanel">
          {tab === 'privacy' && (
            <>
              <h3>Política de privacidad y tratamiento de datos</h3>
              <p className="legal-text">{privacy}</p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <h3>Términos y condiciones de uso y compra</h3>
              <p className="legal-text">{terms}</p>
            </>
          )}

          {tab === 'refunds' && (
            <>
              <h3>Política de cambios, garantías, devoluciones y reembolsos</h3>
              <p className="legal-text">{refunds}</p>
            </>
          )}

          {tab === 'cookies' && (
            <>
              <h3>Política de cookies y almacenamiento local</h3>
              <p className="legal-text">{cookies}</p>
              {onOpenCookiePrefs && (
                <div style={{ marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      closeWithoutBack();
                      onOpenCookiePrefs();
                    }}
                  >
                    <Cookie size={14} />
                    Cambiar preferencias de cookies
                  </button>
                </div>
              )}
              <hr className="legal-divider" />
              <h3>Servicios de terceros utilizados</h3>
              <p className="legal-text">{thirdParty}</p>
            </>
          )}

          {tab === 'local' && (
            <>
              <h3>Normativa local y protección al consumidor</h3>
              <p className="legal-text">{localLaw}</p>
              <hr className="legal-divider" />
              <h3>Derechos de uso de imágenes y propiedad intelectual</h3>
              <p className="legal-text">{imagesRights}</p>
            </>
          )}
        </div>

        <div className="legal-modal-footer">
          <button type="button" className="btn btn-primary btn-sm" onClick={requestClose}>
            Entendido, cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
