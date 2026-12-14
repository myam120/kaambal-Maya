//StudentHome.jsx
import temasImg from '../../../../assets/topics/Temas.jpg';
import vocabularioImg from '../../../../assets/topics/Idioma.webp';
import culturaImg from '../../../../assets/topics/Cultura.jpg';
import '../../styles/StudentHome.css';

const LEARNING_STATIONS = [
  {
    id: 'temas',
    number: '01',
    title: 'Explora las actividades',
    description: 'Descubre animales, números, alimentos y palabras de nuestra lengua.',
    action: 'Comenzar aventura',
    color: 'topics',
    image: temasImg,
  },
  {
    id: 'vocabulario',
    number: '02',
    title: 'Colecciona palabras',
    description: 'Amplía tu vocabulario y aprende nuevas expresiones en maya.',
    action: 'Aprender palabras',
    color: 'vocabulary',
    image: vocabularioImg,
  },
  {
    id: 'cultura',
    number: '03',
    title: 'Descubre la cultura',
    description: 'Viaja por las historias, tradiciones y conocimientos mayas.',
    action: 'Explorar cultura',
    color: 'culture',
    image: culturaImg,
  },
];

export default function StudentHome({
  firstName,
  onNavigate,
  topics = [],
  levels = [],
  progressByTopic = {},
  isGuest = false,
  lessonCount = 0,
}) {
  const totalTopics = topics.length;
  const startedTopics = Object.keys(progressByTopic).length;
  const currentLevelIds = Object.values(progressByTopic);
  const highestLevel = levels.find(
    (level) => level.id === currentLevelIds[0]
  );

  const progressPercent = totalTopics > 0
    ? Math.round((startedTopics / totalTopics) * 100)
    : 0;

  return (
    <section className="sd-home">
      <header className="sd-home__hero">
        <div className="sd-home__hero-content">

          <h1>
            ¡Hola, {firstName}!
            <span className="sd-home__wave"> 👋</span>
          </h1>

          <p className="sd-home__hero-description">
            Aprende nuevas palabras, supera desafíos
            y descubre todo lo que nuestra cultura tiene
            para enseñarte.
          </p>

          <button
            type="button"
            className="sd-home__start-button"
            onClick={() => onNavigate('temas')}
          >
            <span>Comenzar a aprender</span>
            <span className="sd-home__button-arrow">→</span>
          </button>
        </div>

        {/* MAPA ILUSTRADO */}

        <div className="sd-home__map" aria-hidden="true">
          <div className="sd-home__map-sun" />
          <span className="sd-home__cloud sd-home__cloud--one">
            ☁
          </span>

          <span className="sd-home__cloud sd-home__cloud--two">
            ☁
          </span>

          <div className="sd-home__map-water">
            <div className="sd-home__map-route" />

            <div className="sd-home__island sd-home__island--one">
              <span className="sd-home__island-icon">🌴</span>
            </div>

            <div className="sd-home__island sd-home__island--two">
              <span className="sd-home__island-icon">📚</span>
            </div>

            <div className="sd-home__island sd-home__island--three">
              <span className="sd-home__island-icon">🏛️</span>
            </div>

            <div className="sd-home__island sd-home__island--four">
              <span className="sd-home__island-icon">🌺</span>
            </div>

            <div className="sd-home__map-character">
              🐆
            </div>

            <div className="sd-home__map-badge">
              Tu aventura comienza aquí
            </div>

          </div>

          <div className="sd-home__map-caption">
            Explora · Aprende · Descubre
          </div>

        </div>

      </header>

      <section className="sd-home__progress">
        <div className="sd-home__progress-heading">          <div>
            <span className="sd-home__section-eyebrow">
              {isGuest ? 'EXPLORA' : 'MI CAMINO DE APRENDIZAJE'}
            </span>
            <h2>
              {isGuest ? '¡Hay mucho por descubrir!' : '¡Mira cuánto puedes descubrir!'}
            </h2>
            <p>
              {isGuest
                ? 'Explora el contenido educativo disponible sin crear una cuenta.'
                : 'Cada pequeño avance te acerca a dominar más de la lengua maya.'}
            </p>
          </div>
        </div>

        <div className="sd-home__stats">

          <article className="sd-home__stat sd-home__stat--topics">
            <div>
              <strong>{totalTopics}</strong>
              <span>{isGuest ? 'Actividades disponibles' : 'Actividades disponibles'}</span>
            </div>
          </article>

          <article className="sd-home__stat sd-home__stat--started">
            <div>
              <strong>{isGuest ? lessonCount : startedTopics}</strong>
                <span>{isGuest ? 'Actividades disponibles' : 'Actividades iniciadas'}</span>
            </div>
          </article>

          <article className="sd-home__stat sd-home__stat--level">
            <div>
              <strong>{isGuest ? 'Invitado' : highestLevel?.name || '¡A comenzar!'}</strong>
              <span>{isGuest ? 'Modo de acceso' : 'Nivel seleccionado'}</span>
            </div>
          </article>

        </div>

        <div className="sd-home__progress-bar-card">

          {isGuest ? (
            <>
              <div className="sd-home__progress-bar-info">
                <span>Tu espacio de exploración</span>
                <strong>Sin registro</strong>
              </div>
              <p>
                Puedes consultar temas, vocabulario y cultura. El recorrido no guarda
                información personal ni progreso.
              </p>
            </>
            ) : (
              <>

              <div className="sd-home__progress-bar-info">
                <span>Tu mapa de aprendizaje</span>
                <strong>{progressPercent}%</strong>
              </div>

              <div
                className="sd-home__progress-track"
                role="progressbar"
                aria-label="Temas iniciados"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="sd-home__progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <p>
                {startedTopics === 0
                  ? '¡Tu aventura está por comenzar! Elige tu primer tema.'
                  : startedTopics === totalTopics
                    ? '¡Excelente! Ya seleccionaste un nivel en todos los temas.'
                    : `Has comenzado ${startedTopics} de ${totalTopics} temas. ¡Sigue explorando!`}
              </p>
            </>
            )}
        </div>
      </section>


      <section className="sd-home__discover">
        <div className="sd-home__section-title">
          <div>
            <span className="sd-home__section-eyebrow">
              ELIGE TU PRÓXIMO DESTINO
            </span>
            <h2>¿Qué aventura tendremos hoy?</h2>
            <p>
              Hay muchas cosas interesantes esperando por ti.
            </p>
          </div>
        </div>

        <div className="sd-home__cards">

        {LEARNING_STATIONS.map((station) => (
          <button
            type="button"
            key={station.id}
            className={`sd-home-card sd-home-card--${station.color}`}
            onClick={() => onNavigate(station.id)}
          >
            <span className="sd-home-card__number">
              {station.number}
            </span>

            <span className="sd-home-card__icon">
              <img src={station.image} alt="" />
            </span>

            <span className="sd-home-card__content">
              <strong>{station.title}</strong>
              <span>{station.description}</span>
            </span>

            <span className="sd-home-card__action">
              {station.action}
              <span>→</span>
            </span>
          </button>
        ))}

        </div>

      </section>

      <footer className="sd-home__footer">
        <div>
          <h3>¡La lengua maya está llena de maravillas!</h3>

          <p>
            Aprende a tu ritmo, disfruta cada descubrimiento
            y mantén viva nuestra herencia cultural.
          </p>
        </div>
      </footer>

    </section>
  );
}