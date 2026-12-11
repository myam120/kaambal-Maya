import '../../styles/StudentHero.css';
import TopicImg from '../../../../assets/topics/Ciencia.jpg';

export default function StudentHero({
  eyebrow = 'MI ESPACIO DE APRENDIZAJE',
  title = 'Actividades',
  description = 'Práctica la lengua maya a tu propio ritmo.',
}) {
  return (
    <section className="sd-hero">
      <div className="sd-hero__text">
        <span className="sd-hero__eyebrow">{eyebrow}</span>
        <h2 className="sd-title">{title}</h2>
        <p className="sd-subtitle">{description}</p>
      </div>

      <img
        src={TopicImg}
        alt="Cultura maya"
        className="topic-hero-image"
      />
    </section>
  );
}