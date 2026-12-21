import { describe, it, expect, vi } from 'vitest';
import { runTool } from './index.js';
import { getOpportunities, getPageMetrics } from './seoTools.js';

vi.mock('./seoTools.js')

describe('runTool', () => {
    it('rejects an unknown tool', async () => {
        await expect(runTool('fakeTool', {}, 1)).rejects.toThrow("doesn't exist");
    });
    it('calls getOpportunities on the right website', async () => {
        const websiteId = 23;
        const input = {};
        await runTool('getOpportunities', input, websiteId)
        expect(getOpportunities).toHaveBeenCalledWith(websiteId, input)
    });
    it('calls getPageMetrics on the right website', async () => {
        const websiteId = 12;
        const input = {};
        await runTool('getPageMetrics', input, websiteId)
        expect(getPageMetrics).toHaveBeenCalledWith(websiteId, input)
    });
});