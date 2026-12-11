import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../services/supabase';

import StudentHeader from '../components/layout/StudentHeader';
import StudentHome from '../components/home/StudentHome';
import StudentHero from '../components/home/StudentHero';
import TopicGrid from '../components/topics/TopicGrid';
import TopicDetail from '../components/topics/TopicDetail';
import ActivityPlayer from '../components/activity/ActivityPlayer';
import VocabularySection from '../components/vocabulary/VocabularySection';
import CultureSection from '../components/culture/CultureSection';
import { getTopicTheme } from '../utils/studentDashboard';

import '../StudentDashboard.css';
import '../styles/TopicDetail.css';
import './GuestDashboard.css';

export default function GuestDashboard({ onExit }) {
  const [activeSection, setActiveSection] = useState('inicio');
  const [topics, setTopics] = useState([]);
  const [levels, setLevels] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [error, setError] = useState('');
  const [lessonsError, setLessonsError] = useState('');

  const [startingActivityId, setStartingActivityId] = useState(null);
  const [activeActivity, setActiveActivity] = useState(null);
  const [activityQuestions, setActivityQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  const [submittingActivity, setSubmittingActivity] = useState(false);
  const [activityResult, setActivityResult] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const [deadlineAt, setDeadlineAt] = useState(null);
  const autoSubmitRef = useRef(false);
  const submitActivityRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPublicContent() {
      setLoading(true);
      setError('');
      setLessonsError('');

      try {
        const [
          { data: topicsData, error: topicsQueryError },
          { data: lessonsData, error: lessonsQueryError },
          { data: levelsData, error: levelsQueryError },
        ] = await Promise.all([
          supabase
            .from('topics')
            .select('id, slug, title, description, image_url, sort_order')
            .eq('active', true)
            .order('sort_order', { ascending: true }),
          supabase
            .from('topic_lessons')
            .select(
              'id, topic_id, title, content, image_url, audio_url, sort_order'
            )
            .eq('active', true)
            .order('sort_order', { ascending: true }),
          supabase.functions.invoke('grade-activity', {
            body: { action: 'guest-levels' },
          }),
        ]);

        if (cancelled) return;

        if (topicsQueryError || levelsQueryError || levelsData?.error) {
          setError('No se pudieron cargar los temas. Intenta de nuevo más tarde.');
          setTopics([]);
          setLevels([]);
        } else {
          setTopics(topicsData || []);
          setLevels(levelsData.levels || []);
        }

        if (lessonsQueryError) {
          setLessonsError('Las lecciones no están disponibles en este momento.');
          setLessons([]);
        } else {
          setLessons(lessonsData || []);
        }
      } catch {
        if (!cancelled) {
          setError('No se pudo cargar el contenido. Intenta de nuevo más tarde.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPublicContent();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      if (!selectedTopic || !selectedLevel) {
        setActivities([]);
        setLoadingActivities(false);
        return;
      }

      setActivities([]);
      setLoadingActivities(true);
      setError('');

      try {
        const { data, error: activitiesError } =
          await supabase.functions.invoke('grade-activity', {
            body: {
              action: 'guest-activities',
              topicId: selectedTopic.id,
              levelId: selectedLevel,
            },
          });

        if (activitiesError) throw activitiesError;
        if (data?.error) throw new Error(data.error);

        if (!cancelled) setActivities(data.activities || []);
      } catch (loadError) {
        if (!cancelled) {
          setActivities([]);
          setError(
            loadError.message ||
              'No se pudieron cargar las actividades públicas.'
          );
        }
      } finally {
        if (!cancelled) setLoadingActivities(false);
      }
    }

    loadActivities();

    return () => {
      cancelled = true;
    };
  }, [selectedTopic, selectedLevel]);

  function navigateSection(section) {
    setActiveSection(section);
    setSelectedTopic(null);
    setSelectedLevel(null);
    setActivities([]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTopic(topic) {
    setSelectedTopic(topic);
    setSelectedLevel(levels[0]?.id ?? null);
    setActivities([]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBackToTopics() {
    setSelectedTopic(null);
    setSelectedLevel(null);
    setActivities([]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function startActivity(activity, startedAt) {
    if (startingActivityId !== null || loadingPlayer) return;

    setStartingActivityId(activity.id);
    setActiveActivity(activity);
    setActivityResult(null);
    setAnswers({});
    setCurrentIndex(0);
    setShowReview(false);
    setTimeLeft(null);
    setDeadlineAt(null);
    setError('');
    autoSubmitRef.current = false;
    setLoadingPlayer(true);

    try {
      const { data, error: questionsError } =
        await supabase.functions.invoke('grade-activity', {
          body: {
            action: 'guest-questions',
            activityId: activity.id,
          },
        });

      if (questionsError) throw questionsError;
      if (data?.error) throw new Error(data.error);

      const questions = data.questions || [];
      if (questions.length === 0) {
        throw new Error('Esta actividad todavía no tiene preguntas.');
      }

      setActivityQuestions(questions);

      if (Number(activity.time_limit_seconds) > 0) {
        const duration = Number(activity.time_limit_seconds);
        setTimeLeft(duration);
        setDeadlineAt(startedAt + duration * 1000);
      }
    } catch (startError) {
      setError(startError.message || 'No se pudo abrir la actividad.');
      setActiveActivity(null);
      setActivityQuestions([]);
    } finally {
      setStartingActivityId(null);
      setLoadingPlayer(false);
    }
  }

  function updateAnswer(questionId, field, value) {
    setAnswers((current) => ({
      ...current,
      [questionId]: {
        ...current[questionId],
        [field]: value,
      },
    }));
  }

  function updateMatchingAnswer(questionId, leftItemId, rightItemId) {
    setAnswers((current) => {
      const previous = current[questionId]?.matchingResponse || [];
      const selectedRightId = rightItemId ? Number(rightItemId) : null;
      const updated = previous.filter(
        (pair) =>
          pair.leftItemId !== leftItemId &&
          pair.rightItemId !== selectedRightId
      );

      if (selectedRightId !== null) {
        updated.push({
          leftItemId,
          rightItemId: selectedRightId,
        });
      }

      return {
        ...current,
        [questionId]: {
          ...current[questionId],
          matchingResponse: updated,
        },
      };
    });
  }

  async function submitActivity() {
    if (!activeActivity || submittingActivity || autoSubmitRef.current) return;

    autoSubmitRef.current = true;
    setSubmittingActivity(true);
    setError('');

    try {
      const submittedAnswers = activityQuestions.map((question) => {
        const answer = answers[question.id] || {};

        return {
          questionId: question.id,
          selectedOptionId: answer.selectedOptionId ?? null,
          booleanAnswer: answer.booleanAnswer ?? null,
          textAnswer: answer.textAnswer ?? null,
          matchingResponse: answer.matchingResponse ?? null,
        };
      });

      const { data, error: submitError } =
        await supabase.functions.invoke('grade-activity', {
          body: {
            action: 'guest-submit',
            activityId: activeActivity.id,
            answers: submittedAnswers,
          },
        });

      if (submitError) throw submitError;
      if (data?.error) throw new Error(data.error);

      setActivityResult(data.result);
    } catch (submitError) {
      setError(submitError.message || 'No se pudo calificar la actividad.');
      autoSubmitRef.current = false;
    } finally {
      setSubmittingActivity(false);
    }
  }

  useEffect(() => {
    submitActivityRef.current = submitActivity;
  });

  useEffect(() => {
    if (
      !activeActivity ||
      !deadlineAt ||
      loadingPlayer ||
      activityResult ||
      submittingActivity
    ) {
      return;
    }

    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil((deadlineAt - Date.now()) / 1000)
      );

      setTimeLeft(remaining);
      if (remaining === 0) submitActivityRef.current?.();
    }

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 250);

    return () => window.clearInterval(intervalId);
  }, [
    activeActivity,
    deadlineAt,
    loadingPlayer,
    activityResult,
    submittingActivity,
  ]);

  function closeActivity() {
    setActiveActivity(null);
    setActivityQuestions([]);
    setAnswers({});
    setActivityResult(null);
    setCurrentIndex(0);
    setShowReview(false);
    setError('');
    setTimeLeft(null);
    setDeadlineAt(null);
    autoSubmitRef.current = false;
  }

  function isQuestionAnswered(question) {
    if (!question) return false;

    const answer = answers[question.id] || {};

    if (question.question_type === 'match') {
      const leftItems = (question.matchItems || []).filter(
        (item) => item.side === 'left'
      );
      const pairs = answer.matchingResponse || [];

      return (
        leftItems.length > 0 &&
        leftItems.every((item) =>
          pairs.some((pair) => pair.leftItemId === item.id)
        )
      );
    }

    if (question.question_type === 'tf') {
      return typeof answer.booleanAnswer === 'boolean';
    }

    if (question.question_type === 'mcq') {
      return answer.selectedOptionId !== undefined &&
        answer.selectedOptionId !== null;
    }

    if (question.question_type === 'text') {
      return Boolean(answer.textAnswer?.trim());
    }

    return false;
  }

  function goToNextQuestion() {
    setCurrentIndex((index) => index + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToPreviousQuestion() {
    setCurrentIndex((index) => Math.max(0, index - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToQuestion(index) {
    setCurrentIndex(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const topicLessons = selectedTopic
    ? lessons.filter(
        (lesson) => String(lesson.topic_id) === String(selectedTopic.id)
      )
    : [];
  const theme = getTopicTheme(selectedTopic);
  const totalQuestions = activityQuestions.length;
  const currentQuestion = activityQuestions[currentIndex];
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const currentAnswered = isQuestionAnswered(currentQuestion);
  const answeredCount = activityQuestions.filter(isQuestionAnswered).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;
  const pendingCount = totalQuestions - answeredCount;
  const progressPercent =
    totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;
  const timerActive = activeActivity?.time_limit_seconds > 0 && !activityResult;
  const timerState =
    timeLeft === null
      ? ''
      : timeLeft <= 30
        ? 'sd-timer--danger'
        : timeLeft <= 60
          ? 'sd-timer--warning'
          : '';

  return (
    <div className="sd-page sd-page--with-nav guest-dashboard">
      <StudentHeader
        profile={{ name: 'Invitado' }}
        onLogout={onExit}
        activeSection={activeSection}
        onNavigate={navigateSection}
        showNavigation={!selectedTopic && !activeActivity}
      />

      <main className="sd-main">
        {error && (
          <div className="sd-error" role="alert">
            {error}
          </div>
        )}

        {activeSection === 'temas' && !selectedTopic && !activeActivity && (
          <StudentHero
            eyebrow="RECORRIDO DE APRENDIZAJE"
            title="Explora las actividades"
            description="Elige un tema y un nivel para probar sus actividades."
          />
        )}

        {activeActivity ? (
          <ActivityPlayer
            activeActivity={activeActivity}
            theme={theme}
            onClose={closeActivity}
            timerActive={timerActive}
            timeLeft={timeLeft}
            timerState={timerState}
            loadingPlayer={loadingPlayer}
            activityResult={activityResult}
            showReview={showReview}
            currentQuestion={currentQuestion}
            currentIndex={currentIndex}
            totalQuestions={totalQuestions}
            progressPercent={progressPercent}
            activityQuestions={activityQuestions}
            isQuestionAnswered={isQuestionAnswered}
            onGoToQuestion={goToQuestion}
            answers={answers}
            onUpdateAnswer={updateAnswer}
            onUpdateMatchingAnswer={updateMatchingAnswer}
            isLastQuestion={isLastQuestion}
            currentAnswered={currentAnswered}
            pendingCount={pendingCount}
            allAnswered={allAnswered}
            submittingActivity={submittingActivity}
            onPrevious={goToPreviousQuestion}
            onNext={goToNextQuestion}
            onSubmit={submitActivity}
            onShowReview={() => {
              setShowReview(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToResult={() => {
              setShowReview(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activeSection === 'inicio' ? (
          <StudentHome
            firstName="invitado"
            onNavigate={navigateSection}
            topics={topics}
            levels={[]}
            progressByTopic={{}}
            isGuest
            lessonCount={lessons.length}
          />
        ) : activeSection === 'temas' && !selectedTopic ? (
          loading ? (
            <p className="sd-message">Cargando contenido...</p>
          ) : error ? null : topics.length > 0 ? (
            <TopicGrid
              topics={topics}
              levels={[]}
              progressByTopic={{}}
              onOpenTopic={openTopic}
              guestMode
            />
          ) : (
            <p className="sd-message">
              No hay temas públicos disponibles por el momento.
            </p>
          )
        ) : selectedTopic ? (
          <>
            <TopicDetail
              topic={selectedTopic}
              levels={levels}
              selectedLevel={selectedLevel}
              savingLevel={false}
              onChangeLevel={setSelectedLevel}
              activities={activities}
              loadingActivities={loadingActivities}
              startingActivityId={startingActivityId}
              onStartActivity={startActivity}
              onBack={goBackToTopics}
              guestMode
            />

            <section className="guest-topic-lessons">
              <div className="sd-topic__section-heading">
                <div>
                  <span className="sd-topic__section-eyebrow">
                    CONTENIDO DE CONSULTA
                  </span>
                  <h3>Lecciones del tema</h3>
                </div>
              </div>

              {lessonsError ? (
                <div className="sd-error" role="status">
                  {lessonsError}
                </div>
              ) : topicLessons.length > 0 ? (
                <div className="guest-lessons">
                  {topicLessons.map((lesson) => (
                    <article className="guest-lesson" key={lesson.id}>
                      {lesson.image_url && (
                        <img
                          className="guest-lesson__image"
                          src={lesson.image_url}
                          alt=""
                          loading="lazy"
                        />
                      )}

                      <div className="guest-lesson__content">
                        <h4>{lesson.title}</h4>
                        <p>{lesson.content}</p>

                        {lesson.audio_url && (
                          <audio controls preload="none">
                            <source src={lesson.audio_url} />
                            Tu navegador no puede reproducir este audio.
                          </audio>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="sd-message">
                  Aún no hay lecciones públicas para este tema.
                </p>
              )}
            </section>
          </>
        ) : activeSection === 'vocabulario' ? (
          <VocabularySection />
        ) : activeSection === 'cultura' ? (
          <CultureSection />
        ) : null}
      </main>

      <footer className="guest-footer">
        Modo invitado: puedes explorar y calificar tus actividades, pero tu
        progreso y puntaje no se guardan.
      </footer>
    </div>
  );
}