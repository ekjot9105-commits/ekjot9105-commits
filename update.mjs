import { readFileSync, writeFileSync } from 'node:fs'

const user = 'ekjot9105-commits'
const headers = { Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN

async function get(path) {
  const response = await fetch('https://api.github.com/users/' + user + path, { headers })
  if (!response.ok) throw new Error('GitHub API returned ' + response.status)
  return response.json()
}

const profile = await get('')
const repos = []
for (let page = 1; ; page++) {
  const batch = await get('/repos?type=owner&sort=pushed&per_page=100&page=' + page)
  repos.push(...batch.filter(r => !r.private && !r.fork && r.name !== user))
  if (batch.length < 100) break
}


const projects = repos.filter(r => !r.archived && r.language)
import {worlds,tally} from './vote.mjs'
const url='https://github.com/'+user+'/'+user
const issues=[]
for(let page=1;;page++){
  const res=await fetch('https://api.github.com/repos/'+user+'/'+user+'/issues?state=all&sort=created&direction=asc&per_page=100&page='+page,{headers})
  if(!res.ok) throw Error('Votes unavailable '+res.status)
  const batch=await res.json()
  issues.push(...batch)
  if(batch.length<100) break
}
const log=tally(issues,new Date().toISOString().slice(0,10))
const location=log.at(-1)?.winner || 'Earth'
const planets=['Earth',...worlds]
const colors=['#61acff','#fc8056','#bfe7eb','#f2bf71']
const nodes=planets.map((w,i)=>{
  const c=colors[i],x=112+i*224,active=w===location
  return `<radialGradient id="p${i}" cx=".25" cy=".24" r=".79"><stop stop-color="#fff"/><stop offset=".33" stop-color="${c}"/><stop offset="1" stop-color="#0a1123"/></radialGradient>
  <g transform="translate(${x} 74)">
${active?'<circle r="46" stroke="#ff946d" fill="none" stroke-dasharray="4 5"/><path d="M-6 -63H6L0 -53Z" fill="#ff946d"/>':''}
  <circle r="${[32,25,18,29][i]}" fill="url(#p${i})"/>
  <text y="78" fill="${active?'#ff946d':'#e5edff'}">${w}</text></g>`
}).join('\n')
const counts=new Map()
for(const r of projects) counts.set(r.language,1+(counts.get(r.language)||0))
const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,4)
const chart=top.map(([lang,n],i)=>`<g transform="translate(42 ${232+i*40})"><text>${lang.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text><rect x="235" y="-14" width="515" height="12" fill="#172338"/><rect x="235" y="-14" width="${515*n/top[0][1]}" height="12" fill="${colors[i]}"/><text x="810" text-anchor="end">${n}</text></g>`).join('\n')
function svg(file,h,body){
  writeFileSync('assets/'+file+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="896" height="${h}" viewBox="0 0 896 ${h}">
<rect width="100%" height="100%" fill="#050b18"/>
<g font-family="monospace" font-size="22" fill="#e4edff">${body}</g></svg>\n`)
}
svg('route',180,`<path d="M112 74H784" stroke="#647798" stroke-dasharray="4 7"/><g text-anchor="middle">${nodes}</g>`)
const months=Array(12).fill(0)
const now=new Date()
for(const r of projects){
  const d=new Date(r.created_at)
  const index=11-(now.getUTCFullYear()-d.getUTCFullYear())*12-now.getUTCMonth()+d.getUTCMonth()
  if(index>=0 && index<12) months[index]++
}
const bars=months.map((n,i)=>{
  const h=n*70/Math.max(1,...months)
  const m=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-11+i,1)).toLocaleString('en',{month:'short',timeZone:'UTC'})
  return `<g transform="translate(${73+i*68} 139)" text-anchor="middle"><rect x="-22" y="-${h}" width="44" height="${h||1}" fill="#ff946d"/><text y="${-h-6}">${n}</text><text y="27" fill="#aac0db">${m}</text></g>`
}).join('')
svg('activity',385,`<text x="42" y="32" font-size="16" letter-spacing="2">PROJECTS CREATED   /   LAST 12 MONTHS</text>${bars}<path d="M42 191H850" stroke="#30405a"/>${chart}`)
const links=worlds.map(w=>'[Vote for '+w+']('+url+'/issues/new?title='+encodeURIComponent('BEYOND vote / '+w)+'&body=Destination%20selected.%20Submit%20without%20changing%20the%20title.)')
const snapshot=[
  '![Flight path · Current location '+location+'](assets/route.svg)',
  '**In orbit around '+location+'**　 /　 '+links.join('　 ·　 '),
  log.length?'[Flight log](flights.json) · '+log.slice(-3).reverse().map(x=>x.day+' → '+x.winner).join(' · '):'The first crew decides where we go.'
]
writeFileSync('flights.json',JSON.stringify(log,null,2)+'\n')
const activity=[
  '![Monthly project counts '+months.join(', ')+' · '+top.map(([l,n])=>l+' '+n).join(' · ')+'](assets/activity.svg)',
  'Monthly project starts and top primary languages across **'+projects.length+'** public projects with a detected language. Forks, archives and this profile are excluded.',
  '**Recently pushed**　 ·　 '+profile.public_repos+' public repositories overall',
  projects.slice(0,3).map(r=>'- '+r.pushed_at.slice(0,10)+'　['+r.name+']('+r.html_url+'/commits)').join('\n')
]
let file=readFileSync('README.md','utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
for(const [name,parts] of Object.entries({snapshot,activity})){
  const start='<!-- '+name+' -->', end='<!-- /'+name+' -->'
  if(!file.includes(start)||!file.includes(end)) throw Error('Missing '+name)
  file=file.split(start)[0]+start+'\n'+parts.join('\n\n')+'\n'+end+file.split(end)[1]
}
writeFileSync('README.md',file)
