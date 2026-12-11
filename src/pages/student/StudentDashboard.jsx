//StudentDashboard.jsx
import { useEffect,useRef, useState } from 'react';
import { supabase } from '../../services/supabase';

import StudentHeader from './components/layout/StudentHeader';
import StudentHome from './components/home/StudentHome';
import StudentHero from './components/home/StudentHero';

import TopicGrid from './components/topics/TopicGrid';
import TopicDetail from './components/topics/TopicDetail';

import ActivityPlayer from './components/activity/ActivityPlayer';
import CultureSection from './components/culture/CultureSection';
import VocabularySection from './components/vocabulary/VocabularySection';

import {
  DEFAULT_THEME,
  getTopicTheme,
} from './utils/studentDashboard';

import './StudentDashboard.css';


export default function StudentDashboard({ profile, onLogout }) {
  const [topics, setTopics] = useState([]);
  const [levels, setLevels] = useState([]);
  const [progressByTopic, setProgressByTopic] = useState({});
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [activities, setActivities] = useState([]);
  const [activeSection, setActiveSection] = useState('inicio');

  const [loading, setLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [savingLevel, setSavingLevel] = useState(false);
  const [error, setError] = useState('');

  const [startingActivityId, setStartingActivityId] = useState(null);
  const [testMessage, setTestMessage] = useState('');

  const [activeActivity, setActiveActivity] = useState(null);
  const [activeAttemptId, setActiveAttemptId] = useState(null);
  const [activityQuestions, setActivityQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  const [submittingActivity, setSubmittingActivity] = useState(false);
  const [activityResult, setActivityResult] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showReview, setShowReview] = useState(false);
  // TEMPORIZADOR
  const [timeLeft, setTimeLeft] = useState(null);
  const [deadlineAt, setDeadlineAt] = useState(null)
  const autoSubmitRef = useRef(false);

  const submitActivityRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const [
          { data: topicsData, error: topicsError },
          { data: levelsData, error: levelsError },
          { data: progressData, error: progressError },
        ] = await Promise.all([
          supabase
            .from('topics')
            .select('id, slug, title, description, image_url,sort_order')
            .eq('active', true)
            .order('sort_order'),
          supabase
            .from('levels')
            .select('id, name, sort_order')
            .order('sort_order'),
          supabase
            .from('student_topic_progress')
            .select('topic_id, level_id')
            .eq('student_id', profile.id),
        ]);

        if (topicsError) throw topicsError;
        if (levelsError) throw levelsError;
        if (progressError) throw progressError;

        if (cancelled) return;

        const savedProgress = {};

        (progressData || []).forEach((item) => {
          savedProgress[item.topic_id] = item.level_id;
        });

        setTopics(topicsData || []);
        setLevels(levelsData || []);
        setProgressByTopic(savedProgress);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || 'No se pudo cargar tu espacio de aprendizaje.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (profile?.id) {
      loadDashboard();
    }

    return () => {
      cancelled = true;
    };
  }, [profile?.id]);

  function openTopic(topic) {
    setActiveSection('temas');
    setSelectedTopic(topic);
    setSelectedLevel(
      progressByTopic[topic.id] || levels[0]?.id || null
    );
    setActivities([]);
    setError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }


  async function changeLevel(levelId) {
    if (!selectedTopic || !profile?.id || savingLevel) return;

    const previousLevel = progressByTopic[selectedTopic.id];

    setSelectedLevel(levelId);
    setProgressByTopic((current) => ({
      ...current,
      [selectedTopic.id]: levelId,
    }));

    setSavingLevel(true);
    setError('');

    try {
      const { error: saveError } = await supabase
        .from('student_topic_progress')
        .upsert(
          {
            student_id: profile.id,
            topic_id: selectedTopic.id,
            level_id: levelId,
          },
          { onConflict: 'student_id,topic_id' }
        );

      if (saveError) throw saveError;
    } catch (err) {
      setSelectedLevel(previousLevel || levels[0]?.id || null);

      setProgressByTopic((current) => {
        const updated = { ...current };

        if (previousLevel) {
          updated[selectedTopic.id] = previousLevel;
        } else {
          delete updated[selectedTopic.id];
        }

        return updated;
      });

      setError(
        'No se pudo guardar tu nivel. Revisa las políticas de acceso de Supabase. ' +
          (err.message || '')
      );
    } finally {
      setSavingLevel(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      if (!selectedTopic || !selectedLevel) {
        setActivities([]);
        return;
      }

      setLoadingActivities(true);
      setError('');

      try {
        const { data, error: activitiesError } = await supabase
          .from('activities')
          .select(`
            id,
            title,
            instructions,
            info_before_activity,
            time_limit_seconds,
            passing_score,
            activity_types (
              code,
              description
            )
          `)
          .eq('topic_id', selectedTopic.id)
          .eq('level_id', selectedLevel)
          .eq('published', true)
          .order('created_at', { ascending: false });

        if (activitiesError) throw activitiesError;

        if (!cancelled) {
          setActivities(data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setActivities([]);
          setError(
            err.message || 'No se pudieron cargar las actividades publicadas.'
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

  function goBackToTopics() {
    setSelectedTopic(null);
    setSelectedLevel(null);
    setActivities([]);
    setActiveSection('temas');
    setError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  function navigateSection(section) {
    setSelectedTopic(null);
    setSelectedLevel(null);
    setActivities([]);
    setActiveSection(section);
    setError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  async function startActivity(activity, startedAt) {
    if (startingActivityId || loadingPlayer) return;

    setStartingActivityId(activity.id);
    setTestMessage('');
    setError('');
    setActivityResult(null);
    setAnswers({});
    setCurrentIndex(0);
    setShowReview(false);

    // Reiniciar control del temporizador.
    setTimeLeft(null);
    setDeadlineAt(null);
    autoSubmitRef.current = false;

    try {
      // 1. Crear el intento
      const { data: startData, error: startError } =
        await supabase.functions.invoke('grade-activity', {
          body: {
            action: 'start',
            activityId: activity.id,
          },
        });

      if (startError) throw startError;
      if (startData?.error) throw new Error(startData.error);

      const attemptId = startData.attempt.id;
      setActiveActivity(activity);
      setActiveAttemptId(attemptId);
      setActivityQuestions([]);

      // 2. Consultar las preguntas
      setLoadingPlayer(true);

      const { data: questions, error: questionsError } =
        await supabase
          .from('questions')
          .select('id, text, image_url, position, points, question_type')
          .eq('activity_id', activity.id)
          .order('position', { ascending: true });

      if (questionsError) throw questionsError;

      if (!questions || questions.length === 0) {
        throw new Error('Esta actividad todavía no tiene preguntas.');
      }

      const questionIds = questions.map((question) => question.id);

      // 3. Consultar opciones
      const { data: options, error: optionsError } =
        await supabase
          .from('options')
          .select('id, question_id, text, image_url, position')
          .in('question_id', questionIds)
          .order('position', { ascending: true });

      if (optionsError) throw optionsError;

      // 4. Consultar elementos de emparejamiento
      const { data: matchItems, error: matchError } =
        await supabase
          .from('match_items')
          .select('id, question_id, side, content, image_url, position')
          .in('question_id', questionIds)
          .order('position', { ascending: true });

      if (matchError) throw matchError;

      // 5. Organizar las preguntas con sus opciones y elementos
      const preparedQuestions = questions.map((question) => ({
        ...question,
        options: (options || []).filter(
          (option) => option.question_id === question.id
        ),
        matchItems: (matchItems || []).filter(
          (item) => item.question_id === question.id
        ),
      }));

      setActiveActivity(activity);
      setActiveAttemptId(attemptId);
      setActivityQuestions(preparedQuestions);
      setTestMessage('');

      // Inicializar temporizador
      if (Number(activity.time_limit_seconds) > 0) {
        const duration = Number(activity.time_limit_seconds);

        setTimeLeft(duration);
        setDeadlineAt(startedAt + duration * 1000);
      } else {
        setTimeLeft(null);
        setDeadlineAt(null);
      }

    } catch (err) {
      console.error('Error al abrir actividad:', err);
      setError(err.message || 'No se pudo abrir la actividad.');
      setActiveActivity(null);
      setActiveAttemptId(null);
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

      // Quitar la respuesta anterior de esta fila.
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
    if (
      !activeAttemptId || submittingActivity || autoSubmitRef.current
    ) {
      return;
    }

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

      const { data, error: submitError } = await supabase.functions.invoke('grade-activity', {
          body: {
            action: 'submit',
            attemptId: activeAttemptId,
            answers: submittedAnswers,
          },
        });

      if (submitError) throw submitError;
      if (data?.error) throw new Error(data.error);

      setActivityResult(data.result);

    } catch (err) {
      console.error('Error al enviar actividad:', err);
      setError(err.message || 'No se pudo enviar la actividad.');
      autoSubmitRef.current = false;

    } finally {
      setSubmittingActivity(false);
    }
  }

  // Referencia de envío.
  useEffect(() => {
    submitActivityRef.current = submitActivity;
  });

  // TEMPORIZADOR REAL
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
      if (remaining === 0) {
        submitActivityRef.current?.();
      }
    }

    // Actualizar inmediatamente.
    updateCountdown();

    // Mantener actualizada la cuenta regresiva.
    const intervalId = window.setInterval(
      updateCountdown,
      250
    );

    return () => {
      window.clearInterval(intervalId);
    };

  }, [
    activeActivity,
    deadlineAt,
    loadingPlayer,
    activityResult,
    submittingActivity
  ]);

  function closeActivity() {
    setActiveActivity(null);
    setActiveAttemptId(null);
    setActivityQuestions([]);
    setAnswers({});
    setActivityResult(null);
    setCurrentIndex(0);
    setShowReview(false);
    setError('');

    // Limpiar temporizador.
    setTimeLeft(null);
    setDeadlineAt(null);

    // Reiniciar protección de envío.
    autoSubmitRef.current = false;
  }

  function isQuestionAnswered(question) {
    if (!question) return false;

    const answer = answers[question.id] || {};
    const questionType = question.question_type;

    if (questionType === 'match') {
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

    if (questionType === 'tf') {
      return typeof answer.booleanAnswer === 'boolean';
    }

    if (questionType === 'mcq') {
      return (
        answer.selectedOptionId !== undefined &&
        answer.selectedOptionId !== null
      );
    }

    if (questionType === 'text') {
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

  const firstName = (profile?.name || 'estudiante').split(' ')[0];
  const theme = selectedTopic ? getTopicTheme(selectedTopic) : DEFAULT_THEME;
  const totalQuestions = activityQuestions.length;
  const currentQuestion = activityQuestions[currentIndex];
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const currentAnswered = isQuestionAnswered(currentQuestion);
  const answeredCount = activityQuestions.filter((question) => isQuestionAnswered(question)).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;
  const pendingCount = totalQuestions - answeredCount;
  const progressPercent = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;
  const timerActive = activeActivity?.time_limit_seconds > 0 && !activityResult;

  const timerState = timeLeft === null
    ? ''
    : timeLeft <= 30
      ? 'sd-timer--danger'
      : timeLeft <= 60
        ? 'sd-timer--warning'
        : '';

  const showNavigation = !activeActivity && !selectedTopic;

  return (
    <div className={`sd-page ${showNavigation ? 'sd-page--with-nav' : ''}`}>
      <StudentHeader
        profile={profile}
        onLogout={onLogout}
        activeSection={activeSection}
        onNavigate={navigateSection}
        showNavigation={showNavigation}
      />
      
        <main className="sd-main">
         {!activeActivity &&
            !selectedTopic &&
            activeSection === 'temas' && (
              <StudentHero />
            )}

        {error && (
          <div className="sd-error" role="alert">
            {error}
          </div>
        )}

        {testMessage && (
          <div className="sd-success" role="status">
            {testMessage}
          </div>
        )}

       {!profile?.id ? (
            <div className="sd-error">
              No se encontró la información de tu cuenta.
            </div>
          ) : loading ? (
            <p className="sd-message">
              Cargando tus temas de aprendizaje...
            </p>

          ) : activeActivity ? (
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
              firstName={firstName}
              onNavigate={navigateSection}
              topics={topics}
              levels={levels}
              progressByTopic={progressByTopic}
            />
          ) : selectedTopic ? (
            <TopicDetail
              topic={selectedTopic}
              levels={levels}
              selectedLevel={selectedLevel}
              savingLevel={savingLevel}
              onChangeLevel={changeLevel}
              activities={activities}
              loadingActivities={loadingActivities}
              startingActivityId={startingActivityId}
              onStartActivity={startActivity}
              onBack={goBackToTopics}
            />
          ) : activeSection === 'vocabulario' ? (
            <VocabularySection />

          ) : activeSection === 'cultura' ? (
          <CultureSection />

          ) : (
            <>
            <h2 className="sd-title"></h2>
              <p className="sd-subtitle">
                Toca un tema para ver sus niveles y actividades.
              </p>

              {topics.length === 0 ? (
                <p className="sd-message">
                  No hay temas activos disponibles en este momento.
                </p>
              ) : (
                <TopicGrid
                  topics={topics}
                  levels={levels}
                  progressByTopic={progressByTopic}
                  onOpenTopic={openTopic}
                />
              )}
            </>
          )}
      </main>
    </div>
  );
}