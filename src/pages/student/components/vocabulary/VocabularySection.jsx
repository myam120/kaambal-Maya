//VocabularySection.jsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../../../services/supabase';
import '../../styles/VocabularySection.css';
import vocabularyHeroImage from '../../../../assets/topics/vocabulary.png';

import {
  ArrowLeft,
  BookOpen,
  CircleAlert,
  Lightbulb,
  Pause,
  Play,
  Search,
  SearchX,
  Volume2,
  X,
  Folder,
} from 'lucide-react';

function getTopic(item) {
  return Array.isArray(item.topics)
    ? item.topics[0]
    : item.topics;
}

function getTopicInfo(topic) {
  const styles = {
    numeros: { color: 'numbers' },
    comidas: { color: 'food' },
    'objetos-cotidianos': { color: 'objects' },
    animales: { color: 'animals' },
  };

  const style = styles[topic?.slug] || {
    color: 'all',
  };

  return {
    slug: topic?.slug || 'otros',
    label: topic?.title || 'Otros',
    ...style,
  };
}

function VocabularySection() {
  const [topics, setTopics] = useState([]);
  const [vocabulary, setVocabulary] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedWord, setSelectedWord] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [audioError, setAudioError] = useState('');
  const [progress, setProgress] = useState(0);

  const audioRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchVocabulary() {
      setLoading(true);
      setError('');

      try {
        const [
          { data: topicsData, error: topicsError },
          { data: vocabularyData, error: vocabularyError },
        ] = await Promise.all([
          supabase
            .from('topics')
            .select('id, slug, title, description, sort_order, image_url')
            .eq('active', true)
            .order('sort_order', { ascending: true }),

          supabase
            .from('topic_vocabulary')
            .select(`
              id,
              topic_id,
              maya_word,
              spanish_translation,
              pronunciation,
              image_url,
              audio_url,
              sort_order,
              topics (id, slug, title, description, sort_order, image_url)
            `)
            .eq('active', true)
            .order('sort_order', { ascending: true }),
        ]);

        if (topicsError) throw topicsError;
        if (vocabularyError) throw vocabularyError;

        if (cancelled) return;

        setTopics(topicsData || []);
        setVocabulary(vocabularyData || []);
      } catch (err) {
        console.error('Error al cargar el vocabulario:', err);

        if (!cancelled) {
          setError('No pudimos cargar el vocabulario. Intenta nuevamente.');
          setTopics([]);
          setVocabulary([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchVocabulary();

    return () => {
      cancelled = true;

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const topicCounts = useMemo(() => {
    return vocabulary.reduce((counts, item) => {
      const topicId = Number(item.topic_id);

      counts[topicId] = (counts[topicId] || 0) + 1;

      return counts;
    }, {});
  }, [vocabulary]);

  const filteredVocabulary = useMemo(() => {
    if (!selectedTopic) return [];

    const normalizedSearch = search.trim().toLowerCase();

    return vocabulary.filter((item) => {
      const matchesTopic =
        Number(item.topic_id) === Number(selectedTopic.id);

      const matchesSearch =
        !normalizedSearch ||
        item.maya_word?.toLowerCase().includes(normalizedSearch) ||
        item.spanish_translation?.toLowerCase().includes(normalizedSearch) ||
        item.pronunciation?.toLowerCase().includes(normalizedSearch);

      return matchesTopic && matchesSearch;
    });
  }, [vocabulary, selectedTopic, search]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    setPlayingId(null);
    setProgress(0);
  };

  const handleAudio = async (item) => {
    if (!item.audio_url) return;

    setAudioError('');

    if (playingId === item.id && audioRef.current) {
      stopAudio();
      return;
    }

    stopAudio();

    const audio = new Audio(item.audio_url);
    audioRef.current = audio;
    setPlayingId(item.id);

    audio.ontimeupdate = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    audio.onended = () => {
      setPlayingId(null);
      setProgress(0);
      audioRef.current = null;
    };

    audio.onerror = () => {
      setPlayingId(null);
      audioRef.current = null;
      setAudioError('No se pudo reproducir el audio de esta palabra.');
    };

    try {
      await audio.play();
    } catch (audioPlayError) {
      console.error('Error al reproducir el audio:', audioPlayError);
      setPlayingId(null);
      audioRef.current = null;
      setAudioError('No se pudo reproducir el audio. Intenta nuevamente.');
    }
  };

  const handleSelectWord = (item) => {
    stopAudio();
    setSelectedWord(item);
    setAudioError('');
  };

  const handleBack = () => {
    stopAudio();
    setSelectedWord(null);
    setAudioError('');
  };

  const handleSelectTopic = (topic) => {
    stopAudio();
    setSelectedTopic(topic);
    setSearch('');
    setSelectedWord(null);
    setAudioError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleBackToTopics = () => {
    stopAudio();
    setSelectedTopic(null);
    setSearch('');
    setSelectedWord(null);
    setAudioError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleSeek = (event) => {
    const value = Number(event.target.value);
    setProgress(value);

    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime =
        (value / 100) * audioRef.current.duration;
    }
};

  if (selectedWord) {
    const topic = getTopic(selectedWord);
    const topicInfo = getTopicInfo(topic);
    const isPlaying = playingId === selectedWord.id;

    return (
      <section className="vocabulary-section">
        <div className="word-detail">
          <button type="button" className="vocabulary-back" onClick={handleBack}>
            <ArrowLeft size={18} />
            Volver
          </button>

          <article className="word-detail__card">
            {/* Imagen */}
            <div className="word-detail__media">
              <div className="word-detail__image">
                {selectedWord.image_url ? (
                  <img
                    src={selectedWord.image_url}
                    alt={selectedWord.spanish_translation}
                  />
                ) : (
                  <div className="vocabulary-image-placeholder" />
                )}

                <span className={`word-detail__topic ${topicInfo.color}`}>
                  {topicInfo.label}
                </span>
              </div>

              {/* Audio */}
              <div className="word-detail__audio">
                {selectedWord.audio_url ? (
                  <div className={`word-player ${isPlaying ? 'is-playing' : ''}`}>
                    <button
                      type="button"
                      className="word-player__btn"
                      onClick={() => handleAudio(selectedWord)}
                      aria-label={isPlaying ? 'Detener audio' : 'Reproducir audio'}
                    >
                      {isPlaying ? (
                        <Pause size={20} fill="currentColor" />
                      ) : (
                        <Play size={20} fill="currentColor" />
                      )}
                    </button>

                    <input
                      type="range"
                      className="word-player__track"
                      min="0"
                      max="100"
                      step="0.1"
                      value={isPlaying ? progress : 0}
                      onChange={handleSeek}
                      disabled={!isPlaying}
                      style={{ '--progress': `${isPlaying ? progress : 0}%` }}
                      aria-label="Progreso del audio"
                    />
                  </div>
                ) : (
                  <p className="word-detail__audio-note">
                    La pronunciación estará disponible pronto.
                  </p>
                )}

                {audioError && (
                  <p className="vocabulary-audio-error" role="alert">
                    {audioError}
                  </p>
                )}
              </div>
            </div>

            {/* Títulos */}
            <h2 className="word-detail__title">
              {selectedWord.spanish_translation}
            </h2>
            <p className="word-detail__subtitle">Vocabulario en español y maya</p>

            <div className="word-detail__divider" />

            <p className="word-detail__maya">{selectedWord.maya_word}</p>

            {selectedWord.pronunciation && (
              <p className="word-detail__pronunciation">
                Se pronuncia: <strong>{selectedWord.pronunciation}</strong>
              </p>
            )}

            {/* ¿Sabías que? */}
            <div className="word-detail__fact">
              <h4>
                <Lightbulb size={15} />
                ¿Sabías que...?
              </h4>
              <p>
                {selectedWord.fun_fact ||
                  '¡Practica esta palabra en voz alta! Repetirla te ayudará a recordar cómo se escribe y cómo se pronuncia.'}
              </p>
            </div>
          </article>
        </div>
      </section>
    );
  }

  return (
    <section className="vocabulary-section">
      <div className="vocabulary-container">

        {/* ENCABEZADO */}
        {!selectedTopic && (
        <header className="vocabulary-hero">
          <div className="vocabulary-hero-content">
            <span className="vocabulary-eyebrow">TU RECORRIDO</span>
            <h1>Vocabulario</h1>
          </div>

          <img
            className="vocabulary-hero-image"
            src={vocabularyHeroImage}
            alt=""
            aria-hidden="true"
          />
        </header>
      )}

        {/* CARGA Y ERROR */}
        {loading ? (
          <div className="vocabulary-state">
            <div className="vocabulary-loader" />
            <h3>Preparando tu vocabulario...</h3>
            <p>Estamos reuniendo las palabras para ti.</p>
          </div>
        ) : error ? (
          <div className="vocabulary-state vocabulary-state-error">
            <span className="vocabulary-state__icon">
              <CircleAlert size={40} strokeWidth={1.7} />
            </span>
            <h3>Algo salió mal</h3>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="vocabulary-retry"
            >
              Intentar nuevamente
            </button>
          </div>
        ) : !selectedTopic ? (

          /* CARPETAS DE TEMAS */
          topics.length === 0 ? (
            <div className="vocabulary-state vocabulary-state-empty">
              <span className="vocabulary-state__icon">
                <BookOpen size={40} strokeWidth={1.7} />
              </span>
              <h3>No hay temas disponibles</h3>
              <p>
                Pronto encontrarás nuevos temas para aprender.
              </p>
            </div>
          ) : (
            <div className="vocabulary-folders">
              <div className="vocabulary-folders__grid">
                {topics.map((topic) => {
                  const wordCount = topicCounts[Number(topic.id)] || 0;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className="vocabulary-folder"
                      onClick={() => handleSelectTopic(topic)}
                    >
                      <div className="vocabulary-folder__image">
                        {topic.image_url && (
                          <img
                            src={topic.image_url}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        
                      </div>

                      <div className="vocabulary-folder__body">
                        <div className="vocabulary-folder__content">
                          <h3>{topic.title}</h3>

                          <p>
                            {topic.description || 'Explora y aprende nuevas palabras.'}
                          </p>
                        </div>

                        <div className="vocabulary-folder__footer">
                          <span>
                            {wordCount} {wordCount === 1 ? 'palabra' : 'palabras'}
                          </span>

                        <span className="vocabulary-folder__open">Explorar tema</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )

        ) : (

          /* SELECCIONADO */
          <>
          <div className="vocabulary-topic-toolbar">
            <button
              type="button"
              className="vocabulary-back-button"
              onClick={handleBackToTopics}
            >
              <ArrowLeft size={18} />
              Temas
            </button>
          </div>

          <div className="vocabulary-topic-title">
            <Folder size={20} className='vocabulary-topic-title__folder' />
            <h1>{selectedTopic.title}</h1>
          </div>

            {/* BUSCADOR */}
            <div className="vocabulary-toolbar">
              <div className="vocabulary-search">
                <Search size={20} />

                <input
                  type="search"
                  placeholder="Busca una palabra en maya o español..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Buscar palabras"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <span className="vocabulary-results">
                {filteredVocabulary.length}{' '}
                {filteredVocabulary.length === 1 ? 'palabra' : 'palabras'}
              </span>
            </div>

            {/* RESULTADOS */}
            {filteredVocabulary.length === 0 ? (
              <div className="vocabulary-state vocabulary-state-empty">
                <span className="vocabulary-state__icon">
                  {search ? (
                    <SearchX size={40} strokeWidth={1.7} />
                  ) : (
                    <BookOpen size={40} strokeWidth={1.7} />
                  )}
                </span>
                <h3>
                  {search
                    ? 'No encontramos esa palabra'
                    : 'Todavía no hay palabras en este tema'}
                </h3>

                <p>
                  {search
                    ? 'Prueba con otra palabra o revisa tu búsqueda.'
                    : 'Pronto encontrarás nuevas palabras para aprender en esta carpeta.'}
                </p>

                {search && (
                  <button
                    type="button"
                    className="vocabulary-retry"
                    onClick={() => setSearch('')}
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              <div className="vocabulary-grid">
                {filteredVocabulary.map((item) => {

                  return (
                    <article className="vocabulary-card" key={item.id}>
                      <div className="vocabulary-card-image">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.spanish_translation}
                            loading="lazy"
                          />
                        ) : (
                          <div className="vocabulary-image-placeholder" />
                        )}
                      </div>

                      <div className="vocabulary-card-content">
                        <span className="vocabulary-card-label">
                          PALABRA EN MAYA
                        </span>

                        <h3>{item.maya_word}</h3>

                        {item.pronunciation && (
                          <p className="vocabulary-pronunciation">
                            <Volume2 size={16} />
                            {item.pronunciation}
                          </p>
                        )}

                        <div className="vocabulary-card-divider" />

                        <div className="vocabulary-card-bottom">
                          <div className="vocabulary-meaning">
                            <small>Significa</small>
                            <strong>{item.spanish_translation}</strong>
                          </div>

                          {item.audio_url && (
                            <button
                              type="button"
                              className={`vocabulary-card-audio ${playingId === item.id ? 'is-playing' : ''}`}
                              onClick={() => handleAudio(item)}
                              aria-label={
                                playingId === item.id
                                  ? `Detener audio de ${item.maya_word}`
                                  : `Escuchar ${item.maya_word}`
                              }
                              title="Escuchar pronunciación"
                            >
                              {playingId === item.id ? (
                                <Pause size={22} fill="currentColor" />
                              ) : (
                                <Play size={22} fill="currentColor" />
                              )}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          className="vocabulary-card-link"
                          onClick={() => handleSelectWord(item)}
                        >
                          Aprender esta palabra
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {audioError && !selectedWord && (
          <p className="vocabulary-audio-error" role="alert">
            {audioError}
          </p>
        )}
      </div>
    </section>
  );
}

export default VocabularySection;