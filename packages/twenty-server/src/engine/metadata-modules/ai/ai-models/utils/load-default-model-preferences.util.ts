// TODO: derive default model preferences from the catalog instead of hardcoding ids
// each tier takes the first model whose provider has a key, so every supported provider needs an entry or a single-provider instance resolves the tier to nothing
import { type AiModelTier } from 'twenty-shared/ai';

// efforts match the benchmarked effort and let one family back neighbouring tiers
export const DEFAULT_MODELS_BY_TIER: Record<AiModelTier, string[]> = {
  extraFast: [
    'nvidia/meta/llama-3.1-8b-instruct',
    'google/gemini-3.8-flash@low',
    'anthropic/claude-haiku-5-5@low',
    'xai/grok-4.5@low',
    'mistral/mistral-small-latest@none',
  ],
  fast: [
    'nvidia/meta/llama-3.1-8b-instruct',
    'google/gemini-4-hydrogen',
    'anthropic/claude-haiku-5-5@medium',
    'xai/grok-4.5@medium',
    'mistral/mistral-small-latest@high',
  ],
  balanced: [
    'nvidia/meta/llama-3.1-8b-instruct',
    'google/gemini-4-hydrogen',
    'anthropic/claude-haiku-5-5',
    'xai/grok-4.6@medium',
    'mistral/mistral-small-latest@high',
  ],
  smart: [
    'nvidia/meta/llama-3.1-8b-instruct',
    'openai/gpt-6.2-sol',
    'google/gemini-4-carbon',
    'anthropic/claude-opus-5-5@high',
    'xai/grok-4.6@high',
    'mistral/mistral-large-latest',
  ],
  extraSmart: [
    'nvidia/meta/llama-3.1-8b-instruct',
    'anthropic/claude-fable-5-2',
    'google/gemini-4-carbon',
    'openai/gpt-6.2-sol',
    'xai/grok-4.7',
    'mistral/mistral-large-latest',
  ],
};

export const DEFAULT_DISABLED_MODELS: string[] = [];
