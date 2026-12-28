import SurveyRespondent from "@/components/survey-respondent";
export default async function PublicSurveyPage({params}:{params:Promise<{surveyId:string}>}){const{surveyId}=await params;return <SurveyRespondent surveyId={surveyId}/>;}
