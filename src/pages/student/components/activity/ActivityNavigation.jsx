import { ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import '../../styles/ActivityNavigation.css';

export default function ActivityNavigation({
  currentIndex,
  isLastQuestion,
  currentAnswered,
  pendingCount,
  allAnswered,
  submittingActivity,
  onPrevious,
  onNext,
  onSubmit,
}) {
  return (
    <div className="sd-player__nav">
      <button
        type="button"
        className="sd-nav-back"
        onClick={onPrevious}
        disabled={currentIndex === 0 || submittingActivity}
      >
        <ArrowLeft size={18} />
        Anterior
      </button>
      <div className="sd-player__nav-end">
        {isLastQuestion && pendingCount > 0 && (
          <small className="sd-nav-message">
            <AlertCircle size={15} />
            Te faltan {pendingCount} pregunta
            {pendingCount === 1 ? '' : 's'} por responder
          </small>
        )}

        {!isLastQuestion && !currentAnswered && (
          <small className="sd-nav-message">
            <AlertCircle size={15} />
            Contesta la pregunta para continuar
          </small>
        )}

        {isLastQuestion ? (
         <button
            type="button"
            className="sd-activity__start sd-nav-button"
            onClick={onSubmit}
            disabled={!allAnswered || submittingActivity}
          >
            {submittingActivity ? (
              'Calificando actividad...'
            ) : (
              <>
                Terminar y enviar
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            className="sd-activity__start sd-nav-button"
            onClick={onNext}
            disabled={!currentAnswered}
          >
            Siguiente
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}