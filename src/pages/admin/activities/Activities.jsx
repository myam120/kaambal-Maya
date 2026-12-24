// Activities.jsx
import { Fragment, useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';
import QuestionEditor from './QuestionEditor';
import './Activities.css';

const ACTIVITY_TYPES = [
  { code: 'mcq', label: 'Opción múltiple', icon: '🔘' },
  { code: 'tf', label: 'Verdadero o falso', icon: '✓' },
  { code: 'match', label: 'Relacionar elementos', icon: '🔗' },
  { code: 'quiz', label: 'Quiz', icon: '📝' },
];

const EMPTY_FORM = {
  title: '',
  topic_id: '',
  level_id: '',
  activity_type_id: '',
  instructions: '',
  info_before_activity: '',
  time_limit_seconds: '',
  passing_score: '60',
};

function getType(code) {
  return ACTIVITY_TYPES.find((type) => type.code === code);
}

function formatDate(value) {
  if (!value) return 'Sin fecha';

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
  }).format(new Date(value));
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

function SendIcon() {
  return (
    <IconBase>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </IconBase>
  );
}

function EyeOffIcon() {
  return (
    <IconBase>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </IconBase>
  );
}

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [topics, setTopics] = useState([]);
  const [levels, setLevels] = useState([]);
  const [types, setTypes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPublicationId, setUpdatingPublicationId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [editingActivity, setEditingActivity] = useState(null);

  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [selectedTopicId, setSelectedTopicId] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [
        activitiesResult,
        topicsResult,
        levelsResult,
        typesResult,
      ] = await Promise.all([
        supabase
          .from('activities')
          .select(`
            id,
            title,
            topic_id,
            level_id,
            activity_type_id,
            instructions,
            info_before_activity,
            time_limit_seconds,
            passing_score,
            published,
            created_at,
            topics(title),
            levels(name),
            activity_types(code, description)
          `)
          .order('created_at', { ascending: false }),

        supabase
          .from('topics')
          .select('id, title, active')
          .eq('active', true)
          .order('sort_order', { ascending: true }),

        supabase
          .from('levels')
          .select('id, name, sort_order')
          .order('sort_order', { ascending: true }),

        supabase
          .from('activity_types')
          .select('id, code, description')
          .order('id', { ascending: true }),
      ]);

      const queryError =
        activitiesResult.error ||
        topicsResult.error ||
        levelsResult.error ||
        typesResult.error;

      if (queryError) throw queryError;

      setActivities(activitiesResult.data ?? []);
      setTopics(topicsResult.data ?? []);
      setLevels(levelsResult.data ?? []);
      setTypes(typesResult.data ?? []);
    } catch (err) {
      console.error('Error al cargar actividades:', err);
      setError(
        'No se pudieron cargar los datos. Revisa la consola y las políticas de acceso de Supabase.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleTogglePublication(activity) {
    const willPublish = !activity.published;

    setError('');
    setSuccess('');

    if (willPublish) {
      setUpdatingPublicationId(activity.id);

      try {
        const { data: questions, error: questionsError } = await supabase
          .from('questions')
          .select('id, text, points, question_type')
          .eq('activity_id', activity.id)
          .order('position', { ascending: true });

        if (questionsError) throw questionsError;

        if (!questions || questions.length === 0) {
          throw new Error(
            'No puedes publicar esta actividad porque todavía no tiene preguntas.'
          );
        }
       
      for (const question of questions) {
        if (!question.text?.trim() || Number(question.points) <= 0) {
          throw new Error(
            'Hay una pregunta sin enunciado o con puntos inválidos. Corrígela antes de publicar.'
          );
        }

        const questionType = question.question_type;

        // OPCIÓN MÚLTIPLE
        if (questionType === 'mcq') {
          const [
            { data: options, error: optionsError },
            { data: answer, error: answerError },
          ] = await Promise.all([
            supabase
              .from('options')
              .select('id, text')
              .eq('question_id', question.id),

            supabase
              .from('question_answers')
              .select('correct_option_id')
              .eq('question_id', question.id)
              .maybeSingle(),
          ]);

          if (optionsError) throw optionsError;
          if (answerError) throw answerError;

          const validOptions = (options ?? []).filter(
            (option) => option.text?.trim()
          );

          if (
            validOptions.length < 2 ||
            !answer?.correct_option_id ||
            !validOptions.some(
              (option) => option.id === answer.correct_option_id
            )
          ) {
            throw new Error(
              `La pregunta "${question.text}" necesita al menos dos opciones válidas y una respuesta correcta.`
            );
          }
        }

        // VERDADERO O FALSO
        else if (questionType === 'tf') {
          const { data: answer, error: answerError } = await supabase
            .from('question_answers')
            .select('correct_boolean')
            .eq('question_id', question.id)
            .maybeSingle();

          if (answerError) throw answerError;

          if (
            !answer ||
            typeof answer.correct_boolean !== 'boolean'
          ) {
            throw new Error(
              `La pregunta "${question.text}" necesita una respuesta correcta de Verdadero o Falso.`
            );
          }
        }

        // RELACIONAR ELEMENTOS
        else if (questionType === 'match') {
          const [
            { data: items, error: itemsError },
            { data: answers, error: answersError },
          ] = await Promise.all([
            supabase
              .from('match_items')
              .select('id, side, content')
              .eq('question_id', question.id),

            supabase
              .from('match_answers')
              .select('left_item_id, right_item_id')
              .eq('question_id', question.id),
          ]);

          if (itemsError) throw itemsError;
          if (answersError) throw answersError;

          const leftItems = (items ?? []).filter(
            (item) => item.side === 'left' && item.content?.trim()
          );

          const rightItems = (items ?? []).filter(
            (item) => item.side === 'right' && item.content?.trim()
          );

          const validAnswers = (answers ?? []).filter(
            (answer) =>
              leftItems.some((item) => item.id === answer.left_item_id) &&
              rightItems.some((item) => item.id === answer.right_item_id)
          );

          if (
            leftItems.length < 2 ||
            rightItems.length < 2 ||
            validAnswers.length !== leftItems.length ||
            leftItems.length !== rightItems.length
          ) {
            throw new Error(
              `La pregunta "${question.text}" necesita al menos dos parejas completas y correctamente relacionadas.`
            );
          }
        }

        // RESPUESTA ESCRITA
        else if (questionType === 'text') {
          const { data: answer, error: answerError } = await supabase
            .from('question_answers')
            .select('correct_text')
            .eq('question_id', question.id)
            .maybeSingle();

          if (answerError) throw answerError;

          if (!answer?.correct_text?.trim()) {
            throw new Error(
              `La pregunta "${question.text}" necesita una respuesta escrita correcta.`
            );
          }
        }

        else {
          throw new Error(
            `La pregunta "${question.text}" tiene un formato no válido.`
          );
        }
      }

        const { error: updateError } = await supabase
          .from('activities')
          .update({ published: true })
          .eq('id', activity.id);

        if (updateError) throw updateError;

        setSuccess('Actividad publicada correctamente.');
      } catch (err) {
        console.error('Error al publicar actividad:', err);
        setError(
          err.message || 'No se pudo publicar la actividad.'
        );
        return;
      } finally {
        setUpdatingPublicationId(null);
      }
    } else {
      setUpdatingPublicationId(activity.id);

      try {
        const { error: updateError } = await supabase
          .from('activities')
          .update({ published: false })
          .eq('id', activity.id);

        if (updateError) throw updateError;

        setSuccess('Se retiró la publicación de la actividad.');
      } catch (err) {
        console.error('Error al retirar publicación:', err);
        setError(
          err.message || 'No se pudo retirar la publicación.'
        );
        return;
      } finally {
        setUpdatingPublicationId(null);
      }
    }

    await loadData();
  }

  async function handleDeleteActivity(activity) {
    const confirmed = window.confirm(
      `¿Eliminar la actividad "${activity.title}" y todas sus preguntas? No se puede deshacer.`
    );
    if (!confirmed) return;

    setError('');
    setSuccess('');

    const { error: deleteError } = await supabase.rpc('eliminar_actividad', {
      p_id: String(activity.id),
    });

    if (deleteError) {
      console.error('Error al eliminar actividad:', deleteError);
      setError(
        deleteError.code === '23503'
          ? 'No se puede eliminar porque tiene registros de alumnos. Puedes retirar su publicación.'
          : deleteError.message
      );
      return;
    }

    await loadData();
    setSuccess('Actividad eliminada.');
  }

  function openForm() {
    setForm({ ...EMPTY_FORM, topic_id: selectedTopicId ?? '' });
    setFormError('');
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setFormError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setError('');
    setSuccess('');

    if (
      !form.title.trim() ||
      !form.topic_id ||
      !form.level_id ||
      !form.activity_type_id ||
      !form.info_before_activity.trim()
    ) {
      setFormError(
        'Completa el título, tema, nivel, tipo e información previa.'
      );
      return;
    }

    const passingScore = Number(form.passing_score);

    if (
      form.passing_score === '' ||
      !Number.isFinite(passingScore) ||
      passingScore < 0 ||
      passingScore > 100
    ) {
      setFormError(
        'La calificación mínima debe estar entre 0 y 100.'
      );
      return;
    }

    let timeLimit = null;

    if (form.time_limit_seconds !== '') {
      const minutes = Number(form.time_limit_seconds);

      if (!Number.isInteger(minutes) || minutes <= 0) {
        setFormError(
          'El tiempo límite debe ser un número entero de minutos mayor que cero.'
        );
        return;
      }

      timeLimit = minutes * 60;
    }

    setSaving(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData.user;

      if (!user) {
        throw new Error(
          'Tu sesión no está activa. Inicia sesión nuevamente.'
        );
      }

      const selectedType = types.find(
        (type) => String(type.id) === form.activity_type_id
      );

      if (!selectedType) {
        throw new Error(
          'Selecciona un tipo de actividad válido.'
        );
      }

      const { error: insertError } = await supabase
        .from('activities')
        .insert({
          title: form.title.trim(),
          topic_id: Number(form.topic_id),
          level_id: Number(form.level_id),
          activity_type_id: Number(form.activity_type_id),
          instructions: form.instructions.trim() || null,
          info_before_activity:
            form.info_before_activity.trim(),
          time_limit_seconds: timeLimit,
          passing_score: passingScore,
          published: false,
          created_by: user.id,
        });

      if (insertError) throw insertError;

      setShowForm(false);
      setForm({ ...EMPTY_FORM });
      setSuccess('La actividad se guardó como borrador.');
      await loadData();
    } catch (err) {
      console.error('Error al guardar actividad:', err);
      setFormError(
        err.message ||
          'No se pudo guardar la actividad. Revisa los permisos de Supabase.'
      );
    } finally {
      setSaving(false);
    }
  }

  const term = search.trim().toLowerCase();

  const matchesStatus = (activity) =>
    statusFilter === 'todos' ||
    (statusFilter === 'publicadas' && activity.published) ||
    (statusFilter === 'borradores' && !activity.published);

  const matchesTitle = (item) => (item.title ?? '').toLowerCase().includes(term);

  // Incluye temas 
  const allTopics = [...topics];
  activities.forEach((activity) => {
    if (!allTopics.some((topic) => topic.id === activity.topic_id)) {
      allTopics.push({
        id: activity.topic_id,
        title: activity.topics?.title ?? 'Sin tema',
      });
    }
  });

  const topicList = allTopics.map((topic) => ({
    ...topic,
    list: activities.filter((activity) => activity.topic_id === topic.id),
  }));

  const topicCards = topicList.filter(
    (topic) =>
      (statusFilter === 'todos' && matchesTitle(topic)) ||
      topic.list.some(
        (activity) =>
          matchesStatus(activity) &&
          (matchesTitle(topic) || matchesTitle(activity))
      )
  );

  const selectedTopic = topicList.find(
    (topic) => String(topic.id) === selectedTopicId
  );

  const levelOrder = (activity) =>
    levels.findIndex((level) => level.id === activity.level_id);

  const filteredActivities = (selectedTopic?.list ?? [])
    .filter((activity) => matchesStatus(activity) && matchesTitle(activity))
    .sort((a, b) => levelOrder(a) - levelOrder(b));

 const publishedCount = activities.filter(
  (activity) => activity.published
).length;

const draftCount = activities.length - publishedCount;

if (editingActivity) {
  return (
    <QuestionEditor
      activity={editingActivity}
      onBack={() => setEditingActivity(null)}
    />
  );
}
  
  return (
    <section className="activities-page">
      <header className="activities-header">
        <div>
          <span className="activities-eyebrow">
            CONTENIDO EDUCATIVO
          </span>
          <h1>Actividades</h1>
          <p>
            Crea y organiza ejercicios para que los alumnos
            practiquen el idioma maya por tema y nivel.
          </p>
        </div>

        <button
          type="button"
          className="activities-primary-button"
          onClick={openForm}
        >
          <span aria-hidden="true">＋</span>
          Nueva actividad
        </button>
      </header> 

      <div className="activities-stats">
        <article className="activities-stat-card">
          <span>Total de actividades</span>
          <strong>{activities.length}</strong>
        </article>

        <article className="activities-stat-card">
          <span>Publicadas</span>
          <strong>{publishedCount}</strong>
        </article>

        <article className="activities-stat-card">
          <span>Borradores</span>
          <strong>{draftCount}</strong>
        </article>
      </div>

      {error && (
        <div
          className="activities-alert activities-alert--error"
          role="alert"
        >
          {error}
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      {success && (
        <div
          className="activities-alert activities-alert--success"
          role="status"
        >
          {success}
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      <div className="activities-toolbar">
        <div className="activities-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Buscar actividad..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar actividad"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filtrar por publicación"
        >
          <option value="todos">Todos los estados</option>
          <option value="publicadas">Publicadas</option>
          <option value="borradores">Borradores</option>
        </select>
      </div>

      {selectedTopic && (
        <div className="activities-topic-header">
          <button
            type="button"
            className="activities-action-button"
            onClick={() => {
              setSelectedTopicId(null);
              setSearch('');
            }}
          >
            ← Volver a temas
          </button>
          <h2>{selectedTopic.title}</h2>
        </div>
      )}

      {loading ? (
        <div className="activities-empty">
          Cargando temas...
        </div>
        ) : !selectedTopic ? (
          topicCards.length === 0 ? (
            <div className="activities-empty">No se encontraron temas.</div>
          ) : (
            <div className="activities-grid">
              {topicCards.map((topic) => (
                <button
                  type="button"
                  key={topic.id}
                  className="activities-card activities-topic-card"
                  onClick={() => {
                    setSelectedTopicId(String(topic.id));
                    setSearch('');
                  }}
                >
                  <strong>{topic.title}</strong>
                  <span>{topic.list.length} actividad(es)</span>
                  <small>
                    {topic.list.filter((a) => a.published).length} publicada(s) ·{' '}
                    {topic.list.filter((a) => !a.published).length} borrador(es)
                  </small>
                </button>
              ))}
            </div>
          )
        ) : filteredActivities.length === 0 ? (
        <div className="activities-empty">
          <span aria-hidden="true">✏️</span>
          <h2>
            {selectedTopic.list.length === 0
              ? 'Todavía no hay actividades'
              : 'No se encontraron actividades'}
          </h2>
          <p>
            {selectedTopic.list.length === 0
              ? 'Cuando crees una actividad, aparecerá aquí.'
              : 'Prueba con otra búsqueda o modifica los filtros.'}
          </p>
          <button
            type="button"
            className="activities-secondary-button"
            onClick={loadData}
          >
            Actualizar lista
          </button>
        </div>
      ) : (
        <div className="activities-grid">
         {filteredActivities.map((activity, index) => {
            const type = getType(activity.activity_types?.code);
            const newLevel =
              activity.level_id !== filteredActivities[index - 1]?.level_id;

            return (
             <Fragment key={activity.id}>
              {newLevel && (
                <h3 className="activities-level-title">
                  {activity.levels?.name ?? 'Sin nivel'}
                </h3>
              )}
              <article className="activities-card">
                <div className="activities-card-top">
                  <span className="activities-card-icon">
                    {type?.icon ?? '📝'}
                  </span>
                  <span
                    className={`activities-status ${
                      activity.published
                        ? 'is-published'
                        : 'is-draft'
                    }`}
                  >
                    {activity.published ? 'Publicada' : 'Borrador'}
                  </span>
                </div>

                <h2>{activity.title}</h2>

                <p className="activities-card-description">
                  {activity.topics?.title ?? 'Sin tema asignado'}
                  {' · '}
                  {activity.levels?.name ?? 'Sin nivel'}
                </p>

                <div className="activities-card-type">
                  {type?.label ??
                    activity.activity_types?.description ??
                    'Tipo no identificado'}
                </div>

                <div className="activities-card-meta">
                  <span>Calificación mínima</span>
                  <strong>{activity.passing_score ?? 60}%</strong>
                </div>

                <div className="activities-card-meta">
                  <span>Tiempo límite</span>
                  <strong>
                    {activity.time_limit_seconds
                      ? `${Math.ceil(
                          activity.time_limit_seconds / 60
                        )} min`
                      : 'Sin límite'}
                  </strong>
                </div>

                <div className="activities-card-footer">
                    <span>
                        Creada: {formatDate(activity.created_at)}
                    </span>
                    </div>
                      <div className="activities-card-actions">
                        <button
                          type="button"
                          className="activities-action-button activities-edit-questions-button"
                          onClick={() => setEditingActivity(activity)}
                          title="Editar preguntas de la actividad"
                          aria-label={`Editar preguntas de ${activity.title}`}
                        >
                          <EditIcon />
                          <span>Editar preguntas</span>
                        </button>

                        <button
                          type="button"
                          className={`activities-action-button activities-publish-button ${
                            activity.published ? 'is-unpublish' : 'is-publish'
                          }`}
                          onClick={() => handleTogglePublication(activity)}
                          disabled={updatingPublicationId === activity.id}
                          title={
                            activity.published
                              ? 'Los alumnos dejarán de ver esta actividad'
                              : 'Los alumnos podrán ver esta actividad'
                          }
                          aria-label={
                            activity.published
                              ? `Retirar publicación de ${activity.title}`
                              : `Publicar ${activity.title}`
                          }
                        >
                          {updatingPublicationId === activity.id ? (
                            <span>Procesando...</span>
                          ) : activity.published ? (
                            <>
                              <EyeOffIcon />
                              <span>Retirar publicación</span>
                            </>
                          ) : (
                            <>
                              <SendIcon />
                              <span>Publicar actividad</span>
                            </>
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        className="activities-delete-button"
                        onClick={() => handleDeleteActivity(activity)}
                      >
                        Eliminar actividad
                      </button>
                    </article>
                </Fragment>
              );
            })}
        </div>
      )}

      {showForm && (
        <div className="activities-modal-overlay">
          <section
            className="activities-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-form-title"
          >
            <header className="activities-modal-header">
              <div>
                <span className="activities-eyebrow">
                  NUEVO CONTENIDO
                </span>
                <h2 id="activity-form-title">
                  Crear actividad
                </h2>
                <p>
                  La actividad se guardará como borrador para
                  que puedas agregarle preguntas después.
                </p>
              </div>

              <button
                type="button"
                className="activities-modal-close"
                onClick={closeForm}
                disabled={saving}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </header>

            <form
              className="activities-form"
              onSubmit={handleSubmit}
            >
              {formError && (
                <div
                  className="activities-alert activities-alert--error"
                  role="alert"
                >
                  {formError}
                </div>
              )}

              <div className="activities-form-field">
                <label htmlFor="activity-title">
                  Título de la actividad *
                </label>
                <input
                  id="activity-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Ej. Aprende los números en maya"
                  maxLength={150}
                  required
                />
              </div>

              <div className="activities-form-row">
                <div className="activities-form-field">
                  <label htmlFor="activity-topic">Tema *</label>
                  <select
                    id="activity-topic"
                    name="topic_id"
                    value={form.topic_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Selecciona un tema</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={String(topic.id)}>
                        {topic.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="activities-form-field">
                  <label htmlFor="activity-level">Nivel *</label>
                  <select
                    id="activity-level"
                    name="level_id"
                    value={form.level_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Selecciona un nivel</option>
                    {levels.map((level) => (
                      <option key={level.id} value={String(level.id)}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="activities-form-field">
                <label htmlFor="activity-type">
                  Tipo de actividad *
                </label>
                <select
                  id="activity-type"
                  name="activity_type_id"
                  value={form.activity_type_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Selecciona un tipo</option>
                  {types.map((type) => {
                    const details = getType(type.code);

                    return (
                      <option key={type.id} value={String(type.id)}>
                        {details?.label ?? type.description}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="activities-form-field">
                <label htmlFor="activity-info">
                  Información previa para el alumno *
                </label>
                <textarea
                  id="activity-info"
                  name="info_before_activity"
                  value={form.info_before_activity}
                  onChange={handleChange}
                  placeholder="Explica qué debe saber el alumno antes de comenzar..."
                  rows={4}
                  required
                />
                <small>
                  Este contenido se mostrará antes de iniciar la actividad.
                </small>
              </div>

              <div className="activities-form-field">
                <label htmlFor="activity-instructions">
                  Instrucciones
                </label>
                <textarea
                  id="activity-instructions"
                  name="instructions"
                  value={form.instructions}
                  onChange={handleChange}
                  placeholder="Indica cómo debe resolver el ejercicio..."
                  rows={3}
                />
              </div>

              <div className="activities-form-row">
                <div className="activities-form-field">
                  <label htmlFor="activity-time">
                    Tiempo límite (minutos)
                  </label>
                  <input
                    id="activity-time"
                    name="time_limit_seconds"
                    type="number"
                    min="1"
                    step="1"
                    value={form.time_limit_seconds}
                    onChange={handleChange}
                    placeholder="Sin límite"
                  />
                  <small>Déjalo vacío si no tendrá límite.</small>
                </div>

                <div className="activities-form-field">
                  <label htmlFor="activity-score">
                    Calificación mínima (%) *
                  </label>
                  <input
                    id="activity-score"
                    name="passing_score"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={form.passing_score}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="activities-draft-note">
                <span aria-hidden="true">📂</span>
                <span>
                  Se guardará como <strong>borrador</strong>.
                  No estará publicada para los alumnos.
                </span>
              </div>

              <footer className="activities-form-actions">
                <button
                  type="button"
                  className="activities-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="activities-primary-button"
                  disabled={saving}
                >
                  {saving ? 'Guardando...' : 'Guardar borrador'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}