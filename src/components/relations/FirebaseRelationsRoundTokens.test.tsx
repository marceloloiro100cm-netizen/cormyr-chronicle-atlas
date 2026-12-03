import {afterEach,describe,expect,it} from 'vitest';
import {cleanup,fireEvent,render} from '@testing-library/react';
import {RelationshipMap} from './FirebaseNarratorRelations';
afterEach(()=>cleanup());
describe('Teia: medalhões e fallback',()=>{
  it('preserva a identidade do token circular mesmo quando a miniatura falha',()=>{
    const a={kind:'house' as const,id:'ashkar'};
    const {container}=render(<RelationshipMap focus="house:ashkar" entities={[{...a,name:'Casa Ashkar'}]}
      attitudes={[]} ties={[]} obligations={[]} polar={false} includeFormal={false}
      onSelect={()=>{}}/>);
    const token=container.querySelector('svg image');
    expect(token?.getAttribute('href')).toMatch(/^\/api\/firebase-relations-token\?id=[\w-]+&size=320$/);
    const id=token?.getAttribute('data-export-token-id');
    expect(id).toBeTruthy();
    expect(token?.getAttribute('clip-path')).toMatch(/^url\(#relations-crest-/);
    fireEvent.error(token!);
    const fallback=container.querySelector('svg image');
    expect(fallback?.getAttribute('href')).toContain('drive.google.com/thumbnail');
    expect(fallback?.getAttribute('data-export-token-id')).toBe(id);
    fireEvent.error(fallback!);
    expect(container.querySelector('svg image')?.getAttribute('data-export-token-id')).toBe(id);
    expect(container.querySelector('svg image')?.getAttribute('href')).not.toContain('/house-flags/');
  });
});
