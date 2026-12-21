import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('API input validation', () => {
  it('rejects activity durations below the schema minimum', async () => {
    const response = await request(app).post('/api/activities').send({
      userId: '0123456789abcdef01234567',
      teamId: '0123456789abcdef01234568',
      type: 'run',
      minutes: 0.5,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/minute/i);
  });

  it.each([
    { name: 'Octocats' },
    { name: 'Octocats', mascot: '   ' },
    { name: 'Octocats', mascot: 'Mona', members: 'invalid' },
    { name: 'Octocats', mascot: 'Mona', members: null },
    { name: 'Octocats', mascot: 'Mona', members: ['invalid'] },
  ])('rejects invalid team input %#', async (input) => {
    const response = await request(app).post('/api/teams').send(input);

    expect(response.status).toBe(400);
    expect(response.body.error).toBeTruthy();
  });
});
