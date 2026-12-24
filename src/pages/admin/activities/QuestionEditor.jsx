// QuestionEditor.jsx
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './QuestionEditor.css';

const EMPTY_OPTION = () => ({ text: '' });
const EMPTY_PAIR = () => ({ left: '', right: '' });

function emptyQuestion(questionType = 'mcq') {
  return {
    id: null,
    text: '',
    questionType,
    points: '1',
    options: [EMPTY_OPTION(), EMPTY_OPTION()],
    correctOptionIndex: '0',
    correctBoolean: 'true',
    pairs: [EMPTY_PAIR(), EMPTY_PAIR()],
    correctText: '',
  };
}

export default function QuestionEditor({ activity, onBack }) {
  const typeCode = activity.activity_types?.code ?? '';
  const isQuiz = typeCode === 'quiz';

  const [questions, setQuestions] = useState([]);
  const [form, setForm] = useState(() =>
    emptyQuestion(typeCode === 'tf' || typeCode === 'match' ? typeCode : 'mcq')
  );

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const questionType = isQuiz ? form.questionType : typeCode;

  const multipleChoice = questionType === 'mcq';
  const isTrueFalse = questionType === 'tf';
  const isMatching = questionType === 'match';
  const isTextAnswer = questionType === 'text';

  const loadQuestions = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const { data, error: queryError } = await supabase
        .from('questions')
        .select('id, text, position, points, question_type')
        .eq('activity_id', activity.id)
        .order('position', { ascending: true });

      if (queryError) throw queryError;

      setQuestions(data ?? []);
      setError('');
    } catch (err) {
      console.error('Error al cargar preguntas:', err);
      setError(
        err.message ||
          'No se pudieron cargar las preguntas. Revisa las políticas RLS.'
      );
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [activity.id]);

    useEffect(() => {
      let cancelled = false;

  async function fetchQuestions() {
    try {
      const { data, error: queryError } = await supabase
        .from('questions')
        .select('id, text, position, points, question_type')
        .eq('activity_id', activity.id)
        .order('position', { ascending: true });

      if (queryError) throw queryError;

      if (!cancelled) {
        setQuestions(data ?? []);
        setError('');
      }
    } catch (err) {
      console.error('Error al cargar preguntas:', err);

      if (!cancelled) {
        setError(
          err.message ||
            'No se pudieron cargar las preguntas. Revisa las políticas RLS.'
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  fetchQuestions();

  return () => {
    cancelled = true;
  };
}, [activity.id]);

  function updateField(name, value) {
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function updateOption(index, value) {
    setForm((previous) => ({
      ...previous,
      options: previous.options.map((option, i) =>
        i === index ? { ...option, text: value } : option
      ),
    }));
  }

  function updatePair(index, field, value) {
    setForm((previous) => ({
      ...previous,
      pairs: previous.pairs.map((pair, i) =>
        i === index ? { ...pair, [field]: value } : pair
      ),
    }));
  }

  function openNewQuestion() {
    const defaultType = typeCode === 'quiz' ? 'mcq' : typeCode;

    setForm(emptyQuestion(defaultType));
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  async function openEditQuestion(question) {
    setError('');
    setSuccess('');

    try {
      const loaded = emptyQuestion(
        question.question_type || (isQuiz ? 'mcq' : typeCode)
      );

      loaded.id = question.id;
      loaded.text = question.text;
      loaded.points = String(question.points ?? 1);

      if (loaded.questionType === 'mcq') {
        const { data: options, error: optionsError } = await supabase
          .from('options')
          .select('id, text, position')
          .eq('question_id', question.id)
          .order('position', { ascending: true });

        if (optionsError) throw optionsError;

        const { data: answer, error: answerError } = await supabase
          .from('question_answers')
          .select('correct_option_id')
          .eq('question_id', question.id)
          .maybeSingle();

        if (answerError) throw answerError;

        loaded.options =
          options?.length > 0
            ? options.map((option) => ({
                id: option.id,
                text: option.text ?? '',
              }))
            : [EMPTY_OPTION(), EMPTY_OPTION()];

        const correctIndex = loaded.options.findIndex(
          (option) => option.id === answer?.correct_option_id
        );

        loaded.correctOptionIndex = String(
          correctIndex >= 0 ? correctIndex : 0
        );
      } else if (loaded.questionType === 'tf') {
        const { data: answer, error: answerError } = await supabase
          .from('question_answers')
          .select('correct_boolean')
          .eq('question_id', question.id)
          .maybeSingle();

        if (answerError) throw answerError;

        loaded.correctBoolean = answer?.correct_boolean === false ? 'false' : 'true';
      } else if (loaded.questionType === 'match') {
        const { data: items, error: itemsError } = await supabase
          .from('match_items')
          .select('id, side, content, position')
          .eq('question_id', question.id)
          .order('position', { ascending: true });

        if (itemsError) throw itemsError;

        const { data: answers, error: answersError } = await supabase
          .from('match_answers')
          .select('left_item_id, right_item_id')
          .eq('question_id', question.id);

        if (answersError) throw answersError;

        const leftItems = (items ?? []).filter(
          (item) => item.side === 'left'
        );
        const rightItems = (items ?? []).filter(
          (item) => item.side === 'right'
        );

        loaded.pairs = leftItems.length > 0
          ? leftItems.map((leftItem) => {
              const answer = (answers ?? []).find(
                (item) => item.left_item_id === leftItem.id
              );

              const rightItem = rightItems.find(
                (item) => item.id === answer?.right_item_id
              );

              return {
                leftId: leftItem.id,
                rightId: rightItem?.id,
                left: leftItem.content,
                right: rightItem?.content ?? '',
              };
            })
          : [EMPTY_PAIR(), EMPTY_PAIR()];
          
      } else if (loaded.questionType === 'text') {
        const { data: answer, error: answerError } = await supabase
          .from('question_answers')
          .select('correct_text')
          .eq('question_id', question.id)
          .maybeSingle();

        if (answerError) throw answerError;

        loaded.correctText = answer?.correct_text ?? '';
      }

      setForm(loaded);
      setShowForm(true);
    } catch (err) {
      console.error('Error al abrir pregunta:', err);
      setError(err.message || 'No se pudo abrir esta pregunta.');
    }
  }

  async function removeExistingAnswerData(questionId) {
    // Eliminar primero las relaciones que apuntan a los elementos.
    const { error: matchAnswersError } = await supabase
      .from('match_answers')
      .delete()
      .eq('question_id', questionId);

    if (matchAnswersError) throw matchAnswersError;

    const { error: answerError } = await supabase
      .from('question_answers')
      .delete()
      .eq('question_id', questionId);

    if (answerError) throw answerError;

    const { error: optionsError } = await supabase
      .from('options')
      .delete()
      .eq('question_id', questionId);

    if (optionsError) throw optionsError;

    const { error: itemsError } = await supabase
      .from('match_items')
      .delete()
      .eq('question_id', questionId);

    if (itemsError) throw itemsError;
  }

  async function contarRespuestas(column, values) {
    if (values.length === 0) return 0;
    const { count, error } = await supabase
      .from('attempt_answers')
      .select('*', { count: 'exact', head: true })
      .in(column, values);
    if (error) throw error;
    return count ?? 0;
  }

  // Actualiza si ya tiene id; si no, inserta
  async function guardarFila(table, id, row) {
    const query = id
      ? supabase.from(table).update(row).eq('id', id)
      : supabase.from(table).insert(row);
    const { data, error } = await query.select('id').single();
    if (error) throw error;
    return data.id;
  }

  async function guardarRespuesta(questionId, valores) {
    const row = {
      correct_option_id: null,
      correct_boolean: null,
      correct_text: null,
      ...valores,
    };
    const { data, error } = await supabase
      .from('question_answers')
      .update(row)
      .eq('question_id', questionId)
      .select('question_id');
    if (error) throw error;

    if (data.length === 0) {
      const { error: insertError } = await supabase
        .from('question_answers')
        .insert({ question_id: questionId, ...row });
      if (insertError) throw insertError;
    }
  }

  async function borrarSobrantes(table, questionId, conservar) {
    let query = supabase.from(table).delete().eq('question_id', questionId);
    if (conservar.length) query = query.not('id', 'in', `(${conservar.join(',')})`);
    const { error } = await query;
    if (error) throw error;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const questionText = form.text.trim();
    const points = Number(form.points);
    const selectedQuestionType = isQuiz
      ? form.questionType
      : typeCode;

    if (!questionText) {
      setError('Escribe el enunciado de la pregunta.');
      return;
    }

    if (!Number.isFinite(points) || points <= 0) {
      setError('Los puntos deben ser un número mayor que cero.');
      return;
    }

    let cleanOptions = [];
    let cleanPairs = [];

    if (multipleChoice) {
      cleanOptions = form.options.map((option) => option.text.trim());

      if (
        cleanOptions.length < 2 ||
        cleanOptions.some((option) => !option) ||
        new Set(cleanOptions.map((option) => option.toLowerCase())).size !==
          cleanOptions.length
      ) {
        setError(
          'Agrega al menos dos opciones completas y sin duplicados.'
        );
        return;
      }

      if (
        Number(form.correctOptionIndex) < 0 ||
        Number(form.correctOptionIndex) >= cleanOptions.length
      ) {
        setError('Selecciona la respuesta correcta.');
        return;
      }
    }

    if (isMatching) {
      cleanPairs = form.pairs.map((pair) => ({
        left: pair.left.trim(),
        right: pair.right.trim(),
      }));

      if (
        cleanPairs.length < 2 ||
        cleanPairs.some((pair) => !pair.left || !pair.right)
      ) {
        setError('Completa al menos dos parejas.');
        return;
      }

      const leftValues = cleanPairs.map((pair) => pair.left.toLowerCase());
      const rightValues = cleanPairs.map((pair) => pair.right.toLowerCase());

      if (
        new Set(leftValues).size !== leftValues.length ||
        new Set(rightValues).size !== rightValues.length
      ) {
        setError('No repitas palabras dentro del mismo lado.');
        return;
      }
    }

    if (isTextAnswer && !form.correctText.trim()) {
      setError('Escribe la respuesta correcta.');
      return;
    }

    setSaving(true);

    try {
      let questionId = form.id;
      const datos = {
        text: questionText,
        points,
        question_type: selectedQuestionType,
      };

      if (questionId) {
        // Verificar ANTES de modificar nada
        const { data: actuales, error: actualesError } = await supabase
          .from('options')
          .select('id')
          .eq('question_id', questionId);
        if (actualesError) throw actualesError;

        const quedan = multipleChoice ? form.options.map((o) => o.id) : [];
        const quitadas = actuales
          .map((o) => o.id)
          .filter((id) => !quedan.includes(id));

        if (await contarRespuestas('selected_option_id', quitadas)) {
          throw new Error(
            'No puedes quitar una opción que los alumnos ya eligieron ni cambiar el formato de esta pregunta.'
          );
        }

        await guardarFila('questions', questionId, datos);
      } else {
        questionId = await guardarFila('questions', null, {
          ...datos,
          activity_id: activity.id,
          position: questions.length + 1,
        });
      }

      const optionIds = [];
      const itemIds = [];

      const { error: parejasError } = await supabase
        .from('match_answers')
        .delete()
        .eq('question_id', questionId);
      if (parejasError) throw parejasError;

      if (multipleChoice) {
        for (const [i, text] of cleanOptions.entries()) {
          optionIds.push(
            await guardarFila('options', form.options[i].id, {
              question_id: questionId,
              text,
              position: i + 1,
            })
          );
        }
        await guardarRespuesta(questionId, {
          correct_option_id: optionIds[Number(form.correctOptionIndex)],
        });
      } else if (isTrueFalse) {
        await guardarRespuesta(questionId, {
          correct_boolean: form.correctBoolean === 'true',
        });
      } else if (isTextAnswer) {
        await guardarRespuesta(questionId, {
          correct_text: form.correctText.trim(),
        });
      } else if (isMatching) {
        const { error: respuestaError } = await supabase
          .from('question_answers')
          .delete()
          .eq('question_id', questionId);
        if (respuestaError) throw respuestaError;

        for (const [i, pair] of cleanPairs.entries()) {
          const base = { question_id: questionId, position: i + 1 };
          const leftId = await guardarFila('match_items', form.pairs[i].leftId, {
            ...base,
            side: 'left',
            content: pair.left,
          });
          const rightId = await guardarFila('match_items', form.pairs[i].rightId, {
            ...base,
            side: 'right',
            content: pair.right,
          });
          itemIds.push(leftId, rightId);

          const { error: matchError } = await supabase
            .from('match_answers')
            .insert({
              question_id: questionId,
              left_item_id: leftId,
              right_item_id: rightId,
            });
          if (matchError) throw matchError;
        }
      }

      await borrarSobrantes('options', questionId, optionIds);
      await borrarSobrantes('match_items', questionId, itemIds);

      setShowForm(false);
      setForm(emptyQuestion());
      setSuccess(
        form.id ? 'Pregunta actualizada.' : 'Pregunta creada correctamente.'
      );

      await loadQuestions(true);
    } catch (err) {
      console.error('Error al guardar pregunta:', err);
      setError(
        err.message ||
          'No se pudo guardar la pregunta. Revisa las políticas RLS de Supabase.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(question) {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar la pregunta "${question.text}"?`
    );

    if (!confirmed) return;

    setDeletingId(question.id);
    setError('');
    setSuccess('');

    try {
      if (await contarRespuestas('question_id', [question.id])) {
        throw new Error('No se puede eliminar: los alumnos ya respondieron esta pregunta.');
      }
      await removeExistingAnswerData(question.id);

      const { error: deleteError } = await supabase
        .from('questions')
        .delete()
        .eq('id', question.id);

      if (deleteError) throw deleteError;

      setSuccess('Pregunta eliminada.');

      await loadQuestions();
    } catch (err) {
      console.error('Error al eliminar pregunta:', err);
      setError(
        err.message ||
          'No se pudo eliminar la pregunta. Revisa las políticas RLS.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function addQuestionRow() {
    if (multipleChoice) {
      setForm((previous) => ({
        ...previous,
        options: [...previous.options, EMPTY_OPTION()],
      }));
    } else if (isMatching) {
      setForm((previous) => ({
        ...previous,
        pairs: [...previous.pairs, EMPTY_PAIR()],
      }));
    }
  }

  function removeQuestionRow(index) {
    if (multipleChoice && form.options.length > 2) {
      setForm((previous) => {
        const options = previous.options.filter((_, i) => i !== index);
        let correctOptionIndex = Number(previous.correctOptionIndex);

        if (correctOptionIndex === index) {
          correctOptionIndex = 0;
        } else if (correctOptionIndex > index) {
          correctOptionIndex -= 1;
        }

        return {
          ...previous,
          options,
          correctOptionIndex: String(correctOptionIndex),
        };
      });
    } else if (isMatching && form.pairs.length > 2) {
      setForm((previous) => ({
        ...previous,
        pairs: previous.pairs.filter((_, i) => i !== index),
      }));
    }
  }

 return (
    <section className="question-editor">
      <button
        type="button"
        className="activities-action-button question-editor-back"
        onClick={onBack}
      >
        ← Volver a actividades
      </button>

      <header className="question-editor-header">
        <span className="activities-eyebrow">EDITOR DE CONTENIDO</span>
        <h1>{activity.title}</h1>
        <p>
          {activity.topics?.title ?? 'Sin tema'} ·{' '}
          {activity.levels?.name ?? 'Sin nivel'}
        </p>

        <div className="question-editor-summary">
          <span>{activity.activity_types?.description ?? typeCode}</span>
          <span>{questions.length} pregunta(s)</span>
          <span>{activity.published ? 'Publicada' : 'Borrador'}</span>
        </div>
      </header>

      {error && (
        <div className="activities-alert activities-alert--error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Cerrar">
            ×
          </button>
        </div>
      )}

      {success && (
        <div
          className="activities-alert activities-alert--success"
          role="status"
        >
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>
      )}

      <div className="question-editor-section-header">
        <div>
          <h2>Preguntas</h2>
          <p>Administra el contenido que resolverán los alumnos.</p>
        </div>

        <button
          type="button"
          className="activities-primary-button"
          onClick={openNewQuestion}
        >
          + Agregar pregunta
        </button>
      </div>

      {loading ? (
        <div className="activities-empty">Cargando preguntas...</div>
      ) : questions.length === 0 ? (
        <div className="activities-empty">
          <span aria-hidden="true">📝</span>
          <h2>Esta actividad todavía no tiene preguntas</h2>
          <p>Agrega la primera pregunta para comenzar a construirla.</p>
        </div>
      ) : (
        <div className="question-list">
          {questions.map((question, index) => (
            <article className="question-card" key={question.id}>
              <div className="question-card-number">{index + 1}</div>

              <div className="question-card-content">
                <h3>{question.text}</h3>

                <p>
                  {question.points} punto(s) · {
                    {
                      mcq: 'Opción múltiple',
                      tf: 'Verdadero o Falso',
                      match: 'Relacionar elementos',
                      text: 'Respuesta escrita',
                    }[question.question_type] ?? 'Formato no identificado'
                  }
                </p>
              </div>

              <div className="question-card-actions">
                <button
                  type="button"
                  className="activities-action-button"
                  onClick={() => openEditQuestion(question)}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="question-delete-button"
                  onClick={() => handleDelete(question)}
                  disabled={deletingId === question.id}
                >
                  {deletingId === question.id ? 'Eliminando...' : 'Eliminar'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div className="activities-modal-overlay">
          <section
            className="activities-modal question-editor-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="question-form-title"
          >
            <header className="activities-modal-header">
              <div>
                <span className="activities-eyebrow">
                  {form.id ? 'MODIFICAR CONTENIDO' : 'NUEVO CONTENIDO'}
                </span>
                <h2 id="question-form-title">
                  {form.id ? 'Editar pregunta' : 'Agregar pregunta'}
                </h2>
                <p>
                  Tipo de actividad:{' '}
                  {activity.activity_types?.description ?? typeCode}
                </p>
              </div>

              <button
                type="button"
                className="activities-modal-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </header>

            <form className="activities-form" onSubmit={handleSubmit}>
              <div className="activities-form-field">
                <label htmlFor="question-text">Enunciado de la pregunta *</label>
                <textarea
                  id="question-text"
                  value={form.text}
                  onChange={(event) => updateField('text', event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Escribe la pregunta o afirmación..."
                  required
                />
              </div>

              {isQuiz && (
                <div className="activities-form-field">
                  <label htmlFor="question-type">
                    Formato de la pregunta *
                  </label>

                  <select
                    id="question-type"
                    value={form.questionType}
                    onChange={(event) =>
                      updateField('questionType', event.target.value)
                    }
                  >
                    <option value="mcq">Opción múltiple</option>
                    <option value="tf">Verdadero o Falso</option>
                    <option value="match">Relacionar elementos</option>
                    <option value="text">Respuesta escrita</option>
                  </select>
                </div>
              )}

              <div className="activities-form-field">
                <label htmlFor="question-points">Puntos *</label>
                <input
                  id="question-points"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={form.points}
                  onChange={(event) => updateField('points', event.target.value)}
                  required
                />
              </div>

              {multipleChoice && (
                <div className="question-answer-builder">
                  <div className="question-builder-heading">
                    <div>
                      <h3>Opciones de respuesta</h3>
                      <p>Marca cuál de las opciones es la correcta.</p>
                    </div>
                  </div>

                  {form.options.map((option, index) => (
                    <div className="question-option-row" key={index}>
                      <input
                        type="radio"
                        name="correct-option"
                        aria-label={`Marcar opción ${index + 1} como correcta`}
                        checked={Number(form.correctOptionIndex) === index}
                        onChange={() =>
                          updateField('correctOptionIndex', String(index))
                        }
                      />

                      <input
                        type="text"
                        value={option.text}
                        onChange={(event) =>
                          updateOption(index, event.target.value)
                        }
                        placeholder={`Opción ${index + 1}`}
                        maxLength={500}
                        required
                      />

                      {form.options.length > 2 && (
                        <button
                          type="button"
                          className="question-remove-row"
                          onClick={() => removeQuestionRow(index)}
                          aria-label={`Eliminar opción ${index + 1}`}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    className="question-add-row"
                    onClick={addQuestionRow}
                  >
                    + Agregar opción
                  </button>
                </div>
              )}

              {isTrueFalse && (
                <div className="question-answer-builder">
                  <h3>Respuesta correcta</h3>

                  <div className="question-boolean-options">
                    <label>
                      <input
                        type="radio"
                        name="correct-boolean"
                        value="true"
                        checked={form.correctBoolean === 'true'}
                        onChange={(event) =>
                          updateField('correctBoolean', event.target.value)
                        }
                      />
                      Verdadero
                    </label>

                    <label>
                      <input
                        type="radio"
                        name="correct-boolean"
                        value="false"
                        checked={form.correctBoolean === 'false'}
                        onChange={(event) =>
                          updateField('correctBoolean', event.target.value)
                        }
                      />
                      Falso
                    </label>
                  </div>
                </div>
              )}

              {isMatching && (
                <div className="question-answer-builder">
                  <div className="question-builder-heading">
                    <div>
                      <h3>Parejas que deben relacionarse</h3>
                      <p>
                        Escribe el elemento de la izquierda y su pareja
                        correcta de la derecha.
                      </p>
                    </div>
                  </div>

                  <div className="question-match-headings">
                    <span>Palabra o frase A</span>
                    <span>Palabra o frase B</span>
                  </div>

                  {form.pairs.map((pair, index) => (
                    <div className="question-match-row" key={index}>
                      <input
                        type="text"
                        value={pair.left}
                        onChange={(event) =>
                          updatePair(index, 'left', event.target.value)
                        }
                        placeholder={`Elemento ${index + 1}`}
                        maxLength={500}
                        required
                      />

                      <input
                        type="text"
                        value={pair.right}
                        onChange={(event) =>
                          updatePair(index, 'right', event.target.value)
                        }
                        placeholder={`Pareja ${index + 1}`}
                        maxLength={500}
                        required
                      />

                      {form.pairs.length > 2 && (
                        <button
                          type="button"
                          className="question-remove-row"
                          onClick={() => removeQuestionRow(index)}
                          aria-label={`Eliminar pareja ${index + 1}`}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    className="question-add-row"
                    onClick={addQuestionRow}
                  >
                    + Agregar pareja
                  </button>
                </div>
              )}

              {isTextAnswer && (
                <div className="question-answer-builder">
                  <div className="question-builder-heading">
                    <div>
                      <h3>Respuesta correcta</h3>
                      <p>
                        Escribe la respuesta que se utilizará para calificar
                        automáticamente al alumno.
                      </p>
                    </div>
                  </div>

                  <div className="activities-form-field">
                    <label htmlFor="question-correct-text">
                      Respuesta esperada *
                    </label>

                    <textarea
                      id="question-correct-text"
                      value={form.correctText}
                      onChange={(event) =>
                        updateField('correctText', event.target.value)
                      }
                      rows={3}
                      maxLength={1000}
                      placeholder="Escribe la respuesta correcta..."
                      required
                    />
                  </div>
                </div>
              )}

              {!multipleChoice &&
                !isTrueFalse &&
                !isMatching &&
                !isTextAnswer && (
                  <p className="question-editor-warning">
                    Este formato todavía no está configurado.
                  </p>
                )}

              <div className="activities-form-actions">
                <button
                  type="button"
                  className="activities-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="activities-primary-button"
                  disabled={saving}
                >
                  {saving ? 'Guardando...' : 'Guardar pregunta'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}