// LevelSelector.jsx
import { getLevelStyle } from '../../utils/studentDashboard';

export default function LevelSelector({
  levels,
  selectedLevel,
  onChangeLevel,
  savingLevel,
  guestMode = false,
}) {
  return (
    <section className="sd-block">
      <h3>Elige tu nivel</h3>

      <p>
        {guestMode
          ? 'Selecciona el nivel de las actividades que quieres probar.'
          : 'Puedes tener un nivel distinto en cada tema.'}
      </p>

      <div className="sd-levels">
        {levels.map((level) => {
          const style = getLevelStyle(level.name);

          const active =
            String(selectedLevel) === String(level.id);

          return (
            <button
              type="button"
              key={level.id}
              className={`sd-level ${
                active ? 'is-active' : ''
              }`}
              style={{
                '--lv': style.color,
                '--lv-soft': style.soft,
              }}
              onClick={() => onChangeLevel(level.id)}
              disabled={savingLevel}
              aria-pressed={active}
            >
             <span className="sd-level__icon">
              <style.icon size={30} strokeWidth={1.8} />
            </span>

              <strong>{level.name}</strong>

              {active && (
                 <small>{guestMode ? '✓ Seleccionado' : '✓ Elegido'}</small>
              )}
            </button>
          );
        })}
      </div>

      {savingLevel && (
        <p className="sd-message">
          Guardando tu nivel...
        </p>
      )}
    </section>
  );
}