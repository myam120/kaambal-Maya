//ActivityPlayer.jsx
import { useState } from 'react';
import ActivityTimer from './ActivityTimer';
import ActivityProgress from './ActivityProgress';
import QuestionRenderer from './QuestionRenderer';
import ActivityNavigation from './ActivityNavigation';
import ActivityResult from './ActivityResult';
import { ArrowLeft, BookOpen, Lightbulb } from 'lucide-react';
import '../../styles/ActivityPlayer.css';

export default function ActivityPlayer({
  activeActivity,
  theme,
  onClose,

  timerActive,
  timeLeft,
  timerState,

  loadingPlayer,
  activityResult,
  showReview,

  currentQuestion,
  currentIndex,
  totalQuestions,
  progressPercent,
  activityQuestions,
  isQuestionAnswered,
  onGoToQuestion,

  answers,
  onUpdateAnswer,
  onUpdateMatchingAnswer,

  isLastQuestion,
  currentAnswered,
  pendingCount,
  allAnswered,
  submittingActivity,

  onPrevious,
  onNext,
  onSubmit,

  onShowReview,
  onBackToResult,
}) {

  const [infoDismissed, setInfoDismissed] = useState(false);

   if (currentIndex > 0 && !infoDismissed) {
    setInfoDismissed(true);
  }

  const showInfo =
    Boolean(activeActivity.info_before_activity) &&
    !activityResult &&
    !loadingPlayer &&
    !infoDismissed &&
    currentIndex === 0;

  return (
    <section
      className="sd-player"
      style={{
        '--accent': theme.color,
        '--accent-soft': theme.soft,
      }}
    >
      {!activityResult && (
        <button
          type="button"
          className="sd-back"
          onClick={onClose}
          disabled={submittingActivity}
        >
          <ArrowLeft size={18} />
          Volver a las actividades
        </button>
      )}

      {/* ENCABEZADO */}
       {!activityResult && (
        <div className="sd-player__header">
          <span className="sd-player__tag">
            <BookOpen size={16} />
            Actividad de aprendizaje
          </span>

          <h2>{activeActivity.title}</h2>

          {activeActivity.instructions && (
            <p>{activeActivity.instructions}</p>
          )}
        </div>
      )}

      {/* TEMPORIZADOR */}
      {timerActive && !activityResult && (
        <ActivityTimer
          timeLeft={timeLeft}
          timeLimitSeconds={activeActivity.time_limit_seconds}
          timerState={timerState}
          percentage={
            timeLeft === null
              ? 100
              : Math.max(
                  0,
                  Math.min(
                    100,
                    (timeLeft / activeActivity.time_limit_seconds) * 100
                  )
                )
          }
        />
      )}

      {/* INFORMACIÓN PREVIA */}
      {showInfo && (
        <div className="sd-player__info">
          <h3>
            <Lightbulb size={20} />
            Antes de comenzar
          </h3>
          <p>{activeActivity.info_before_activity}</p>
        </div>
      )}

      {/* CONTENIDO DEL REPRODUCTOR */}
      {loadingPlayer ? (
        <p className="sd-message">
          Preparando tu actividad...
        </p>
      ) : activityResult ? (
        <ActivityResult
          activityResult={activityResult}
          showReview={showReview}
          onShowReview={onShowReview}
          onBackToResult={onBackToResult}
          onClose={onClose}
        />
      ) : currentQuestion ? (
        <>
          <ActivityProgress
            currentIndex={currentIndex}
            totalQuestions={totalQuestions}
            progressPercent={progressPercent}
            activityQuestions={activityQuestions}
            isQuestionAnswered={isQuestionAnswered}
            onGoToQuestion={onGoToQuestion}
          />

          <QuestionRenderer
            question={currentQuestion}
            answer={answers[currentQuestion.id] || {}}
            onUpdateAnswer={onUpdateAnswer}
            onUpdateMatchingAnswer={onUpdateMatchingAnswer}
          />

          <ActivityNavigation
            currentIndex={currentIndex}
            isLastQuestion={isLastQuestion}
            currentAnswered={currentAnswered}
            pendingCount={pendingCount}
            allAnswered={allAnswered}
            submittingActivity={submittingActivity}
            onPrevious={onPrevious}
            onNext={onNext}
            onSubmit={onSubmit}
          />
        </>
      ) : null}
    </section>
  );
}