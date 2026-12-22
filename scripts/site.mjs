export const site=new URL(process.env.SITE_URL||'https://ska97homelab.uk').origin
if(!site.startsWith('https://')||['localhost','127.0.0.1','[::1]'].includes(new URL(site).hostname)){
 throw Error('SITE_URL must be a public HTTPS origin')
}
