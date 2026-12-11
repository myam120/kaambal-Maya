// GuestDashboard.jsx
import { useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';

import StudentHeader from '../components/layout/StudentHeader';
import StudentHome from '../components/home/StudentHome';
import StudentHero from '../components/home/StudentHero';
import TopicGrid from '../components/topics/TopicGrid';
import VocabularySection from '../components/vocabulary/VocabularySection';
import CultureSection from '../components/culture/CultureSection';
import { getTopicTheme } from '../utils/studentDashboard';

import '../StudentDashboard.css';
import '../styles/TopicDetail.css';
import './GuestDashboard.css';

export default function GuestDashboard({ onExit }) {
  const [activeSection, setActiveSection] = useState('inicio');
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lessonsError, setLessonsError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadPublicContent() {
      setLoading(true);
      setError('');
      setLessonsError('');

      const [
        { data: topicsData, error: topicsQueryError },
        { data: lessonsData, error: lessonsQueryError },
      ] = await Promise.all([
        supabase
          .from('topics')
          .select('id, slug, title, description, image_url, sort_order')
          .eq('active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('topic_lessons')
          .select(
            'id, topic_id, title, content, image_url, audio_url, sort_order'
          )
          .eq('active', true)
          .order('sort_order', { ascending: true }),
      ]);

      if (cancelled) return;

      if (topicsQueryError) {
        setError('No se pudieron cargar los temas. Intenta de nuevo más tarde.');
        setTopics([]);
      } else {
        setTopics(topicsData || []);
      }

      if (lessonsQueryError) {
        setLessonsError('Las lecciones no están disponibles en este momento.');
        setLessons([]);
      } else {
        setLessons(lessonsData || []);
      }

      setLoading(false);
    }

    loadPublicContent();

    return () => {
      cancelled = true;
    };
  }, []);

  function navigateSection(section) {
    setActiveSection(section);
    setSelectedTopic(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTopic(topic) {
    setSelectedTopic(topic);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const topicLessons = selectedTopic
    ? lessons.filter(
        (lesson) => String(lesson.topic_id) === String(selectedTopic.id)
      )
    : [];

  const topicTheme = selectedTopic ? getTopicTheme(selectedTopic) : null;

  return (
    <div className="sd-page sd-page--with-nav guest-dashboard">
      <StudentHeader
        profile={{ name: 'Invitado' }}
        onLogout={onExit}
        activeSection={activeSection}
        onNavigate={navigateSection}
        showNavigation={!selectedTopic}
      />

      <main className="sd-main">
        {activeSection === 'inicio' && (
          <StudentHome
            firstName="invitado"
            onNavigate={navigateSection}
            topics={topics}
            levels={[]}
            progressByTopic={{}}
            isGuest
            lessonCount={lessons.length}
          />
        )}

        {activeSection === 'temas' && !selectedTopic && (
          <>
            <StudentHero
              eyebrow="RECORRIDO DE APRENDIZAJE"
              title="Explora las actividades"
              description="Elige un tema para consultar sus lecciones públicas."
            />

            {loading ? (
              <p className="sd-message">Cargando contenido...</p>
            ) : error ? (
              <div className="sd-error" role="alert">
                {error}
              </div>
            ) : topics.length > 0 ? (
              <TopicGrid
                topics={topics}
                levels={[]}
                progressByTopic={{}}
                onOpenTopic={openTopic}
                guestMode
              />
            ) : (
              <p className="sd-message">
                No hay temas públicos disponibles por el momento.
              </p>
            )}
          </>
        )}

        {activeSection === 'temas' && selectedTopic && (
          <section
            className="sd-topic guest-topic"
            style={{
              '--accent': topicTheme.color,
              '--accent-soft': topicTheme.soft,
            }}
          >
            <button
              type="button"
              className="sd-back"
              onClick={() => setSelectedTopic(null)}
            >
              <span aria-hidden="true">←</span>
              Volver a mis temas
            </button>

            <div className="sd-topic__banner">
              <div className="sd-topic__banner-content">
                <span className="sd-topic__eyebrow">
                  EXPLORACIÓN COMO INVITADO
                </span>
                <h2>{selectedTopic.title}</h2>
                <p>
                  {selectedTopic.description ||
                    'Descubre las lecciones públicas de este tema.'}
                </p>
              </div>

              {selectedTopic.image_url && (
                <div className="sd-topic__image-wrapper">
                  <img
                    src={selectedTopic.image_url}
                    alt={selectedTopic.title}
                    className="sd-topic__image"
                  />
                </div>
              )}
            </div>

            <div className="sd-topic__section-heading">
              <div>
                <span className="sd-topic__section-eyebrow">
                  APRENDE A TU RITMO
                </span>
                <h3>Lecciones del tema</h3>
                <p>
                  Este recorrido es de consulta: no guarda progreso ni crea
                  intentos de actividad.
                </p>
              </div>
            </div>

            {loading ? (
              <p className="sd-message">Cargando lecciones...</p>
            ) : lessonsError ? (
              <div className="sd-error" role="status">
                {lessonsError}
              </div>
            ) : topicLessons.length > 0 ? (
              <div className="guest-lessons">
                {topicLessons.map((lesson) => (
                  <article className="guest-lesson" key={lesson.id}>
                    {lesson.image_url && (
                      <img
                        className="guest-lesson__image"
                        src={lesson.image_url}
                        alt=""
                        loading="lazy"
                      />
                    )}

                    <div className="guest-lesson__content">
                      <h4>{lesson.title}</h4>
                      <p>{lesson.content}</p>

                      {lesson.audio_url && (
                        <audio controls preload="none">
                          <source src={lesson.audio_url} />
                          Tu navegador no puede reproducir este audio.
                        </audio>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="sd-message">
                Aún no hay lecciones públicas para este tema.
              </p>
            )}
          </section>
        )}

        {activeSection === 'vocabulario' && <VocabularySection />}
        {activeSection === 'cultura' && <CultureSection />}
      </main>

      <footer className="guest-footer">
        Modo invitado: puedes explorar el contenido, pero tu progreso no se
        guarda.
      </footer>
    </div>
  );
}