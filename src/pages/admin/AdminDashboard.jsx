// AdminDashboard.jsx
import { useState } from 'react';
import AdminNavbar from './AdminNavbar';
import './AdminDashboard.css';
import Students from './students/Students';
import Topics from './topics/Topics';
import Activities from './activities/Activities';
import Grades from './grades/Grades';
import Reports from './reports/Reports';
import CultureManager from './culture/CultureManager';
import Vocabulary from './vocabulary/Vocabulary';

const SECTIONS = [
  {
    id: 'inicio',
    label: 'Inicio',
    icon: '🏠',
  },
  {
    id: 'alumnos',
    label: 'Alumnos',
    icon: '👥',
    description: 'Da de alta, edita o da de baja cuentas y asigna grupos (A o B).',
  },
  {
    id: 'temas',
    label: 'Temas',
    icon: '📖',
    description: 'Números, comidas, objetos cotidianos y animales.',
  },
  {
    id: 'actividades',
    label: 'Actividades',
    icon: '✏️',
    description: 'Crea preguntas y ejercicios por tema y nivel.',
  },
  {
    id: 'vocabulario',
    label: 'Vocabulario',
    icon: '🗣️',
    description: 'Administra palabras en maya, sus traducciones, pronunciaciones e imágenes.',
  },
  {
    id: 'cultura',
    label: 'Cultura',
    icon: '🏛️',
    description: 'Administra artículos y contenidos culturales sobre la lengua y tradición maya.',
  },
  {
    id: 'calificaciones',
    label: 'Calificaciones',
    icon: '📊',
    description: 'Consulta resultados por alumno, grupo, tema y nivel.',
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: '📄',
    description: 'Genera reportes en PDF: individual, grupal y general.',
  },
];

function Home({ profile, onNavigate }) {
  const shortcuts = SECTIONS.filter((s) => s.id !== 'inicio');

  return (
    <>
      <section className="admin-welcome">
        <span className="admin-welcome__emoji" aria-hidden="true">
          👩‍🏫
        </span>
        <div>
          <h1>¡Bienvenido/a, {profile.name}!</h1>
          <p>Administra el aprendizaje de tus alumnos desde un solo lugar.</p>
        </div>
      </section>

      <h2 className="admin-section-title">Accesos rápidos</h2>

      <section className="admin-grid">
        {shortcuts.map((s) => (
          <button
            key={s.id}
            type="button"
            className="admin-card"
            onClick={() => onNavigate(s.id)}
          >
            <span className="admin-card__icon" aria-hidden="true">
              {s.icon}
            </span>
            <h3>{s.label}</h3>
            <p>{s.description}</p>
          </button>
        ))}
      </section>
    </>
  );
}

function Placeholder({ section }) {
  return (
    <section className="admin-placeholder">
      <span aria-hidden="true">{section.icon}</span>
      <h1>{section.label}</h1>
      <p>{section.description}</p>
      <small>Esta sección se construirá en un próximo sprint.</small>
    </section>
  );
}

export default function AdminDashboard({ profile, onLogout }) {
  const [active, setActive] = useState('inicio');
  const currentSection = SECTIONS.find((s) => s.id === active);

  return (
    <div className="admin-page">
      <AdminNavbar
        items={SECTIONS}
        active={active}
        onNavigate={setActive}
        profile={profile}
        onLogout={onLogout}
      />

      <main className="admin-content">
       {active === 'inicio' ? (
        <>
          <Home
            profile={profile}
            onNavigate={setActive}
          />
        </>
        ) : active === 'alumnos' ? (
          <Students />
        ) : active === 'temas' ? (
          <Topics />
        ) : active === 'actividades' ? (
          <Activities /> 
        ) : active === 'vocabulario' ? (
          <Vocabulary />
        ) : active === 'cultura' ? (
          <CultureManager />  
        ) : active === 'calificaciones' ? (
          <Grades />
        ) : active === 'reportes' ? (
          <Reports />
        ) : (
          <Placeholder section={currentSection} />
        )}
      </main>
    </div>
  );
}