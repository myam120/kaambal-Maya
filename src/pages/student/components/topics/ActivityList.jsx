// ActivityList.jsx
import { BookOpen } from 'lucide-react';
import {
  ACTIVITY_ICONS,
  formatTime,
} from '../../utils/studentDashboard';

export default function ActivityList({
  activities,
  loadingActivities,
  startingActivityId,
  onStartActivity,
}) {
  return (
    <section className="sd-block">
      <h3>Actividades</h3>

      <p>
        Practica con las actividades.
      </p>

      {loadingActivities ? (
        <p className="sd-message">
          Buscando actividades...
        </p>
      ) : activities.length === 0 ? (
        <div className="sd-empty">

          <h4>Aún no hay actividades aquí</h4>

          <p>
            Cuando sea publicada las actividades para
            este tema y nivel, aparecerán en este lugar.
            ¡Prueba con otro nivel!
          </p>
        </div>
      ) : (
        <div className="sd-activities">
          {activities.map((activity) => (
            <article className="sd-activity" key={activity.id}>
              <div className="sd-activity__icon">
                {(() => {
                  const Icon =
                    ACTIVITY_ICONS[activity.activity_types?.code] || BookOpen;

                  return <Icon size={26} strokeWidth={1.8} />;
                })()}
              </div>

              <div className="sd-activity__body">
                <h4>{activity.title}</h4>

                {activity.instructions && (
                  <p>{activity.instructions}</p>
                )}

                <div className="sd-activity__chips">
                  {activity.activity_types?.description && (
                    <span>
                      {activity.activity_types.description}
                    </span>
                  )}

                  {formatTime(activity.time_limit_seconds) && (
                    <span>
                      ⏱ {formatTime(activity.time_limit_seconds)}
                    </span>
                  )}

                  <span>
                    ⭐ Mínimo {activity.passing_score}%
                  </span>
                </div>

                <button
                  type="button"
                  className="sd-activity__start"
                  onClick={() =>
                    onStartActivity(activity, Date.now())
                  }
                  disabled={startingActivityId !== null}
                >
                  {startingActivityId === activity.id
                    ? 'Iniciando...'
                    : 'Probar actividad'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}