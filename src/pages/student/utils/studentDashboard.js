import {
  Hash,
  Utensils,
  House,
  PawPrint,
  Palette,
  Sprout,
  Leaf,
  TreeDeciduous,
  CircleHelp,
  CheckCircle2,
  Link2,
  Brain,
  BookOpen,
} from 'lucide-react';

// TEMAS

export const TOPIC_THEMES = {
  numeros: {
    icon: Hash,
    color: '#f59e0b',
    soft: '#fff3d1',
  },
  comidas: {
    icon: Utensils,
    color: '#f97316',
    soft: '#ffe8d4',
  },
  'objetos-cotidianos': {
    icon: House,
    color: '#0ea5a4',
    soft: '#d7f4f2',
  },
  animales: {
    icon: PawPrint,
    color: '#16a34a',
    soft: '#dcf5e2',
  },
  colores: {
    icon: Palette,
    color: '#ec4899',
    soft: '#fde2f0',
  },
};

export const DEFAULT_THEME = {
  icon: BookOpen,
  color: '#3b7d52',
  soft: '#e1f0e5',
};

export function getTopicTheme(topic) {
  return (
    TOPIC_THEMES[(topic?.slug || '').toLowerCase()] ||
    DEFAULT_THEME
  );
}

// NIVELES

export function getLevelStyle(name = '') {
  const key = name.toLowerCase();

  if (key === 'básico' || key === 'basico') {
    return {
      icon: Sprout,
      color: '#22a35a',
      soft: '#dcf5e4',
    };
  }

  if (key === 'intermedio') {
    return {
      icon: Leaf,
      color: '#f59e0b',
      soft: '#fff3d1',
    };
  }

  return {
    icon: TreeDeciduous,
    color: '#ef6a4a',
    soft: '#ffe4dc',
  };
}

// ACTIVIDADES

export const ACTIVITY_ICONS = {
  mcq: CircleHelp,
  tf: CheckCircle2,
  match: Link2,
  quiz: Brain,
};

// FORMATO DE TIEMPO

export function formatTime(seconds) {
  if (!seconds) return null;

  return `${Math.ceil(seconds / 60)} min`;
}