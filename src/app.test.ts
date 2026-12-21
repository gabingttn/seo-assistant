import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { app } from './app.js';

vi.mock('./crypto.js', () => ({
  encrypt: vi.fn(),
  decrypt: vi.fn(),
}));

vi.mock('./assistant.js', () => ({
  askAssistant: vi.fn(),
}));

describe('POST /ask', () => {
  it('returns 400 when messages is empty', async () => {
    const res = await request(app).post('/ask').send({
      messages: [],
      websiteId: 12
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Messages must be a non-empty array');
  });

  it('returns 400 when the question is not a string', async () => {
    const res = await request(app).post('/ask').send({
      messages: [{ role: 'user', content: 1 }],
      websiteId: 12
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("The question mustn't be empty");
  });

  it('returns 400 when websiteId is not an integer', async () => {
    const res = await request(app).post('/ask').send({
      messages: [{ role: 'user', content: 'Mes opportunités SEO ?' }],
      websiteId: '12'
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Website ID must be an Integer');
  });
});
