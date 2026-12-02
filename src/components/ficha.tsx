import {parseFichaCasa,type FichaCasa} from '@/lib/ficha';
import { contentParts } from '@/lib/campaign-content';
import { ImageViewer } from '@/components/image-viewer';

function Barra({ rotulo, valor }: { rotulo: string; valor: number }) {
  const largura = Math.max(0, Math.min(100, valor));
  return (
    <div className="ficha-barra">
      <div className="ficha-barra-rotulo"><span>{rotulo}</span><strong>{valor}</strong></div>
      <div className="ficha-barra-trilha" role="meter" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} aria-label={rotulo}>
        <div className="ficha-barra-valor" style={{ width: `${largura}%` }} />
      </div>
    </div>
  );
}

function InfoGrid({ itens }: { itens: [string, string | null][] }) {
  const visiveis = itens.filter(([, v]) => v);
  if (!visiveis.length) return null;
  return <dl className="ficha-info">{visiveis.map(([rotulo, valor]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}</dl>;
}

export function FichaCasaCard({ content, crest, houseName }: { content: string; crest: string | null; houseName: string }) {
  const ficha: FichaCasa = parseFichaCasa(content);
  return (
    <article className="ficha-card">
      <header className="ficha-cabecalho">
        {crest && <ImageViewer src={crest} caption={`Brasão da Casa ${houseName}`} />}
        <div>
          <p className="campaign-eyebrow">FICHA DA CASA</p>
          <h3>{ficha.nome ?? houseName}</h3>
          {ficha.lema && <p className="ficha-lema">“{ficha.lema}”</p>}
        </div>
      </header>
      <InfoGrid itens={[["Suserano", ficha.suserano], ["Região", ficha.regiao], ["Lorde", ficha.lorde], ["Fundação", ficha.fundacao], ["Arma ancestral", ficha.arma], ["Herdeiro", ficha.herdeiro], ["Fortaleza", ficha.fortaleza]]} />
      {ficha.atributos.length > 0 && (
        <section>
          <h4>Atributos da casa</h4>
          <div className="ficha-atributos">{ficha.atributos.map((a) => <Barra key={a.rotulo} rotulo={a.rotulo} valor={a.valor} />)}</div>
        </section>
      )}
      {ficha.eventos.length > 0 && (
        <section>
          <h4>Eventos históricos</h4>
          <ul className="ficha-eventos">{ficha.eventos.map((e) => <li key={e}>{e}</li>)}</ul>
        </section>
      )}
    </article>
  );
}

/** Extrai o caminho da imagem de registros que contêm apenas uma imagem. */
export function portraitPath(content: string): string | null {
  const parts = contentParts(content);
  const images = parts.filter((p): p is { path: string; caption: string } => 'path' in p);
  const text = parts.filter((p) => 'text' in p).map((p) => ('text' in p ? p.text : '')).join('').trim();
  return images.length === 1 && !text ? (images[0]?.path ?? null) : null;
}
