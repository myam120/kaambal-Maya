//Login.jsx
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { supabase } from '../services/supabase';
import logo from '../assets/logo-kaambal.png';
import './Login.css';

function EyeIcon({ off }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
      {off && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  );
}

export default function Login({ onGuestAccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'recover'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function changeMode(newMode) {
    setMode(newMode);
    setError('');
    setMessage('');
    setShowPassword(false);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setError('No se pudo iniciar sesión. Verifica tu correo y contraseña.');
    }

    setLoading(false);
  }

  async function handleRecover(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: window.location.origin }
    );

    if (error) {
      setError('No se pudo enviar el correo. Intenta de nuevo en unos minutos.');
    } else {
      setMessage(
        'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.'
      );
    }

    setLoading(false);
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <img
          src={logo}
          alt="Logo de Kaambal Maya"
          className="login-logo"
        />

        <p className="login-subtitle">
          {mode === 'login'
            ? 'Aprende la lengua maya paso a paso'
            : 'Te enviaremos un enlace para crear una nueva contraseña'}
        </p>

        {mode === 'login' ? (
          <form onSubmit={handleLogin}>
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              placeholder="Ingresa tu correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />

            <label htmlFor="password">Contraseña</label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                }
                aria-pressed={showPassword}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>

            {error && <p className="error-message">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </button>

            <button
              type="button"
              className="link-button"
              onClick={() => changeMode('recover')}
            >
              ¿Olvidaste tu contraseña?
            </button>
            
            <button
              type="button"
              className="guest-button"
              onClick={onGuestAccess}
            >
              <Plus size={18} aria-hidden="true" />
              Explorar como invitado
            </button>
          </form>
        ) : (
          <form onSubmit={handleRecover}>
            <label htmlFor="recover-email">Correo electrónico</label>
            <input
              id="recover-email"
              type="email"
              placeholder="Ingresa tu correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />

            {error && <p className="error-message">{error}</p>}
            {message && <p className="success-message">{message}</p>}

            <button type="submit" disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
            </button>

            <button
              type="button"
              className="link-button"
              onClick={() => changeMode('login')}
            >
              ← Volver a iniciar sesión
            </button>
          </form>
        )}

        <p className="login-footer">
          Plataforma educativa de lengua maya
        </p>
      </section>
    </main>
  );
}