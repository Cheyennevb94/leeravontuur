import { describe, expect, it } from 'vitest';
import { passwordProblem } from './cloud';

describe('wachtwoordregels ouderaccount', () => {
  it('vraagt minstens 10 tekens met letters en cijfers', () => {
    expect(passwordProblem('kort1')).toMatch(/10 tekens/);
    expect(passwordProblem('alleenletters')).toMatch(/letters én cijfers/);
    expect(passwordProblem('1234567890')).toMatch(/letters én cijfers/);
    expect(passwordProblem('zonnebloem42')).toBeNull();
  });
});
