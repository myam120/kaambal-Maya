
import { useEffect, useState } from 'react';
import { supabase } from '../../../services/supabase';
import './Students.css';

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

function IconBase({ children }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function EditIcon() {
  return (
    <IconBase>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </IconBase>
  );
}

function UserOffIcon() {
  return (
    <IconBase>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="17" y1="8" x2="22" y2="13" />
      <line x1="22" y1="8" x2="17" y2="13" />
    </IconBase>
  );
}

function UserOnIcon() {
  return (
    <IconBase>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <polyline points="16 11 18 13 22 9" />
    </IconBase>
  );
}

export default function Students() {
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Formulario de nuevo alumno
  const [showCreateModal, setShowCreateModal] = useState(false);
  // Edición de alumnos
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const [editData, setEditData] = useState({
    name: '',
    groupId: '',
  });
  // Confirmación de activar / desactivar
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    group: '',
  });

  useEffect(() => {
    loadStudents();
    loadGroups();
  }, []);

  async function loadStudents() {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        id,
        name,
        email,
        active,
        created_at,
        group_id,
        roles!inner(name),
        student_groups(name)
      `)
      .eq('roles.name', 'alumno')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error al consultar alumnos:', error);
      setError('No se pudo cargar la lista de alumnos.');
      setStudents([]);
    } else {
      setStudents(data ?? []);
    }

    setLoading(false);
  }

  async function loadGroups() {
    const { data, error } = await supabase
      .from('student_groups')
      .select('id, name')
      .order('name');

    if (error) {
      console.error('Error al consultar grupos:', error);
      return;
    }

    setGroups(data ?? []);
  }

  function openCreateModal() {
    setFormData({
      name: '',
      email: '',
      password: '',
      group: '',
    });
    setFormError('');
    setSuccessMessage('');
    setShowPassword(false);
    setShowCreateModal(true);
  }

  function closeCreateModal() {
    if (creating) return;

    setShowCreateModal(false);
    setFormError('');
    setShowPassword(false);
  }

  function openEditModal(student) {
    setEditingStudent(student);

    setEditData({
      name: student.name ?? '',
      groupId: student.group_id ? String(student.group_id) : '',
    });

    setEditError('');
    setSuccessMessage('');
    setShowEditModal(true);
  }

  function closeEditModal() {
    if (savingEdit) return;

    setShowEditModal(false);
    setEditingStudent(null);
    setEditError('');
  }

  function handleEditInputChange(event) {
    const { name, value } = event.target;

    setEditData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleUpdateStudent(event) {
    event.preventDefault();
    setEditError('');
    setSuccessMessage('');

    const name = editData.name.trim();
    const groupId = editData.groupId;

    if (!name || !groupId) {
      setEditError('Escribe el nombre y selecciona un grupo.');
      return;
    }

    if (!editingStudent) {
      setEditError('No se encontró el alumno que deseas editar.');
      return;
    }

    setSavingEdit(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'manage-student',
        {
          body: {
            studentId: editingStudent.id,
            name,
            groupId,
          },
        }
      );

      if (error) {
        let message = error.message || 'No se pudieron guardar los cambios.';

        try {
          const response = await error.context?.json();

          if (response?.error) {
            message = response.error;
          }
        } catch {
          // Conservamos el mensaje original si no hay respuesta JSON.
        }

        throw new Error(message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setShowEditModal(false);
      setEditingStudent(null);

      setSuccessMessage(
        data?.message || 'Alumno actualizado correctamente.'
      );

      await Promise.all([loadStudents(), loadGroups()]);
    } catch (err) {
      console.error('Error al actualizar alumno:', err);

      setEditError(
        err.message || 'Ocurrió un error al actualizar al alumno.'
      );
    } finally {
      setSavingEdit(false);
    }
  }

  function handleToggleStudent(student) {
    setToggleTarget(student);
    setToggleError('');
    setSuccessMessage('');
  }

  function closeToggleModal() {
    if (toggling) return;

    setToggleTarget(null);
    setToggleError('');
  }

  async function confirmToggleStudent() {
    if (!toggleTarget) return;

    const nextActive = !toggleTarget.active;

    setToggling(true);
    setToggleError('');

    try {
      const { data, error } = await supabase.functions.invoke(
        'manage-student',
        {
          body: {
            action: 'set_active',
            studentId: toggleTarget.id,
            active: nextActive,
          },
        }
      );

      if (error) {
        let message = error.message || 'No se pudo cambiar el estado.';

        try {
          const response = await error.context?.json();
          if (response?.error) message = response.error;
        } catch {
          // Conservar el mensaje original.
        }

        throw new Error(message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setToggleTarget(null);
      setSuccessMessage(
        data?.message || 'Estado actualizado correctamente.'
      );

      await loadStudents();
    } catch (err) {
      console.error('Error al cambiar el estado:', err);
      setToggleError(
        err.message || 'No se pudo cambiar el estado del alumno.'
      );
    } finally {
      setToggling(false);
    }
  }

  function handleInputChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleCreateStudent(event) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;
    const group = formData.group;

    if (!name || !email || !password || !group) {
      setFormError('Completa todos los campos.');
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setFormError(
        'La contraseña debe tener entre 8 y 72 caracteres.'
      );
      return;
    }

    setCreating(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        'create-student',
        {
          body: {
            name,
            email,
            password,
            group,
          },
        }
      );

      if (error) {
        let message = error.message || 'No se pudo crear el alumno.';

        // Intentar leer el mensaje enviado por la Edge Function.
        try {
          const response = await error.context?.json();

          if (response?.error) {
            message = response.error;
          }
        } catch {
          // Se conserva el mensaje original si no hay respuesta JSON.
        }

        throw new Error(message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setShowCreateModal(false);
      setFormData({
        name: '',
        email: '',
        password: '',
        group: '',
      });

      setSuccessMessage(
        data?.message || 'Alumno creado correctamente.'
      );

      await Promise.all([loadStudents(), loadGroups()]);
    } catch (err) {
      console.error('Error al crear alumno:', err);
      setFormError(
        err.message || 'Ocurrió un error al crear el alumno.'
      );
    } finally {
      setCreating(false);
    }
  }

  const filteredStudents = students.filter((student) => {
    const term = search.trim().toLowerCase();

    const matchesSearch =
      (student.name ?? '').toLowerCase().includes(term) ||
      (student.email ?? '').toLowerCase().includes(term);

    const matchesGroup =
      groupFilter === '' ||
      String(student.group_id) === groupFilter;

    const matchesStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'activos' && student.active) ||
      (statusFilter === 'inactivos' && !student.active);

    return matchesSearch && matchesGroup && matchesStatus;
  });

  return (
    <section className="students-page">
      <div className="students-header">
        <div>
          <p className="students-eyebrow">ADMINISTRACIÓN</p>
          <h1>Alumnos</h1>
          <p>Consulta y administra las cuentas de tus estudiantes.</p>
        </div>

        <button
            type="button"
            className="students-primary-button"
            onClick={openCreateModal}
            >
            + Nuevo<span className="students-btn-extra"> alumno</span>
        </button>
      </div>

      {successMessage && (
        <div className="students-success" role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      <div className="students-summary">
        <div className="students-summary-card">
          <span>Total de alumnos</span>
          <strong>{students.length}</strong>
        </div>

        <div className="students-summary-card">
          <span>Cuentas activas</span>
          <strong>
            {students.filter((student) => student.active).length}
          </strong>
        </div>

        <div className="students-summary-card">
          <span>Cuentas inactivas</span>
          <strong>
            {students.filter((student) => !student.active).length}
          </strong>
        </div>
      </div>

      <div className="students-panel">
        <div className="students-filters">
          <input
            type="search"
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar alumnos"
          />

          <select
            value={groupFilter}
            onChange={(event) => setGroupFilter(event.target.value)}
            aria-label="Filtrar por grupo"
          >
            <option value="">Todos los grupos</option>
            {groups.map((group) => (
              <option key={group.id} value={String(group.id)}>
                Grupo {group.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrar por estado"
          >
            <option value="todos">Todos los estados</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>

        {loading ? (
          <p className="students-message">Cargando alumnos...</p>
        ) : error ? (
          <div className="students-error">
            <p>{error}</p>
            <button type="button" onClick={loadStudents}>
              Reintentar
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="students-empty">
            <span>👥</span>
            <h2>No hay alumnos para mostrar</h2>
            <p>
              Cuando existan alumnos registrados, aparecerán en esta lista.
            </p>
          </div>
        ) : (
          <div className="students-table-wrapper">
            <table className="students-table">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Correo electrónico</th>
                  <th>Grupo</th>
                  <th>Estado</th>
                  <th>Fecha de registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <strong>{student.name}</strong>
                    </td>
                    <td>{student.email}</td>
                    <td>
                      {student.student_groups?.name
                        ? `Grupo ${student.student_groups.name}`
                        : 'Sin grupo'}
                    </td>
                    <td>
                      <span
                        className={`students-status ${
                          student.active ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        {student.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      {new Date(student.created_at).toLocaleDateString(
                        'es-MX',
                        {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        }
                      )}
                    </td>
                    <td>
                      <div className="students-actions">
                        <button
                          type="button"
                          className="students-action-button"
                          onClick={() => openEditModal(student)}
                          title="Editar alumno"
                          aria-label={`Editar a ${student.name}`}
                        >
                          <EditIcon />
                          <span className="students-action-label">Editar</span>
                        </button>

                        <button
                          type="button"
                          className={`students-action-button ${
                            student.active ? 'is-danger' : 'is-enable'
                          }`}
                          onClick={() => handleToggleStudent(student)}
                          title={student.active ? 'Desactivar cuenta' : 'Activar cuenta'}
                          aria-label={`${student.active ? 'Desactivar' : 'Activar'} a ${student.name}`}
                        >
                          {student.active ? <UserOffIcon /> : <UserOnIcon />}
                          <span className="students-action-label">
                            {student.active ? 'Desactivar' : 'Activar'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <p className="students-results">
            Mostrando {filteredStudents.length} de {students.length} alumnos
          </p>
        )}
      </div>

      {showCreateModal && (
        <div
          className="students-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeCreateModal();
            }
          }}
        >
          <div
            className="students-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-student-title"
          >
            <div className="students-modal-header">
              <div>
                <p className="students-eyebrow">ADMINISTRACIÓN</p>
                <h2 id="create-student-title">Nuevo alumno</h2>
                <p>Registra una cuenta para acceder a Kaambal Maya.</p>
              </div>

              <button
                type="button"
                className="students-modal-close"
                onClick={closeCreateModal}
                disabled={creating}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <form
              className="students-form"
              onSubmit={handleCreateStudent}
            >
              <div className="students-form-field">
                <label htmlFor="student-name">Nombre completo</label>
                <input
                  id="student-name"
                  name="name"
                  type="text"
                  placeholder="Ej. María López"
                  value={formData.name}
                  onChange={handleInputChange}
                  maxLength={120}
                  autoComplete="name"
                  required
                  disabled={creating}
                />
              </div>

              <div className="students-form-field">
                <label htmlFor="student-email">
                  Correo electrónico
                </label>
                <input
                  id="student-email"
                  name="email"
                  type="email"
                  placeholder="alumno@correo.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  maxLength={254}
                  autoComplete="email"
                  required
                  disabled={creating}
                />
              </div>

                <div className="students-form-field">
                    <label htmlFor="student-password">
                        Contraseña inicial
                    </label>

                    <div className="students-password-field">
                        <input
                            id="student-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Mínimo 8 caracteres"
                            value={formData.password}
                            onChange={handleInputChange}
                            minLength={8}
                            maxLength={72}
                            autoComplete="new-password"
                            required
                            disabled={creating}
                        />

                        <button
                        type="button"
                        className="students-password-toggle"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                            showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                        }
                        aria-pressed={showPassword}
                        disabled={creating}
                        >
                        <EyeIcon off={showPassword} />
                        </button>
                    </div>

                    <small>
                        Comparte esta contraseña con el alumno de forma segura.
                    </small>
                </div>

              <div className="students-form-field">
                <label htmlFor="student-group">Grupo</label>
                <select
                  id="student-group"
                  name="group"
                  value={formData.group}
                  onChange={handleInputChange}
                  required
                  disabled={creating}>

                  <option value="">Selecciona un grupo</option>
                  {groups.map((group) => (
                    <option key={group.id} value={group.name}>
                      Grupo {group.name}
                    </option>
                  ))}
                </select>
              </div>

              {formError && (
                <div className="students-form-error" role="alert">
                  {formError}
                </div>
              )}

              <div className="students-form-actions">
                <button
                  type="button"
                  className="students-secondary-button"
                  onClick={closeCreateModal}
                  disabled={creating}>
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="students-primary-button"
                  disabled={creating || groups.length === 0}
                >
                  {creating ? 'Creando alumno...' : 'Crear alumno'}
                </button>
              </div>

              {groups.length === 0 && (
                <p className="students-form-error">
                  No se pudieron cargar los grupos. Verifica que existan
                  los grupos A y B y que se puedan consultar.
                </p>
              )}
            </form>
          </div>
        </div>
      )}
      
      {showEditModal && editingStudent && (
        <div
          className="students-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeEditModal();
            }
          }}
        >
          <div
            className="students-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-student-title"
          >
            <div className="students-modal-header">
              <div>
                <p className="students-eyebrow">ADMINISTRACIÓN</p>
                <h2 id="edit-student-title">Editar alumno</h2>
                <p>Actualiza los datos del estudiante.</p>
              </div>

              <button
                type="button"
                className="students-modal-close"
                onClick={closeEditModal}
                disabled={savingEdit}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <form className="students-form" onSubmit={handleUpdateStudent}>
              <div className="students-form-field">
                <label htmlFor="edit-student-name">Nombre completo</label>
                <input
                  id="edit-student-name"
                  name="name"
                  type="text"
                  value={editData.name}
                  onChange={handleEditInputChange}
                  maxLength={120}
                  autoComplete="name"
                  required
                  disabled={savingEdit}
                />
              </div>

              <div className="students-form-field">
                <label htmlFor="edit-student-email">
                  Correo electrónico
                </label>
                <input
                  id="edit-student-email"
                  type="email"
                  value={editingStudent.email ?? ''}
                  disabled
                />
                <small>
                  El correo no se modifica desde este formulario.
                </small>
              </div>

              <div className="students-form-field">
                <label htmlFor="edit-student-group">Grupo</label>
                <select
                  id="edit-student-group"
                  name="groupId"
                  value={editData.groupId}
                  onChange={handleEditInputChange}
                  required
                  disabled={savingEdit}
                >
                  <option value="">Selecciona un grupo</option>

                  {groups.map((group) => (
                    <option key={group.id} value={String(group.id)}>
                      Grupo {group.name}
                    </option>
                  ))}
                </select>
              </div>

              {editError && (
                <div className="students-form-error" role="alert">
                  {editError}
                </div>
              )}

              <div className="students-form-actions">
                <button
                  type="button"
                  className="students-secondary-button"
                  onClick={closeEditModal}
                  disabled={savingEdit}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="students-primary-button"
                  disabled={savingEdit || groups.length === 0}
                >
                  {savingEdit ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toggleTarget && (
        <div
          className="students-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeToggleModal();
            }
          }}
        >
          <div
            className="students-modal students-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="toggle-student-title"
            aria-describedby="toggle-student-description"
          >
            <div
              className={`students-confirm-icon ${
                toggleTarget.active ? 'is-danger' : 'is-enable'
              }`}
              aria-hidden="true"
            >
              {toggleTarget.active ? '⚠️' : '✅'}
            </div>

            <h2 id="toggle-student-title">
              {toggleTarget.active ? 'Desactivar cuenta' : 'Activar cuenta'}
            </h2>

            <p id="toggle-student-description">
              {toggleTarget.active ? (
                <>
                  <strong>{toggleTarget.name}</strong> ya no podrá iniciar
                  sesión en Kaambal Maya. Sus calificaciones y su historial se
                  conservan, y podrás reactivar la cuenta cuando quieras.
                </>
              ) : (
                <>
                  <strong>{toggleTarget.name}</strong> podrá volver a iniciar
                  sesión y continuar con sus actividades.
                </>
              )}
            </p>

            {toggleError && (
              <div className="students-form-error" role="alert">
                {toggleError}
              </div>
            )}

            <div className="students-form-actions">
              <button
                type="button"
                className="students-secondary-button"
                onClick={closeToggleModal}
                disabled={toggling}
              >
                Cancelar
              </button>

              <button
                type="button"
                className={`students-primary-button ${
                  toggleTarget.active ? 'is-danger' : ''
                }`}
                onClick={confirmToggleStudent}
                disabled={toggling}
              >
                {toggling
                  ? 'Guardando...'
                  : toggleTarget.active
                  ? 'Sí, desactivar'
                  : 'Sí, activar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}