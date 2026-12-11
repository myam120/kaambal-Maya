//TopicCard.jsx
import { getTopicTheme } from '../../utils/studentDashboard';

export default function TopicCard({
  topic,
  savedLevel,
  onClick,
  guestMode = false,
}) {
  const theme = getTopicTheme(topic);

  return (
    <button
      type="button"
      className="sd-topic-card"
      style={{
        '--accent': theme.color,
        '--accent-soft': theme.soft,
      }}
      onClick={() => onClick(topic)}
      aria-label={`Explorar el tema ${topic.title}`}
    >
      <div className="sd-topic-card__visual">
        {topic.image_url ? (
          <img
            src={topic.image_url}
            alt={topic.title}
            className="sd-topic-card__image"
            loading="lazy"
          />
        ) : (
          <div className="sd-topic-card__placeholder">
            <theme.icon size={34} strokeWidth={1.8} />
          </div>
        )}

      </div>

      <div className="sd-topic-card__content">
        <div className="sd-topic-card__heading">
          <h3>{topic.title}</h3>
        </div>

        <p className="sd-topic-card__description">
          {topic.description ||
            'Explora nuevas palabras y practica tus conocimientos de la lengua maya.'}
        </p>

        <div className="sd-topic-card__footer">
          <span
            className={`sd-topic-card__level ${
              savedLevel ? 'has-level' : ''
            }`}
          >

           {guestMode
            ? 'Actividades disponibles'
            : savedLevel
              ? `Mi nivel: ${savedLevel.name}`
              : 'Elige tu nivel'}
          </span>

          <span className="sd-topic-card__action">
            {guestMode ? 'Explorar' : 'Comenzar'} <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </button>
  );
}