// StudentNavigation.jsx
import { House, BookOpen, MessageCircle, Landmark } from 'lucide-react';

const NAVIGATION_ITEMS = [
  { id: 'inicio', label: 'Inicio', Icon: House },
  { id: 'temas', label: 'Actividades', Icon: BookOpen },
  { id: 'vocabulario', label: 'Vocabulario', Icon: MessageCircle },
  { id: 'cultura', label: 'Cultura', Icon: Landmark },
];

export default function StudentNavigation({
  activeSection,
  onNavigate,
}) {
  return (
    <nav className="sd-nav" aria-label="Navegación principal">
      {NAVIGATION_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeSection === id;

        return (
          <button
            key={id}
            type="button"
            className={`sd-nav__item ${isActive ? 'is-active' : ''}`}
            onClick={() => onNavigate(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon
              className="sd-nav__icon"
              size={22}
              strokeWidth={isActive ? 2.4 : 2}
              aria-hidden="true"
            />
            <span className="sd-nav__label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}