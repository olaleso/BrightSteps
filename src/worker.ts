import {handleQuiz} from "./quiz-api";
import {handleAdmin,type AdminEnv} from "./admin-api";
interface Env extends AdminEnv { ASSETS:Fetcher }
export default {
 async fetch(request:Request, env:Env):Promise<Response>{
   const url=new URL(request.url);
   if(url.pathname.startsWith('/api/admin/'))return handleAdmin(request,env);
   if(url.pathname==='/admin'||url.pathname==='/admin/'){
      if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
      const shell=new URL('/',url);
      const asset=await env.ASSETS.fetch(new Request(shell,request));
      const headers=new Headers(asset.headers);
      headers.set('Cache-Control','private, no-store');
      headers.set('X-Robots-Tag','noindex, nofollow');
      headers.set('X-Content-Type-Options','nosniff');
      headers.set('Referrer-Policy','no-referrer');
      headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
      headers.set('X-Frame-Options','DENY');
      return new Response(asset.body,{status:asset.status,headers});
   }
   if(url.pathname==="/api/quiz"){
      if(request.method!=="POST")return new Response(JSON.stringify({error:"Method not allowed"}),{status:405,headers:{"content-type":"application/json","allow":"POST","cache-control":"no-store"}});
      return handleQuiz(request, env.DB);
   }
   if(url.pathname.startsWith("/api/"))return new Response("Not found",{status:404});
   return env.ASSETS.fetch(request);
 }
} satisfies ExportedHandler<Env>;
