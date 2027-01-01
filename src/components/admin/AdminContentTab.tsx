import { Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import {
  deleteBenefit,
  deleteCategory,
  deleteFaq,
  deletePromotion,
  deleteTestimonial,
  saveBenefit,
  saveCategory,
  saveFaq,
  savePromotion,
  saveTestimonial,
  uploadMediaFile,
} from '../../lib/api';
import { slugify } from '../../lib/format';
import type { Benefit, Category, FAQ, Promotion, StoreData, Testimonial } from '../../types';
import { BENEFIT_ICON_OPTIONS, DynamicIcon } from '../DynamicIcon';

interface AdminContentTabProps {
  section: 'promotions' | 'categories' | 'extras';
  data: StoreData;
  onRefresh: () => Promise<void>;
  onToast: (message: string, isError?: boolean) => void;
}

export function AdminContentTab({ section, data, onRefresh, onToast }: AdminContentTabProps) {
  if (section === 'promotions') {
    return <PromotionsManager promotions={data.promotions} onRefresh={onRefresh} onToast={onToast} />;
  }
  if (section === 'categories') {
    return <CategoriesManager categories={data.categories} onRefresh={onRefresh} onToast={onToast} />;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <BenefitsManager benefits={data.benefits} onRefresh={onRefresh} onToast={onToast} />
      <TestimonialsManager testimonials={data.testimonials} onRefresh={onRefresh} onToast={onToast} />
      <FaqsManager faqs={data.faqs} onRefresh={onRefresh} onToast={onToast} />
    </div>
  );
}

/* ---------- Promotions ---------- */
function PromotionsManager({
  promotions,
  onRefresh,
  onToast,
}: {
  promotions: Promotion[];
  onRefresh: () => Promise<void>;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Promotion> | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    try {
      const { url } = await uploadMediaFile(file, 'promotions');
      setEditing((p) => (p ? { ...p, image_url: url } : p));
      onToast('Imagen subida.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error subiendo imagen.', true);
    }
  };

  const handleSave = async () => {
    if (!editing?.title?.trim()) {
      onToast('Escribe un título para el anuncio.', true);
      return;
    }
    setSaving(true);
    try {
      await savePromotion({
        ...editing,
        title: editing.title.trim(),
        message: editing.message?.trim() ?? '',
        badge_text: editing.badge_text?.trim() || 'Promoción del día',
        cta_label: editing.cta_label?.trim() || 'Ver oferta',
        cta_link: editing.cta_link?.trim() || '#catalogo',
        discount_code: editing.discount_code?.trim() || '',
        placement: editing.placement || 'both',
        is_active: editing.is_active ?? true,
        sort_order: editing.sort_order ?? 1,
      });
      await onRefresh();
      setEditing(null);
      onToast('Promoción guardada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando promoción.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2>Anuncios y promoción del día</h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
            Publica anuncios en la barra superior, en banner destacado o en ventana emergente.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() =>
            setEditing({
              title: '',
              message: '',
              badge_text: 'Promoción del día',
              cta_label: 'Ver oferta',
              cta_link: '#catalogo',
              discount_code: '',
              placement: 'both',
              is_active: true,
              sort_order: promotions.length + 1,
            })
          }
        >
          <Plus size={15} />
          Nueva promoción
        </button>
      </div>

      {editing && (
        <div className="order-card" style={{ background: 'var(--color-surface-alt)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{editing.id ? 'Editar promoción' : 'Crear promoción'}</strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              <X size={15} />
            </button>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Título principal del anuncio *</label>
              <input
                value={editing.title ?? ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Etiqueta corta</label>
              <input
                value={editing.badge_text ?? ''}
                onChange={(e) => setEditing({ ...editing, badge_text: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>Descripción / detalle</label>
            <textarea
              rows={2}
              value={editing.message ?? ''}
              onChange={(e) => setEditing({ ...editing, message: e.target.value })}
            />
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Dónde mostrar</label>
              <select
                value={editing.placement ?? 'both'}
                onChange={(e) =>
                  setEditing({ ...editing, placement: e.target.value as Promotion['placement'] })
                }
              >
                <option value="both">Barra superior + Banner</option>
                <option value="bar">Solo barra superior</option>
                <option value="banner">Solo banner destacado</option>
                <option value="popup">Ventana emergente (popup)</option>
              </select>
            </div>
            <div className="field">
              <label>Código de cupón (opcional)</label>
              <input
                value={editing.discount_code ?? ''}
                onChange={(e) => setEditing({ ...editing, discount_code: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Texto botón</label>
              <input
                value={editing.cta_label ?? ''}
                onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Enlace botón</label>
              <input
                value={editing.cta_link ?? '#catalogo'}
                onChange={(e) => setEditing({ ...editing, cta_link: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Imagen del banner / popup</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  value={editing.image_url ?? ''}
                  placeholder="URL o subir archivo"
                  onChange={(e) => setEditing({ ...editing, image_url: e.target.value || null })}
                />
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} />
                  <input type="file" accept="image/*" hidden onChange={handleUpload} />
                </label>
              </div>
            </div>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={editing.is_active ?? true}
              onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
            />
            Anuncio activo
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
              <Save size={14} />
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      )}

      <div className="admin-list">
        {promotions.map((p) => (
          <div key={p.id} className="admin-row-card">
            <div className="admin-row-meta">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="admin-row-title">{p.title}</span>
                <span className={`badge ${p.is_active ? 'badge-accent' : 'badge-muted'}`}>
                  {p.is_active ? 'Activa' : 'Inactiva'}
                </span>
              </div>
              <span className="admin-row-sub">
                Ubicación: {p.placement} {p.discount_code ? `· Código: ${p.discount_code}` : ''}
              </span>
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(p)}>
                <Pencil size={14} />
                Editar
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  if (!window.confirm('¿Eliminar esta promoción?')) return;
                  await deletePromotion(p.id);
                  await onRefresh();
                  onToast('Promoción eliminada.');
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Categories ---------- */
function CategoriesManager({
  categories,
  onRefresh,
  onToast,
}: {
  categories: Category[];
  onRefresh: () => Promise<void>;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  const handleSave = async () => {
    if (!editing?.name?.trim()) return;
    try {
      await saveCategory({
        ...editing,
        name: editing.name.trim(),
        slug: editing.slug?.trim() || slugify(editing.name),
        description: editing.description?.trim() ?? '',
        is_active: editing.is_active ?? true,
        sort_order: editing.sort_order ?? categories.length + 1,
      });
      await onRefresh();
      setEditing(null);
      onToast('Categoría guardada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando categoría.', true);
    }
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h2>Categorías ({categories.length})</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setEditing({ name: '', slug: '', description: '', is_active: true, sort_order: categories.length + 1 })}
        >
          <Plus size={15} />
          Nueva categoría
        </button>
      </div>

      {editing && (
        <div className="order-card" style={{ background: 'var(--color-surface-alt)' }}>
          <div className="form-grid-2">
            <div className="field">
              <label>Nombre *</label>
              <input
                value={editing.name ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
              />
            </div>
            <div className="field">
              <label>Slug</label>
              <input
                value={editing.slug ?? ''}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
              />
            </div>
          </div>
          <div className="field">
            <label>Descripción</label>
            <input
              value={editing.description ?? ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={editing.is_active ?? true}
              onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
            />
            Visible
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
              <Save size={14} />
              Guardar
            </button>
          </div>
        </div>
      )}

      <div className="admin-list">
        {categories.map((c) => (
          <div key={c.id} className="admin-row-card">
            <div className="admin-row-meta">
              <span className="admin-row-title">{c.name}</span>
              <span className="admin-row-sub">{c.description || c.slug}</span>
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(c)}>
                <Pencil size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  if (!window.confirm(`¿Eliminar categoría "${c.name}"?`)) return;
                  await deleteCategory(c.id);
                  await onRefresh();
                  onToast('Categoría eliminada.');
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Benefits ---------- */
function BenefitsManager({
  benefits,
  onRefresh,
  onToast,
}: {
  benefits: Benefit[];
  onRefresh: () => Promise<void>;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Benefit> | null>(null);

  const handleSave = async () => {
    if (!editing?.title?.trim()) return;
    await saveBenefit({
      ...editing,
      icon: editing.icon || 'ShieldCheck',
      title: editing.title.trim(),
      description: editing.description?.trim() ?? '',
      is_active: editing.is_active ?? true,
      sort_order: editing.sort_order ?? benefits.length + 1,
    });
    await onRefresh();
    setEditing(null);
    onToast('Beneficio guardado.');
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2>Beneficios y confianza</h2>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setEditing({ icon: 'ShieldCheck', title: '', description: '', is_active: true, sort_order: benefits.length + 1 })}
        >
          <Plus size={14} />
          Agregar
        </button>
      </div>

      {editing && (
        <div className="order-card" style={{ background: 'var(--color-surface-alt)' }}>
          <div className="form-grid-2">
            <div className="field">
              <label>Título</label>
              <input value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div className="field">
              <label>Ícono</label>
              <select value={editing.icon ?? 'ShieldCheck'} onChange={(e) => setEditing({ ...editing, icon: e.target.value })}>
                {BENEFIT_ICON_OPTIONS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Descripción</label>
            <input value={editing.description ?? ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>Guardar</button>
          </div>
        </div>
      )}

      <div className="admin-list">
        {benefits.map((b) => (
          <div key={b.id} className="admin-row-card">
            <div className="admin-row-left">
              <div className="benefit-icon" style={{ margin: 0 }}><DynamicIcon name={b.icon} size={18} /></div>
              <div className="admin-row-meta">
                <span className="admin-row-title">{b.title}</span>
                <span className="admin-row-sub">{b.description}</span>
              </div>
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(b)}><Pencil size={13} /></button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await deleteBenefit(b.id);
                  await onRefresh();
                  onToast('Beneficio eliminado.');
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Testimonials ---------- */
function TestimonialsManager({
  testimonials,
  onRefresh,
  onToast,
}: {
  testimonials: Testimonial[];
  onRefresh: () => Promise<void>;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Testimonial> | null>(null);

  const handleSave = async () => {
    if (!editing?.author_name?.trim() || !editing?.comment?.trim()) return;
    await saveTestimonial({
      ...editing,
      author_name: editing.author_name.trim(),
      author_location: editing.author_location?.trim() ?? '',
      rating: Math.min(5, Math.max(1, Number(editing.rating) || 5)),
      comment: editing.comment.trim(),
      is_active: editing.is_active ?? true,
      sort_order: editing.sort_order ?? testimonials.length + 1,
    });
    await onRefresh();
    setEditing(null);
    onToast('Opinión guardada.');
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2>Opiniones de clientes</h2>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setEditing({ author_name: '', author_location: '', rating: 5, comment: '', is_active: true })}
        >
          <Plus size={14} />
          Agregar
        </button>
      </div>

      {editing && (
        <div className="order-card" style={{ background: 'var(--color-surface-alt)' }}>
          <div className="form-grid-3">
            <div className="field">
              <label>Nombre</label>
              <input value={editing.author_name ?? ''} onChange={(e) => setEditing({ ...editing, author_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Ciudad</label>
              <input value={editing.author_location ?? ''} onChange={(e) => setEditing({ ...editing, author_location: e.target.value })} />
            </div>
            <div className="field">
              <label>Estrellas</label>
              <select value={editing.rating ?? 5} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} estrellas</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Comentario</label>
            <textarea rows={2} value={editing.comment ?? ''} onChange={(e) => setEditing({ ...editing, comment: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>Guardar</button>
          </div>
        </div>
      )}

      <div className="admin-list">
        {testimonials.map((t) => (
          <div key={t.id} className="admin-row-card">
            <div className="admin-row-meta">
              <span className="admin-row-title">{t.author_name} {t.author_location ? `· ${t.author_location}` : ''} ({t.rating}★)</span>
              <span className="admin-row-sub">{t.comment}</span>
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(t)}><Pencil size={13} /></button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await deleteTestimonial(t.id);
                  await onRefresh();
                  onToast('Opinión eliminada.');
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- FAQs ---------- */
function FaqsManager({
  faqs,
  onRefresh,
  onToast,
}: {
  faqs: FAQ[];
  onRefresh: () => Promise<void>;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<FAQ> | null>(null);

  const handleSave = async () => {
    if (!editing?.question?.trim() || !editing?.answer?.trim()) return;
    await saveFaq({
      ...editing,
      question: editing.question.trim(),
      answer: editing.answer.trim(),
      is_active: editing.is_active ?? true,
      sort_order: editing.sort_order ?? faqs.length + 1,
    });
    await onRefresh();
    setEditing(null);
    onToast('Pregunta guardada.');
  };

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2>Preguntas frecuentes</h2>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setEditing({ question: '', answer: '', is_active: true })}
        >
          <Plus size={14} />
          Agregar
        </button>
      </div>

      {editing && (
        <div className="order-card" style={{ background: 'var(--color-surface-alt)' }}>
          <div className="field">
            <label>Pregunta</label>
            <input value={editing.question ?? ''} onChange={(e) => setEditing({ ...editing, question: e.target.value })} />
          </div>
          <div className="field">
            <label>Respuesta</label>
            <textarea rows={2} value={editing.answer ?? ''} onChange={(e) => setEditing({ ...editing, answer: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>Guardar</button>
          </div>
        </div>
      )}

      <div className="admin-list">
        {faqs.map((f) => (
          <div key={f.id} className="admin-row-card">
            <div className="admin-row-meta">
              <span className="admin-row-title">{f.question}</span>
              <span className="admin-row-sub">{f.answer}</span>
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(f)}><Pencil size={13} /></button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await deleteFaq(f.id);
                  await onRefresh();
                  onToast('Pregunta eliminada.');
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
