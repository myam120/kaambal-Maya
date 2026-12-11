// QuestionRenderer.jsx
import '../../styles/QuestionRenderer.css';

export default function QuestionRenderer({
  question,
  answer,
  onUpdateAnswer,
  onUpdateMatchingAnswer,
}) {
  if (!question) return null;

  const matchItems = question.matchItems || [];

  const leftItems = matchItems.filter(
    (item) => item.side === 'left'
  );

  const rightItems = matchItems.filter(
    (item) => item.side === 'right'
  );

  const questionType = question.question_type;

  return (
    <article className="sd-question" key={question.id}>
      <h3>{question.text}</h3>

      {question.image_url && (
        <img
          src={question.image_url}
          alt="Imagen de la pregunta"
          className="sd-question__image"
        />
      )}

      {/* EMPAREJAMIENTO */}
      {questionType === 'match' && (
        <div className="sd-match">
          {leftItems.map((leftItem) => {
            const selectedPair =
              answer.matchingResponse?.find(
                (pair) => pair.leftItemId === leftItem.id
              );

            return (
              <div
                className="sd-match__row"
                key={leftItem.id}
              >
                <span className="sd-match__word">
                  {leftItem.content}
                </span>

                <select
                  value={selectedPair?.rightItemId || ''}
                  onChange={(event) =>
                    onUpdateMatchingAnswer(
                      question.id,
                      leftItem.id,
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    Selecciona una respuesta
                  </option>

                  {rightItems.map((rightItem) => (
                    <option
                      key={rightItem.id}
                      value={rightItem.id}
                    >
                      {rightItem.content}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      )}

      {/* VERDADERO O FALSO */}
      {questionType === 'tf' && (
        <div className="sd-question__options">
          {[
            { label: 'Verdadero', value: true },
            { label: 'Falso', value: false },
          ].map((option) => {
            const selected = answer.booleanAnswer === option.value;

            return (
              <label
                key={option.label}
                className={`sd-option ${
                  selected ? 'is-selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  checked={selected}
                  onChange={() =>
                    onUpdateAnswer(
                      question.id,
                      'booleanAnswer',
                      option.value
                    )
                  }
                />

                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      )}

      {/* OPCIÓN MÚLTIPLE */}
      {questionType === 'mcq' && (
        <div className="sd-question__options">
          {(question.options || []).map((option) => {
            const selected =
              String(answer.selectedOptionId) ===
              String(option.id);

            return (
              <label
                key={option.id}
                className={`sd-option ${
                  selected ? 'is-selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  checked={selected}
                  onChange={() =>
                    onUpdateAnswer(
                      question.id,
                      'selectedOptionId',
                      option.id
                    )
                  }
                />

                <span>
                  {option.text}

                  {option.image_url && (
                    <img
                      src={option.image_url}
                      alt="Opción de respuesta"
                    />
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {/* RESPUESTA ESCRITA */}
      {questionType === 'text' && (
        <textarea
          value={answer.textAnswer || ''}
          onChange={(event) =>
            onUpdateAnswer(
              question.id,
              'textAnswer',
              event.target.value
            )
          }
          placeholder="Escribe tu respuesta..."
          rows={3}
        />
      )}
    </article>
  );
}