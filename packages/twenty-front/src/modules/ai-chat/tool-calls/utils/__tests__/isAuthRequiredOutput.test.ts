import { isAuthRequiredOutput } from '@/ai-chat/tool-calls/utils/isAuthRequiredOutput';

describe('isAuthRequiredOutput', () => {
  it('accepts an AUTH_REQUIRED tool output', () => {
    expect(
      isAuthRequiredOutput({
        status: 'AUTH_REQUIRED',
        plugin: 'Linear',
        method: 'oauth',
      }),
    ).toBe(true);
  });

  it('rejects other outputs', () => {
    expect(isAuthRequiredOutput({ success: true })).toBe(false);
    expect(isAuthRequiredOutput(null)).toBe(false);
    expect(isAuthRequiredOutput('AUTH_REQUIRED')).toBe(false);
  });
});
