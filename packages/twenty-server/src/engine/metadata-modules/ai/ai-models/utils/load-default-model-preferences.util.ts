// TODO: derive default model preferences from the catalog instead of hardcoding ids
// each tier takes the first model whose provider has a key, so every supported provider needs an entry or a single-provider instance resolves the tier to nothing
import { type AiModelTier } from 'twenty-shared/ai';

export const DEFAULT_MODELS_BY_TIER: Record<AiModelTier, string[]> = {
  extraFast: ['nvidia/qwen/qwen4-35b-a3b'],
  fast: ['nvidia/qwen/qwen4-35b-a3b'],
  balanced: ['nvidia/qwen/qwen4-35b-a3b'],
  smart: ['nvidia/qwen/qwen4-35b-a3b'],
  extraSmart: ['nvidia/qwen/qwen4-35b-a3b'],
};

export const DEFAULT_DISABLED_MODELS: string[] = [];