// Only these public labels can enter reports. Add campaign slugs before sharing new links.
export const campaigns=['portfolio_launch','portfolio_update','athlete_dashboard','homelab','visitor_analytics']
export const media=['social','organic','referral','email','qr','cpc','paid_social','profile','post','print']
const platforms=[
 ['LinkedIn','linkedin.com','lnkd.in'],['GitHub','github.com'],['Instagram','instagram.com'],
 ['WhatsApp','whatsapp.com','wa.me'],['Facebook','facebook.com','fb.com'],['X','x.com','twitter.com','t.co'],
 ['Reddit','reddit.com'],['YouTube','youtube.com','youtu.be'],['Telegram','telegram.org','t.me'],
 ['Google','google.com','google.co.in'],['Bing','bing.com'],['DuckDuckGo','duckduckgo.com']
]
export const sources=[...platforms.map(([name])=>name),'Direct','Search','Social','Referral','Internal','Resume','Email','Newsletter','Other']
export const hosts=platforms.flatMap(([, ...domains])=>domains)
export function channelFor(name){
 if(['LinkedIn','Instagram','WhatsApp','Facebook','X','Reddit','YouTube','Telegram'].includes(name))return 'Social'
 if(['Google','Bing','DuckDuckGo'].includes(name))return 'Search'
 if(['GitHub','Resume'].includes(name))return 'Referral'
 return name
}
export function attribution(url,referrer){
 const param=name=>(url.searchParams.get('utm_'+name)||'').trim().toLowerCase()
 const tag=param('source')
 const ref=referrer?new URL(referrer):null
 const host=ref?.hostname||''
 const match=hosts.find(domain=>host===domain||host.endsWith('.'+domain))
 const inferred=!ref?'Direct':ref.origin===url.origin?'Internal':platforms.find(row=>row.includes(match))?.[0]||'Referral'
 const source=tag?(sources.find(name=>name.toLowerCase()===tag)||'Other'):inferred
 const medium=param('medium'),campaign=param('campaign')
 return {source,host:match||'',medium:medium?(media.includes(medium)?medium:'other'):'',
  campaign:campaign?(campaigns.includes(campaign)?campaign:'other'):'',tagged:!!(tag||medium||campaign)}
}
