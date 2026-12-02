import {describe,it,expect,vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {contentParts,imageToken,validateImage} from '@/lib/campaign-content';
import {ImagePicker} from '@/components/campaign-content';
describe('Missivas e imagens',()=>{
  it('preserva texto e referência privada da imagem',()=>expect(contentParts('Carta\n'+imageToken('user/id/0.jpg','Castelo'))).toEqual([{text:'Carta\n'},{path:'user/id/0.jpg',caption:'Castelo'}]));
  it('recusa arquivos executáveis ou SVG',()=>expect(()=>validateImage({type:'image/svg+xml',size:100})).toThrow());
  it('recusa imagem acima de 5 MB',()=>expect(()=>validateImage({type:'image/png',size:5242881})).toThrow());
});

describe('ImagePicker', () => {
  it('displays an error when an invalid image is selected', () => {
    const onChange = vi.fn();
    render(<ImagePicker images={[]} onChange={onChange} />);

    const input = screen.getByLabelText('Adicionar imagens');
    const file = new File([''], 'test.svg', { type: 'image/svg+xml' });

    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByRole('alert')).toHaveTextContent('Use uma imagem JPG, PNG, WebP ou GIF.');
    expect(onChange).not.toHaveBeenCalled();
  });
});