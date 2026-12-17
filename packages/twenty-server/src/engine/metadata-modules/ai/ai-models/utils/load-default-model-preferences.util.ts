// TODO: derive default model preferences from the catalog instead of hardcoding ids
// each tier takes the first model whose provider has a key, so every supported provider needs an entry or a single-provider instance resolves the tier to nothing
import { type AiModelTier } from 'twenty-shared/ai';

// Only free / open-source models (NVIDIA NIM) are enabled by default; paid
// providers are left for explicit opt-in because they are unreliable in the
// current flow.
export const DEFAULT_MODELS_BY_TIER: Record<AiModelTier, string[]> = {
  extraFast: ['nvidia/meta/llama-3.1-8b-instruct'],
  fast: ['nvidia/meta/llama-3.1-8b-instruct'],
  balanced: ['nvidia/meta/llama-3.1-8b-instruct'],
  smart: ['nvidia/meta/llama-3.1-8b-instruct'],
  extraSmart: ['nvidia/meta/llama-3.1-8b-instruct'],
};

export const DEFAULT_DISABLED_MODELS: string[] = [];