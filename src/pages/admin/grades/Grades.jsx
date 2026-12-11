
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './Grades.css';

function formatDate(value) {
  if (!value) return 'Sin fecha';

  return new Date(value).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPercentage(score, maxScore) {
  const scoreNumber = Number(score) || 0;
  const maxNumber = Number(maxScore) || 0;

  if (maxNumber <= 0) return 0;

  return Math.round((scoreNumber / maxNumber) * 100);
}

function getResultStatus(percentage, passingScore) {
  return percentage >= Number(passingScore ?? 70)
    ? 'Aprobado'
    : 'No aprobado';
}

function getErrorMessage(error) {
  console.error('Error al cargar calificaciones:', error);

  if (error?.code === '42501') {
    return 'No tienes permisos para consultar las calificaciones.';
  }

  return error?.message || 'No se pudieron cargar las calificaciones.';
}

export default function Grades() {
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');

  useEffect(() => {
    loadGrades();
  }, []);

  async function loadGrades() {
    setLoading(true);
    setError('');

    try {
      // 1. Obtener únicamente los intentos terminados y calificados.
      const { data: attempts, error: attemptsError } = await supabase
        .from('attempts')
        .select(`
          id,
          student_id,
          activity_id,
          started_at,
          finished_at,
          score,
          max_score,
          status
        `)
        .eq('status', 'graded')
        .order('finished_at', { ascending: false });

      if (attemptsError) throw attemptsError;

      if (!attempts || attempts.length === 0) {
        setGrades([]);
        return;
      }

      // 2. Obtener los identificadores necesarios.
      const studentIds = [
        ...new Set(attempts.map((item) => item.student_id)),
      ];

      const activityIds = [
        ...new Set(attempts.map((item) => item.activity_id)),
      ];

      // 3. Consultar los datos relacionados.
      const [
        profilesResult,
        activitiesResult,
        groupsResult,
        topicsResult,
        levelsResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, name, email, group_id')
          .in('id', studentIds),

        supabase
          .from('activities')
          .select('id, title, passing_score, topic_id, level_id')
          .in('id', activityIds),

        supabase
          .from('student_groups')
          .select('id, name'),

        supabase
          .from('topics')
          .select('id, title'),

        supabase
          .from('levels')
          .select('id, name'),
      ]);

      const queryResults = [
        profilesResult,
        activitiesResult,
        groupsResult,
        topicsResult,
        levelsResult,
      ];

      const failedQuery = queryResults.find((result) => result.error);

      if (failedQuery) throw failedQuery.error;

      // 4. Crear mapas para relacionar los registros.
      const profilesMap = new Map(
        (profilesResult.data ?? []).map((item) => [item.id, item])
      );

      const activitiesMap = new Map(
        (activitiesResult.data ?? []).map((item) => [item.id, item])
      );

      const groupsMap = new Map(
        (groupsResult.data ?? []).map((item) => [item.id, item])
      );

      const topicsMap = new Map(
        (topicsResult.data ?? []).map((item) => [item.id, item])
      );

      const levelsMap = new Map(
        (levelsResult.data ?? []).map((item) => [item.id, item])
      );

      // 5. Construir los registros que mostrará la vista.
      const formattedGrades = attempts.map((attempt) => {
        const student = profilesMap.get(attempt.student_id);
        const activity = activitiesMap.get(attempt.activity_id);

        const group = student?.group_id
          ? groupsMap.get(student.group_id)
          : null;

        const topic = activity?.topic_id
          ? topicsMap.get(activity.topic_id)
          : null;

        const level = activity?.level_id
          ? levelsMap.get(activity.level_id)
          : null;

        const percentage = getPercentage(
          attempt.score,
          attempt.max_score
        );

        const passingScore = activity?.passing_score ?? 70;

        return {
          id: attempt.id,
          studentId: attempt.student_id,
          studentName: student?.name ?? 'Alumno no disponible',
          studentEmail: student?.email ?? '',
          groupId: student?.group_id ?? '',
          groupName: group?.name ?? 'Sin grupo',

          activityId: attempt.activity_id,
          activityTitle: activity?.title ?? 'Actividad no disponible',

          topicId: activity?.topic_id ?? '',
          topicName: topic?.title ?? 'Tema no disponible',

          levelId: activity?.level_id ?? '',
          levelName: level?.name ?? 'Nivel no disponible',

          score: Number(attempt.score) || 0,
          maxScore: Number(attempt.max_score) || 0,
          percentage,
          passingScore: Number(passingScore),
          result: getResultStatus(percentage, passingScore),

          startedAt: attempt.started_at,
          finishedAt: attempt.finished_at,
        };
      });

      setGrades(formattedGrades);
    } catch (err) {
      setError(getErrorMessage(err));
      setGrades([]);
    } finally {
      setLoading(false);
    }
  }

  // Opciones de filtros disponibles según los registros obtenidos.
  const groups = useMemo(() => {
    const unique = new Map();

    grades.forEach((grade) => {
      if (grade.groupId !== '') {
        unique.set(String(grade.groupId), grade.groupName);
      }
    });

    return [...unique.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'es')
    );
  }, [grades]);

  const topics = useMemo(() => {
    const unique = new Map();

    grades.forEach((grade) => {
      if (grade.topicId !== '') {
        unique.set(String(grade.topicId), grade.topicName);
      }
    });

    return [...unique.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'es')
    );
  }, [grades]);

  const levels = useMemo(() => {
    const unique = new Map();

    grades.forEach((grade) => {
      if (grade.levelId !== '') {
        unique.set(String(grade.levelId), grade.levelName);
      }
    });

    return [...unique.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'es')
    );
  }, [grades]);

  // Aplicar búsqueda y filtros.
  const filteredGrades = useMemo(() => {
    const term = search.trim().toLowerCase();

    return grades.filter((grade) => {
      const matchesSearch =
        !term ||
        grade.studentName.toLowerCase().includes(term) ||
        grade.studentEmail.toLowerCase().includes(term) ||
        grade.activityTitle.toLowerCase().includes(term);

      const matchesGroup =
        !groupFilter || String(grade.groupId) === groupFilter;

      const matchesTopic =
        !topicFilter || String(grade.topicId) === topicFilter;

      const matchesLevel =
        !levelFilter || String(grade.levelId) === levelFilter;

      const matchesStatus =
        statusFilter === 'todos' ||
        (statusFilter === 'aprobados' && grade.result === 'Aprobado') ||
        (statusFilter === 'no_aprobados' &&
          grade.result === 'No aprobado');

      return (
        matchesSearch &&
        matchesGroup &&
        matchesTopic &&
        matchesLevel &&
        matchesStatus
      );
    });
  }, [
    grades,
    search,
    groupFilter,
    topicFilter,
    levelFilter,
    statusFilter,
  ]);

  // Estadísticas de los registros filtrados.
  const statistics = useMemo(() => {
    const total = filteredGrades.length;

    const approved = filteredGrades.filter(
      (grade) => grade.result === 'Aprobado'
    ).length;

    const notApproved = total - approved;

    const average = total
      ? Math.round(
          filteredGrades.reduce(
            (sum, grade) => sum + grade.percentage,
            0
          ) / total
        )
      : 0;

    const studentsCount = new Set(
      filteredGrades.map((grade) => grade.studentId)
    ).size;

    return {
      total,
      approved,
      notApproved,
      average,
      studentsCount,
    };
  }, [filteredGrades]);

  function clearFilters() {
    setSearch('');
    setGroupFilter('');
    setTopicFilter('');
    setLevelFilter('');
    setStatusFilter('todos');
  }

  const hasFilters = search ||
    groupFilter ||
    topicFilter ||
    levelFilter ||
    statusFilter !== 'todos';

  return (
    <section className="grades-page">
      <header className="grades-header">
        <div>
          <span className="grades-eyebrow">SEGUIMIENTO ACADÉMICO</span>
          <h1>Calificaciones</h1>
          <p>
            Consulta el desempeño de tus alumnos en las actividades
            de aprendizaje.
          </p>
        </div>

        <button
          type="button"
          className="grades-refresh-button"
          onClick={loadGrades}
          disabled={loading}
        >
          <span aria-hidden="true">↻</span>
          {loading ? 'Actualizando...' : 'Actualizar'}
        </button>
      </header>

      <div className="grades-summary">
        <article className="grades-summary-card">
          <span>Calificaciones</span>
          <strong>{statistics.total}</strong>
        </article>

        <article className="grades-summary-card">
          <span>Alumnos evaluados</span>
          <strong>{statistics.studentsCount}</strong>
        </article>

        <article className="grades-summary-card">
          <span>Promedio general</span>
          <strong>{statistics.average}%</strong>
        </article>

        <article className="grades-summary-card">
          <span>Aprobados</span>
          <strong>{statistics.approved}</strong>
        </article>

        <article className="grades-summary-card">
          <span>No aprobados</span>
          <strong>{statistics.notApproved}</strong>
        </article>
      </div>

      <div className="grades-panel">
        <div className="grades-panel-heading">
          <div>
            <h2>Resultados de actividades</h2>
            <p>
              Consulta las calificaciones registradas de tus alumnos.
            </p>
          </div>
        </div>

        <div className="grades-filters">
          <div className="grades-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Buscar alumno o actividad..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar por alumno o actividad"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(event) => setGroupFilter(event.target.value)}
            aria-label="Filtrar por grupo"
          >
            <option value="">Todos los grupos</option>
            {groups.map(([id, name]) => (
              <option key={id} value={id}>
                Grupo {name}
              </option>
            ))}
          </select>

          <select
            value={topicFilter}
            onChange={(event) => setTopicFilter(event.target.value)}
            aria-label="Filtrar por tema"
          >
            <option value="">Todos los temas</option>
            {topics.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(event) => setLevelFilter(event.target.value)}
            aria-label="Filtrar por nivel"
          >
            <option value="">Todos los niveles</option>
            {levels.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrar por resultado"
          >
            <option value="todos">Todos los resultados</option>
            <option value="aprobados">Aprobados</option>
            <option value="no_aprobados">No aprobados</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="grades-clear-button"
              onClick={clearFilters}
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {loading ? (
          <div className="grades-message">
            <span className="grades-loading-icon">⏳</span>
            <p>Cargando calificaciones...</p>
          </div>
        ) : error ? (
          <div className="grades-message grades-message--error">
            <span>⚠️</span>
            <h3>No se pudieron cargar los resultados</h3>
            <p>{error}</p>
            <button
              type="button"
              className="grades-retry-button"
              onClick={loadGrades}
            >
              Intentar nuevamente
            </button>
          </div>
        ) : filteredGrades.length === 0 ? (
          <div className="grades-message">
            <span>📊</span>
            <h3>No hay calificaciones para mostrar</h3>
            <p>
              {grades.length === 0
                ? 'Cuando los alumnos terminen sus actividades, sus resultados aparecerán aquí.'
                : 'No se encontraron resultados con los filtros seleccionados.'}
            </p>

            {hasFilters && (
              <button
                type="button"
                className="grades-clear-button"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grades-table-wrapper">
            <table className="grades-table">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Grupo</th>
                  <th>Actividad</th>
                  <th>Tema</th>
                  <th>Nivel</th>
                  <th>Calificación</th>
                  <th>Resultado</th>
                  <th>Fecha</th>
                </tr>
              </thead>

              <tbody>
                {filteredGrades.map((grade) => (
                  <tr key={grade.id}>
                    <td>
                      <div className="grades-student-cell">
                        <strong>{grade.studentName}</strong>
                        {grade.studentEmail && (
                          <small>{grade.studentEmail}</small>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className="grades-group">
                        {grade.groupName === 'Sin grupo'
                          ? 'Sin grupo'
                          : `Grupo ${grade.groupName}`}
                      </span>
                    </td>

                    <td>
                      <strong className="grades-activity-title">
                        {grade.activityTitle}
                      </strong>
                    </td>

                    <td>{grade.topicName}</td>

                    <td>
                      <span className="grades-level">
                        {grade.levelName}
                      </span>
                    </td>

                    <td>
                      <div className="grades-score-cell">
                        <strong>{grade.percentage}%</strong>
                        <small>
                          {grade.score} / {grade.maxScore} puntos
                        </small>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`grades-result ${
                          grade.result === 'Aprobado'
                            ? 'is-approved'
                            : 'is-not-approved'
                        }`}
                      >
                        {grade.result}
                      </span>
                    </td>

                    <td className="grades-date">
                      {formatDate(grade.finishedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filteredGrades.length > 0 && (
          <footer className="grades-table-footer">
            <span>
              Mostrando {filteredGrades.length} de {grades.length}{' '}
              calificaciones
            </span>
            <span>
              Promedio de los resultados visibles: {statistics.average}%
            </span>
          </footer>
        )}
      </div>
    </section>
  );
}