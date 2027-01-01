import { RotateCcw, Save, Scale, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { saveSiteSettings } from '../../lib/api';
import { getDefaultLegalTexts } from '../../lib/legal';
import type { SiteSettings } from '../../types';

interface AdminLegalTabProps {
  settings: SiteSettings;
  onSaved: (settings: SiteSettings) => void;
  onToast: (message: string, isError?: boolean) => void;
}

export function AdminLegalTab({ settings, onSaved, onToast }: AdminLegalTabProps) {
  const defaults = getDefaultLegalTexts(settings);
  const [form, setForm] = useState({
    legal_name: settings.legal_name || settings.business_name,
    tax_id: settings.tax_id || '',
    country: settings.country || 'Colombia',
    show_cookie_banner: settings.show_cookie_banner ?? true,
    reviews_disclaimer:
      settings.reviews_disclaimer ||
      'Mostramos únicamente opiniones reales compartidas por nuestros clientes.',
    privacy_policy: settings.privacy_policy || defaults.privacy_policy,
    terms_conditions: settings.terms_conditions || defaults.terms_conditions,
    refund_policy: settings.refund_policy || defaults.refund_policy,
    cookies_policy: settings.cookies_policy || defaults.cookies_policy,
    third_party_notice: settings.third_party_notice || defaults.third_party_notice,
    local_law_notice: settings.local_law_notice || defaults.local_law_notice,
    images_rights_notice: settings.images_rights_notice || defaults.images_rights_notice,
  });
  const [saving, setSaving] = useState(false);

  const loadTemplates = () => {
    const fresh = getDefaultLegalTexts({
      ...settings,
      legal_name: form.legal_name,
      tax_id: form.tax_id,
      country: form.country,
    });
    setForm((prev) => ({
      ...prev,
      ...fresh,
    }));
    onToast('Plantillas legales actualizadas con los datos de tu negocio. Revisa y guarda.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await saveSiteSettings({
        ...settings,
        ...form,
      });
      onSaved(updated);
      onToast('Políticas legales y de cumplimiento guardadas.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al guardar políticas.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Scale size={19} />
            <h2>Datos legales del negocio</h2>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadTemplates}>
            <RotateCcw size={14} />
            Recargar plantillas base
          </button>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
          Estas plantillas están adaptadas para Colombia (Ley 1581 de 2012 y Ley 1480 de 2011).
          Personalízalas con los datos reales de tu negocio o valídalas con asesoría legal.
        </p>

        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="legal-name">Razón social o nombre del titular</label>
            <input
              id="legal-name"
              type="text"
              value={form.legal_name}
              onChange={(e) => setForm((p) => ({ ...p, legal_name: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="legal-tax-id">NIT / RUT / ID fiscal (opcional)</label>
            <input
              id="legal-tax-id"
              type="text"
              placeholder="Ej. 900.123.456-7"
              value={form.tax_id}
              onChange={(e) => setForm((p) => ({ ...p, tax_id: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="legal-country">País / jurisdicción</label>
            <input
              id="legal-country"
              type="text"
              value={form.country}
              onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
            />
          </div>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.show_cookie_banner}
            onChange={(e) => setForm((p) => ({ ...p, show_cookie_banner: e.target.checked }))}
          />
          Mostrar aviso y permiso de cookies a nuevos visitantes
        </label>

        <div className="field">
          <label htmlFor="reviews-disclaimer">Nota de transparencia en reseñas</label>
          <input
            id="reviews-disclaimer"
            type="text"
            value={form.reviews_disclaimer}
            onChange={(e) => setForm((p) => ({ ...p, reviews_disclaimer: e.target.value }))}
          />
          <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
            Importante: reemplaza los testimonios de ejemplo por opiniones reales y verificadas de
            tus clientes.
          </span>
        </div>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={19} />
          <h2>Textos legales y avisos visibles</h2>
        </div>

        <div className="field">
          <label htmlFor="privacy-policy">Política de privacidad y tratamiento de datos</label>
          <textarea
            id="privacy-policy"
            rows={7}
            value={form.privacy_policy}
            onChange={(e) => setForm((p) => ({ ...p, privacy_policy: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="terms-conditions">Términos y condiciones</label>
          <textarea
            id="terms-conditions"
            rows={7}
            value={form.terms_conditions}
            onChange={(e) => setForm((p) => ({ ...p, terms_conditions: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="refund-policy">Cambios, garantías, devoluciones y reembolsos</label>
          <textarea
            id="refund-policy"
            rows={6}
            value={form.refund_policy}
            onChange={(e) => setForm((p) => ({ ...p, refund_policy: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="cookies-policy">Política de cookies y almacenamiento local</label>
          <textarea
            id="cookies-policy"
            rows={5}
            value={form.cookies_policy}
            onChange={(e) => setForm((p) => ({ ...p, cookies_policy: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="third-party-notice">Servicios de terceros</label>
          <textarea
            id="third-party-notice"
            rows={5}
            value={form.third_party_notice}
            onChange={(e) => setForm((p) => ({ ...p, third_party_notice: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="local-law-notice">Leyes locales y autoridad de consumo</label>
          <textarea
            id="local-law-notice"
            rows={4}
            value={form.local_law_notice}
            onChange={(e) => setForm((p) => ({ ...p, local_law_notice: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="images-rights-notice">Derechos de uso de imágenes</label>
          <textarea
            id="images-rights-notice"
            rows={4}
            value={form.images_rights_notice}
            onChange={(e) => setForm((p) => ({ ...p, images_rights_notice: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Guardando…' : 'Guardar políticas legales'}
          </button>
        </div>
      </div>
    </form>
  );
}
