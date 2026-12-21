import {Parser} from 'htmlparser2'
import {icons as brands} from '@iconify-json/simple-icons'
import {icons as dev} from '@iconify-json/devicon-plain'
import {icons as symbols} from '@iconify-json/lucide'

const names: Record<string,string> = {
  OpenWrt:'openwrt',Portainer:'portainer',Tailscale:'tailscale',AdGuard:'adguard',MinIO:'database',R2:'cloudflare',Atlassian:'atlassian', HackerRank:'hackerrank', JavaScript:'javascript', Hangfire:'clock', '.NET API':'dotnet', Angular:'angular', TypeScript:'typescript', RxJS:'rxjs', HTML:'html5', CSS:'css', Astro:'astro',
  'C#':'csharp', '.NET Core':'dotnet', 'REST APIs':'cable', 'Entity Framework Core':'entityframeworkcore',
  'EF Core':'entityframeworkcore', SignalR:'radio', RabbitMQ:'rabbitmq', PostgreSQL:'postgresql',
  Redis:'redis', Flyway:'flyway', Docker:'docker', 'Docker Compose':'docker', Render:'render',
  Cloudflare:'cloudflare', cloudflared:'cloudflare', 'Cloudflare Pages':'cloudflarepages',
  Neon:'neon', Upstash:'upstash', xUnit:'test-tube', Cypress:'cypress', 'GitHub Actions':'githubactions',
  Git:'git', GitHub:'github', LinkedIn:'linkedin', Postman:'postman', Swagger:'swagger', Jira:'jira',
  Notion:'notion', Brevo:'brevo', Immich:'immich', Paperless:'paperlessngx', StirlingPDF:'file-text',
  Forgejo:'forgejo', 'Uptime Kuma':'uptimekuma', Arduino:'arduino', Android:'android', Zwift:'bike',
  jsPDF:'file-text', PDFsharp:'file-text', 'ngx-translate':'languages', 'CDAC e-Sign':'pen-line',
  SQL:'database', Vaultwarden:'vaultwarden', Linux:'linux', Python:'python'
}
const pattern = new RegExp('(?<![\\w@/])(' + Object.keys(names).sort((a,b)=>b.length-a.length)
  .map(name=>name.replaceAll('.', '\\.')).join('|') + ')(?![\\w@/])','g')

export function icon(label:string) {
  const key=names[label]
  const svg=brands.icons[key] || dev.icons[key] || symbols.icons[key]
  if (!svg) throw Error('Missing icon for '+label)
  const set=brands.icons[key]?brands:dev.icons[key]?dev:symbols
  return '<svg class="tool-icon" aria-hidden="true" viewBox="0 0 '+(svg.width??set.width??24)+' '+(svg.height??set.height??24)+'" fill="currentColor">'+svg.body+'</svg>'
}

// Insert only in visible text, preserving Astro markup and escaped attributes.
export function decorate(html:string) {
  let offset=0, out='', skip=0
  const excluded=new Set(['svg','script','style','code','pre','textarea','iframe','option','textarea'])
  const parser=new Parser({
    onopentag(name){if(excluded.has(name)) skip++},
    onclosetag(name){if(excluded.has(name)) skip--},
    ontext(text){
      if(skip) return
      const replacement=text.replace(pattern,label=>icon(label)+'&nbsp;'+label)
      if(replacement===text) return
      out+=html.slice(offset,parser.startIndex)+replacement
      offset=parser.endIndex+1
    }
  },{decodeEntities:false})
  parser.end(html)
  return out+html.slice(offset)
}
