import React from "react";
import { createRoot } from "react-dom/client";
import App from "../app/page";
import "../app/globals.css";
const root=createRoot(document.getElementById("root")!);
if(location.pathname==='/admin'||location.pathname==='/admin/'){
 document.title='BrightSteps | Administrator';
 import('../app/admin').then(({default:Admin})=>root.render(<Admin/>)).catch(()=>root.render(<p>Unable to load administration. Please refresh.</p>));
}else root.render(<App />);
