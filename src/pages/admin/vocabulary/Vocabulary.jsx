
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './Vocabulary.css';

const INITIAL_FORM = {
  topic_id: '',
  maya_word: '',
  spanish_translation: '',
  pronunciation: '',
  image_url: '',
  audio_url: '',
  sort_order: 0,
  active: true,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_AUDIO_SIZE = 15 * 1024 * 1024;


function isValidUrl(value) {
  if (!value.trim()) return true;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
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

export default function Vocabulary() {
  const [vocabulary, setVocabulary] = useState([]);
  const [topics, setTopics] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  //const [topicFilter, setTopicFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const [imageFile, setImageFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);

  const [confirmItem, setConfirmItem] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [vocabularyResult, topicsResult] = await Promise.all([
        supabase
          .from('topic_vocabulary')
          .select(`
            id,
            topic_id,
            maya_word,
            spanish_translation,
            pronunciation,
            image_url,
            audio_url,
            sort_order,
            active,
            topics (
              id,
              slug,
              title
            )
          `)
          .order('sort_order', { ascending: true }),

        supabase
          .from('topics')
          .select('id,slug, title, active, sort_order')
          .eq('active', true)
          .order('sort_order', { ascending: true })
          .order('title', { ascending: true }),
      ]);

      if (vocabularyResult.error) throw vocabularyResult.error;
      if (topicsResult.error) throw topicsResult.error;

      setVocabulary(vocabularyResult.data || []);
      setTopics(topicsResult.data || []);
    } catch (err) {
      console.error('Error al cargar vocabulario:', err);
      setError('No se pudo cargar el vocabulario. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  const topicVocabulary = useMemo(() => {
    if (!selectedTopic) return [];

    return vocabulary.filter(
      (item) => Number(item.topic_id) === Number(selectedTopic.id)
    );
  }, [vocabulary, selectedTopic]);

  const stats = useMemo(() => ({
    total: topicVocabulary.length,
    active: topicVocabulary.filter((item) => item.active).length,
    inactive: topicVocabulary.filter((item) => !item.active).length,
  }), [topicVocabulary]);


  const filteredVocabulary = useMemo(() => {
    const term = search.trim().toLowerCase();

    return topicVocabulary.filter((item) => {
      const matchesSearch =
        !term ||
        item.maya_word?.toLowerCase().includes(term) ||
        item.spanish_translation?.toLowerCase().includes(term) ||
        item.pronunciation?.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'todos' ||
        (statusFilter === 'activos' && item.active) ||
        (statusFilter === 'inactivos' && !item.active);

      return matchesSearch && matchesStatus;
    });
  }, [topicVocabulary, search, statusFilter]);

  function openCreateModal() {
    if (!selectedTopic) return;

    setEditingItem(null);

    setForm({
      ...INITIAL_FORM,
      topic_id: String(selectedTopic.id),
      sort_order: String(topicVocabulary.length + 1),
    });

    setImageFile(null);
    setAudioFile(null);
    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);

    setForm({
      topic_id: String(item.topic_id),
      maya_word: item.maya_word || '',
      spanish_translation: item.spanish_translation || '',
      pronunciation: item.pronunciation || '',
      image_url: item.image_url || '',
      audio_url: item.audio_url || '',
      sort_order: item.sort_order ?? 0,
      active: item.active,
    });

    setImageFile(null);
    setAudioFile(null);
    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingItem(null);
    setForm({ ...INITIAL_FORM });
    setImageFile(null);
    setAudioFile(null);
  }

  function openTopic(topic) {
    setSelectedTopic(topic);
    setSearch('');
    setStatusFilter('todos');
    setError('');
    setSuccess('');
  }

  function backToTopics() {
    setSelectedTopic(null);
    setSearch('');
    setStatusFilter('todos');
    setError('');
    setSuccess('');
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Selecciona una imagen JPG, PNG o WEBP.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('La imagen no debe superar los 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);
  }

  function handleAudioChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/webm'].includes(file.type)) {
      setError('Selecciona un audio MP3, WAV, OGG, M4A o WEBM compatible.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_AUDIO_SIZE) {
      setError('El audio no debe superar los 15 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setAudioFile(file);
  }

  async function uploadFile(bucket, file, folder) {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'file';
    const fileName = `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { data, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    const { data: publicData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return publicData.publicUrl;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!form.topic_id) {
      setError('Selecciona un tema para el vocabulario.');
      return;
    }

    if (!form.maya_word.trim() || !form.spanish_translation.trim()) {
      setError('La palabra en maya y su traducción son obligatorias.');
      return;
    }

    if (!isValidUrl(form.image_url) || !isValidUrl(form.audio_url)) {
      setError('Introduce enlaces válidos que comiencen con https:// o http://.');
      return;
    }

    setSaving(true);

    try {
      let imageUrl = form.image_url.trim() || null;
      let audioUrl = form.audio_url.trim() || null;

      if (imageFile) {
        imageUrl = await uploadFile(
          'topic-images',
          imageFile,
          'vocabulary',
        );
      }

      if (audioFile) {
        audioUrl = await uploadFile(
          'vocabulary-audio',
          audioFile,
          'vocabulary',
        );
      }

      const payload = {
        topic_id: Number(form.topic_id),
        maya_word: form.maya_word.trim(),
        spanish_translation: form.spanish_translation.trim(),
        pronunciation: form.pronunciation.trim() || null,
        image_url: imageUrl,
        audio_url: audioUrl,
        sort_order: Number(form.sort_order) || 0,
        active: form.active,
      };

      let result;

      if (editingItem) {
        result = await supabase
          .from('topic_vocabulary')
          .update(payload)
          .eq('id', editingItem.id);
      } else {
        result = await supabase
          .from('topic_vocabulary')
          .insert(payload);
      }

      if (result.error) throw result.error;

      setSuccess(
        editingItem
          ? 'Vocabulario actualizado correctamente.'
          : 'Palabra agregada correctamente.',
      );

      setModalOpen(false);
      setEditingItem(null);
      setForm({ ...INITIAL_FORM });
      setImageFile(null);
      setAudioFile(null);

      await loadData();
    } catch (err) {
      console.error('Error al guardar vocabulario:', err);

      if (err.code === '42501') {
        setError('No tienes permisos para realizar esta operación.');
      } else {
        setError(err.message || 'No se pudo guardar el vocabulario.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item) {
    setError('');
    setSuccess('');

    const { error: updateError } = await supabase
      .from('topic_vocabulary')
      .update({ active: !item.active })
      .eq('id', item.id);

    if (updateError) {
      console.error('Error al cambiar estado:', updateError);
      setError('No se pudo cambiar el estado de la palabra.');
      return;
    }

    setSuccess(
      item.active
        ? 'Palabra desactivada correctamente.'
        : 'Palabra activada correctamente.',
    );

    setConfirmItem(null);
    await loadData();
  }

  return (
    <section className="vocabulary-manager">
      <div className="vocabulary-manager__header">
        <div>
          <span className="vocabulary-manager__eyebrow">
            CONTENIDO EDUCATIVO
          </span>
             <h1>
              {selectedTopic
                ? `Vocabulario de ${selectedTopic.title}`
                : 'Gestión de vocabulario'}
            </h1>
          <p>
            {selectedTopic
              ? `Administra las palabras y pronunciaciones del tema ${selectedTopic.title}.`
              : 'Selecciona un tema para administrar sus palabras en maya.'}
          </p>
        </div>

        {selectedTopic && (
          <button
            type="button"
            className="vocabulary-manager__add-button"
            onClick={openCreateModal}
          >
            <span>＋</span> Agregar palabra
          </button>
        )}
      </div>

      {error && !modalOpen && (
        <div className="vocabulary-manager__alert vocabulary-manager__alert--error">
          {error}
        </div>
      )}

      {success && (
        <div className="vocabulary-manager__alert vocabulary-manager__alert--success">
          {success}
        </div>
      )}

       {!selectedTopic ? (
        <div className="vocabulary-folders">
          {loading ? (
            <div className="vocabulary-manager__loading">
              <span className="vocabulary-manager__spinner" />
              <p>Cargando temas...</p>
            </div>
          ) : topics.length === 0 ? (
            <div className="vocabulary-manager__empty">
              <span>📚</span>
              <h3>No hay temas activos</h3>
              <p>
                Activa o crea un tema desde la sección Temas
                para comenzar a organizar el vocabulario.
              </p>
            </div>
          ) : (
            <div className="vocabulary-folders__grid">
              {topics.map((topic) => {
                const wordCount = vocabulary.filter(
                  (item) => Number(item.topic_id) === Number(topic.id)
                ).length;

                const activeCount = vocabulary.filter(
                  (item) =>
                    Number(item.topic_id) === Number(topic.id) &&
                    item.active
                ).length;

                const icons = {
                  numeros: '🔢',
                  comidas: '🍎',
                  'objetos-cotidianos': '🎒',
                  animales: '🐾',
                };

                return (
                  <button
                    type="button"
                    key={topic.id}
                    className="vocabulary-folder"
                    onClick={() => openTopic(topic)}
                  >
                    <div className="vocabulary-folder__top">
                      <span className="vocabulary-folder__icon">
                        {icons[topic.slug] || '📚'}
                      </span>
                    </div>

                    <h3>{topic.title}</h3>

                    <p>
                      {wordCount === 1
                        ? '1 palabra registrada'
                        : `${wordCount} palabras registradas`}
                    </p>

                    <div className="vocabulary-folder__footer">
                      <span>{activeCount} activas</span>
                      <span>Abrir carpeta</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>

        <div className="vocabulary-topic-toolbar">
            <button
              type="button"
              className="vocabulary-back-button"
              onClick={backToTopics}
            >
              Volver a los temas
            </button>

            <span className="vocabulary-topic-toolbar__name">
              {selectedTopic.title}
            </span>
          </div>

          <div className="vocabulary-manager__stats">
            <article className="vocabulary-manager__stat">
                <strong>{stats.total}</strong>
                <span>Palabras registradas</span>
            </article>

            <article className="vocabulary-manager__stat">
                <strong>{stats.active}</strong>
                <span>Palabras activas</span>
            </article>

            <article className="vocabulary-manager__stat">
                <strong>{stats.inactive}</strong>
                <span>Palabras inactivas</span>
            </article>
          </div>

          <div className="vocabulary-manager__filters">
            <div className="vocabulary-manager__search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Buscar palabra, traducción o pronunciación..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Buscar palabra"
              />
            </div>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="todos">Todos los estados</option>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
            </select>
          </div>

     {loading ? (
            <div className="vocabulary-manager__loading">
              <span className="vocabulary-manager__spinner" />
              <p>Cargando vocabulario...</p>
            </div>
          ) : filteredVocabulary.length === 0 ? (
            <div className="vocabulary-manager__empty">
              <span>🗣️</span>

              <h3>
                {topicVocabulary.length === 0
                  ? 'Este tema todavía no tiene palabras'
                  : 'No encontramos palabras'}
              </h3>

              <p>
                {topicVocabulary.length === 0
                  ? `Comienza agregando vocabulario para ${selectedTopic.title}.`
                  : 'Prueba con otra búsqueda o cambia el filtro.'}
              </p>

              {topicVocabulary.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="vocabulary-manager__add-button"
                >
                  Agregar primera palabra
                </button>
              )}
            </div>
          ) : (

         <div className="vocabulary-manager__grid">
              {filteredVocabulary.map((item) => (
                <article
                  className={`vocabulary-card ${
                    !item.active ? 'vocabulary-card--inactive' : ''
                  }`}
                  key={item.id}
                >
                  <div className="vocabulary-card__image">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.spanish_translation}
                        loading="lazy"
                      />
                    ) : (
                      <span>🌿</span>
                    )}

                    <span
                      className={`vocabulary-card__status ${
                        item.active
                          ? 'vocabulary-card__status--active'
                          : 'vocabulary-card__status--inactive'
                      }`}
                    >
                      {item.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  <div className="vocabulary-card__content">

                    <h3>{item.maya_word}</h3>
                    <p className="vocabulary-card__translation">
                      {item.spanish_translation}
                    </p>

                    {item.pronunciation && (
                      <p className="vocabulary-card__pronunciation">
                        <span>🔊</span> {item.pronunciation}
                      </p>
                    )}

                    {item.audio_url && (
                      <audio
                        className="vocabulary-card__audio"
                        controls
                        preload="none"
                        src={item.audio_url}
                      >
                        Tu navegador no admite la reproducción de audio.
                      </audio>
                    )}

                    <div className="vocabulary-card__actions">
                      <button
                        type="button"
                        className="vocabulary-action-button"
                        onClick={() => openEditModal(item)}
                        title="Editar vocabulario"
                        aria-label={`Editar el vocabulario ${item.maya_word}`}
                      >
                        <EditIcon />
                        <span className="vocabulary-action-label">Editar</span>
                      </button>

                      <button
                        type="button"
                        className={`vocabulary-action-button ${
                          item.active ? 'is-danger' : 'is-enable'
                        }`}
                        onClick={() => setConfirmItem(item)}
                        title={item.active ? 'Desactivar vocabulario' : 'Activar vocabulario'}
                        aria-label={`${item.active ? 'Desactivar' : 'Activar'} el vocabulario ${item.maya_word}`}
                      >
                        {item.active ? <EyeOffIcon /> : <EyeIcon />}
                        <span className="vocabulary-action-label">
                          {item.active ? 'Desactivar' : 'Activar'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {modalOpen && (
         <div
          className="vocabulary-modal__overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="vocabulary-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vocabulary-modal-title"
          >
            <div className="vocabulary-modal__header">
              <div>
                <span>VOCABULARIO MAYA</span>
                <h2 id="vocabulary-modal-title">
                  {editingItem ? 'Editar palabra' : 'Agregar palabra'}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={closeModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div className="vocabulary-manager__alert vocabulary-manager__alert--error">
                  {error}
                </div>
              )}

              <div className="vocabulary-modal__body">
                <div className="vocabulary-form__field">
                  <label>Tema al que pertenece</label>

                  <div className="vocabulary-form__selected-topic">
                    <span>
                      {selectedTopic?.title || 'Tema no seleccionado'}
                    </span>
                    <small>La palabra se guardará dentro de esta carpeta.</small>
                  </div>
                </div>

                <div className="vocabulary-form__row">
                  <div className="vocabulary-form__field">
                    <label htmlFor="maya-word">Palabra en maya *</label>
                    <input
                      id="maya-word"
                      name="maya_word"
                      value={form.maya_word}
                      onChange={handleChange}
                      placeholder="Ej. Ja'"
                      required
                      maxLength={150}
                    />
                  </div>

                  <div className="vocabulary-form__field">
                    <label htmlFor="spanish-translation">
                      Traducción al español *
                    </label>
                    <input
                      id="spanish-translation"
                      name="spanish_translation"
                      value={form.spanish_translation}
                      onChange={handleChange}
                      placeholder="Ej. Agua"
                      required
                      maxLength={200}
                    />
                  </div>
                </div>

                <div className="vocabulary-form__field">
                  <label htmlFor="vocabulary-pronunciation">
                    Pronunciación
                  </label>
                  <input
                    id="vocabulary-pronunciation"
                    name="pronunciation"
                    value={form.pronunciation}
                    onChange={handleChange}
                    placeholder="Escribe cómo se pronuncia..."
                    maxLength={200}
                  />
                  <small>
                    Puedes escribir una guía sencilla para que el alumno
                    aprenda a pronunciar la palabra.
                  </small>
                </div>

                <div className="vocabulary-form__media">
                  <div className="vocabulary-form__field">
                    <label htmlFor="vocabulary-image">
                      Imagen de la palabra
                    </label>

                    <input
                      id="vocabulary-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                    />

                    <small>JPG, PNG o WEBP. Máximo 5 MB.</small>

                    {imageFile && (
                      <p className="vocabulary-form__file">
                        📷 {imageFile.name}
                      </p>
                    )}

                    <label htmlFor="vocabulary-image-url">
                      O pega un enlace de imagen
                    </label>
                    <input
                      id="vocabulary-image-url"
                      name="image_url"
                      type="url"
                      value={form.image_url}
                      onChange={handleChange}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="vocabulary-form__field">
                    <label htmlFor="vocabulary-audio">
                      Audio de pronunciación
                    </label>

                    <input
                      id="vocabulary-audio"
                      type="file"
                      accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm"
                      onChange={handleAudioChange}
                    />

                    <small>MP3, WAV, OGG, M4A o WEBM. Máximo 15 MB.</small>

                    {audioFile && (
                      <p className="vocabulary-form__file">
                        🎵 {audioFile.name}
                      </p>
                    )}

                    <label htmlFor="vocabulary-audio-url">
                      O pega un enlace de audio
                    </label>
                    <input
                      id="vocabulary-audio-url"
                      name="audio_url"
                      type="url"
                      value={form.audio_url}
                      onChange={handleChange}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="vocabulary-form__row">
                  <div className="vocabulary-form__field">
                    <label htmlFor="vocabulary-order">
                      Orden de aparición
                    </label>
                    <input
                      id="vocabulary-order"
                      name="sort_order"
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={handleChange}
                    />
                  </div>

                  <label className="vocabulary-form__checkbox">
                    <input
                      type="checkbox"
                      name="active"
                      checked={form.active}
                      onChange={handleChange}
                    />
                    <span>Palabra activa para los alumnos</span>
                  </label>
                </div>
              </div>

              <div className="vocabulary-modal__footer">
                <button
                  type="button"
                  className="vocabulary-modal__cancel"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="vocabulary-manager__add-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editingItem
                      ? 'Guardar cambios'
                      : 'Agregar palabra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmItem && (
        <div className="vocabulary-modal__overlay">
          <div className="vocabulary-confirm">
            <span>⚠️</span>
            <h3>
              {confirmItem.active
                ? '¿Desactivar esta palabra?'
                : '¿Activar esta palabra?'}
            </h3>
            <p>
              {confirmItem.active
                ? 'La palabra dejará de mostrarse a los alumnos, pero seguirá guardada en la base de datos.'
                : 'La palabra volverá a estar disponible para los alumnos.'}
            </p>

            <div>
              <button
                type="button"
                className="vocabulary-modal__cancel"
                onClick={() => setConfirmItem(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="vocabulary-manager__add-button"
                onClick={() => handleToggleActive(confirmItem)}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}