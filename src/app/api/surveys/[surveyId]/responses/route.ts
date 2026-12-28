import{NextResponse}from"next/server";
import{getCurrentUser}from"@/lib/auth/session";
import{getDb,isDatabaseConfigured}from"@/lib/neon";
type Ctx={params:Promise<{surveyId:string}>};
export async function GET(req:Request,ctx:Ctx){
if(!isDatabaseConfigured())return NextResponse.json({error:"Database is not configured."},{status:503});
const u=await getCurrentUser();if(!u)return NextResponse.json({error:"Authentication required."},{status:401});
const{surveyId:id}=await ctx.params;const params=new URL(req.url).searchParams;const query=(params.get("q")||"").trim().slice(0,100);const sql=getDb();
const s=await sql`select s.id,s.title,s.project_id,s.organisation_id from surveys s join org_memberships m on m.organisation_id=s.organisation_id where s.id=${id} and m.user_id=${u.id} and m.status='active' limit 1`;
if(!s.length)return NextResponse.json({error:"Survey not found or access denied."},{status:404});
const [rows,count,version,total,valid,groups]=await Promise.all([
sql`select r.id,r.respondent_name,r.respondent_email,r.answers,r.submitted_at,v.version_number from survey_responses r join survey_versions v on v.id=r.survey_version_id where r.survey_id=${id} and (${query}='' or r.respondent_name ilike ${"%"+query+"%"} or r.respondent_email ilike ${"%"+query+"%"}) order by r.submitted_at desc limit 1000`,
sql`select count(*)::int as total from survey_responses r where r.survey_id=${id} and (${query}='' or r.respondent_name ilike ${"%"+query+"%"} or r.respondent_email ilike ${"%"+query+"%"})`,
sql`select id,questions from survey_versions where id=(select published_version_id from surveys where id=${id}) limit 1`,
sql`select count(*)::int as total from survey_responses where survey_id=${id} and survey_version_id=(select published_version_id from surveys where id=${id})`,
sql`select a.key as question_id,count(distinct r.id)::int as valid_count from survey_responses r cross join lateral jsonb_each(r.answers) a where r.survey_id=${id} and r.survey_version_id=(select published_version_id from surveys where id=${id}) and a.value is not null and a.value<>'null'::jsonb and a.value<>'""'::jsonb and a.value<>'[]'::jsonb group by a.key`,
sql`select a.key as question_id,answer.value as answer,count(distinct r.id)::int as response_count from survey_responses r cross join lateral jsonb_each(r.answers) a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.value)='array' then a.value else jsonb_build_array(a.value) end) as answer(value) where r.survey_id=${id} and r.survey_version_id=(select published_version_id from surveys where id=${id}) and a.value is not null and a.value<>'null'::jsonb and a.value<>'""'::jsonb and a.value<>'[]'::jsonb group by a.key,answer.value order by a.key,response_count desc limit 500`
]);
const questions=(version[0]?.questions??[]) as Array<{id:string;label:string;type:string}>;const denominator=Number(total[0]?.total||0);
const summary=questions.map(q=>{const validCount=Number(valid.find(x=>x.question_id===q.id)?.valid_count||0);return{questionId:q.id,label:q.label,type:q.type,totalResponses:denominator,validResponses:validCount,missingResponses:Math.max(0,denominator-validCount),answerCounts:groups.filter(x=>x.question_id===q.id).slice(0,10).map(x=>({answer:x.answer,count:Number(x.response_count)}))};});
if(params.get("format")==="csv"){const qs=questions;const esc=(x:unknown)=>'"'+String(x??"").replace(/"/g,'""')+'"';const lines=[["Submitted at","Respondent name","Respondent email",...qs.map(q=>q.label)].map(esc).join(",")];for(const r of rows){const a=r.answers as Record<string,unknown>;lines.push([r.submitted_at,r.respondent_name,r.respondent_email,...qs.map(q=>Array.isArray(a[q.id])?(a[q.id] as unknown[]).join("; "):a[q.id])].map(esc).join(","));}return new Response("\uFEFF"+lines.join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="survey-responses.csv"',"Cache-Control":"no-store"}});}
return NextResponse.json({survey:s[0],responses:rows,total:Number(count[0]?.total||0),summary,summaryDenominator:denominator,hasMore:Number(count[0]?.total||0)>rows.length});
}