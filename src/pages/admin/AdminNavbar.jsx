// AdminNavbar.jsx
import { useEffect, useState } from 'react';
import logo from '../../assets/logo-kaambal.png';
import './AdminNavbar.css';

export default function AdminNavbar({
  items,
  active,
  onNavigate,
  onLogout,
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }

    function handleResize() {
      if (window.innerWidth > 860) setOpen(false);
    }

    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  function go(id) {
    onNavigate(id);
    setOpen(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <header className="admin-navbar">
      <div className="admin-navbar__inner">
        <button
          type="button"
          className="admin-navbar__brand"
          onClick={() => go('inicio')}
          aria-label="Ir al inicio"
        >
          <img src={logo} alt="Kaambal Maya" />
        </button>

        <button
          type="button"
          className={`admin-navbar__burger ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="admin-menu"
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          id="admin-menu"
          className={`admin-navbar__menu ${open ? 'is-open' : ''}`}
          aria-label="Navegación principal"
        >
          <ul className="admin-navbar__links">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`admin-navbar__link ${
                    active === item.id ? 'is-active' : ''
                  }`}
                  onClick={() => go(item.id)}
                  aria-current={active === item.id ? 'page' : undefined}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="admin-navbar__user">
            <button
              type="button"
              className="admin-navbar__logout"
              onClick={onLogout}
            >
              Cerrar sesión
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}