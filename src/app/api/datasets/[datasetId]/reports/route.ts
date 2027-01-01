import {NextResponse} from "next/server";
import ExcelJS from "exceljs";
import {getCurrentUser} from "@/lib/auth/session";
import {getDb,isDatabaseConfigured} from "@/lib/neon";
type Ctx={params:Promise<{datasetId:string}>};export const runtime="nodejs";export const maxDuration=30;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function GET(req:Request,ctx:Ctx){
 if(!isDatabaseConfigured())return NextResponse.json({error:"Database is not configured."},{status:503});
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Authentication required."},{status:401});
 const{datasetId}=await ctx.params;if(!uuid.test(datasetId))return NextResponse.json({error:"Invalid dataset ID."},{status:400});
 const sql=getDb();const ds=await sql`SELECT d.id,d.name,d.current_version_id,v.version_number,v.row_count,v.column_count FROM datasets d JOIN dataset_versions v ON v.id=d.current_version_id JOIN org_memberships m ON m.organisation_id=d.organisation_id WHERE d.id=${datasetId} AND m.user_id=${user.id} AND m.status='active' LIMIT 1`;
 if(!ds.length)return NextResponse.json({error:"Dataset not found or access denied."},{status:404});const d=ds[0];
 const[a,i,v]=await Promise.all([
 sql`SELECT id,method,sample_size,missing_count,result,created_at FROM analysis_runs WHERE dataset_id=${datasetId} AND dataset_version_id=${d.current_version_id} ORDER BY created_at DESC LIMIT 100`,
 sql`SELECT id,question,method,explanation,evidence,created_at FROM ai_investigations WHERE dataset_id=${datasetId} AND dataset_version_id=${d.current_version_id} ORDER BY created_at DESC LIMIT 100`,
 sql`SELECT id,name,chart_type,config,result,created_at FROM dataset_visualisations WHERE dataset_id=${datasetId} AND dataset_version_id=${d.current_version_id} ORDER BY updated_at DESC LIMIT 100`]);
 const report={dataset:{name:String(d.name),version:Number(d.version_number),rows:Number(d.row_count),columns:Number(d.column_count),generatedAt:new Date().toISOString()},analyses:a,investigations:i,visualisations:v};
 if(new URL(req.url).searchParams.get("format")!=="xlsx")return NextResponse.json({report},{headers:{"Cache-Control":"private, no-store"}});
 const wb=new ExcelJS.Workbook();wb.creator="RIVILR";wb.created=new Date();wb.subject="Evidence-backed dataset report";wb.title=String(d.name)+" — RIVILR report";
 const o=wb.addWorksheet("Overview");o.addRows([["RIVILR DATA REPORT"],["Dataset",report.dataset.name],["Dataset version",report.dataset.version],["Rows",report.dataset.rows],["Columns",report.dataset.columns],["Generated at",report.dataset.generatedAt],["Scope","Saved results for the current immutable dataset version."]]);o.getColumn(1).width=28;o.getColumn(2).width=80;o.getRow(1).font={bold:true,size:16};
 const as=wb.addWorksheet("Analyses");as.columns=[{header:"Method",key:"method",width:24},{header:"Sample size",key:"sample",width:16},{header:"Missing / excluded",key:"missing",width:20},{header:"Result JSON",key:"result",width:100},{header:"Created at",key:"created",width:28}];a.forEach(x=>as.addRow({method:x.method,sample:x.sample_size,missing:x.missing_count,result:JSON.stringify(x.result),created:x.created_at}));
 const is=wb.addWorksheet("Investigations");is.columns=[{header:"Question",key:"question",width:50},{header:"Method",key:"method",width:22},{header:"Explanation",key:"explanation",width:100},{header:"Evidence JSON",key:"evidence",width:100},{header:"Created at",key:"created",width:28}];i.forEach(x=>is.addRow({question:x.question,method:x.method,explanation:x.explanation,evidence:JSON.stringify(x.evidence),created:x.created_at}));
 const vs=wb.addWorksheet("Visualisations");vs.columns=[{header:"Name",key:"name",width:36},{header:"Chart type",key:"type",width:18},{header:"Config JSON",key:"config",width:80},{header:"Result JSON",key:"result",width:100},{header:"Updated at",key:"created",width:28}];v.forEach(x=>vs.addRow({name:x.name,type:x.chart_type,config:JSON.stringify(x.config),result:JSON.stringify(x.result),created:x.created_at}));
 for(const s of[as,is,vs]){s.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};s.views=[{state:"frozen",ySplit:1}];s.autoFilter={from:"A1",to:s.getRow(1).getCell(s.columnCount).address};}
 const bytes=Buffer.from(await wb.xlsx.writeBuffer());return new NextResponse(bytes,{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="rivilr-dataset-report.xlsx"',"Cache-Control":"private, no-store"}});
}