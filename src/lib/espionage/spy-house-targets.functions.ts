import {z} from 'zod';
export const spyHouseTargetSchema=z.object({
 id:z.string().min(1).max(100),name:z.string().min(1).max(200),
 regionId:z.string().min(1),
}).strict();
