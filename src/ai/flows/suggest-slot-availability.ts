// This is an auto-generated file from Firebase Studio.
'use server';

/**
 * @fileOverview Implements a Genkit flow to suggest an optimal arrangement of available slots based on historical usage patterns.
 *
 * - suggestSlotAvailability - A function that suggests an arrangement of available slots based on historical data.
 * - SuggestSlotAvailabilityInput - The input type for the suggestSlotAvailability function.
 * - SuggestSlotAvailabilityOutput - The return type for the suggestSlotAvailability function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestSlotAvailabilityInputSchema = z.object({
  historicalUsageData: z
    .string()
    .describe(
      'A string representing historical usage data of the slots, including time, day of the week and slot usage frequency.'
    ),
  currentAvailability: z
    .string()
    .describe(
      'A string representing the current availability of slots. Use a simple notation, such as a comma separated list of slot IDs that are available.'
    ),
});

export type SuggestSlotAvailabilityInput = z.infer<
  typeof SuggestSlotAvailabilityInputSchema
>;

const SuggestSlotAvailabilityOutputSchema = z.object({
  suggestedAvailability: z
    .string()
    .describe(
      'A string representing the suggested availability of slots based on historical usage. Use a simple notation, such as a comma separated list of slot IDs that should be available.'
    ),
  reasoning: z
    .string()
    .describe(
      'The AI reasoning behind the suggested slot arrangement. It should explain why the suggested arrangement is expected to improve resource utilization.'
    ),
});

export type SuggestSlotAvailabilityOutput = z.infer<
  typeof SuggestSlotAvailabilityOutputSchema
>;

export async function suggestSlotAvailability(
  input: SuggestSlotAvailabilityInput
): Promise<SuggestSlotAvailabilityOutput> {
  return suggestSlotAvailabilityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestSlotAvailabilityPrompt',
  input: {schema: SuggestSlotAvailabilityInputSchema},
  output: {schema: SuggestSlotAvailabilityOutputSchema},
  prompt: `You are an AI assistant helping a manager optimize the availability of time slots based on historical usage data.

  Given the historical usage data and the current availability, analyze the data and suggest an optimal arrangement of available slots.

  If, based on the historical usage, a different arrangement will improve usage, then suggest such a change and provide the reasoning for the suggestion.  If the current arrangement is optimal then just return the current arrangement without changing anything.   Explain why the suggested arrangement is expected to improve resource utilization.

  Historical Usage Data: {{{historicalUsageData}}}
  Current Availability: {{{currentAvailability}}}
  `,
});

const suggestSlotAvailabilityFlow = ai.defineFlow(
  {
    name: 'suggestSlotAvailabilityFlow',
    inputSchema: SuggestSlotAvailabilityInputSchema,
    outputSchema: SuggestSlotAvailabilityOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
