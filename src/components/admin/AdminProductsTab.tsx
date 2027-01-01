import {
  ArrowLeft,
  ArrowRight,
  Copy,
  ImagePlus,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  describeImageWithAi,
  generateProductCopyWithAi,
  type GeneratedPostResult,
} from '../../lib/ai';
import {
  addProductImage,
  deleteProduct,
  deleteProductImage,
  replaceProductVariants,
  saveProduct,
  setPrimaryProductImage,
  updateProductImageAlt,
  updateProductImageOrder,
  uploadMediaFile,
} from '../../lib/api';
import { formatCurrency, resolveAssetUrl, slugify } from '../../lib/format';
import type { Category, Product, ProductImage, SiteSettings } from '../../types';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onToast: (message: string, isError?: boolean) => void;
}

interface VariantDraft {
  label: string;
  price: string;
  compare_at_price: string;
  in_stock: boolean;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  category_id: string;
  short_description: string;
  description: string;
  price: string;
  compare_at_price: string;
  badge: string;
  sku: string;
  is_featured: boolean;
  is_active: boolean;
  in_stock: boolean;
  sort_order: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  category_id: '',
  short_description: '',
  description: '',
  price: '',
  compare_at_price: '',
  badge: '',
  sku: '',
  is_featured: false,
  is_active: true,
  in_stock: true,
  sort_order: '0',
};

export function AdminProductsTab({
  products,
  categories,
  settings,
  onRefresh,
  onToast,
}: AdminProductsTabProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [pendingFiles, setPendingFiles] = useState<{ file: File; preview: string }[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState('');
  const [aiTone, setAiTone] = useState<'profesional' | 'cercano' | 'oferta'>('cercano');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiImageLoadingId, setAiImageLoadingId] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<GeneratedPostResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const fmt = (n: number) =>
    formatCurrency(n, settings.currency_code, settings.currency_symbol);

  const handleGenerateCopy = async () => {
    if (!form.name.trim()) {
      onToast('Escribe primero el nombre del producto.', true);
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const catName = categories.find((c) => c.id === form.category_id)?.name ?? '';
      const primaryImg = images.find((i) => i.is_primary) ?? images[0];
      const variantSummary = variants
        .filter((v) => v.label.trim())
        .map((v) => `${v.label}: ${fmt(Number(v.price) || 0)}`)
        .join(', ');

      const result = await generateProductCopyWithAi({
        imageUrl: primaryImg?.url,
        productName: form.name.trim(),
        categoryName: catName,
        businessName: settings.business_name,
        price: form.price ? fmt(Number(form.price)) : '',
        compareAtPrice: form.compare_at_price ? fmt(Number(form.compare_at_price)) : '',
        variants: variantSummary,
        shortDescription: form.short_description,
        tone: aiTone,
      });
      setAiDraft(result);
      onToast('Descripciones y publicación generadas con IA.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo generar con IA.';
      setAiError(msg);
      onToast(msg, true);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDescribeSingleImage = async (img: ProductImage) => {
    setAiImageLoadingId(img.id);
    setAiError(null);
    try {
      const catName = categories.find((c) => c.id === form.category_id)?.name ?? '';
      const result = await describeImageWithAi({
        imageUrl: img.url,
        productName: form.name.trim(),
        categoryName: catName,
      });
      setImages((prev) =>
        prev.map((item) => (item.id === img.id ? { ...item, alt: result.alt } : item))
      );
      await updateProductImageAlt(img.id, result.alt);
      if (result.caption) {
        setAiDraft((prev) => ({
          alt: result.alt,
          short_description: prev?.short_description || result.caption,
          description: prev?.description || form.description,
          social_post: prev?.social_post || `${result.caption}\n\nPídelo por WhatsApp: ${settings.phone_display}`,
        }));
      }
      onToast('Texto ALT generado con IA y guardado.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo describir la imagen.';
      setAiError(msg);
      onToast(msg, true);
    } finally {
      setAiImageLoadingId(null);
    }
  };

  const handleCopySocialPost = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('Publicación copiada al portapapeles.');
    } catch {
      onToast('Selecciona y copia el texto manualmente.', true);
    }
  };

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ?? '',
      sort_order: String(products.length + 1),
    });
    setImages([]);
    setPendingFiles([]);
    setVariants([]);
    setNewImageUrl('');
    setAiDraft(null);
    setAiError(null);
    setEditing(true);
  };

  const openEdit = (p: Product) => {
    setAiDraft(null);
    setAiError(null);
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category_id: p.category_id ?? '',
      short_description: p.short_description,
      description: p.description,
      price: String(p.price),
      compare_at_price: p.compare_at_price !== null ? String(p.compare_at_price) : '',
      badge: p.badge,
      sku: p.sku,
      is_featured: p.is_featured,
      is_active: p.is_active,
      in_stock: p.in_stock,
      sort_order: String(p.sort_order),
    });
    setImages([...(p.product_images ?? [])]);
    setPendingFiles([]);
    setVariants(
      (p.product_variants ?? []).map((v) => ({
        label: v.label,
        price: String(v.price),
        compare_at_price: v.compare_at_price !== null ? String(v.compare_at_price) : '',
        in_stock: v.in_stock,
      }))
    );
    setNewImageUrl('');
    setEditing(true);
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    if (form.id) {
      setUploading(true);
      try {
        const added: ProductImage[] = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const { url, path } = await uploadMediaFile(file, 'products');
          const img = await addProductImage({
            product_id: form.id,
            url,
            storage_path: path,
            alt: form.name,
            is_primary: images.length === 0 && i === 0,
            sort_order: images.length + i + 1,
          });
          added.push(img);
        }
        setImages((prev) => [...prev, ...added]);
        await onRefresh();
        onToast(`${added.length} foto(s) agregada(s).`);
      } catch (err) {
        onToast(err instanceof Error ? err.message : 'Error subiendo fotos.', true);
      } finally {
        setUploading(false);
        e.target.value = '';
      }
    } else {
      const staged = files.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      setPendingFiles((prev) => [...prev, ...staged]);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = async () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!form.id) {
      onToast('Primero guarda el producto para agregar URLs de imagen adicionales.', true);
      return;
    }
    try {
      const img = await addProductImage({
        product_id: form.id,
        url: trimmed,
        storage_path: null,
        alt: form.name,
        is_primary: images.length === 0,
        sort_order: images.length + 1,
      });
      setImages((prev) => [...prev, img]);
      setNewImageUrl('');
      await onRefresh();
      onToast('Foto agregada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error agregando URL.', true);
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    if (!form.id) return;
    try {
      await setPrimaryProductImage(form.id, imageId);
      setImages((prev) =>
        prev
          .map((img) => ({ ...img, is_primary: img.id === imageId }))
          .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
      );
      await onRefresh();
      onToast('Foto principal actualizada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error actualizando foto.', true);
    }
  };

  const handleMoveImage = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    const ordered = next.map((img, i) => ({ ...img, sort_order: i + 1 }));
    setImages(ordered);
    try {
      await updateProductImageOrder(ordered.map((img) => ({ id: img.id, sort_order: img.sort_order })));
      await onRefresh();
    } catch {
      onToast('No se pudo reordenar la foto.', true);
    }
  };

  const handleRemoveImage = async (img: ProductImage) => {
    if (!window.confirm('¿Eliminar esta foto del producto?')) return;
    try {
      await deleteProductImage(img);
      setImages((prev) => prev.filter((item) => item.id !== img.id));
      await onRefresh();
      onToast('Foto eliminada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const basePrice = Number(form.price);
    if (!form.name.trim() || !Number.isFinite(basePrice) || basePrice < 0) {
      onToast('Ingresa un nombre y un precio válido.', true);
      return;
    }

    setSaving(true);
    try {
      const slug = form.slug.trim() || `${slugify(form.name)}-${Math.random().toString(36).slice(2, 5)}`;
      const saved = await saveProduct({
        id: form.id,
        name: form.name.trim(),
        slug,
        category_id: form.category_id || null,
        short_description: form.short_description.trim(),
        description: form.description.trim(),
        price: basePrice,
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        badge: form.badge.trim(),
        sku: form.sku.trim(),
        is_featured: form.is_featured,
        is_active: form.is_active,
        in_stock: form.in_stock,
        sort_order: Number(form.sort_order) || 0,
      });

      // Upload staged files for newly created product
      if (pendingFiles.length > 0) {
        for (let i = 0; i < pendingFiles.length; i++) {
          const { file, preview } = pendingFiles[i];
          const { url, path } = await uploadMediaFile(file, 'products');
          await addProductImage({
            product_id: saved.id,
            url,
            storage_path: path,
            alt: saved.name,
            is_primary: images.length === 0 && i === 0,
            sort_order: images.length + i + 1,
          });
          URL.revokeObjectURL(preview);
        }
        setPendingFiles([]);
      }

      // Replace variants
      const validVariants = variants
        .filter((v) => v.label.trim() && Number.isFinite(Number(v.price)))
        .map((v, idx) => ({
          label: v.label.trim(),
          price: Number(v.price),
          compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
          in_stock: v.in_stock,
          sort_order: idx + 1,
        }));
      await replaceProductVariants(saved.id, validVariants);

      await onRefresh();
      setEditing(false);
      onToast(form.id ? 'Producto actualizado.' : 'Producto creado correctamente.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando el producto.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!window.confirm(`¿Eliminar "${p.name}" y todas sus fotos?`)) return;
    try {
      await deleteProduct(p.id);
      await onRefresh();
      onToast('Producto eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  };

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  if (editing) {
    return (
      <form onSubmit={handleSave} className="admin-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2>{form.id ? 'Editar producto' : 'Nuevo producto'}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
            <X size={16} />
            Cancelar
          </button>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Nombre del producto *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                  slug: prev.id ? prev.slug : slugify(e.target.value),
                }))
              }
            />
          </div>
          <div className="field">
            <label>Categoría</label>
            <select
              value={form.category_id}
              onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
            >
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label>Precio base *</label>
            <input
              type="number"
              min="0"
              step="100"
              required
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Precio anterior (opcional, muestra % OFF)</label>
            <input
              type="number"
              min="0"
              step="100"
              value={form.compare_at_price}
              onChange={(e) => setForm((p) => ({ ...p, compare_at_price: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Etiqueta (Nuevo, Oferta, Más vendido…)</label>
            <input
              type="text"
              value={form.badge}
              onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label>Referencia / SKU</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>Slug URL</label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
            />
          </div>
          <div className="field">
            <label>Orden</label>
            <input
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))}
            />
          </div>
        </div>

        {/* AI Copywriter & Social Post Studio */}
        <div
          style={{
            padding: '1.1rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface-alt)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Sparkles size={17} aria-hidden="true" />
              <strong style={{ fontSize: '0.94rem' }}>
                Asistente IA para descripciones y publicaciones
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <select
                className="sort-select"
                style={{ padding: '0.42rem 0.75rem', fontSize: '0.8rem' }}
                aria-label="Tono de redacción"
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value as 'profesional' | 'cercano' | 'oferta')}
              >
                <option value="cercano">Tono: Cercano</option>
                <option value="profesional">Tono: Profesional</option>
                <option value="oferta">Tono: Oferta</option>
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={aiLoading}
                onClick={handleGenerateCopy}
              >
                <Sparkles size={14} />
                {aiLoading ? 'Redactando…' : 'Generar con IA'}
              </button>
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            Analiza la foto principal y los datos del producto para sugerir la descripción de la
            tarjeta, el texto completo, el ALT accesible y una publicación lista para Instagram,
            Facebook o WhatsApp.
          </p>

          {aiError && <div className="admin-alert" role="alert">{aiError}</div>}

          {aiDraft && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', paddingTop: '0.25rem' }}>
              {aiDraft.short_description && (
                <div className="field">
                  <label>Sugerencia de descripción corta</label>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      readOnly
                      value={aiDraft.short_description}
                      style={{ background: 'var(--color-surface)' }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setForm((p) => ({ ...p, short_description: aiDraft.short_description }));
                        onToast('Descripción corta aplicada.');
                      }}
                    >
                      Usar
                    </button>
                  </div>
                </div>
              )}

              {aiDraft.description && (
                <div className="field">
                  <label>Sugerencia de descripción completa</label>
                  <textarea
                    rows={3}
                    readOnly
                    value={aiDraft.description}
                    style={{ background: 'var(--color-surface)' }}
                  />
                  <div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setForm((p) => ({ ...p, description: aiDraft.description }));
                        onToast('Descripción completa aplicada.');
                      }}
                    >
                      Usar descripción completa
                    </button>
                  </div>
                </div>
              )}

              {aiDraft.social_post && (
                <div className="field">
                  <label>Publicación lista para redes (Instagram / Facebook / WhatsApp)</label>
                  <textarea
                    rows={5}
                    value={aiDraft.social_post}
                    onChange={(e) =>
                      setAiDraft((prev) =>
                        prev ? { ...prev, social_post: e.target.value } : prev
                      )
                    }
                    style={{ background: 'var(--color-surface)' }}
                  />
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleCopySocialPost(aiDraft.social_post)}
                    >
                      <Copy size={14} />
                      Copiar publicación
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setForm((p) => ({
                          ...p,
                          short_description: aiDraft.short_description || p.short_description,
                          description: aiDraft.description || p.description,
                        }));
                        onToast('Descripciones aplicadas al producto. Recuerda guardar.');
                      }}
                    >
                      Aplicar descripciones al producto
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="field">
          <label>Descripción corta (visible en la tarjeta)</label>
          <input
            type="text"
            value={form.short_description}
            onChange={(e) => setForm((p) => ({ ...p, short_description: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>Descripción completa (visible al abrir el producto)</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            Visible en la tienda
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.in_stock}
              onChange={(e) => setForm((p) => ({ ...p, in_stock: e.target.checked }))}
            />
            Disponible (con stock)
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
            />
            Destacado
          </label>
        </div>

        {/* Multi-image manager */}
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div>
            <h2>Fotos del producto (múltiples imágenes)</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
              Todas se mostrarán completas sin recortes. Sube únicamente fotos propias o con
              licencia de uso y describe cada imagen (texto ALT) para accesibilidad.
            </p>
          </div>

          <label className="upload-dropzone">
            <ImagePlus size={24} />
            <strong>{uploading ? 'Subiendo imágenes…' : 'Haz clic para subir una o varias fotos'}</strong>
            <span style={{ fontSize: '0.78rem' }}>JPG, PNG o WebP (máx. 10 MB cada una)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              disabled={uploading}
              onChange={handleFilesSelected}
            />
          </label>

          {form.id && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="url"
                placeholder="O pega la URL directa de una imagen…"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                style={{
                  flex: '1 1 240px',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-bg)',
                }}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddImageUrl}>
                <Plus size={14} />
                Añadir URL
              </button>
            </div>
          )}

          {(images.length > 0 || pendingFiles.length > 0) && (
            <div className="media-manager-grid">
              {images.map((img, idx) => (
                <div key={img.id} className={`media-tile ${img.is_primary ? 'primary' : ''}`}>
                  <div className="media-tile-img">
                    <img src={resolveAssetUrl(img.url)} alt={img.alt || form.name} />
                  </div>
                  <div style={{ padding: '0.35rem 0.45rem', borderTop: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <input
                      type="text"
                      aria-label={`Texto ALT foto ${idx + 1}`}
                      placeholder="Descripción ALT…"
                      value={img.alt}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((item) =>
                            item.id === img.id ? { ...item, alt: e.target.value } : item
                          )
                        )
                      }
                      onBlur={async (e) => {
                        try {
                          await updateProductImageAlt(img.id, e.target.value);
                          onToast('Texto ALT guardado.');
                        } catch {
                          onToast('No se pudo guardar el texto ALT.', true);
                        }
                      }}
                      style={{
                        width: '100%',
                        fontSize: '0.72rem',
                        padding: '0.28rem 0.4rem',
                        borderRadius: 6,
                        border: '1px solid var(--color-border)',
                        background: 'var(--color-bg)',
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', padding: '0.28rem 0.45rem', fontSize: '0.72rem' }}
                      disabled={aiImageLoadingId === img.id}
                      onClick={() => handleDescribeSingleImage(img)}
                    >
                      <Sparkles size={12} />
                      {aiImageLoadingId === img.id ? 'Analizando…' : 'ALT con IA'}
                    </button>
                  </div>
                  <div className="media-tile-actions">
                    <button
                      type="button"
                      title="Hacer foto principal"
                      onClick={() => handleSetPrimary(img.id)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: img.is_primary ? 'var(--color-primary)' : 'var(--color-text-muted)',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                      }}
                    >
                      <Star size={13} fill={img.is_primary ? 'currentColor' : 'none'} />
                      {img.is_primary ? 'Principal' : 'Elegir'}
                    </button>
                    <div style={{ display: 'flex', gap: '0.15rem' }}>
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Mover izquierda"
                        style={{ border: 'none', background: 'transparent', padding: 2 }}
                      >
                        <ArrowLeft size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, 1)}
                        disabled={idx === images.length - 1}
                        aria-label="Mover derecha"
                        style={{ border: 'none', background: 'transparent', padding: 2 }}
                      >
                        <ArrowRight size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img)}
                        aria-label="Eliminar foto"
                        style={{ border: 'none', background: 'transparent', color: '#B91C1C', padding: 2 }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {pendingFiles.map((p, idx) => (
                <div key={p.preview} className="media-tile">
                  <div className="media-tile-img">
                    <img src={p.preview} alt="Vista previa pendiente" />
                  </div>
                  <div className="media-tile-actions">
                    <span>Se subirá al guardar</span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(p.preview);
                        setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#B91C1C' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Variants Editor */}
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2>Variantes (medidas, tallas o colores)</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                Opcional. Si agregas variantes, cada una tiene su propio precio.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  { label: '', price: form.price || '0', compare_at_price: '', in_stock: true },
                ])
              }
            >
              <Plus size={14} />
              Agregar variante
            </button>
          </div>

          {variants.map((v, idx) => (
            <div key={idx} className="variant-edit-row">
              <input
                type="text"
                placeholder="Ej. Doble (140×190)"
                value={v.label}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                  )
                }
                style={{ padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
              />
              <input
                type="number"
                min="0"
                step="100"
                placeholder="Precio"
                value={v.price}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, price: e.target.value } : item))
                  )
                }
                style={{ padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
              />
              <input
                type="number"
                min="0"
                step="100"
                placeholder="Precio antes (opc.)"
                value={v.compare_at_price}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, compare_at_price: e.target.value } : item
                    )
                  )
                }
                style={{ padding: '0.55rem 0.75rem', borderRadius: 8, border: '1px solid var(--color-border)', background: 'var(--color-bg)' }}
              />
              <label className="checkbox-row" style={{ fontSize: '0.8rem' }}>
                <input
                  type="checkbox"
                  checked={v.in_stock}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, in_stock: e.target.checked } : item
                      )
                    )
                  }
                />
                Stock
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Eliminar variante"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
            <Save size={16} />
            {saving ? 'Guardando…' : 'Guardar producto'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2>Productos ({products.length})</h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
            Crea, edita precios, sube múltiples fotos y administra variantes.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
          <Plus size={15} />
          Nuevo producto
        </button>
      </div>

      <input
        type="search"
        className="search-input"
        style={{ maxWidth: 360, paddingLeft: '1rem' }}
        placeholder="Buscar producto o referencia…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {filtered.length === 0 ? (
        <div className="empty-state">No hay productos registrados todavía.</div>
      ) : (
        <div className="admin-list">
          {filtered.map((p) => {
            const img = p.product_images?.[0];
            const cat = categories.find((c) => c.id === p.category_id)?.name ?? 'Sin categoría';
            return (
              <div key={p.id} className="admin-row-card">
                <div className="admin-row-left">
                  <div className="admin-thumb">
                    {img ? <img src={resolveAssetUrl(img.url)} alt={p.name} /> : <ImagePlus size={18} style={{ opacity: 0.4 }} />}
                  </div>
                  <div className="admin-row-meta">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span className="admin-row-title">{p.name}</span>
                      {!p.is_active && <span className="badge badge-muted">Oculto</span>}
                      {!p.in_stock && <span className="badge badge-soldout">Agotado</span>}
                      {p.is_featured && <span className="badge badge-dark">Destacado</span>}
                    </div>
                    <span className="admin-row-sub">
                      {cat} · {fmt(p.price)} · {(p.product_images ?? []).length} fotos ·{' '}
                      {(p.product_variants ?? []).length} variantes
                    </span>
                  </div>
                </div>

                <div className="admin-row-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>
                    <Pencil size={14} />
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteProduct(p)}
                    aria-label={`Eliminar ${p.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
