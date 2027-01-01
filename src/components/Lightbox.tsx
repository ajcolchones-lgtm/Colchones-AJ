import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import { resolveAssetUrl } from '../lib/format';
import type { ProductImage } from '../types';

interface LightboxProps {
  images: ProductImage[];
  initialIndex: number;
  productName: string;
  onClose: () => void;
}

export function Lightbox({ images, initialIndex, productName, onClose }: LightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const { requestClose } = useOverlayHistory('lightbox', onClose);

  const current = images[index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setZoomed(false);
        setIndex((i) => (i + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setZoomed(false);
        setIndex((i) => (i - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [images.length, requestClose]);

  if (!current) return null;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Galería de ${productName}`}
      onClick={requestClose}
    >
      <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
        <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
          {productName} · {index + 1} / {images.length}
        </span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="lightbox-btn"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? 'Alejar imagen' : 'Acercar imagen'}
          >
            {zoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
            <span>{zoomed ? 'Alejar' : 'Zoom'}</span>
          </button>
          <button
            type="button"
            className="lightbox-btn"
            onClick={requestClose}
            aria-label="Cerrar visor"
          >
            <X size={16} />
            <span>Cerrar</span>
          </button>
        </div>
      </div>

      <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
        {images.length > 1 && (
          <button
            type="button"
            className="gallery-nav prev"
            onClick={() => {
              setZoomed(false);
              setIndex((i) => (i - 1 + images.length) % images.length);
            }}
            aria-label="Foto anterior"
          >
            <ChevronLeft size={20} />
          </button>
        )}

        <img
          src={resolveAssetUrl(current.url)}
          alt={current.alt || productName}
          className={zoomed ? 'zoomed' : undefined}
          onClick={() => setZoomed((z) => !z)}
        />

        {images.length > 1 && (
          <button
            type="button"
            className="gallery-nav next"
            onClick={() => {
              setZoomed(false);
              setIndex((i) => (i + 1) % images.length);
            }}
            aria-label="Foto siguiente"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>

      {current.alt && <p className="lightbox-caption">{current.alt}</p>}
    </div>
  );
}
