import sharp from 'sharp'
import p from '../profile.json'
export async function GET(){
 const lines=Array.from({length:30},(_,i)=>'<path d="M400 '+(600+i*10)+' Q900 '+(30+i*12)+' 1260 '+(280+i*13)+'" fill="none" stroke="#b9ed74"/>').join('')
 const name=p.name.replaceAll('&','&amp;').replaceAll('<','&lt;')
 const svg='<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0c0d0e"/>'+lines+'<g font-family="sans-serif"><text x="74" y="110" fill="#b9ed74" font-size="40">ska97.</text><text x="70" y="270" fill="white" font-size="86">'+name+'</text><text x="74" y="360" fill="#ccc" font-size="36">Full-stack developer · Kolkata</text></g></svg>'
 return new Response(new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer()),{headers:{'Content-Type':'image/png'}})
}