import { Fragment, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, X, UserRound } from "lucide-react";
import { workspaceDb } from "@/lib/firebase-workspace/db";
import {firebaseWorkspaceClient} from "@/lib/firebase-workspace/state";
import {downloadFirebasePrivateImage,uploadFirebasePrivateImage,
 mediaUploadId,mediaFileBase64} from "@/lib/firebase-workspace/private-media-client";
import { Button } from "@/components/ui/button";
import { contentParts, campaignMediaParts, imageToken, validateImage } from "@/lib/campaign-content";
import { ImageViewer } from "@/components/image-viewer";
import { PrivateAudioVideo, type PendingMedia } from "@/components/campaign-av";
import { uploadFirebasePrivateAudioVideo } from "@/lib/firebase-workspace/private-media-client";
import { avToken } from "@/lib/campaign-content";
import { cleanGalleryTitle } from "@/lib/gallery";

export function CampaignContent({ content }: { content: string }) {
 return <div className="campaign-prose">{campaignMediaParts(content).map((part,i)=>
  'text' in part
   ? <Fragment key={i}>{contentParts(part.text).map((piece,j)=>
      'text' in piece
       ? <p className="campaign-preserve" key={j}>{piece.text}</p>
       : <PrivateImage key={j} path={piece.path} caption={piece.caption}/>)}</Fragment>
   : part.kind==='audio'||part.kind==='video'
    ? <PrivateAudioVideo key={i} kind={part.kind} path={part.path} title={part.title}/>
    : <CampaignMedia key={i} kind={part.kind} id={part.id} title={part.title}/>
 )}</div>;
}
function CampaignMedia({kind,id,title}:{kind:'youtube'|'drive';id:string;title:string}){
 const [opened,setOpened]=useState(false);
 const youtube=kind==='youtube';
 const embed=youtube?'https://www.youtube-nocookie.com/embed/'+id:'https://drive.google.com/file/d/'+id+'/preview';
 const original=youtube?'https://www.youtube.com/watch?v='+id:'https://drive.google.com/file/d/'+id+'/view';
 return <figure className="campaign-media-embed">
  <figcaption><strong>{title}</strong><span> · {youtube?'Vídeo do YouTube':'Mídia do Google Drive'}</span></figcaption>
  {opened?<iframe title={title} src={embed} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{width:'100%',aspectRatio:'16 / 9',border:0}}/>:
   <Button type="button" variant="outline" onClick={()=>setOpened(true)}>Carregar mídia</Button>}
  <p><a href={original} target="_blank" rel="noopener noreferrer">Abrir na origem</a> · A visualização depende das permissões do arquivo.</p>
 </figure>;
}
export function PrivateImage({ path, caption, thumbnail = false, zoomable = false, onUnavailable }: { path: string; caption: string; thumbnail?: boolean; zoomable?: boolean; onUnavailable?: () => void }) {
  const { data, error, refetch } = useQuery({
    queryKey: ["private-image", Boolean(firebaseWorkspaceClient()), path],
    // A missing historical asset must report one actionable failure, not
    // retry the same private read several times and stall the entire gallery.
    retry: false,
    queryFn: async () => {
      // No Firebase, imagens novas (private/...) e históricas do acervo
      // passam pela mesma ponte autenticada; o servidor confere a leitura.
      if(firebaseWorkspaceClient())return downloadFirebasePrivateImage(path);
      const result = await workspaceDb.storage.from("campaign-images").download(path);
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!data) return;
    const objectUrl = URL.createObjectURL(data);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [data]);
  const cleanCaption = cleanGalleryTitle(caption);
  useEffect(() => { if (error && onUnavailable) onUnavailable(); }, [error, onUnavailable]);
  if (thumbnail) return url ? (
    zoomable
      ? <ImageViewer src={url} caption={cleanCaption || "Imagem da campanha"}
          triggerClassName="house-crest-trigger" imageClassName="house-crest-image"
          {...(onUnavailable?{onImageError:onUnavailable}:{})}/>
      : <img src={url} alt={cleanCaption || "Retrato do integrante"} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block", borderRadius: "inherit" }} />
  ) : <span role="img" aria-label={error ? "Retrato indisponível" : "Carregando retrato"}><UserRound size={28} aria-hidden="true" /></span>;
  return (
    <figure
      className="castle-gallery-artwork flex flex-col items-center w-full min-w-0 max-w-full m-0"
      style={{ boxSizing: "border-box" }}
    >
      {/* Moldura Externa Dourada Entalhada */}
      <div
        className="castle-gallery-frame relative w-full max-w-full overflow-hidden rounded"
        style={{
          padding: "10px",
          background:
            "linear-gradient(135deg, #8a6427 0%, #d6b265 20%, #a57c34 40%, #f0d78c 52%, #9c732f 72%, #6b4c1b 88%, #b99146 100%)",
          border: "2px solid #593d12",
          boxShadow:
            "0 12px 24px rgba(0,0,0,0.65), inset 0 2px 2px rgba(255,243,196,0.6), inset 0 0 0 3px #3c280c, inset 0 0 0 5px #c8a050",
          boxSizing: "border-box",
        }}
      >
        {/* Passe-partout (Matte) de Veludo Escuro */}
        <div
          className="castle-gallery-mat w-full overflow-hidden"
          style={{
            padding: "8px",
            background: "radial-gradient(circle, #281836 0%, #140b1d 100%)",
            border: "1px solid #4a3319",
            boxShadow: "inset 0 2px 6px rgba(0,0,0,0.85)",
            boxSizing: "border-box",
          }}
        >
          {/* Berço da Tela (Canvas) — Contém a imagem sem vazar */}
          <div
            className="castle-gallery-canvas relative w-full overflow-hidden flex items-center justify-center"
            style={{
              border: "1.5px solid #c59b49",
              background: "#0d0712",
              aspectRatio: "3 / 4",
              maxHeight: "360px",
              boxShadow: "inset 0 0 16px rgba(0,0,0,0.8)",
            }}
          >
            {url ? (
              <ImageViewer
                src={url}
                caption={cleanCaption || "Imagem da campanha"}
                triggerClassName="h-full w-full p-0 flex items-center justify-center m-0"
                imageClassName="w-full h-full max-w-full max-h-full object-contain block transition-transform duration-300 hover:scale-[1.03]"
                imageStyle={{
                  width: "100%",
                  height: "100%",
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            ) : (
              <p role="status" style={{ color: "white", padding: "1rem", textAlign: "center" }}>
                {error ? "Imagem indisponível." : "Carregando imagem…"}
                {error && <button type="button"
                  onClick={()=>void refetch()}
                  style={{display:"block",margin:"0.75rem auto 0",padding:"0.4rem 0.75rem",
                    border:"1px solid #c59b49",borderRadius:4,color:"white"}}
                >Tentar novamente</button>}
              </p>
            )}
          </div>
        </div>
      </div>

      {cleanCaption && (
        <figcaption
          className="castle-gallery-plaque mt-2 px-3.5 py-1.5 rounded text-center max-w-[95%]"
          style={{
            background: "linear-gradient(180deg, #3b2610 0%, #241608 100%)",
            border: "1px solid #c59b49",
            boxShadow: "0 4px 10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(245,217,142,0.35)",
            color: "#f5e2b8",
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: "0.9rem",
            fontWeight: 600,
            letterSpacing: "0.03em",
            lineHeight: 1.35,
          }}
        >
          • {cleanCaption} •
        </figcaption>
      )}

      {/* Metadados secundários (se houver) em cor clara legível e Botão Baixar Imagem estilizado */}
      <div className="mt-2 flex flex-col items-center gap-1.5 text-center w-full">
        {url && (
          <a
            href={url}
            download={cleanCaption || "imagem"}
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(197, 155, 73, 0.55)",
              color: "#f3dfb1",
              padding: "4px 12px",
              borderRadius: "4px",
              fontSize: "0.8rem",
              textDecoration: "none",
              cursor: "pointer",
              display: "inline-block",
            }}
          >
            Baixar imagem
          </a>
        )}
      </div>
    </figure>
  );
}
export type PendingImage = { file: File; caption: string };
export function ImagePicker({
  images,
  onChange,
  disabled,
}: {
  images: PendingImage[];
  onChange: (images: PendingImage[]) => void;
  disabled?: boolean;
}) {
  const [error, setError] = useState("");
  return (
    <div className="campaign-image-picker">
      <label>
        <span className="flex items-center gap-2">
          <ImagePlus size={18} />
          Imagens
        </span>
        <input
          aria-label="Adicionar imagens"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          disabled={disabled}
          onChange={(e) => {
            try {
              const files = Array.from(e.target.files ?? []);
              files.forEach(validateImage);
              onChange([...images, ...files.map((file) => ({ file, caption: file.name }))]);
              setError("");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Imagem inválida.");
            }
            e.target.value = "";
          }}
        />
      </label>
      {images.map((image, i) => (
        <div className="campaign-image-selection" key={i}>
          <span>{image.file.name}</span>
          <input
            aria-label={"Legenda de " + image.file.name}
            value={image.caption}
            onChange={(e) =>
              onChange(
                images.map((item, n) => (n === i ? { ...item, caption: e.target.value } : item)),
              )
            }
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Remover imagem"
            aria-label={"Remover " + image.file.name}
            disabled={disabled}
            onClick={() => onChange(images.filter((_, n) => n !== i))}
          >
            <X size={16} />
          </Button>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export async function uploadImages(content: string, images: PendingImage[], mutation: string) {
  if (!images.length) return content;
  if(firebaseWorkspaceClient()){
    const tokens:string[]=[];
    for(const [i,image] of images.entries()){
      validateImage(image.file);
      const id=await mediaUploadId(mutation,i);
      const upload=await uploadFirebasePrivateImage(id,
        image.file.type,await mediaFileBase64(image.file));
      tokens.push(imageToken(upload.path,image.caption));
    }
    return [content,...tokens].join("\n\n");
  }
  const {
    data: { user },
  } = await workspaceDb.auth.getUser();
  if (!user) throw new Error("Sessão expirada.");
  const tokens: string[] = [];
  for (const [i, image] of images.entries()) {
    validateImage(image.file);
    const ext = (
      {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      } as Record<string, string>
    )[image.file.type];
    const path = `${user.id}/${mutation}/${i}.${ext}`;
    const { data, error } = await workspaceDb.storage
      .from("campaign-images")
      .upload(path, image.file, { contentType: image.file.type, upsert: false });
    if (error && error.message !== "The resource already exists" && error.statusCode !== "409")
      throw error;
    // No Firebase o servidor devolve um caminho opaco, vinculado ao UID real.
    // O caminho sugerido pelo navegador nunca é usado como referência autoritativa.
    const storedPath=typeof data?.path==='string'&&data.path?data.path:path;
    tokens.push(imageToken(storedPath, image.caption));
  }
  return [content, ...tokens].join("\n\n");
}

/**
 * Imagens e, quando houver, áudios ou vídeos da missiva. Os marcadores de
 * áudio/vídeo vêm logo após o texto; as imagens seguem no fim, como antes.
 */
export async function uploadAttachments(content:string,images:PendingImage[],media:PendingMedia[],
 mutation:string,onProgress?:(message:string)=>void){
 const avTokens:string[]=[];
 if(media.length){
  if(!firebaseWorkspaceClient())throw new Error('Áudio e vídeo exigem o Atlas no Firebase.');
  if(media.length>4)throw new Error('Até 4 áudios ou vídeos por missiva.');
  for(const [i,item] of media.entries()){
   // Índices 50+ separam os arquivos de áudio/vídeo das imagens da mesma operação.
   const id=await mediaUploadId(mutation,50+i);
   const label=item.kind==='audio'?'áudio':'vídeo';
   const uploaded=await uploadFirebasePrivateAudioVideo(id,item.file,fraction=>
    onProgress?.(`Enviando ${label} ${i+1} de ${media.length}: ${Math.round(fraction*100)}%`));
   avTokens.push(avToken(uploaded.kind,uploaded.path,item.title||item.file.name));
  }
 }
 const withImages=await uploadImages(content,images,mutation);
 if(!avTokens.length)return withImages;
 // Mantém o texto primeiro, depois os arquivos de áudio/vídeo, e as imagens ao fim.
 const head=content.trim()?[content]:[];
 const imageTail=withImages.slice(content.length).replace(/^\n+/,'');
 return [...head,...avTokens,...(imageTail?[imageTail]:[])].join('\n\n');
}
