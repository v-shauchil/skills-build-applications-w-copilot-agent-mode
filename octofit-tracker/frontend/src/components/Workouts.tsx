import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; focus?: string; minutes?: number; difficulty?: string; reason?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'));
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." loading={suggestions === null && !error} error={error}>
      {suggestions && suggestions.length === 0 && <p>No workout suggestions found.</p>}
      {suggestions && suggestions.length > 0 && (
        <ul className="list-group">
          {suggestions.map((workout, index) => (
            <li className="list-group-item" key={index}>
              <strong>{workout.title}</strong>
              {workout.reason && <span> - {workout.reason}</span>}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
