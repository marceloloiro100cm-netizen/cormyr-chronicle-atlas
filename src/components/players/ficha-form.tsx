import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {FichaCasa,serializeFichaCasa} from "@/lib/ficha";
import type { RecordRow } from "./shared";

const atributoSchema = z.object({
  rotulo: z.string(),
  valor: z.number().min(0),
});

const stringObjSchema = z.object({ name: z.string() });

const fichaCasaSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório").nullable(),
  suserano: z.string().nullable(),
  regiao: z.string().nullable(),
  lorde: z.string().nullable(),
  lema: z.string().nullable(),
  fundacao: z.string().nullable(),
  arma: z.string().nullable(),
  herdeiro: z.string().nullable(),
  fortaleza: z.string().nullable(),
  atributos: z.array(atributoSchema),
  eventos: z.array(stringObjSchema),
  exercitos: z.array(stringObjSchema),
});

export function FichaCasaForm({
  initialData,
  row,
  onSave,
  onCancel,
}: {
  initialData: FichaCasa;
  row: RecordRow;
  onSave: (newContent: string) => unknown;
  onCancel: () => void;
}) {
  type FichaCasaSchema = z.infer<typeof fichaCasaSchema>;
  const form = useForm<FichaCasaSchema>({
    resolver: zodResolver(fichaCasaSchema),
    defaultValues: {
      ...initialData,
      eventos: initialData.eventos.map((e) => ({ name: e })),
      exercitos: initialData.exercitos?.map((e) => ({ name: e })) || [],
    },
  });

  const { fields: attrFields } = useFieldArray({
    control: form.control,
    name: "atributos",
  });

  const {
    fields: eventFields,
    append: appendEvent,
    remove: removeEvent,
  } = useFieldArray({
    control: form.control,
    name: "eventos",
  });

  const {
    fields: exercitoFields,
    append: appendExercito,
    remove: removeExercito,
  } = useFieldArray({
    control: form.control,
    name: "exercitos",
  });

  const onSubmit = (values: z.infer<typeof fichaCasaSchema>) => {
    const newContent = serializeFichaCasa({
      ...values,
      eventos: values.eventos.map((e) => e.name),
      exercitos: values.exercitos.map((e) => e.name),
    } as FichaCasa);
    onSave(newContent);
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4 border p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 mt-2"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Nome</Label>
          <Input {...form.register("nome")} placeholder="Nome da Casa" />
        </div>
        <div className="space-y-2">
          <Label>Lorde</Label>
          <Input {...form.register("lorde")} placeholder="Lorde Atual" />
        </div>
        <div className="space-y-2">
          <Label>Herdeiro</Label>
          <Input {...form.register("herdeiro")} placeholder="Herdeiro" />
        </div>
        <div className="space-y-2">
          <Label>Suserano</Label>
          <Input {...form.register("suserano")} placeholder="Suserano" />
        </div>
        <div className="space-y-2">
          <Label>Região</Label>
          <Input {...form.register("regiao")} placeholder="Região" />
        </div>
        <div className="space-y-2">
          <Label>Fortaleza</Label>
          <Input {...form.register("fortaleza")} placeholder="Fortaleza" />
        </div>
        <div className="space-y-2">
          <Label>Lema</Label>
          <Input {...form.register("lema")} placeholder="Lema da Família" />
        </div>
        <div className="space-y-2">
          <Label>Arma (Brasão)</Label>
          <Input {...form.register("arma")} placeholder="Arma/Símbolo" />
        </div>
        <div className="space-y-2">
          <Label>Fundação</Label>
          <Input {...form.register("fundacao")} placeholder="Fundação" />
        </div>
      </div>

      <div className="space-y-2 mt-4 border-t pt-4">
        <Label className="text-lg">Atributos da Casa</Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {attrFields.map((field, index) => (
            <div key={field.id} className="space-y-1">
              <Label className="text-xs">{field.rotulo}</Label>
              <Input
                type="number"
                {...form.register(`atributos.${index}.valor`, { valueAsNumber: true })}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 mt-4 border-t pt-4">
        <div className="flex justify-between items-center mb-2">
          <Label className="text-lg">Eventos Históricos</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => appendEvent({ name: "" })}
          >
            + Adicionar
          </Button>
        </div>
        {eventFields.map((field, index) => (
          <div key={field.id} className="flex gap-2 items-center">
            <Input {...form.register(`eventos.${index}.name`)} placeholder="Descreva o evento" />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              onClick={() => removeEvent(index)}
            >
              -
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2 mt-4 border-t pt-4">
        <div className="flex justify-between items-center mb-2">
          <Label className="text-lg">Exército (Tropas)</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => appendExercito({ name: "" })}
          >
            + Adicionar
          </Button>
        </div>
        {exercitoFields.map((field, index) => (
          <div key={field.id} className="flex gap-2 items-center">
            <Input
              {...form.register(`exercitos.${index}.name`)}
              placeholder="Nome da tropa/exército"
            />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              onClick={() => removeExercito(index)}
            >
              -
            </Button>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Salvar Ficha</Button>
      </div>
    </form>
  );
}
