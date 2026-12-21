import { describe, it, expect } from 'vitest';
import { runTool } from './index.js';


describe('runTool', () => {
  it('rejects an unknown tool', async () => {
    await expect(runTool('fakeTool', {}, 1)).rejects.toThrow("doesn't exist");
  });
});