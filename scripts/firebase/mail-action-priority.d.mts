export declare const ACTION_PRIORITIES: readonly ['alta', 'baixa', 'ignorado'];
export type ActionPriority = (typeof ACTION_PRIORITIES)[number];
export declare const ACTION_PRIORITY_LABELS: Readonly<Record<ActionPriority, string>>;
export declare const ACTION_ECONOMY_FLAG: 'missiveActionEconomyEnabled';
export declare function isActionPriority(value: unknown): value is ActionPriority;
export declare function actionEconomyEnabled(live: unknown): boolean;
