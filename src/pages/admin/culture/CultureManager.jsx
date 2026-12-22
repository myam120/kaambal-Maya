// CultureManager.jsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './CultureManager.css';

const BUCKET = 'culture-images';
const MAX_IMAGE_MB = 5;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
function IconBase({ children }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
function EditIcon() {
  return (
    <IconBase>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </IconBase>
  );
}

function EyeIcon() {
  return (
    <IconBase>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </IconBase>
  );
}

function EyeOffIcon() {
  return (
    <IconBase>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </IconBase>
  );
}

function TrashIcon() {
  return (
    <IconBase>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </IconBase>
  );
}

const INITIAL_FORM = {
  title: '',
  summary: '',
  content: '',
  image_url: '',
  category: 'Historia',
  sort_order: 0,
  active: true,
};

const CATEGORIES = [
  'Historia',
  'Arquitectura',
  'Tradiciones',
  'Gastronomía',
  'Conocimientos',
  'Vida cotidiana',
];

function createSlug(title) {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/* Sube la imagen al bucket y devuelve { url, path } */
async function uploadImage(file) {
  const ext = EXTENSIONS[file.type] || 'jpg';
  const path = `articles/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return { url: data.publicUrl, path };
}

/* Obtiene la ruta interna del archivo a partir de su URL pública */
function getPathFromUrl(url) {
  if (!url) return null;
  const marker = `/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null; // imagen externa: no se borra
  return decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
}

/* Borra una imagen del bucket (si pertenece a él). Nunca lanza error. */
async function removeImageByUrl(url) {
  const path = getPathFromUrl(url);
  if (!path) return;

  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.error('No se pudo borrar la imagen anterior:', error);
}

export default function CultureManager() {
  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fileInputRef = useRef(null);

  /* Vista previa: archivo nuevo (local) o imagen ya guardada */
  const localPreview = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : ''),
    [imageFile]
  );

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const previewSrc = localPreview || form.image_url;

  useEffect(() => {
    loadArticles();
  }, []);

  async function loadArticles() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('culture_articles')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;

      setArticles(data || []);
    } catch (err) {
      setError('No se pudieron cargar las historias.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox'
        ? checked
        : value,
    }));
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Elige una imagen JPG, PNG, WEBP o GIF.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`La imagen pesa más de ${MAX_IMAGE_MB} MB. Elige una más ligera.`);
      e.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);
  }

  function clearImage() {
    setImageFile(null);
    setForm((current) => ({ ...current, image_url: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function resetForm() {
    setForm(INITIAL_FORM);
    setImageFile(null);
    setEditingId(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function editArticle(article) {
    setForm({
      title: article.title || '',
      summary: article.summary || '',
      content: article.content || '',
      image_url: article.image_url || '',
      category: article.category || 'Historia',
      sort_order: article.sort_order ?? 0,
      active: article.active,
    });

    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    setEditingId(article.id);
    setMessage('');
    setError('');

    document
      .getElementById('culture-editor')
      ?.scrollIntoView({ behavior: 'smooth' });
  }

  async function saveArticle(e) {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');
    setMessage('');

    let uploaded = null;

    try {
      const originalImageUrl = editingId
        ? articles.find((a) => a.id === editingId)?.image_url
        : null;

      let imageUrl = form.image_url.trim() || null;

      // Si eligió una imagen nueva, se sube primero
      if (imageFile) {
        uploaded = await uploadImage(imageFile);
        imageUrl = uploaded.url;
      }

      const payload = {
        title: form.title.trim(),
        slug: createSlug(form.title),
        summary: form.summary.trim() || null,
        content: form.content.trim(),
        image_url: imageUrl,
        category: form.category,
        sort_order: Number(form.sort_order) || 0,
        active: form.active,
      };

      if (!payload.title || !payload.content || !payload.slug) {
        throw new Error('Completa el título y el contenido de la historia.');
      }

      if (editingId) {
        const { error } = await supabase
          .from('culture_articles')
          .update(payload)
          .eq('id', editingId);

        if (error) throw error;

        setMessage('La historia se actualizó correctamente.');
      } else {
        const { error } = await supabase
          .from('culture_articles')
          .insert(payload);

        if (error) throw error;

        setMessage('¡La historia se publicó correctamente!');
      }

      // Si se reemplazó o quitó la imagen, se borra la anterior del bucket
      if (originalImageUrl && originalImageUrl !== imageUrl) {
        await removeImageByUrl(originalImageUrl);
      }

      resetForm();
      await loadArticles();

    } catch (err) {
      // Si falló al guardar, no dejamos la imagen nueva huérfana
      if (uploaded) {
        await supabase.storage.from(BUCKET).remove([uploaded.path]);
      }

      console.error(err);
      setError(
        err.message || 'No se pudo guardar la historia.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteArticle(article) {
    const confirmed = window.confirm(
      '¿Estás seguro de que deseas eliminar esta historia?'
    );

    if (!confirmed) return;

    setError('');
    setMessage('');

    try {
      const { error } = await supabase
        .from('culture_articles')
        .delete()
        .eq('id', article.id);

      if (error) throw error;

      await removeImageByUrl(article.image_url);

      if (editingId === article.id) resetForm();

      setMessage('La historia se eliminó correctamente.');
      await loadArticles();

    } catch (err) {
      setError('No se pudo eliminar la historia.');
      console.error(err);
    }
  }

  async function togglePublished(article) {
    setError('');
    setMessage('');

    try {
      const { error } = await supabase
        .from('culture_articles')
        .update({ active: !article.active })
        .eq('id', article.id);

      if (error) throw error;

      setMessage(
        article.active
          ? 'La historia se ocultó para los alumnos.'
          : 'La historia ya está disponible para los alumnos.'
      );

      await loadArticles();

    } catch (err) {
      console.error('Error al cambiar la publicación:', err);
      setError('No se pudo cambiar la publicación.');
    }
  }

  return (
    <section className="culture-manager">

      <div className="culture-manager__header">
        <div>
          <span className="culture-manager__eyebrow">
            CONTENIDO EDUCATIVO
          </span>

          <h2>Gestión de cultura e historia maya</h2>

          <p>
            Comparte historias, conocimientos y tradiciones
            de la civilización maya con tus alumnos.
          </p>
        </div>

        <span className="culture-manager__icon">🏛️</span>
      </div>

      {error && (
        <div className="culture-manager__alert error">
          {error}
        </div>
      )}

      {message && (
        <div className="culture-manager__alert success">
          {message}
        </div>
      )}

      {/* FORMULARIO */}
      <div className="culture-editor" id="culture-editor">

        <div className="culture-editor__heading">
          <div>
            <h3>
              {editingId ? 'Editar historia' : 'Agregar nueva historia'}
            </h3>
            <p>
              Completa la información que verán tus alumnos.
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              className="culture-button secondary"
              onClick={resetForm}
            >
              Cancelar edición
            </button>
          )}
        </div>

        <form onSubmit={saveArticle}>

          <div className="culture-form-grid">

            <label className="culture-field culture-field--full">
              Título de la historia *
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Ej. El origen de la civilización maya"
                required
              />
            </label>

            <label className="culture-field">
              Categoría
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="culture-field">
              Orden de aparición
              <input
                type="number"
                name="sort_order"
                value={form.sort_order}
                onChange={handleChange}
              />
            </label>

            <label className="culture-field culture-field--full">
              Resumen
              <textarea
                name="summary"
                value={form.summary}
                onChange={handleChange}
                placeholder="Escribe una breve introducción..."
                rows={3}
              />
            </label>

            {/* IMAGEN: se sube desde el dispositivo */}
            <div className="culture-field culture-field--full">
              <span>Imagen de la historia</span>

              <input
                ref={fileInputRef}
                id="culture-image-input"
                className="culture-upload__input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
              />

              {previewSrc ? (
                <div className="culture-image-preview">
                  <img
                    src={previewSrc}
                    alt="Vista previa de la historia"
                  />

                  <div className="culture-image-preview__actions">
                    <label
                      htmlFor="culture-image-input"
                      className="culture-button secondary"
                    >
                      Cambiar imagen
                    </label>

                    <button
                      type="button"
                      className="culture-button secondary culture-button--danger"
                      onClick={clearImage}
                    >
                      Quitar imagen
                    </button>
                  </div>

                  {imageFile && (
                    <small>
                      {imageFile.name} (
                      {(imageFile.size / 1024 / 1024).toFixed(2)} MB). Se
                      subirá al guardar la historia.
                    </small>
                  )}
                </div>
              ) : (
                <label
                  htmlFor="culture-image-input"
                  className="culture-upload"
                >
                  <span className="culture-upload__icon" aria-hidden="true">
                    🖼️
                  </span>
                  <strong>Elegir una imagen</strong>
                  <small>
                    Desde tu galería o archivos. JPG, PNG, WEBP o GIF, máximo{' '}
                    {MAX_IMAGE_MB} MB.
                  </small>
                </label>
              )}
            </div>

            <label className="culture-field culture-field--full">
              Historia o contenido completo *
              <textarea
                name="content"
                value={form.content}
                onChange={handleChange}
                placeholder="Escribe aquí la historia maya que deseas compartir..."
                rows={10}
                required
              />
            </label>

            <label className="culture-publish">
              <input
                type="checkbox"
                name="active"
                checked={form.active}
                onChange={handleChange}
              />
              <span>
                Publicar historia para los alumnos
              </span>
            </label>

          </div>

          <div className="culture-form-actions">
            <button
              type="button"
              className="culture-button secondary"
              onClick={resetForm}
            >
              Limpiar
            </button>

            <button
              type="submit"
              className="culture-button primary"
              disabled={saving}
            >
              {saving
                ? imageFile
                  ? 'Subiendo imagen...'
                  : 'Guardando...'
                : editingId
                  ? 'Guardar cambios'
                  : '+ Publicar historia'}
            </button>
          </div>

        </form>
      </div>

      {/* LISTADO DE HISTORIAS */}
      <div className="culture-list">

        <div className="culture-list__heading">
          <div>
            <h3>Historias registradas</h3>
            <p>Administra el contenido cultural de tus alumnos.</p>
          </div>

          <span className="culture-count">
            {articles.length} historias
          </span>
        </div>

        {loading ? (
          <p className="culture-empty">
            Cargando historias...
          </p>
        ) : articles.length === 0 ? (
          <div className="culture-empty">
            <span>📚</span>
            <h4>Aún no hay historias</h4>
            <p>Agrega la primera historia para tus alumnos.</p>
          </div>
        ) : (
          <div className="culture-articles-list">

            {articles.map((article) => (
              <article
                key={article.id}
                className="culture-admin-card"
              >
                {article.image_url ? (
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="culture-admin-card__image"
                  />
                ) : (
                  <div className="culture-admin-card__placeholder">
                    🏛️
                  </div>
                )}

                <div className="culture-admin-card__info">

                  <span className="culture-admin-card__category">
                    {article.category || 'Cultura maya'}
                  </span>

                  <h4>{article.title}</h4>

                  <p>{article.summary || 'Sin resumen disponible.'}</p>

                  <span
                    className={`culture-admin-card__status ${
                      article.active ? 'is-published' : 'is-hidden'
                    }`}
                  >
                    {article.active ? '● Publicada' : '● Oculta'}
                  </span>

                </div>

                <div className="culture-admin-card__actions">

                    <button
                        type="button"
                        onClick={() => editArticle(article)}
                    >
                        <EditIcon />
                        <span>Editar</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => togglePublished(article)}
                    >
                        {article.active ? <EyeOffIcon /> : <EyeIcon />}
                        <span>{article.active ? 'Ocultar' : 'Publicar'}</span>
                    </button>

                    <button
                        type="button"
                        className="delete"
                        onClick={() => deleteArticle(article)}
                    >
                        <TrashIcon />
                        <span>Eliminar</span>
                    </button>

                    </div>
              </article>
            ))}

          </div>
        )}
      </div>

    </section>
  );
}