import { Save, Sparkles, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { getAiStatus } from '../../lib/ai';
import { saveSiteSettings, uploadMediaFile } from '../../lib/api';
import { resolveAssetUrl, sanitizeWhatsappNumber } from '../../lib/format';
import type { SiteSettings } from '../../types';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  onSaved: (settings: SiteSettings) => void;
  onToast: (message: string, isError?: boolean) => void;
}

export function AdminSettingsTab({ settings, onSaved, onToast }: AdminSettingsTabProps) {
  const [form, setForm] = useState<SiteSettings>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo' | 'hero' | null>(null);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string } | null>(null);

  useEffect(() => {
    void getAiStatus().then(setAiStatus);
  }, []);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'logo' | 'hero'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const { url } = await uploadMediaFile(file, 'brand');
      if (field === 'logo') set('logo_url', url);
      else set('hero_image_url', url);
      onToast('Imagen subida correctamente. Recuerda guardar cambios.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al subir la imagen.', true);
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanWa = sanitizeWhatsappNumber(form.whatsapp_number);
      const updated = await saveSiteSettings({
        ...form,
        whatsapp_number: cleanWa,
      });
      setForm(updated);
      onSaved(updated);
      onToast('Configuración general guardada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al guardar configuración.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="admin-card">
        <h2>Identidad del negocio</h2>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
          Cambia el nombre, logo, moneda y datos para adaptar la página a cualquier negocio.
        </p>

        <div className="form-grid-2">
          <div className="field">
            <label>Nombre del negocio</label>
            <input
              type="text"
              required
              value={form.business_name}
              onChange={(e) => set('business_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Eslogan corto</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => set('tagline', e.target.value)}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Logo (opcional)</label>
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="URL del logo o sube un archivo"
                value={form.logo_url ?? ''}
                onChange={(e) => set('logo_url', e.target.value || null)}
              />
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                {uploadingField === 'logo' ? 'Subiendo…' : 'Subir'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleUpload(e, 'logo')}
                />
              </label>
            </div>
            {form.logo_url && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.35rem' }}>
                <img
                  src={resolveAssetUrl(form.logo_url)}
                  alt="Vista previa logo"
                  style={{ width: 46, height: 46, objectFit: 'contain', borderRadius: 8, background: 'var(--color-surface-alt)', padding: 4 }}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => set('logo_url', null)}
                >
                  Quitar logo
                </button>
              </div>
            )}
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label>Código de moneda</label>
              <select
                value={form.currency_code}
                onChange={(e) => set('currency_code', e.target.value)}
              >
                <option value="COP">COP — Peso colombiano</option>
                <option value="USD">USD — Dólar</option>
                <option value="MXN">MXN — Peso mexicano</option>
                <option value="EUR">EUR — Euro</option>
                <option value="PEN">PEN — Sol peruano</option>
              </select>
            </div>
            <div className="field">
              <label>Símbolo</label>
              <input
                type="text"
                value={form.currency_symbol}
                onChange={(e) => set('currency_symbol', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>WhatsApp y contacto</h2>
        <div className="form-grid-2">
          <div className="field">
            <label>Número de WhatsApp (con código de país)</label>
            <input
              type="text"
              required
              placeholder="573043594891"
              value={form.whatsapp_number}
              onChange={(e) => set('whatsapp_number', e.target.value)}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              Para Colombia usa 57 + número (ej. 573043594891).
            </span>
          </div>
          <div className="field">
            <label>Teléfono visible en la página</label>
            <input
              type="text"
              value={form.phone_display}
              onChange={(e) => set('phone_display', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Correo de contacto</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Ciudad / país</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => set('city', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Dirección o cobertura</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Horario de atención</label>
            <input
              type="text"
              value={form.schedule}
              onChange={(e) => set('schedule', e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label>Saludo inicial en mensajes de pedido por WhatsApp</label>
          <input
            type="text"
            value={form.whatsapp_greeting}
            onChange={(e) => set('whatsapp_greeting', e.target.value)}
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.show_floating_whatsapp}
            onChange={(e) => set('show_floating_whatsapp', e.target.checked)}
          />
          Mostrar botón flotante de WhatsApp
        </label>
      </div>

      <div className="admin-card">
        <h2>Portada principal (Hero)</h2>
        <div className="form-grid-2">
          <div className="field">
            <label>Etiqueta superior</label>
            <input
              type="text"
              value={form.hero_badge}
              onChange={(e) => set('hero_badge', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Texto botón principal</label>
            <input
              type="text"
              value={form.hero_cta_label}
              onChange={(e) => set('hero_cta_label', e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label>Título principal</label>
          <input
            type="text"
            required
            value={form.hero_title}
            onChange={(e) => set('hero_title', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Subtítulo</label>
          <textarea
            rows={2}
            value={form.hero_subtitle}
            onChange={(e) => set('hero_subtitle', e.target.value)}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Texto botón secundario (promoción)</label>
            <input
              type="text"
              value={form.hero_secondary_cta_label}
              onChange={(e) => set('hero_secondary_cta_label', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Imagen principal de portada</label>
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="URL o sube una foto"
                value={form.hero_image_url ?? ''}
                onChange={(e) => set('hero_image_url', e.target.value || null)}
              />
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                {uploadingField === 'hero' ? 'Subiendo…' : 'Subir'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleUpload(e, 'hero')}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Sección Nosotros, pie de página y redes</h2>
        <div className="field">
          <label>Título sección Nosotros (déjalo vacío para ocultarla)</label>
          <input
            type="text"
            value={form.about_title}
            onChange={(e) => set('about_title', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Texto sección Nosotros</label>
          <textarea
            rows={3}
            value={form.about_body}
            onChange={(e) => set('about_body', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Texto pie de página</label>
          <input
            type="text"
            value={form.footer_text}
            onChange={(e) => set('footer_text', e.target.value)}
          />
        </div>
        <div className="form-grid-3">
          <div className="field">
            <label>Instagram URL</label>
            <input
              type="url"
              placeholder="https://instagram.com/..."
              value={form.instagram_url}
              onChange={(e) => set('instagram_url', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Facebook URL</label>
            <input
              type="url"
              placeholder="https://facebook.com/..."
              value={form.facebook_url}
              onChange={(e) => set('facebook_url', e.target.value)}
            />
          </div>
          <div className="field">
            <label>TikTok URL</label>
            <input
              type="url"
              placeholder="https://tiktok.com/@..."
              value={form.tiktok_url}
              onChange={(e) => set('tiktok_url', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Sparkles size={18} aria-hidden="true" />
            <h2>Asistente IA para clientes y publicaciones</h2>
          </div>
          {aiStatus && (
            <span className={`badge ${aiStatus.configured ? 'badge-dark' : 'badge-muted'}`}>
              {aiStatus.configured ? `Gemini activo (${aiStatus.model})` : 'Modo catálogo · falta clave IA'}
            </span>
          )}
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
          {aiStatus?.configured
            ? 'Tu asistente usa Gemini con visión para describir imágenes, redactar publicaciones y responder dudas del catálogo en vivo.'
            : 'El chat de clientes ya funciona usando tu catálogo real. Para activar respuestas avanzadas y lectura de imágenes con Gemini, agrega el secreto GEMINI_API_KEY en Supabase → Edge Functions → Secrets.'}
        </p>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.show_ai_chat !== false}
            onChange={(e) => set('show_ai_chat', e.target.checked)}
          />
          Mostrar botón flotante de ayuda IA a los clientes
        </label>

        <div className="form-grid-2">
          <div className="field">
            <label>Nombre del asistente</label>
            <input
              type="text"
              value={form.ai_assistant_name ?? 'Asistente AJ'}
              onChange={(e) => set('ai_assistant_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Mensaje de bienvenida</label>
            <input
              type="text"
              value={
                form.ai_welcome_message ??
                '¡Hola! Pregúntame por productos, medidas, precios, promociones o envíos.'
              }
              onChange={(e) => set('ai_welcome_message', e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Guardando…' : 'Guardar configuración'}
          </button>
        </div>
      </div>
    </form>
  );
}
