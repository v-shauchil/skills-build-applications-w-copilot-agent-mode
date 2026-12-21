import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch(() => setError('Unable to load teams'));
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={teams === null && !error} error={error}>
      {teams && teams.length === 0 && <p>No teams found.</p>}
      {teams && teams.length > 0 && (
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={index}>
              {team.name}{team.mascot ? ` - ${team.mascot}` : ''}
              {team.members && team.members.length > 0 && <span> ({team.members.length} members)</span>}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
