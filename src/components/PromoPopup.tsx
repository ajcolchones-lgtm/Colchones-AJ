import { Tag, X } from 'lucide-react';
import { useEffect } from 'react';
import { resolveAssetUrl } from '../lib/format';
import type { Promotion } from '../types';

interface PromoPopupProps {
  promotion: Promotion;
  onClose: () => void;
}

export function PromoPopup({ promotion, onClose }: PromoPopupProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={promotion.title}
      onClick={onClose}
    >
      <div className="modal-dialog promo-popup-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn modal-close"
          onClick={onClose}
          aria-label="Cerrar promoción"
        >
          <X size={18} />
        </button>

        {promotion.image_url && (
          <div className="promo-popup-media">
            <img src={resolveAssetUrl(promotion.image_url)} alt={promotion.title} />
          </div>
        )}

        <div className="promo-popup-body">
          <span className="badge badge-accent">
            <Tag size={12} />
            {promotion.badge_text || 'Promoción del día'}
          </span>
          <h2 style={{ fontSize: '1.65rem' }}>{promotion.title}</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
            {promotion.message}
          </p>

          {promotion.discount_code && (
            <div className="promo-code-box">
              <span>Código:</span>
              <strong>{promotion.discount_code}</strong>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', paddingTop: '0.35rem' }}>
            <a
              href={promotion.cta_link || '#catalogo'}
              className="btn btn-primary"
              onClick={onClose}
            >
              {promotion.cta_label || 'Ver oferta'}
            </a>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
