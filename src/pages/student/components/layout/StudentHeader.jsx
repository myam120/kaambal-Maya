//StudentHeader.jsx
import logo from '../../../../assets/logo-kaambal.png';
import StudentNavigation from './StudentNavigation';
import '../../styles/StudentHeader.css';

export default function StudentHeader({
  profile,
  onLogout,
  activeSection,
  onNavigate,
  showNavigation,
}) {
  const firstName = (profile?.name || 'estudiante').split(' ')[0];

  return (
    <header className="sd-header">
      <div className="sd-header__inner">
        <img
          src={logo}
          alt="Kaambal Maya"
          className="sd-header__logo"
        />

        {showNavigation && (
          <StudentNavigation
            activeSection={activeSection}
            onNavigate={onNavigate}
          />
        )}

        <div className="sd-header__user">
          <span className="sd-header__avatar" aria-hidden="true">
            {firstName.charAt(0).toUpperCase()}
          </span>

          <span className="sd-header__name">
            {firstName}
          </span>

          <button
            type="button"
            className="sd-logout"
            onClick={onLogout}
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}