import { Trophy, Sprout, BookOpen, ArrowLeft, } from 'lucide-react';
import ActivityReview from './ActivityReview';
import '../../styles/ActivityResult.css';

export default function ActivityResult({
  activityResult,
  showReview,
  onShowReview,
  onBackToResult,
  onClose,
}) {
  return (
    <div className="sd-review">
      {!showReview ? (
        <div
          className={`sd-result ${
            activityResult.passed ? 'is-passed' : 'is-failed'
          }`}
        >
          <div className="sd-result__icon" aria-hidden="true">
            {activityResult.passed ? (
              <Trophy size={58} strokeWidth={1.6} />
            ) : (
              <Sprout size={58} strokeWidth={1.6} />
            )}
          </div>

          <h2>
            {activityResult.passed
              ? '¡Felicidades!'
              : '¡Buen esfuerzo!'}
          </h2>

          <p>Has terminado tu actividad.</p>

          <div className="sd-result__score">
            {activityResult.percentage}%
          </div>

          <p>
            Puntuación: <strong>{activityResult.score}</strong> de{' '}
            <strong>{activityResult.maxScore}</strong>
          </p>

          <p className="sd-result__note">
            {activityResult.passed
              ? '¡Has alcanzado la calificación mínima!'
              : `Necesitabas ${activityResult.passingScore}% para aprobar. ¡Inténtalo otra vez!`}
          </p>

          <div className="sd-result__actions">
           <button
              type="button"
              className="sd-activity__start sd-result__review-btn"
              onClick={onShowReview}
            >
              <BookOpen size={19} />
              Revisión de tus respuestas
            </button>

            <button
              type="button"
              className="sd-result__secondary-btn"
              onClick={onClose}
            >
              <ArrowLeft size={18} />
              Volver a mis actividades
            </button>
          </div>
        </div>
      ) : (
        <>
          <ActivityReview
            questions={activityResult.questions || []}
          />

          <div className="sd-result__actions sd-result__actions--center">
           
            <button
              type="button"
              className="sd-result__secondary-btn"
              onClick={onBackToResult}
            >
              <ArrowLeft size={18} />
              Ver mi puntaje
            </button>

            <button
              type="button"
              className="sd-activity__start sd-review__back"
              onClick={onClose}
            >
              Volver a mis actividades
            </button>
          </div>
        </>
      )}
    </div>
  );
}