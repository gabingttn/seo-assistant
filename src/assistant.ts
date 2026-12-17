import Anthropic from "@anthropic-ai/sdk";
import { getOpportunities, getOpportunitiesDeclaration, type OpportunitiesParam } from "./tools/seoTools.js";

const MODEL = 'claude-haiku-5-5';

export const askAssistant = async (question: string) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return;
  }

  const client = new Anthropic({ apiKey });

  try {
    const toolRequestResponse = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      tools: [getOpportunitiesDeclaration],
      messages: [{ role: 'user', content: question }],
    });

    const toolRequest = toolRequestResponse.content.find((block) => block.type === 'tool_use');
    if (!toolRequest) {
      return;
    }

    if (toolRequest.name === 'getOpportunities') {
      const opportunities = await getOpportunities(toolRequest.input as OpportunitiesParam);

      const finalResponse = await client.messages.create({
        model: MODEL,
        max_tokens: 1024,
        tools: [getOpportunitiesDeclaration],
        messages: [
          { role: 'user', content: question },
          { role: 'assistant', content: toolRequestResponse.content },
          {
            role: 'user',
            content: [{ type: 'tool_result', tool_use_id: toolRequest.id, content: JSON.stringify(opportunities) }],
          },
        ],
      });

      const answerBlock = finalResponse.content.find((block) => block.type === 'text');
      return answerBlock?.text;
    }
  } catch (error) {
    console.error('Anthropic request failed:', error);
  }
};