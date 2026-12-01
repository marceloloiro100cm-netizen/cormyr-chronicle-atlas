export interface OperationalHouseDoc {
  sourceId: string;
  name: string;
  region: string;
  narrationGroup?: '1' | '2' | null;
  lordName: string | null;
  castle: string | null;
  motto: string | null;
  crest: string | null;
  classification?: string;
  narrativeText: string | null;
  details?: string;
  active: boolean;
  season: number;
  publicReviewed?: boolean;
  createdAt: string;
  createdBy?: string;
  sourceSnapshotId: string;
  version: number;
}

export function houseDocKey(houseId: string): string;
export function operationalHousesCollection(db: any, snapshotId: string): any;
export function isLiveRuntime(v: unknown): boolean;
export function validCrestUrl(v: unknown): boolean;
export function isValidOperationalHouse(v: unknown, expectedId?: string, snapshotId?: string): v is OperationalHouseDoc;
export function readHouseDoc(db: any, snapshotId: string, houseId: string): Promise<{ exists: boolean; data: () => any }>;
export function txReadHouseDoc(tx: any, db: any, snapshotId: string, houseId: string): Promise<{ exists: boolean; data: () => any }>;
export function listOperationalHouses(db: any, snapshotId: string): Promise<OperationalHouseDoc[]>;
export function toCampaignHouseRow(v: OperationalHouseDoc): Record<string, unknown>;
export function toHouseCatalogRow(v: OperationalHouseDoc): Record<string, unknown>;
