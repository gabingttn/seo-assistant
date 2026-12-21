import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { app } from './app.js';
import { pool } from './db.js';
import { askAssistant } from './assistant.js';

vi.mock('./crypto.js', () => ({
    encrypt: vi.fn(),
    decrypt: vi.fn(),
}));

vi.mock('./assistant.js', () => ({
    askAssistant: vi.fn(),
}));

vi.mock('./db.js', () => ({
    pool: { query: vi.fn() },
}));


describe('POST /ask', () => {
    const websiteId = 12;
    const messages = [{ role: 'user', content: 'Mes opportunités SEO ?' }];
    it('returns 400 when messages is empty', async () => {
        const res = await request(app).post('/ask').send({
            messages: [],
            websiteId: websiteId
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Messages must be a non-empty array');
    });

    it('returns 400 when the question is not a string', async () => {
        const res = await request(app).post('/ask').send({
            messages: [{ role: 'user', content: 1 }],
            websiteId: websiteId
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("The question mustn't be empty");
    });

    it('returns 400 when websiteId is not an integer', async () => {
        const res = await request(app).post('/ask').send({
            messages: messages,
            websiteId: '12'
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Website ID must be an Integer');
    });
    it('returns 404 when no website is found', async () => {
        vi.mocked(pool.query).mockResolvedValueOnce({ rows: [] } as any);

        const res = await request(app).post('/ask').send({
            messages: messages,
            websiteId: websiteId
        });

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Website not found');
    });
    it('returns 500 when request failed', async () => {
        vi.mocked(pool.query).mockResolvedValueOnce({ rows: [{ id: websiteId }] } as any);
        vi.mocked(askAssistant).mockRejectedValueOnce(new Error('boom'));

        const res = await request(app).post('/ask').send({
            messages: messages,
            websiteId: websiteId
        });

        expect(res.status).toBe(500);
        expect(res.body.error).toBe('Question failed');
    });
    it('returns the answer', async () => {
        vi.mocked(pool.query).mockResolvedValueOnce({ rows: [{ id: websiteId }] } as any);
        vi.mocked(askAssistant).mockResolvedValueOnce('une réponse');

        const res = await request(app).post('/ask').send({
            messages: messages,
            websiteId: websiteId
        });

        expect(res.status).toBe(200)
        expect(askAssistant).toHaveBeenCalledWith(messages, websiteId);
        expect(res.body.answer).toBe('une réponse')
    });
});
