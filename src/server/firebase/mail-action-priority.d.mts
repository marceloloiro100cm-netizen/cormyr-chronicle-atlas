export declare const ACTION_PRIORITIES: readonly ['alta', 'baixa', 'ignorado'];
export type ActionPriority = (typeof ACTION_PRIORITIES)[number];
export declare const ACTION_PRIORITY_LABELS: Readonly<Record<ActionPriority, string>>;
export declare const ACTION_ECONOMY_FLAG: 'missiveActionEconomyEnabled';
export declare function isActionPriority(value: unknown): value is ActionPriority;
export declare function actionEconomyEnabled(live: unknown): boolean;

export declare const ACTION_PRIORITY_CHOICES:readonly ['alta','ignorado'];
export declare const PRIORITY_LIMITS_KEY:'missivePriorityLimits';
export declare function isPriorityLimit(v:unknown):v is number|null;
export declare function priorityLimits(live:unknown):{'1':number|null;'2':number|null};
export declare function needsActionPriority(enabled:boolean,role:string,recipientKind:string,draft?:boolean):boolean;
export declare function countsAsPriority(v:unknown):boolean;
