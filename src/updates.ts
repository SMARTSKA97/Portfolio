import {execFileSync} from 'node:child_process'
import settings from './updates.json'

export const changes = [...settings.changes].sort((a,b)=>b.date.localeCompare(a.date))
export const sections = settings.sections
export const evolving = settings.evolving && Object.values(sections).some(Boolean)
export const formatDay = (day:string)=>new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{
  day:'numeric',month:'short',year:'numeric',timeZone:'UTC'
})

function latestCommit(){
  try {
    const stamp=execFileSync('git',['log','-1','--format=%cI','--','src','public','resume.tex'],{
      encoding:'utf8',stdio:['ignore','pipe','ignore']
    }).trim()
    if(stamp)return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date(stamp))
  } catch {
    // Some static builds run without the repository history.
  }
  return ''
}
export const updated=[latestCommit(),changes[0]?.date || ''].sort().pop()
