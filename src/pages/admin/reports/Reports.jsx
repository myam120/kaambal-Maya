import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../services/supabase';
import { generateReportPDF } from './generateReportPDF';
import './Reports.css';

const REPORT_TYPES = [
  { value: 'individual', label: 'Individual', description: 'Resultados de un alumno.' },
  { value: 'grupal', label: 'Grupal', description: 'Resultados de los alumnos de un grupo.' },
  { value: 'general', label: 'General', description: 'Resultados de todos los alumnos.' },
];

const formatDate = (value) => {
  if (!value) return '—';

  return new Date(value).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;

export default function Reports() {
  const [reportType, setReportType] = useState('individual');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');

  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchReportData() {
      setLoading(true);
      setError('');

      try {
        const [
          attemptsResult,
          profilesResult,
          rolesResult,
          activitiesResult,
          groupsResult,
          topicsResult,
          levelsResult,
        ] = await Promise.all([
          supabase
            .from('attempts')
            .select('id, student_id, activity_id, score, max_score, status, started_at, finished_at')
            .eq('status', 'graded')
            .order('finished_at', { ascending: false }),

          supabase
            .from('profiles')
            .select('id, name, email, group_id, role_id'),

          supabase
            .from('roles')
            .select('id, name'),

          supabase
            .from('activities')
            .select('id, title, passing_score, topic_id, level_id'),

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

        const results = [
          attemptsResult,
          profilesResult,
          rolesResult,
          activitiesResult,
          groupsResult,
          topicsResult,
          levelsResult,
        ];

        const failedResult = results.find((result) => result.error);

        if (failedResult) {
          throw failedResult.error;
        }

        if (cancelled) return;

        const roles = rolesResult.data || [];
        const roleMap = new Map(roles.map((role) => [role.id, role.name]));

        const profiles = (profilesResult.data || []).filter(
          (profile) => roleMap.get(profile.role_id) === 'alumno'
        );
        const activities = activitiesResult.data || [];
        const groupsData = groupsResult.data || [];
        const topics = topicsResult.data || [];
        const levels = levelsResult.data || [];

        const profileMap = new Map(profiles.map((item) => [item.id, item]));
        const activityMap = new Map(activities.map((item) => [item.id, item]));
        const groupMap = new Map(groupsData.map((item) => [item.id, item]));
        const topicMap = new Map(topics.map((item) => [item.id, item]));
        const levelMap = new Map(levels.map((item) => [item.id, item]));

        const formatted = (attemptsResult.data || [])
          .map((attempt) => {
            const student = profileMap.get(attempt.student_id);
            const activity = activityMap.get(attempt.activity_id);

            if (!student || !activity) return null;

            const group = groupMap.get(student.group_id);
            const topic = topicMap.get(activity.topic_id);
            const level = levelMap.get(activity.level_id);

            const score = Number(attempt.score) || 0;
            const maxScore = Number(attempt.max_score) || 0;
            const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
            const passingScore = Number(activity.passing_score ?? 70);

            return {
              id: attempt.id,
              studentId: student.id,
              studentName: student.name || 'Sin nombre',
              studentEmail: student.email || '',
              groupId: student.group_id,
              groupName: group?.name || 'Sin grupo',
              activityId: activity.id,
              activityTitle: activity.title || 'Sin título',
              topicTitle: topic?.title || 'Sin tema',
              levelName: level?.name || 'Sin nivel',
              score,
              maxScore,
              percentage,
              passingScore,
              passed: percentage >= passingScore,
              startedAt: attempt.started_at,
              finishedAt: attempt.finished_at,
            };
          })
          .filter(Boolean);

        const sortedStudents = [...profiles].sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', 'es')
        );

        const sortedGroups = [...groupsData].sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', 'es')
        );

        setGrades(formatted);
        setStudents(sortedStudents);
        setGroups(sortedGroups);

        if (sortedStudents.length > 0) {
          setSelectedStudent((current) => current || sortedStudents[0].id);
        }

        if (sortedGroups.length > 0) {
          setSelectedGroup((current) => current || sortedGroups[0].id);
        }
      } catch (err) {
        console.error('Error al cargar los datos de reportes:', err);

        if (!cancelled) {
          setError(err.message || 'No fue posible cargar los datos de los reportes.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchReportData();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredGrades = useMemo(() => {
    if (reportType === 'individual') {
      return grades.filter((grade) => grade.studentId === selectedStudent);
    }

    if (reportType === 'grupal') {
      return grades.filter((grade) => grade.groupId === selectedGroup);
    }

    return grades;
  }, [grades, reportType, selectedStudent, selectedGroup]);

  const statistics = useMemo(() => {
    const total = filteredGrades.length;
    const passed = filteredGrades.filter((grade) => grade.passed).length;
    const failed = total - passed;

    const average = total
      ? Math.round(
          filteredGrades.reduce((sum, grade) => sum + grade.percentage, 0) / total
        )
      : 0;

    const uniqueStudents = new Set(filteredGrades.map((grade) => grade.studentId)).size;

    return {
      total,
      passed,
      failed,
      average,
      uniqueStudents,
    };
  }, [filteredGrades]);

  const selectedStudentData = students.find(
    (student) => student.id === selectedStudent
  );

  const selectedGroupData = groups.find(
    (group) => group.id === selectedGroup
  );

  const reportTitle = REPORT_TYPES.find(
    (type) => type.value === reportType
  )?.label;

  async function handleGeneratePDF() {
    if (filteredGrades.length === 0 || generating) return;

    setGenerating(true);

    try {
      await generateReportPDF({
        grades: filteredGrades,
        statistics,
        reportType,
        reportTitle,
        selectedStudentData,
        selectedGroupData,
        formatDate,
        formatPercent,
      });
    } catch (err) {
      console.error('Error al generar el PDF:', err);
      alert('No fue posible generar el PDF. Intenta de nuevo.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section className="reports-page">
      <header className="reports-header">
        <div>
          <span className="reports-eyebrow">ADMINISTRACIÓN</span>
          <h1>Reportes</h1>
          <p>Consulta y prepara reportes de desempeño académico.</p>
        </div>
      </header>

      <section className="reports-panel">
        <div className="reports-panel__heading">
          <div>
            <h2>Tipo de reporte</h2>
            <p>Selecciona el alcance de la información que deseas consultar.</p>
          </div>
        </div>

        <div className="reports-types">
          {REPORT_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              className={`reports-type ${
                reportType === type.value ? 'reports-type--active' : ''
              }`}
              onClick={() => setReportType(type.value)}
              aria-pressed={reportType === type.value}
            >
              <span className="reports-type__check">
                {reportType === type.value ? '✓' : ''}
              </span>
              <strong>{type.label}</strong>
              <small>{type.description}</small>
            </button>
          ))}
        </div>

        {reportType === 'individual' && (
          <div className="reports-filter">
            <label htmlFor="report-student">Seleccionar alumno</label>
            <select
              id="report-student"
              value={selectedStudent}
              onChange={(event) => setSelectedStudent(event.target.value)}
            >
              <option value="">Selecciona un alumno</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} {student.email ? `(${student.email})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {reportType === 'grupal' && (
          <div className="reports-filter">
            <label htmlFor="report-group">Seleccionar grupo</label>
            <select
              id="report-group"
              value={selectedGroup}
              onChange={(event) => setSelectedGroup(event.target.value)}
            >
              <option value="">Selecciona un grupo</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  Grupo {group.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {loading ? (
        <div className="reports-state">
          <span className="reports-spinner" />
          <p>Cargando información de calificaciones...</p>
        </div>
      ) : error ? (
        <div className="reports-message reports-message--error">
          <strong>No se pudieron cargar los reportes.</strong>
          <p>{error}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Volver a intentar
          </button>
        </div>
      ) : (
        <>
          <section className="reports-preview">
            <div className="reports-preview__heading">
              <div>
                <span className="reports-eyebrow">VISTA PREVIA</span>
                <h2>Reporte {reportTitle}</h2>
                <p>
                  {reportType === 'individual'
                    ? selectedStudentData
                      ? `Alumno: ${selectedStudentData.name}`
                      : 'Selecciona un alumno para consultar sus resultados.'
                    : reportType === 'grupal'
                      ? selectedGroupData
                        ? `Grupo: ${selectedGroupData.name}`
                        : 'Selecciona un grupo para consultar sus resultados.'
                      : 'Resultados de todos los alumnos registrados.'}
                </p>
              </div>
              <span className="reports-preview__badge">
                {statistics.total} {statistics.total === 1 ? 'intento' : 'intentos'}
              </span>
            </div>

           <div className="reports-stats">
            <article className="reports-stat">
              <small>Intentos calificados</small>
              <strong>{statistics.total}</strong>
            </article>

            <article className="reports-stat">
              <small>Alumnos con resultados</small>
              <strong>{statistics.uniqueStudents}</strong>
            </article>

            <article className="reports-stat reports-stat--success">
              <small>Aprobados</small>
              <strong>{statistics.passed}</strong>
            </article>

            <article className="reports-stat reports-stat--danger">
              <small>No aprobados</small>
              <strong>{statistics.failed}</strong>
            </article>

            <article className="reports-stat reports-stat--average">
              <small>Promedio global</small>
              <strong>{formatPercent(statistics.average)}</strong>
            </article>
          </div>

            <div className="reports-table-wrapper">
              <table className="reports-table">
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
                  {filteredGrades.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="reports-table__empty">
                        No hay calificaciones para los criterios seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredGrades.map((grade) => (
                      <tr key={grade.id}>
                        <td>
                          <strong>{grade.studentName}</strong>
                          {grade.studentEmail && (
                            <small>{grade.studentEmail}</small>
                          )}
                        </td>
                        <td>{grade.groupName}</td>
                        <td>{grade.activityTitle}</td>
                        <td>{grade.topicTitle}</td>
                        <td>{grade.levelName}</td>
                        <td>
                          <strong>{formatPercent(grade.percentage)}</strong>
                          <small>
                            {grade.score} / {grade.maxScore} puntos
                          </small>
                        </td>
                        <td>
                          <span
                            className={`reports-result ${
                              grade.passed
                                ? 'reports-result--passed'
                                : 'reports-result--failed'
                            }`}
                          >
                            {grade.passed ? 'Aprobado' : 'No aprobado'}
                          </span>
                        </td>
                        <td>{formatDate(grade.finishedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="reports-preview__footer">
              <p>
                Se incluyen únicamente intentos con estado <strong>graded</strong>.
              </p>
              <button
                type="button"
                className="reports-generate-button"
                onClick={handleGeneratePDF}
                disabled={
                  loading ||
                  generating ||
                  filteredGrades.length === 0 ||
                  (reportType === 'individual' && !selectedStudent) ||
                  (reportType === 'grupal' && !selectedGroup)
                }
              >
                {generating ? 'Generando...' : '📄 Generar PDF'}
              </button>
            </div>
          </section>
        </>
      )}
    </section>
  );
}