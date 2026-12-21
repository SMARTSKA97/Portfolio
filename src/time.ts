export function months(start:string,end:string){
 const index=(d:Date)=>12*d.getUTCFullYear()+d.getUTCMonth()
 const date=(s:string)=>index(new Date('1 '+s+' UTC'))
 return (end==='Present'?index(new Date()):date(end)+1)-date(start)
}
export function duration(start:string,end:string){
 const n=months(start,end)
 return [n>=12?Math.floor(n/12)+' yr':'',n%12?n%12+' mo':''].filter(Boolean).join(' ')||'Started this month'
}