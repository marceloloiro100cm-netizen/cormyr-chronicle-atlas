import {describe,expect,it} from 'vitest';
import {readMailComposerDraft,writeMailComposerDraft,discardMailComposerDraft,hasUnsavedMailComposerDraft,type MailComposerDraft} from './draft-cache';

const draft=(subject:string,content=''):MailComposerDraft=>({
 subject,content,images:[],targets:['h:fictional'],
 campaignDate:'1522-01-01',links:{origin:'fictional',court:'',unit:'',role:'executor'},
 week:'',signedBy:'',
});

describe('volatilidade de rascunhos de missivas entre sessões',()=>{
 it('guarda texto apenas para a identidade de uma sessão ativa',()=>{
   writeMailComposerDraft('user-a:mail-compose',draft('Assunto A'));
   writeMailComposerDraft('user-b:mail-compose',draft('Assunto B'));
   expect(readMailComposerDraft('user-a:mail-compose')?.subject).toBe('Assunto A');
   expect(readMailComposerDraft('user-b:mail-compose')?.subject).toBe('Assunto B');
   expect(hasUnsavedMailComposerDraft('user-a:mail-compose')).toBe(true);
   discardMailComposerDraft('user-a:mail-compose');
   expect(readMailComposerDraft('user-a:mail-compose')).toBeUndefined();
   expect(readMailComposerDraft('user-b:mail-compose')?.subject).toBe('Assunto B');
 });
});
