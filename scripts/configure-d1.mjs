import {readFile,writeFile} from "node:fs/promises";
const filename=new URL("../wrangler.jsonc",import.meta.url);
const config=JSON.parse(await readFile(filename,"utf8"));
const binding=config.d1_databases.find(d=>d.binding==="DB");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const placeholder="00000000-0000-0000-0000-000000000000";
if(process.argv[2]==="--check"){
 if(!uuid.test(binding.database_id)||binding.database_id===placeholder){
  console.error("Set your Cloudflare D1 database ID first: npm run configure:d1 -- YOUR_DATABASE_ID");
  process.exitCode=1;
 }else console.log("D1 database ID configured.");
}else{
 const id=process.argv[2]?.trim();
 if(!id||!uuid.test(id)||id===placeholder){
  console.error("Usage: npm run configure:d1 -- YOUR_REAL_DATABASE_UUID");process.exitCode=1;
 }else{
  binding.database_id=id;
  await writeFile(filename,JSON.stringify(config,null,2)+"\n");
  console.log("Configured DB binding for brightsteps_db. Check the database belongs to the intended Cloudflare account before deploying.");
 }
}
