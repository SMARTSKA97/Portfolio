const notes=import.meta.glob('./credential-skills/*.md',{eager:true,query:'?raw',import:'default'}) as Record<string,string>
function extra(id:string){
 return (notes['./credential-skills/'+id+'.md']||'').split('\n').filter(s=>s.trimStart().startsWith('- ')).map(s=>s.trim().slice(2).trim()).filter(Boolean)
}
export function skillsFor(id:string, skills:string[]=[]){
 return [...new Set([...skills,...extra(id)])]
}
