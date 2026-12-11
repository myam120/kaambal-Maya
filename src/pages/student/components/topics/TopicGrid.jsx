//TopicGrid.jsx
import TopicCard from './TopicCard';
import '../../styles/TopicGrid.css';

export default function TopicGrid({
  topics,
  levels,
  progressByTopic,
  onOpenTopic,
  guestMode = false,
}) {
  if (topics.length === 0) {
    return (
      <p className="sd-message">
        No hay temas activos disponibles en este momento.
      </p>
    );
  }

  return (
    <section className="sd-topics">
      {topics.map((topic) => {
        const savedLevel = levels.find(
          (level) =>
            String(level.id) ===
            String(progressByTopic[topic.id])
        );

        return (
         <TopicCard
            key={topic.id}
            topic={topic}
            savedLevel={savedLevel}
            onClick={onOpenTopic}
            guestMode={guestMode}
          />
        );
      })}
    </section>
  );
}