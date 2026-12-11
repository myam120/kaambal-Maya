import { Clock, AlarmClock } from 'lucide-react';
import '../../styles/ActivityTimer.css';

export default function ActivityTimer({
  timeLeft,
  timeLimitSeconds,
  timerState,
  percentage,
}) {
  function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`;
  }

  return (
    <div
      className={`sd-timer ${timerState}`}
      role="timer"
    >
      <div className="sd-timer__top">
        <span>
          {timeLeft !== null && timeLeft <= 30 ? (
            <>
              <AlarmClock size={18} />
              ¡Date prisa!
            </>
          ) : (
            <>
              <Clock size={18} />
              Tiempo restante
            </>
          )}
        </span>

        <strong>
          {formatCountdown(timeLeft ?? timeLimitSeconds)}
        </strong>
      </div>

      <div className="sd-timer__track">
        <div
          className="sd-timer__fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}