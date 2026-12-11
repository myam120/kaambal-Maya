import '../../styles/ActivityReview.css';

export default function ActivityReview({ questions = [] }) {
  return (
    <section className="sd-review__section">
      <div className="sd-review__header">
        <div>
          <span className="sd-player__tag">
            📖 Repaso de actividad
          </span>

          <h2>Revisión de tus respuestas</h2>

          <p>
            Observa tus respuestas y aprende de tus errores.
          </p>
        </div>

        <div className="sd-review__summary">
          <strong>{questions.length}</strong>
          <span>Preguntas</span>
        </div>
      </div>

      <div className="sd-review__list">
        {questions.map((question, index) => {
          const isMatch = question.questionType === 'match';

          const isPartial =
            isMatch &&
            !question.isCorrect &&
            Number(question.awardedPoints) > 0;

          const status = question.isCorrect
            ? 'correct'
            : isPartial
              ? 'partial'
              : 'incorrect';

          const statusText = question.isCorrect
            ? 'Correcta'
            : isPartial
              ? 'Parcialmente correcta'
              : 'Incorrecta';

          const studentAnswer = question.studentAnswer;
          const correctAnswer = question.correctAnswer;

          return (
            <article
              className={`sd-review-card sd-review-card--${status}`}
              key={question.questionId}
            >
              {/* ENCABEZADO DE PREGUNTA */}
              <div className="sd-review-card__header">
                <div className="sd-review-card__number">
                  Pregunta {index + 1}
                </div>

                <span className={`sd-review-card__status ${status}`}>
                  {question.isCorrect
                    ? '✓'
                    : isPartial
                      ? '◐'
                      : '✕'}{' '}
                  {statusText}
                </span>
              </div>

              <h3 className="sd-review-card__question">
                {question.questionText}
              </h3>

              {/* RESPUESTA DEL ALUMNO */}
              <div className="sd-review-card__answer">
                <h4>Tu respuesta</h4>

                {!studentAnswer ? (
                  <p className="sd-review-card__empty">
                    No respondiste esta pregunta.
                  </p>
                ) : isMatch ? (
                  <div className="sd-review-pairs">
                    {(studentAnswer.pairs || []).map((pair, pairIndex) => (
                      <div
                        className={`sd-review-pair ${
                          pair.isCorrect
                            ? 'is-correct'
                            : 'is-incorrect'
                        }`}
                        key={pairIndex}
                      >
                        <span>{pair.left}</span>

                        <span className="sd-review-pair__arrow">
                          →
                        </span>

                        <span>{pair.right}</span>

                        <span className="sd-review-pair__icon">
                          {pair.isCorrect ? '✓' : '✕'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="sd-review-card__text">
                    {studentAnswer.text ?? 'Sin respuesta'}
                  </p>
                )}
              </div>

              {/* RESPUESTA CORRECTA */}
              <div className="sd-review-card__answer">
                <h4>Respuesta correcta</h4>

                {!correctAnswer ? (
                  <p className="sd-review-card__empty">
                    No hay una respuesta correcta disponible.
                  </p>
                ) : isMatch ? (
                  <div className="sd-review-pairs">
                    {(correctAnswer.pairs || []).map((pair, pairIndex) => (
                      <div
                        className="sd-review-pair is-correct"
                        key={pairIndex}
                      >
                        <span>{pair.left}</span>

                        <span className="sd-review-pair__arrow">
                          →
                        </span>

                        <span>{pair.right}</span>

                        <span className="sd-review-pair__icon">
                          ✓
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="sd-review-card__text sd-review-card__text--correct">
                    {correctAnswer.text ?? 'No disponible'}
                  </p>
                )}
              </div>

              {/* PUNTUACIÓN */}
              <div className="sd-review-card__points">
                <span>Puntos obtenidos</span>

                <strong>
                  {question.awardedPoints} / {question.maxPoints}
                </strong>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}