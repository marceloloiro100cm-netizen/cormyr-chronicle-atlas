import {describe,expect,it} from 'vitest';
import {canApplyPilotResourceLoad} from './firebase-pilot-resource-loader';

describe('stale private reads can never revive a signed-out session',()=>{
  it('rejects completion from a former session or earlier retry',()=>{
    expect(canApplyPilotResourceLoad(1,1)).toBe(true);
    expect(canApplyPilotResourceLoad(1,2)).toBe(false);
    expect(canApplyPilotResourceLoad(3,4)).toBe(false);
    expect(canApplyPilotResourceLoad(0,0)).toBe(false);
    expect(canApplyPilotResourceLoad(Number.NaN,1)).toBe(false);
  });
});
