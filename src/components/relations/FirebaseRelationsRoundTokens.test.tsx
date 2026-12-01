import {afterEach,describe,expect,it} from 'vitest';
import {cleanup,fireEvent,render} from '@testing-library/react';
import {RelationshipMap} from './FirebaseNarratorRelations';
afterEach(()=>cleanup());
describe('Teia: medalhões e fallback',()=>{
  it('prioriza token circular do Drive e volta ao brasão local quando o thumbnail falha',()=>{
    const a={kind:'house' as const,id:'ashkar'};
    const {container}=render(<RelationshipMap focus="house:ashkar" entities={[{...a,name:'Casa Ashkar'}]}
      attitudes={[]} ties={[]} obligations={[]} polar={false} includeFormal={false}
      onSelect={()=>{}}/>);
    const token=container.querySelector('svg image');
    expect(token?.getAttribute('href')).toContain('drive.google.com/thumbnail');
    expect(token?.getAttribute('clip-path')).toMatch(/^url\(#relations-crest-/);
    fireEvent.error(token!);
    const fallback=container.querySelector('svg image');
    expect(fallback?.getAttribute('href')).toBe('/house-flags/player-ashkar.webp');
    fireEvent.error(fallback!);
    expect(container.querySelector('svg image')).toBeNull();
    expect(container.querySelector('svg text')?.textContent).toBe('◆');
  });
});
