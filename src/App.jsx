//App.jsx
import { useEffect, useState } from 'react';
import { supabase } from './services/supabase';
import Login from './pages/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import ResetPassword from './pages/ResetPassword';
import GuestDashboard from './pages/student/invitado/GuestDashboard';
import './App.css';

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setError('No se pudo comprobar la sesión.');
        setLoading(false);
        return;
      }

      setSession(data.session);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => { 
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setRecovering(true);
      }

      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setProfile(null);
      setError('');

      if (!session?.user) {
        setLoading(false);
        return;
      }

      setLoading(true);

      const { data: userProfile, error: profileError } =
        await supabase
          .from('profiles')
          .select('id, email, name, role_id, active')
          .eq('id', session.user.id)
          .maybeSingle();

      if (cancelled) return;

      if (profileError || !userProfile) {
        setError(
          'No se encontró tu perfil. Contacta al profesor administrador.'
        );
        setLoading(false);
        return;
      }

      if (!userProfile.active) {
        setError('Tu cuenta está inactiva. Contacta al administrador.');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      const { data: role, error: roleError } = await supabase
        .from('roles')
        .select('name')
        .eq('id', userProfile.role_id)
        .maybeSingle();

      if (cancelled) return;

      if (roleError || !role) {
        setError('No se pudo verificar el rol de tu cuenta.');
        setLoading(false);
        return;
      }

      if (role.name !== 'admin' && role.name !== 'alumno') {
        setError('Tu cuenta no tiene un rol autorizado.');
        setLoading(false);
        return;
      }

      setProfile({
        ...userProfile,
        role: role.name,
      });

      setLoading(false);
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [session]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError('No se pudo cerrar la sesión. Intenta nuevamente.');
    }
  }

  function handleGuestAccess() {
    console.log('[App] Entrando como invitado');
    setGuestMode(true);
  }


  if (recovering && session) {
    return <ResetPassword onDone={() => setRecovering(false)} />;
  }

  // Antes de mostrar Login:
  if (guestMode && !session) {
    return <GuestDashboard onExit={() => setGuestMode(false)} />;
  }

  if (loading) {
    return <div className="loading-screen">Cargando Kaambal Maya...</div>;
  }

  if (!session) {
   return (
      <>
        {error && <p className="global-error">{error}</p>}
        <Login onGuestAccess={handleGuestAccess} />
      </>
    );
  }

  if (error || !profile) {
    return (
      <main className="access-error">
        <h1>No se puede acceder</h1>
        <p>{error || 'No se pudo cargar tu perfil.'}</p>
        <button onClick={handleLogout}>Cerrar sesión</button>
      </main>
    );
  }

  if (profile.role === 'admin') {
    return <AdminDashboard profile={profile} onLogout={handleLogout} />;
  }

  return <StudentDashboard profile={profile} onLogout={handleLogout} />;
}