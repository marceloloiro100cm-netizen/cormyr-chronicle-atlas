import {z} from 'zod';
export const spyRecruitmentOptionsSchema=z.object({
 houseId:z.string().min(1),
 recruitment:z.array(z.object({
  sourceHoldingId:z.string().min(1),
  name:z.string().min(1),
  capacity:z.number().int().nonnegative(),
  occupied:z.number().int().nonnegative(),
  vacancies:z.number().int().nonnegative(),
 }).strict()).max(100),
 portraits:z.array(z.object({
  id:z.string().min(1).max(80),label:z.string().min(1).max(100),
  imageUrl:z.string().url().startsWith('https://'),
  assignedAgentId:z.string().uuid().nullable(),
  // Optional during staged deployment: PostgreSQL returns a global occupancy
  // flag without leaking the agent ID or identity of other Houses.
  occupied:z.boolean().optional(),
 }).strict()).max(1000),
}).strict();
export type SpyRecruitmentOptions=z.infer<typeof spyRecruitmentOptionsSchema>;
