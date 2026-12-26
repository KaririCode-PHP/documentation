import { PORTAL_URL } from '../site-identity.mjs';

export function localTarget(href,source){
  if(typeof href!=='string'||!href.trim()||/^(?:mailto:|tel:|javascript:|data:)/i.test(href))return null;
  const origin=new URL(PORTAL_URL).origin;
  let url;
  try{url=new URL(href,origin+source)}catch{return null}
  if(url.origin!==origin)return null;
  let path,fragment;
  try{path=decodeURIComponent(url.pathname);fragment=decodeURIComponent(url.hash.slice(1))}catch{return {invalid:true}}
  if(/[\\\u0000-\u001f]/.test(path)||path.split('/').some(p=>p==='.'||p==='..'))return {invalid:true};
  return {path,fragment};
}
export function evaluateBudgets(inventory,budget){
  const html=inventory.files.filter(f=>f.path.endsWith('.html'));
  const largest=html.reduce((a,b)=>b.size>a.size?b:a,{path:'',size:0});
  const issues=[];
  if(inventory.totalBytes>budget.maxSiteBytes)issues.push('Site exceeds byte budget');
  if(largest.size>budget.maxHtmlBytes)issues.push('HTML exceeds byte budget: '+largest.path);
  return {passed:!issues.length,totalBytes:inventory.totalBytes,largestHtml:largest,issues};
}
