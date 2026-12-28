export const QUESTION_TYPES: readonly string[];
export type SurveyQuestion={id:string;type:string;label:string;required:boolean;description:string;options?:string[];min?:number;max?:number};
export function validateQuestions(input:unknown):SurveyQuestion[];
export function validateAnswers(questions:SurveyQuestion[],answers:unknown):Record<string,unknown>;
