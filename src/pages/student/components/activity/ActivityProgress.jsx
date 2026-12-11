// ActivityProgress.jsx
import '../../styles/ActivityProgress.css';

export default function ActivityProgress({
  currentIndex,
  totalQuestions,
  progressPercent,
  activityQuestions,
  isQuestionAnswered,
  onGoToQuestion,
}) {
  return (
    <div className="sd-progress">
      <div className="sd-progress__top">
        <strong>
          Pregunta {currentIndex + 1} de {totalQuestions}
        </strong>

        <span>{Math.round(progressPercent)}%</span>
      </div>

      <div
        className="sd-progress__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totalQuestions}
        aria-valuenow={currentIndex + 1}
      >
        <div
          className="sd-progress__fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div
        className="sd-qmap"
        role="group"
        aria-label="Mapa de preguntas"
      >
        {activityQuestions.map((question, index) => {
          const answered = isQuestionAnswered(question);
          const current = index === currentIndex;

          return (
            <button
              type="button"
              key={question.id}
              className={`sd-qmap__dot ${
                answered ? 'is-answered' : ''
              } ${current ? 'is-current' : ''}`}
              onClick={() => onGoToQuestion(index)}
              aria-label={`Ir a la pregunta ${index + 1}${
                answered ? ' (respondida)' : ' (sin responder)'
              }`}
              aria-current={current ? 'step' : undefined}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}