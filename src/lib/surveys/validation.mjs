export const QUESTION_TYPES = ["text","number","single_choice","multiple_choice","dropdown","rating","likert","yes_no","date"];
const idPattern = /^[a-zA-Z0-9_-]{1,64}$/;
export function validateQuestions(input) {
 if (!Array.isArray(input) || input.length > 100) throw new Error("A survey can contain up to 100 questions.");
 const ids = new Set();
 return input.map((raw, index) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Question " + (index+1) + " is invalid.");
  const id=String(raw.id||"");
  const type=String(raw.type||"");
  const label=String(raw.label||"").trim();
  if (!idPattern.test(id) || ids.has(id)) throw new Error("Each question needs a unique valid ID.");
  ids.add(id);
  if (!QUESTION_TYPES.includes(type)) throw new Error("Unsupported question type for question " + (index+1) + ".");
  if (!label || label.length>300) throw new Error("Question labels must contain 1–300 characters.");
  const q={id,type,label,required:raw.required===true,description:String(raw.description||"").slice(0,500)};
  if (["single_choice","multiple_choice","dropdown","likert"].includes(type)) {
   const options=Array.isArray(raw.options)?raw.options.map(x=>String(x).trim()).filter(Boolean):[];
   if(options.length<2||options.length>30||new Set(options).size!==options.length) throw new Error("Choice questions need 2–30 unique options.");
   q.options=options;
  }
  if(type==="rating"){q.min=Number.isInteger(raw.min)?Math.max(1,raw.min):1;q.max=Number.isInteger(raw.max)?Math.min(10,raw.max):5;if(q.max<=q.min)throw new Error("Rating maximum must be greater than its minimum.");}
  return q;
 });
}
export function validateAnswers(questions, answers) {
 if(!answers||typeof answers!=="object"||Array.isArray(answers))throw new Error("Please submit valid survey answers.");
 const clean={};
 for(const q of questions){
  const value=answers[q.id];
  const empty=value===undefined||value===null||value===""||(Array.isArray(value)&&value.length===0);
  if(empty){if(q.required)throw new Error('"' + q.label + '" is required.');clean[q.id]=null;continue;}
  if(q.type==="text"){if(typeof value!=="string"||value.length>5000)throw new Error('"' + q.label + '" must be text up to 5,000 characters.');clean[q.id]=value.trim();}
  else if(q.type==="number"){const n=Number(value);if(!Number.isFinite(n))throw new Error('"' + q.label + '" must be a valid number.');clean[q.id]=n;}
  else if(q.type==="single_choice"||q.type==="dropdown"||q.type==="likert"){if(typeof value!=="string"||!q.options.includes(value))throw new Error('Choose a valid option for "' + q.label + '".');clean[q.id]=value;}
  else if(q.type==="multiple_choice"){if(!Array.isArray(value))throw new Error('Choose valid options for "' + q.label + '".');const selected=[...new Set(value)];if(selected.length>q.options.length||selected.some(v=>!q.options.includes(v)))throw new Error('Choose valid options for "' + q.label + '".');clean[q.id]=selected;}
  else if(q.type==="rating"){const n=Number(value);if(!Number.isInteger(n)||n<q.min||n>q.max)throw new Error('Choose a valid rating for "' + q.label + '".');clean[q.id]=n;}
  else if(q.type==="yes_no"){if(value!==true&&value!==false)throw new Error('Choose yes or no for "' + q.label + '".');clean[q.id]=value;}
  else if(q.type==="date"){if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(Date.parse(value)))throw new Error('Enter a valid date for "' + q.label + '".');clean[q.id]=value;}
 }
 return clean;
}
