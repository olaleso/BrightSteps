import {handleQuiz} from "./quiz-api";
interface Env { DB:D1Database; ASSETS:Fetcher }
export default {
 async fetch(request:Request, env:Env):Promise<Response>{
   const url=new URL(request.url);
   if(url.pathname==="/api/quiz"){
      if(request.method!=="POST")return new Response(JSON.stringify({error:"Method not allowed"}),{status:405,headers:{"content-type":"application/json","allow":"POST","cache-control":"no-store"}});
      return handleQuiz(request, env.DB);
   }
   if(url.pathname.startsWith("/api/"))return new Response("Not found",{status:404});
   return env.ASSETS.fetch(request);
 }
} satisfies ExportedHandler<Env>;
