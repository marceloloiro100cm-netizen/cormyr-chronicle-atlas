import {describe,expect,it} from 'vitest';
import {validateTemporalConsumerDashboard,validateTemporalReleasePreflight} from '@/lib/calendar/temporal-consumers';

const op='00000000-0000-4000-8000-000000000010';
const id='00000000-0000-4000-8000-000000000011';
const dashboard=()=>({
 pending_total:1,
 consumers:[
  {code:'economy',title:'Economia',description:'Somente conferência',
   boundary:'month',mode:'manual_review',enabled:true,total:1,pending:1},
  {code:'army-units',title:'Exército',description:'Bônus recalculados',
   boundary:'month',mode:'projection',enabled:true,total:1,pending:0},
 ],
 deliveries:[
  {id,operation_id:op,consumer_code:'economy',calendar_version:2,
   from_date:'1522-01-21',to_date:'1522-02-01',
   direction:'forward',boundary:'month',mode:'manual_review',status:'pending',
   review_note:null,reviewed_at:null,created_at:'2026-10-31T18:00:00Z'},
 ],
});

describe('Hub Temporal · Lote 10 · integrações e replay seguro',()=>{
 it('valida a fila completa e rejeita consumidores e entregas inconsistentes',()=>{
  expect(validateTemporalConsumerDashboard(dashboard()).pending_total).toBe(1);
  expect(()=>validateTemporalConsumerDashboard({...dashboard(),pending_total:-1})).toThrow();
  expect(()=>validateTemporalConsumerDashboard({
   ...dashboard(),consumers:[...dashboard().consumers,dashboard().consumers[0]],
  })).toThrow();
  const broken=dashboard();
  broken.deliveries[0]!.status='informational';
  expect(()=>validateTemporalConsumerDashboard(broken)).toThrow();
  const foreign=dashboard();
  foreign.deliveries[0]!.consumer_code='external-unknown';
  expect(()=>validateTemporalConsumerDashboard(foreign)).toThrow();
 });
});

describe('Hub Temporal · Lote 11 · gate de integridade de produção',()=>{
 const valid=()=>({
  calendar_version:7,official_date:'1524-F-shieldmeet',official_month:1524*12+6,
  house_sheets:2,active_houses:1,draft_houses:1,invalid_houses:0,
  lagging_houses:0,ahead_houses:1,operations:3,deliveries:12,
  manual_reviews_pending:4,month_processing_preflight_ok:true,
  requires_production_backup:true,requires_homologation:true,
  automatic_economic_effects_enabled:false,
 });
 it('concorda com o mês de festival e exige backup/homologação sem declarar deploy liberado',()=>{
  expect(validateTemporalReleasePreflight(valid()).official_month).toBe(1524*12+6);
  expect(()=>validateTemporalReleasePreflight({...valid(),requires_production_backup:false})).toThrow();
  expect(()=>validateTemporalReleasePreflight({...valid(),automatic_economic_effects_enabled:true})).toThrow();
 });
 it('falha em contagem inconsistente, data falsa, calendário obsoleto e promessa indevida',()=>{
  expect(()=>validateTemporalReleasePreflight({...valid(),official_month:1524*12+7})).toThrow();
  expect(()=>validateTemporalReleasePreflight({...valid(),house_sheets:3})).toThrow();
  expect(()=>validateTemporalReleasePreflight({...valid(),calendar_version:-1})).toThrow();
  expect(()=>validateTemporalReleasePreflight({...valid(),month_processing_preflight_ok:false})).toThrow();
 });
});
