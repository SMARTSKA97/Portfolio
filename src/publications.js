// Keep the pre-relaunch Daily Deploy archive out of both article lists.
export function publishedFeeds(feeds){
 return feeds.map(feed=>({
  ...feed,
  items:feed.items.filter(item=>feed.name!=='Daily Deploy'||item.date>='2026-12-22')
 })).filter(feed=>feed.items.length)
}
