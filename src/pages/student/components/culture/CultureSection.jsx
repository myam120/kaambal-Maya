//CultureSection.jsx
import { useEffect, useState } from 'react';
import { supabase } from '../../../../services/supabase';
import '../../styles/CultureSection.css';
import cultureImg from '../../../../assets/culture/Piramide.jpg';

const CATEGORY_STYLES = {
  'historia maya': 'history',
  'arquitectura': 'architecture',
  'ciencia y conocimientos': 'science',
  'tradiciones y costumbres': 'traditions',
};

const CATEGORY_ICONS = {
  history: '▤',
  architecture: '▥',
  science: '◎',
  traditions: '◇',
  default: '✦',
};

function getCategoryStyle(category) {
  return CATEGORY_STYLES[
    (category || '').trim().toLowerCase()
  ] || 'default';
}

function getReadingTime(article) {
  const content = `${article.summary || ''} ${article.content || ''}`;

  const words = content
    .replace(/<[^>]*>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(words / 180));
}

function getLocalizedArticle(article, lang) {
  const hasMaya = Boolean(article.content_maya?.trim());

  if (lang === 'maya' && hasMaya) {
    return {
      title: article.title_maya || article.title,
      summary: article.summary_maya || article.summary,
      content: article.content_maya,
      hasMaya,
    };
  }

  return {
    title: article.title,
    summary: article.summary,
    content: article.content,
    hasMaya,
  };
}

function CultureArtwork({ variant = 'pyramid' }) {
  return (
    <div className={`culture-artwork culture-artwork--${variant}`}>
      {variant === 'pyramid' ? (
        <>
          <span className="culture-sun" />
          <span className="culture-cloud culture-cloud--one" />
          <span className="culture-cloud culture-cloud--two" />

          <div className="culture-hills">
            <span />
            <span />
            <span />
          </div>

          <div className="culture-pyramid">
            <div className="culture-pyramid-top" />
            <div className="culture-pyramid-level culture-pyramid-level--one" />
            <div className="culture-pyramid-level culture-pyramid-level--two" />
            <div className="culture-pyramid-level culture-pyramid-level--three" />
            <div className="culture-pyramid-level culture-pyramid-level--four" />
            <div className="culture-pyramid-stairs" />
          </div>
        </>
      ) : (
        <span className="culture-artwork-icon">
          {CATEGORY_ICONS[variant] || CATEGORY_ICONS.default}
        </span>
      )}
    </div>
  );
}

function CultureSection() {
  const [articles, setArticles] = useState([]);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [readingLang, setReadingLang] = useState('es');

  function openArticle(article) {
    setSelectedArticle(article);
    setReadingLang('es'); // siempre abre en español

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  useEffect(() => {
    let cancelled = false;

    async function loadArticles() {
      setLoading(true);
      setError('');

      try {
        const { data, error: queryError } = await supabase
          .from('culture_articles')
          .select(`
            id,
            title,
            slug,
            summary,
            content,
            title_maya,
            summary_maya,
            content_maya,
            image_url,
            category,
            sort_order
          `)
          .eq('active', true)
          .order('sort_order', { ascending: true });

        if (queryError) throw queryError;

        if (!cancelled) {
          setArticles(data || []);
        }
      } catch (err) {
        console.error('Error al cargar cultura:', err);

        if (!cancelled) {
          setError('No se pudo cargar el contenido cultural.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadArticles();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = [
    'Todos',
    ...new Set(
      articles
        .map((article) => article.category)
        .filter(Boolean)
    ),
  ];

  const filteredArticles = selectedCategory === 'Todos'
      ? articles
      : articles.filter(
          (article) => article.category === selectedCategory
        );

  const featuredArticle = articles[0] || null;

  const regularArticles = selectedCategory === 'Todos' && featuredArticle
      ? filteredArticles.filter(
          (article) => article.id !== featuredArticle.id
        )
      : filteredArticles;

  function closeArticle() {
    setSelectedArticle(null);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  if (loading) {
    return (
      <section className="culture-container">
        <div className="culture-status">
          <p>Descubriendo nuestra cultura...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="culture-container">
        <div className="culture-status culture-status--error">
          <p>{error}</p>
        </div>
      </section>
    );
  }

  // VISTA DE LECTURA
  if (selectedArticle) {
    const articleStyle = getCategoryStyle(selectedArticle.category);
    const localized = getLocalizedArticle(selectedArticle, readingLang);

    return (
      <section className="culture-container culture-container--reading">

        <button
          type="button"
          className="culture-back"
          onClick={closeArticle}
        >
          <span>←</span>
          Volver a cultura
        </button>

        <article className="culture-article">

          {selectedArticle.image_url ? (
            <img
              src={selectedArticle.image_url}
              alt={selectedArticle.title}
              className="culture-article-image"
            />
          ) : (
            <CultureArtwork variant={articleStyle} />
          )}

          <div className="culture-article-content">

            <div className="culture-article-meta">
              <span className={`culture-tag culture-tag--${articleStyle}`}>
                {selectedArticle.category || 'Cultura maya'}
              </span>

              <span className="culture-reading-time">
                ◷ {getReadingTime(selectedArticle)} min de lectura
              </span>
            </div>

            {/* SELECTOR DE IDIOMA */}
            <div
              className="culture-lang"
              role="group"
              aria-label="Idioma de lectura"
            >
              <button
                type="button"
                className={`culture-lang__btn ${readingLang === 'es' ? 'active' : ''}`}
                onClick={() => setReadingLang('es')}
                aria-pressed={readingLang === 'es'}
              >
                Español
              </button>

              <button
                type="button"
                className={`culture-lang__btn ${readingLang === 'maya' ? 'active' : ''}`}
                onClick={() => setReadingLang('maya')}
                aria-pressed={readingLang === 'maya'}
                disabled={!localized.hasMaya}
                title={
                  localized.hasMaya
                    ? undefined
                    : 'Esta historia aún no tiene versión en maya'
                }
              >
                Maya
              </button>
            </div>

            <h1 lang={readingLang === 'maya' ? 'yua' : 'es'}>
              {localized.title}
            </h1>

            {localized.summary && (
              <p
                className="culture-article-summary"
                lang={readingLang === 'maya' ? 'yua' : 'es'}
              >
                {localized.summary}
              </p>
            )}

            <div className="culture-article-divider" />
            <div
              className="culture-article-text"
              lang={readingLang === 'maya' ? 'yua' : 'es'}
            >
              {localized.content}
            </div>            

            <div className="culture-article-end">
              <p>El conocimiento de nuestra cultura sigue vivo.</p>
            </div>

            <button
              type="button"
              className="culture-back culture-back--bottom"
              onClick={closeArticle}
            >
              ← Volver a todas las historias
            </button>

          </div>
        </article>
      </section>
    );
  }

  // VISTA PRINCIPAL
  return (
    <section className="culture-container">

      {/* ENCABEZADO */}
      <header className="culture-hero">
        <div className="culture-hero-content">
          <span className="culture-eyebrow">
            CONOCE NUESTRAS RAÍCES
          </span>

          <h1>
            Un viaje por nuestra
            <br />
            cultura
          </h1>

          <p>
            Conoce la historia, las tradiciones, los
            conocimientos y el legado de la civilización maya.
          </p>

          <div className="culture-hero-count">
            {articles.length} {articles.length === 1 ? 'historia disponible' : 'historias disponibles'}
          </div>

        </div>

        <img
          src={cultureImg}
          alt="Cultura maya"
          className="culture-hero-image"
        />

      </header>

      {/* FILTROS */}
      {articles.length > 0 && (
        <section className="culture-discover">

          <h2>¿Qué quieres descubrir hoy?</h2>

          <div
            className="culture-categories"
            aria-label="Filtrar historias por categoría"
          >
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={`culture-filter ${
                  selectedCategory === category ? 'active' : ''
                }`}
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
              >
                {category}
              </button>
            ))}
          </div>

        </section>
      )}

      {/* HISTORIA DESTACADA */}
      {featuredArticle && selectedCategory === 'Todos' && (
        <section className="culture-featured-section">

          <div className="culture-section-heading">
            <h2>Una historia para comenzar</h2>
          </div>

          <article className="culture-featured">

            <div className="culture-featured-visual">

              {featuredArticle.image_url ? (
                <img
                  src={featuredArticle.image_url}
                  alt={featuredArticle.title}
                />
              ) : (
                <CultureArtwork variant="pyramid" />
              )}

            </div>

            <div className="culture-featured-content">

              <span className="culture-featured-label">
                HISTORIA DESTACADA
              </span>

              {featuredArticle.category && (
                <span className="culture-featured-category">
                  {featuredArticle.category}
                </span>
              )}

              <h2>{featuredArticle.title}</h2>

              <p>
                {featuredArticle.summary ||
                  'Descubre esta fascinante historia de nuestra cultura maya.'}
              </p>

              <div className="culture-featured-footer">

                <span className="culture-reading-time">
                  ◷ {getReadingTime(featuredArticle)} min de lectura
                </span>

                <button
                  type="button"
                  className="culture-button"
                  onClick={() => openArticle(featuredArticle)}
                >
                  Leer historia
                  <span>→</span>
                </button>

              </div>

            </div>
          </article>

        </section>
      )}

      {/* TODAS LAS HISTORIAS */}
      {articles.length > 0 && (
        <section className="culture-stories">

          <div className="culture-section-heading">
            <h2>
              {selectedCategory === 'Todos'
                ? 'Todas las historias'
                : selectedCategory}
            </h2>

            <span>
              {filteredArticles.length} historias
            </span>
          </div>

          {regularArticles.length > 0 ? (

            <div className="culture-grid">

              {regularArticles.map((article) => {
                const style = getCategoryStyle(article.category);

                return (
                  <article
                    key={article.id}
                    className="culture-card"
                  >

                    <div className={`culture-card-visual culture-card-visual--${style}`}>

                      {article.image_url ? (
                        <img
                          src={article.image_url}
                          alt={article.title}
                          loading="lazy"
                        />
                      ) : (
                        <span className="culture-card-icon">
                          {CATEGORY_ICONS[style] || CATEGORY_ICONS.default}
                        </span>
                      )}

                    </div>

                    <div className="culture-card-content">

                      <span className={`culture-tag culture-tag--${style}`}>
                        {article.category || 'Cultura maya'}
                      </span>

                      <h3>{article.title}</h3>

                      <p>
                        {article.summary ||
                          'Conoce más sobre nuestra cultura maya.'}
                      </p>

                      <div className="culture-card-footer">

                        <span className="culture-reading-time">
                          {getReadingTime(article)} min
                        </span>

                        <button
                          type="button"
                          className="culture-read-button"
                          onClick={() => openArticle(article)}
                        >
                          Leer →
                        </button>

                      </div>

                    </div>
                  </article>
                );
              })}

            </div>

          ) : (
            <div className="culture-no-results">
              <span>✦</span>
              <h3>
                {filteredArticles.length === 0
                  ? 'No hay historias en esta categoría'
                  : 'Esta es nuestra historia destacada'}
              </h3>
              <p>
                {filteredArticles.length === 0
                  ? 'Pronto tendremos nuevos descubrimientos para ti.'
                  : 'Selecciona otra categoría para explorar más historias.'}
              </p>
            </div>
          )}

        </section>
      )}

      {/* ESTADO VACÍO */}
      {articles.length === 0 && (
        <div className="culture-empty">
          <h2>Próximamente nuevos descubrimientos</h2>
          <p>
            Estamos preparando contenido para que conozcas
            más sobre nuestra historia, tradiciones y cultura maya.
          </p>
        </div>
      )}

      {/* PIE */}
      <footer className="culture-footer">
        <h2>Una cultura que sigue viva</h2>
        <p>
          La lengua, las tradiciones y los conocimientos
          mayas continúan transmitiéndose de generación
          en generación.
        </p>
      </footer>

    </section>
  );
}

export default CultureSection;