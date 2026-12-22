import test from 'node:test'
import assert from 'node:assert/strict'
import {parseFeed} from './article-feed.mjs'
import {publishedFeeds} from '../src/publications.js'

test('newest first including same-day releases, with duplicates and future posts excluded',()=>{
 const post=(slug,hour)=>`<item><title><![CDATA[${slug}]]></title><link>https://example.org/journal/${slug}/</link><pubDate>2026-12-22T${hour}:00:00Z</pubDate></item>`
 const xml='<rss><channel>'+post('first',10)+post('next',12)+post('next',12)+post('future',15)+'</channel></rss>'
 const items=parseFeed(xml,'https://portfolio.test','/journal/',Date.parse('2026-12-22T13:00:00Z'))
 assert.deepEqual(items.map(i=>i.title),['next','first'])
 assert.equal(items[0].url,'https://portfolio.test/journal/next/')
})
test('Daily Deploy returns automatically with only new articles',()=>{
 const old={date:'2026-12-15'},fresh={date:'2026-12-23'}
 const blog={name:'Ultra Yatra',items:[old]},journal={name:'Daily Deploy',items:[old]}
 assert.deepEqual(publishedFeeds([blog,journal]),[blog])
 journal.items.unshift(fresh)
 assert.deepEqual(publishedFeeds([blog,journal]),[blog,{...journal,items:[fresh]}])
})
