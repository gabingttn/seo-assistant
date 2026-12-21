import { describe, it, expect, vi, beforeEach } from 'vitest';
import { askAssistant } from './assistant.js';
import Anthropic from '@anthropic-ai/sdk';
import { runTool } from './tools/index.js';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('@anthropic-ai/sdk', () => ({
    default: class {
        messages = { create };
    },
}));

vi.mock('./tools/index.js', () => ({
    toolsList: [],
    runTool: vi.fn(),
}));

beforeEach(() => {
    vi.clearAllMocks();
});

describe('askAssistant', () => {
    const websiteId = 12;
    const messages: Anthropic.MessageParam[] = [
        { role: 'user', content: 'Mes opportunités SEO ?' }
    ];
    const toolUseResponse = {
        stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id: 'tool_1', name: 'getOpportunities', input: { startDate: '2026-11-01', endDate: '2026-11-30' } }]
    };
    const finalResponse = {
        stop_reason: 'end_turn',
        content: [{ type: 'text', text: 'Voici mes conseils' }]
    };

    it('returns the text when Claude answers directly', async () => {
        create.mockResolvedValueOnce(finalResponse);

        const answer = await askAssistant(messages, websiteId);

        expect(answer).toBe('Voici mes conseils');
    });

    it('runs the requested tool with the websiteId', async () => {
        create.mockResolvedValueOnce(toolUseResponse);
        create.mockResolvedValueOnce(finalResponse);

        const answer = await askAssistant(messages, websiteId);

        expect(runTool).toHaveBeenCalledWith(
            'getOpportunities',
            { startDate: '2026-11-01', endDate: '2026-11-30' },
            websiteId
        );
        expect(create).toHaveBeenCalledTimes(2);
        expect(answer).toBe('Voici mes conseils');
    });

    it('stops after MAX_TURNS when Claude keeps asking for tools', async () => {
        create.mockResolvedValue(toolUseResponse);

        await expect(askAssistant(messages, websiteId)).rejects.toThrow('5 turns');
        expect(create).toHaveBeenCalledTimes(5);
    });
});