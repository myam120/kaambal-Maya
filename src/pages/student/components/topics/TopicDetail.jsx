//TopicDetail.jsx
import { getTopicTheme } from '../../utils/studentDashboard';

import LevelSelector from './LevelSelector';
import ActivityList from './ActivityList';
import '../../styles/TopicDetail.css';

export default function TopicDetail({
  topic,
  levels,
  selectedLevel,
  savingLevel,
  onChangeLevel,
  activities,
  loadingActivities,
  startingActivityId,
  onStartActivity,
  onBack,
  guestMode = false,
}) {
  const theme = getTopicTheme(topic);

  return (
    <section
      className="sd-topic"
      style={{
        '--accent': theme.color,
        '--accent-soft': theme.soft,
      }}
    >
      {/* Regresar */}
      <button
        type="button"
        className="sd-back"
        onClick={onBack}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
       {guestMode ? 'Volver a los temas' : 'Volver a mis temas'}
      </button>

      {/* Encabezado del tema */}
      <div className="sd-topic__banner">
        <div className="sd-topic__banner-content">
          <span className="sd-topic__eyebrow">
            {guestMode ? 'COMIENZA TU EXPLORACIÓN' : 'MI RUTA DE APRENDIZAJE'}
          </span>

          <h2>{topic.title}</h2>

          <p>
            {topic.description ||
              'Explora y practica tus conocimientos de la lengua maya.'}
          </p>

        </div>

        {topic.image_url ? (
          <div className="sd-topic__image-wrapper">
            <img
              src={topic.image_url}
              alt={topic.title}
              className="sd-topic__image"
            />
          </div>
        ) : (
          <div className="sd-topic__icon">
            <theme.icon size={42} strokeWidth={1.7} />
          </div>
        )}
      </div>

      {/* Selección de nivel */}
      <div className="sd-topic__section-heading">
        <div>
          <span className="sd-topic__section-eyebrow">
             {guestMode ? 'SU PROGRESO' : 'TU PROGRESO'}
          </span>
          <h3>Elige tu nivel</h3>
          <p>
            {guestMode
              ? 'Elige un nivel para ver las actividades disponibles.'
              : 'Aprende a tu propio ritmo. Puedes elegir un nivel diferente para cada tema.'}
          </p>
        </div>

      </div>

      <LevelSelector
        levels={levels}
        selectedLevel={selectedLevel}
        onChangeLevel={onChangeLevel}
        savingLevel={savingLevel}
        guestMode={guestMode}
      />

      {/* Actividades */}
      <div className="sd-topic__section-heading sd-topic__activities-heading">
        <div>
          <span className="sd-topic__section-eyebrow">
            ¡ES HORA DE PRACTICAR!
          </span>
          <h3>{guestMode ? 'Actividades del nivel' : 'Tus actividades'}</h3>
          <p>
            Pon a prueba lo que has aprendido.
          </p>
        </div>
        
      </div>

      <ActivityList
        activities={activities}
        loadingActivities={loadingActivities}
        startingActivityId={startingActivityId}
        onStartActivity={onStartActivity}
      />
    </section>
  );
}