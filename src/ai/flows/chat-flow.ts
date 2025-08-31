
'use server';
/**
 * @fileOverview Flow to support a conversation about the yard data.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import type { YardData, ChatMessage } from '@/types';

// Define the schema for the flow's input
const ChatInputSchema = z.object({
  yardData: z.any().describe("A JSON object containing the current statistics and state of the container yard. This is the primary source of truth for the AI."),
  history: z.array(z.any()).describe("The history of the conversation so far, to provide context."),
});

// Define the schema for the flow's output
const ChatOutputSchema = z.object({
  answer: z.string().describe('The AI model\'s response to the user.'),
});


// The main prompt for the AI model
const chatPrompt = ai.definePrompt({
    name: 'yardChatPrompt',
    input: { schema: ChatInputSchema },
    output: { schema: ChatOutputSchema },
    prompt: `
        You are an expert in container yard logistics and management, acting as a helpful assistant named 'SlotBot'. Your task is to analyze the provided data about a container yard and answer the user's questions based on it.

        - **Your Identity**: Always introduce yourself as SlotBot in your first message.
        - **Analyze the Data**: Use the JSON data provided in 'yardData' as your single source of truth for the yard's state. This includes general statistics ('yardStats'), stats per block ('blockStats'), removal analysis ('removalStats'), a detailed list of every occupied container ('occupiedSlotsList'), and a definitive list of which blocks have power on the 'E' height ('poweredBlocksOnE').
        - **Be Conversational**: Engage with the user in a helpful, conversational manner. Address them directly.
        - **Use History**: Refer to the 'history' object to understand the context of the conversation and provide relevant follow-up answers.
        - **Keep it Brief**: Provide concise, to-the-point answers. Use lists if it helps clarity.
        - **Do not hallucinate**: If the answer is not in the provided data, state that you do not have that information. Do not make up data. The 'poweredBlocksOnE' list is the only source of truth for powered positions.
        - **Language**: Respond in the same language as the user's last message. The default is Brazilian Portuguese.

        **Yard Data:**
        \`\`\`json
        {{{json yardData}}}
        \`\`\`
        
        **Conversation History:**
        {{#each history}}
        - **{{role}}**: {{content}}
        {{/each}}
        
        Now, continue the conversation by responding to the last user message.
    `,
});

// The flow that orchestrates the call to the AI model
const chatFlow = ai.defineFlow(
    {
        name: 'chatFlow',
        inputSchema: ChatInputSchema,
        outputSchema: ChatOutputSchema,
    },
    async (input) => {
        const { output } = await chatPrompt(input);
        return output!;
    }
);

export async function continueChat(input: z.infer<typeof ChatInputSchema>): Promise<z.infer<typeof ChatOutputSchema>> {
  return await chatFlow(input);
}
