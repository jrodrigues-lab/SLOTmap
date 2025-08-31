
'use server';
/**
 * @fileOverview Flow to generate insights about the container yard.
 * 
 * - generateYardInsights - Analyzes the yard data and returns insights.
 * - YardInsightsInput - The input type for the flow.
 * - YardInsightsOutput - The output type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Define the schema for the summary statistics of the yard
const YardStatsSchema = z.object({
    totalCapacity: z.number().describe('Total number of operational slots (excluding temporary/transfer rows).'),
    occupied: z.number().describe('Number of slots currently occupied by a container.'),
    available: z.number().describe('Number of slots that are empty and available.'),
    blocked: z.number().describe('Number of slots that are manually blocked and unusable.'),
    occupationPercentage: z.number().describe('The percentage of the yard that is occupied (occupied / totalCapacity).'),
});

// Define the schema for statistics of a specific block
const BlockStatSchema = z.object({
    block: z.string().describe('The identifier for the block, e.g., "A02", "B05".'),
    total: z.number().describe('Total number of operational slots in this block.'),
    occupied: z.number().describe('Number of occupied slots in this block.'),
    occupationPercentage: z.number().describe('The occupation percentage for this block.'),
});

// Define the schema for containers that need to be moved to access others
const RemovalStatSchema = z.object({
    shipName: z.string().describe('The name of the ship.'),
    dryRemovals: z.number().describe('Number of "dry" containers for this ship that require removals.'),
    reeferRemovals: z.number().describe('Number of "reefer" containers for this ship that require removals.'),
});

// Define the schema for the flow's input
export const YardInsightsInputSchema = z.object({
  yardStats: YardStatsSchema,
  blockStats: z.array(BlockStatSchema).describe('An array of statistics for each block in the yard.'),
  removalStats: z.array(RemovalStatSchema).describe('An array of removal statistics for each ship.'),
});
export type YardInsightsInput = z.infer<typeof YardInsightsInputSchema>;

// Define the schema for the flow's output
export const YardInsightsOutputSchema = z.object({
  insights: z.array(z.string()).describe('A list of observations and actionable insights about the yard.'),
});
export type YardInsightsOutput = z.infer<typeof YardInsightsOutputSchema>;


// The main prompt for the AI model
const insightsPrompt = ai.definePrompt({
    name: 'yardInsightsPrompt',
    input: { schema: YardInsightsInputSchema },
    output: { schema: YardInsightsOutputSchema },
    prompt: `
      You are an expert in container yard logistics and management. Your task is to analyze the provided data about a container yard and generate brief, actionable insights. Focus on identifying potential issues, bottlenecks, and opportunities for optimization.

      The user has provided the following summary of their yard:

      **Overall Yard Statistics:**
      - **Occupation:** {{yardStats.occupationPercentage}}% ({{yardStats.occupied}} / {{yardStats.totalCapacity}} slots)
      - **Available:** {{yardStats.available}} slots
      - **Blocked:** {{yardStats.blocked}} slots

      **Block-by-Block Occupancy:**
      {{#each blockStats}}
      - **Block {{block}}:** {{occupationPercentage}}% occupied ({{occupied}} / {{total}} slots)
      {{/each}}
      
      **Containers Requiring Removals (per ship):**
      {{#each removalStats}}
      - **Ship {{shipName}}:** {{dryRemovals}} DRY containers and {{reeferRemovals}} Reefer containers need other containers to be moved first.
      {{/each}}
      
      Based on this data, provide a list of 2 to 4 key insights. Be concise and direct. Phrase your insights as observations or suggestions.

      **Example Insights:**
      - "Block A05 is nearing full capacity. Consider relocating some inbound containers to less congested blocks like B06."
      - "The high number of removals for the ship 'MSC LILY' suggests its containers are poorly stacked. Future arrivals for this ship should be grouped together."
      - "The overall yard occupancy is high. Prepare for potential capacity issues if many new containers arrive soon."
      - "Block C02 has very low occupancy. This could be a good area to allocate for the next large vessel arrival."

      Generate your analysis now.
    `,
});

// The flow that orchestrates the call to the AI model
const yardInsightsFlow = ai.defineFlow(
    {
        name: 'yardInsightsFlow',
        inputSchema: YardInsightsInputSchema,
        outputSchema: YardInsightsOutputSchema,
    },
    async (input) => {
        const { output } = await insightsPrompt(input);
        return output!;
    }
);


// Exported function to be called by the frontend
export async function generateYardInsights(input: YardInsightsInput): Promise<YardInsightsOutput> {
  return await yardInsightsFlow(input);
}

    