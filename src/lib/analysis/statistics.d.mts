export type AnalysisColumn={id:string;display_name:string;inferred_type:string};
export function analyse(rows:Array<Record<string,unknown>>,columns:AnalysisColumn[],spec:Record<string,unknown>):Record<string,unknown>;
export const ENGINE_VERSION:string;
