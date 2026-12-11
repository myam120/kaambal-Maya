
import { useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './Topics.css';

const DEFAULT_TOPICS = [
  { slug: 'numeros', title: 'Números', icon: '🔢' },
  { slug: 'comidas', title: 'Comidas', icon: '🍎' },
  {
    slug: 'objetos-cotidianos',
    title: 'Objetos cotidianos',
    icon: '🎒',
  },
  { slug: 'animales', title: 'Animales', icon: '🐾' },
];

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  sort_order: '1',
  image_url: '',
};

function createSlug(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getTopicIcon(slug) {
  return (
    DEFAULT_TOPICS.find((topic) => topic.slug === slug)?.icon ?? '📚'
  );
}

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

function PauseIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="10" />
      <line x1="10" y1="15" x2="10" y2="9" />
      <line x1="14" y1="15" x2="14" y2="9" />
    </IconBase>
  );
}

function PlayIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="10" />
      <polygon points="10 8 16 12 10 16 10 8" />
    </IconBase>
  );
}

export default function Topics() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Confirmación de activar / desactivar
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  useEffect(() => {
  return () => {
    if (imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
  };
}, [imagePreview]);

 useEffect(() => {
    loadTopics();
  }, []);

  async function loadTopics() {
    setLoading(true);
    setError('');

    const { data, error: queryError } = await supabase
      .from('topics')
      .select('id, slug, title, description, image_url, active, sort_order')
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true });

    if (queryError) {
      console.error('Error al cargar temas:', queryError);
      setError('No se pudieron cargar los temas. Intenta nuevamente.');
      setTopics([]);
    } else {
      setTopics(data ?? []);
    }

    setLoading(false);
  }

  function openCreateModal() {
    setEditingTopic(null);

    setForm({
      ...EMPTY_FORM,
      sort_order: String(topics.length + 1),
    });

    setImageFile(null);
    setImagePreview('');

    setError('');
    setSuccess('');
    setShowModal(true);
  }

  function openEditModal(topic) {
    setEditingTopic(topic);
    setForm({
      title: topic.title ?? '',
      slug: topic.slug ?? '',
      description: topic.description ?? '',
      sort_order: String(topic.sort_order ?? 1),
      image_url: topic.image_url ?? '',
    });
    setImageFile(null);
    setImagePreview(topic.image_url ?? ''); 

    setError('');
    setSuccess('');
    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingTopic(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview('');

    setError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'title' && !editingTopic
        ? { slug: createSlug(value) }
        : {}),
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Selecciona una imagen JPG, PNG o WEBP.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no debe superar los 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function uploadTopicImage(file, slug) {
    const extension = file.name.split('.').pop().toLowerCase();
    const filePath = `topics/${slug}-${Date.now()}.${extension}`;

    const { data, error: uploadError } = await supabase.storage
      .from('topic-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      console.error('ERROR REAL DE STORAGE:', uploadError);
      console.error('Mensaje:', uploadError.message);
      console.error('Nombre:', uploadError.name);
      console.error('Estado:', uploadError.statusCode);

      throw new Error(
        `Error al subir imagen: ${uploadError.message}`
      );
    }

    const { data: publicData } = supabase.storage
      .from('topic-images')
      .getPublicUrl(data.path);

    return publicData.publicUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const title = form.title.trim();
    const slug = createSlug(form.slug);
    const description = form.description.trim();
    const sortOrder = Number(form.sort_order);

    if (!title || !slug) {
      setError('Escribe el nombre del tema.');
      return;
    }

    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 1
    ) {
      setError('El orden debe ser un número entero mayor que cero.');
      return;
    }

    setSaving(true);

    try {
     
      let imageUrl = form.image_url || null;

      if (imageFile) {
        imageUrl = await uploadTopicImage(imageFile, slug);
      }

      const values = {
        title,
        slug,
        description: description || null,
        sort_order: sortOrder,
        image_url: imageUrl,
      };

      let query;

      if (editingTopic) {
        query = supabase
          .from('topics')
          .update(values)
          .eq('id', editingTopic.id);
      } else {
        query = supabase
          .from('topics')
          .insert({ ...values, active: true });
      }

      const { error: saveError } = await query;

      if (saveError) {
        console.error('Error al guardar tema:', saveError);

        if (saveError.code === '23505') {
          throw new Error(
            'Ya existe un tema con ese identificador. Modifica el nombre.'
          );
        }

        if (saveError.code === '42501') {
          throw new Error(
            'No tienes permisos para realizar esta acción.'
          );
        }

        throw new Error(
          'No se pudo guardar el tema. Verifica los datos e inténtalo nuevamente.'
        );
      }

      setShowModal(false);
      setEditingTopic(null);
      setForm(EMPTY_FORM);
      setImageFile(null);
      setImagePreview('');
      setSuccess(
        editingTopic
          ? 'Tema actualizado correctamente.'
          : 'Tema creado correctamente.'
      );

      await loadTopics();
    } catch (err) {
      setError(err.message || 'Ocurrió un error al guardar el tema.');
    } finally {
      setSaving(false);
    }
  }

  function handleToggleActive(topic) {
    setToggleTarget(topic);
    setToggleError('');
    setSuccess('');
  }

  function closeToggleModal() {
    if (toggling) return;

    setToggleTarget(null);
    setToggleError('');
  }

  async function confirmToggleTopic() {
    if (!toggleTarget) return;

    const nextActive = !toggleTarget.active;

    setToggling(true);
    setToggleError('');

    const { error: updateError } = await supabase
        .from('topics')
        .update({ active: nextActive })
        .eq('id', toggleTarget.id);

    if (updateError) {
        console.error('Error al cambiar estado:', updateError);
        setToggleError(
        updateError.code === '42501'
            ? 'No tienes permisos para realizar esta acción.'
            : 'No se pudo cambiar el estado del tema.'
        );
        setToggling(false);
        return;
  }

  setToggleTarget(null);
    setSuccess(
        nextActive
        ? 'Tema activado correctamente.'
        : 'Tema desactivado correctamente.'
    );
    setToggling(false);

    await loadTopics();
  }

  const filteredTopics = topics.filter((topic) => {
    const term = search.trim().toLowerCase();

    const matchesSearch =
      !term ||
      topic.title.toLowerCase().includes(term) ||
      topic.slug.toLowerCase().includes(term) ||
      (topic.description ?? '').toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'activos' && topic.active) ||
      (statusFilter === 'inactivos' && !topic.active);

    return matchesSearch && matchesStatus;
  });

  const activeCount = topics.filter((topic) => topic.active).length;
  const inactiveCount = topics.length - activeCount;

  return (
    <section className="topics-page">
      <header className="topics-header">
        <div>
          <span className="topics-eyebrow">
            CONTENIDO EDUCATIVO
          </span>
          <h1>Temas</h1>
          <p>
            Organiza los contenidos que servirán de base para
            las actividades de aprendizaje.
          </p>
        </div>

        <button
          type="button"
          className="topics-primary-button"
          onClick={openCreateModal}
        >
          <span aria-hidden="true">＋</span> Nuevo tema
        </button>
      </header>

     <div className="topics-stats">
      <article className="topics-stat-card">
        <span>Total de temas</span>
        <strong>{topics.length}</strong>
      </article>

      <article className="topics-stat-card">
        <span>Activos</span>
        <strong>{activeCount}</strong>
      </article>

      <article className="topics-stat-card">
        <span>Inactivos</span>
        <strong>{inactiveCount}</strong>
      </article>
    </div>

      {error && (
        <div className="topics-alert topics-alert--error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="topics-alert topics-alert--success" role="status">
          {success}
        </div>
      )}

      <div className="topics-toolbar">
        <div className="topics-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Buscar tema..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar tema"
          />
        </div> 

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value="todos">Todos los estados</option>
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
        </select>
      </div>

      {loading ? (
        <div className="topics-empty">Cargando temas...</div>
      ) : filteredTopics.length === 0 ? (
        <div className="topics-empty">
          <span>📖</span>
          <h2>No hay temas para mostrar</h2>
          <p>
            {topics.length === 0
              ? 'Crea el primer tema para comenzar a organizar el contenido.'
              : 'Prueba con otra búsqueda o cambia el filtro.'}
          </p>
        </div>
      ) : (
        <div className="topics-grid">
          {filteredTopics.map((topic) => (
            <article className="topics-card" key={topic.id}>

              {topic.image_url ? (
                <img
                  src={topic.image_url}
                  alt={`Imagen de ${topic.title}`}
                  className="topics-card-image"
                  loading="lazy"
                />
              ) : (
                <div className="topics-card-image-placeholder">
                  {getTopicIcon(topic.slug)}
                </div>
              )}

              <div className="topics-card-top">
                <span className="topics-card-icon">
                  {getTopicIcon(topic.slug)}
                </span>
                <span
                  className={`topics-status ${
                    topic.active ? 'is-active' : 'is-inactive'
                  }`}
                >
                  {topic.active ? 'Activo' : 'Inactivo'}
                </span>
              </div>

              <h2>{topic.title}</h2>

              <p className="topics-description">
                {topic.description || 'Sin descripción por el momento.'}
              </p>

              <div className="topics-card-meta">
                <span>Orden de aparición</span>
                <strong>{topic.sort_order}</strong>
              </div>

              <div className="topics-card-actions">
                <button
                    type="button"
                    className="topics-action-button"
                    onClick={() => openEditModal(topic)}
                    title="Editar tema"
                    aria-label={`Editar el tema ${topic.title}`}
                >
                    <EditIcon />
                    <span className="topics-action-label">Editar</span>
                </button>

                <button
                    type="button"
                    className={`topics-action-button ${
                    topic.active ? 'is-danger' : 'is-enable'
                    }`}
                    onClick={() => handleToggleActive(topic)}
                    title={topic.active ? 'Desactivar tema' : 'Activar tema'}
                    aria-label={`${topic.active ? 'Desactivar' : 'Activar'} el tema ${topic.title}`}
                >
                    {topic.active ? <PauseIcon /> : <PlayIcon />}
                    <span className="topics-action-label">
                    {topic.active ? 'Desactivar' : 'Activar'}
                    </span>
                </button>
                </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="topics-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="topics-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="topics-modal-title"
          >
            <header className="topics-modal-header">
              <div>
                <span className="topics-eyebrow">
                  ADMINISTRACIÓN DE CONTENIDO
                </span>
                <h2 id="topics-modal-title">
                  {editingTopic ? 'Editar tema' : 'Nuevo tema'}
                </h2>
              </div>

              <button
                type="button"
                className="topics-close-button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Cerrar ventana"
              >
                ×
              </button>
            </header>

            <form onSubmit={handleSubmit}>
              <div className="topics-form-group">
                <label htmlFor="topic-title">Nombre del tema *</label>
                <input
                  id="topic-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Ej. Números"
                  maxLength={100}
                  required
                />
              </div>

              <div className="topics-form-group">
                <label htmlFor="topic-slug">Identificador *</label>
                <input
                  id="topic-slug"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="ej. numeros"
                  maxLength={100}
                  required
                />
                <small>
                  Se utiliza internamente para identificar el tema.
                </small>
              </div>

              <div className="topics-form-group">
                <label htmlFor="topic-description">Descripción</label>
                <textarea
                  id="topic-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="¿Qué aprenderán los alumnos en este tema?"
                  rows={3}
                  maxLength={500}
                />
              </div>

              <div className="topics-form-group">
              <label htmlFor="topic-image">Imagen del tema</label>

              <label className="topics-image-upload" htmlFor="topic-image">
                <span className="topics-image-upload__icon">📷</span>
                <span>
                  <strong>
                    {imageFile ? 'Cambiar imagen' : 'Seleccionar imagen'}
                  </strong>
                  <small>JPG, PNG o WEBP · Máximo 5 MB</small>
                </span>
              </label>

              <input
                id="topic-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="topics-image-input"
              />

              {imagePreview && (
                <div className="topics-image-preview">
                  <img
                    src={imagePreview}
                    alt="Vista previa del tema"
                  />

                  <button
                    type="button"
                    className="topics-image-remove"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview('');
                      setForm((previous) => ({
                        ...previous,
                        image_url: '',
                      }));
                    }}
                  >
                    Quitar imagen
                  </button>
                </div>
              )}
            </div>

              <div className="topics-form-group">
                <label htmlFor="topic-order">Orden de aparición *</label>
                <input
                  id="topic-order"
                  name="sort_order"
                  type="number"
                  min="1"
                  step="1"
                  value={form.sort_order}
                  onChange={handleChange}
                  required
                />
                <small>
                  Un número menor hace que el tema aparezca primero.
                </small>
              </div>

              {error && (
                <div
                  className="topics-alert topics-alert--error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <footer className="topics-modal-actions">
                <button
                  type="button"
                  className="topics-cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="topics-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editingTopic
                      ? 'Guardar cambios'
                      : 'Crear tema'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
      {toggleTarget && (
        <div
            className="topics-modal-overlay"
            onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeToggleModal();
            }}
        >
            <section
            className="topics-modal topics-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="toggle-topic-title"
            aria-describedby="toggle-topic-description"
            >
            <div
                className={`topics-confirm-icon ${
                toggleTarget.active ? 'is-danger' : 'is-enable'
                }`}
                aria-hidden="true"
            >
                {toggleTarget.active ? '⚠️' : '✅'}
            </div>

            <h2 id="toggle-topic-title">
                {toggleTarget.active ? 'Desactivar tema' : 'Activar tema'}
            </h2>

            <p id="toggle-topic-description">
                {toggleTarget.active ? (
                <>
                    El tema <strong>{toggleTarget.title}</strong> dejará de estar
                    disponible para los alumnos. Sus actividades y calificaciones se
                    conservan, y podrás reactivarlo cuando quieras.
                </>
                ) : (
                <>
                    El tema <strong>{toggleTarget.title}</strong> volverá a estar
                    disponible para los alumnos.
                </>
                )}
            </p>

            {toggleError && (
                <div className="topics-alert topics-alert--error" role="alert">
                {toggleError}
                </div>
            )}

            <footer className="topics-modal-actions">
                <button
                type="button"
                className="topics-cancel-button"
                onClick={closeToggleModal}
                disabled={toggling}
                >
                Cancelar
                </button>

                <button
                type="button"
                className={`topics-primary-button ${
                    toggleTarget.active ? 'is-danger' : ''
                }`}
                onClick={confirmToggleTopic}
                disabled={toggling}
                >
                {toggling
                    ? 'Guardando...'
                    : toggleTarget.active
                    ? 'Sí, desactivar'
                    : 'Sí, activar'}
                </button>
            </footer>
            </section>
        </div>
        )}
    </section>
  );
}