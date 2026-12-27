import {readFileSync,writeFileSync} from 'node:fs'
const user='ekjot9105-commits'
const headers={'User-Agent':'BEYOND-profile'}
if(process.env.GITHUB_TOKEN) headers.Authorization='Bearer '+process.env.GITHUB_TOKEN
async function api(path){
  const r=await fetch('https://api.github.com/'+path,{headers})
  if(!r.ok) throw Error(path+' '+r.status)
  return r.json()
}
const calendar=await fetch('https://github.com/users/'+user+'/contributions',{headers:{'Accept-Language':'en-US'}})
if(!calendar.ok)throw Error('Calendar '+calendar.status)
const html=await calendar.text()
const counts=new Map()
for(const [,id,n] of html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-[^"]+)"[^>]*>(No|[\d,]+) contributions? on /g)){
  counts.set(id,n==='No'?0:Number(n.replaceAll(',','')))
}
const days=[]
for(const [cell] of html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)){
  const date=cell.match(/data-date="([^"]+)"/)[1]
  const id=cell.match(/id="([^"]+)"/)?.[1]
  if(counts.has(id)) days.push({date,n:counts.get(id)})
}
days.sort((a,b)=>a.date.localeCompare(b.date))
if(days.length<365 || days.length!==counts.size) throw Error('Incomplete contribution calendar: '+days.length)
const sum=arr=>arr.reduce((a,b)=>a+b,0)
const year=days.slice(-365)
const total=sum(year.map(d=>d.n))
const recentDays=year.slice(-26*7)
const weeks=Array.from({length:26},(_,i)=>sum(recentDays.slice(i*7,(i+1)*7).map(d=>d.n)))
const peak=Math.max(...weeks)
const repoList=[]
for(let page=1;;page++){
  const batch=await api('users/'+user+'/repos?type=owner&per_page=100&sort=pushed&page='+page)
  repoList.push(...batch.filter(r=>!r.fork&&!r.private&&r.name!==user))
  if(batch.length<100)break
}
const bytes=new Map()
for(const r of repoList){
  if(!r.size)continue
  const langs=await api('repos/'+r.full_name+'/languages')
  for(const [l,n] of Object.entries(langs))bytes.set(l,(bytes.get(l)||0)+n)
}
const languages=[...bytes].sort((a,b)=>b[1]-a[1])
const size=sum([...bytes.values()])
if(!size)throw Error('No languages')
if(languages.length>6)languages.push(['Other',sum(languages.splice(5).map(pair=>pair[1]))])
const merged=await api('search/issues?q=author:'+user+'+is:pr+is:merged+-user:'+user+'&sort=updated&order=desc&per_page=100')
if(merged.incomplete_results)throw Error('Incomplete PR search')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const coral='#ff936e',ice='#92dfff',white='#f5f9ff',gray='#adbfd6'
function label(x,y,t,px=20,color=white,anchor='start'){
 return `<text x="${x}" y="${y}" font-size="${px}" fill="${color}" text-anchor="${anchor}">${esc(t)}</text>`
}
const palette=[coral,ice,'#b0a0ff','#ffd482','#5ed6b6','#92a2bd']
let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 570" width="1000" height="570">
<defs><linearGradient id="bg" x2="1" y2=".6"><stop stop-color="#112440"/><stop offset="1" stop-color="#040915"/></linearGradient>
<linearGradient id="bar" x2="0" y2="1"><stop stop-color="#a1e6ff"/><stop offset="1" stop-color="#3375c4"/></linearGradient></defs>
<rect width="1000" height="570" rx="24" fill="url(#bg)"/>
<g font-family="Arial,sans-serif">
<g fill="none" stroke="#86caff" opacity=".17" transform="translate(851 18) rotate(-25)">
<ellipse rx="242" ry="72"/><ellipse rx="304" ry="94"/><ellipse rx="360" ry="116"/></g>
<circle cx="903" cy="89" r="5" fill="#ff936e"/>
`
svg+=label(42,47,'B E Y O N D    /    CONTRIBUTIONS',18,coral)+label(958,47,year[0].date+'   —   '+year.at(-1).date,18,gray,'end')
for(const [i,[value,title]] of [[total,'Contributions'],[year.filter(d=>d.n).length,'Active days'],[sum(weeks.slice(-4)),'Last 28 days'],[repoList.length,'Public projects']].entries()){
 svg+=label(42+i*240,120,value.toLocaleString('en-US'),51)+label(44+i*240,153,title,21,gray)
}
svg+='<path d="M42 186H958M42 388H958" stroke="#32465d"/>'
svg+=label(42,227,'Weekly activity',25)+label(958,227,'26 weeks    /    Peak '+peak,20,coral,'end')
weeks.forEach((n,i)=>{
 const h=Math.max(3,112*n/(peak||1))
 svg+=`<rect x="${44+i*35.5}" y="${365-h}" width="24" height="${h}" rx="4" fill="${!n?'#31415a':n===peak?coral:'url(#bar)'}"><title>${n} contributions</title></rect>`
})
svg+=label(42,429,'Languages',25)+label(958,429,'Share of code by bytes',19,gray,'end')
let x=42
languages.forEach(([l,n],i)=>{
 const w=n/size*916
 svg+=`<rect x="${x}" y="450" width="${w}" height="12" fill="${palette[i]}"/>`
 x+=w
 const col=42+(i%3)*314,row=503+Math.floor(i/3)*38
 svg+=`<circle cx="${col+6}" cy="${row-7}" r="6" fill="${palette[i]}"/>`+label(col+24,row,l,21)+label(col+277,row,(100*n/size).toFixed(1)+'%',21,palette[i],'end')
})
writeFileSync('assets/activity.svg',svg+'</g></svg>\n')
const alt=total+' contributions in 365 days. '+languages.map(([l,n])=>l+' '+(100*n/size).toFixed(1)+'%').join(', ')
const activity=[
  '!['+alt+'](assets/activity.svg)',
  '<sub>Public project counts and language shares exclude forks and this profile.</sub>',
  '**Recently updated**　'+repoList.filter(r=>r.language&&!r.archived).slice(0,3).map(r=>'['+r.name+']('+r.html_url+')').join(' · ')
]
function streaks(dates) {
  let run=0,best=0
  for(const {date} of year){
    run=dates.has(date)?run+1:0
    best=Math.max(run,best)
  }
  return [run,best]
}
const [current,best]=streaks(new Set(year.filter(d=>d.n).map(d=>d.date)))
const repo='repos/'+user+'/ekjotleetcode'
const stats=JSON.parse(Buffer.from((await api(repo+'/contents/stats.json')).content,'base64').toString()).leetcode
const levels=['easy','medium','hard'].map(k=>stats[k])
if(!levels.every(Number.isInteger))throw Error('Invalid LeetHub totals')
const uploads=[]
for(let page=1;;page++){
  const commits=await api(repo+'/commits?since='+year[0].date+'T00:00:00Z&per_page=100&page='+page)
  uploads.push(...commits.filter(c=>/^Time:.*LeetHub/i.test(c.commit.message)))
  if(commits.length<100)break
}
const [practice,record]=streaks(new Set(uploads.map(c=>c.commit.author.date.slice(0,10))))
const recent=[]
for(const c of uploads.slice(0,8)){
  const change=await api(repo+'/commits/'+c.sha)
  const folder=change.files.find(f=>/^\d+-[\w-]+\//.test(f.filename))?.filename.split('/')[0]
  if(!folder||recent.includes(folder))continue
  recent.push(folder)
  if(recent.length===3)break
}
const solved=sum(levels)
let card='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="270" viewBox="0 0 1000 270"><rect width="1000" height="270" rx="22" fill="#091528"/><g font-family="Arial,sans-serif">'
let offset=0
levels.forEach((n,i)=>{
  const pct=100*n/(solved||1),color=['#77e1c3','#ffb06b','#c4a4ff'][i]
  card+='<circle cx="143" cy="135" r="95" transform="rotate(-90 143 135)" fill="none" stroke="'+color+'" stroke-width="16" pathLength="100" stroke-dasharray="'+Math.max(0,pct-.6)+' 100" stroke-dashoffset="-'+offset+'"/>'
  offset+=pct
  card+=label(300+205*i,105,n,44,color)+label(300+205*i,140,['Easy','Medium','Hard'][i],23,gray)
})
card+=label(143,140,solved,54,white,'middle')+label(143,171,'synced',20,gray,'middle')
card+=label(300,43,'LEETCODE   /   SOLUTION ARCHIVE',18,coral)
card+=label(300,204,'Upload streak   '+practice+'d     /     Best   '+record+'d',25)+label(300,241,'LeetHub uploads · last 365 days · UTC',18,gray)
writeFileSync('assets/practice.svg',card+'</g></svg>\n')
const solutions=[
  '[!['+solved+' synced solutions · '+levels.join(' / ')+' easy, medium, hard · '+practice+' day streak](assets/practice.svg)](https://github.com/'+user+'/ekjotleetcode)',
  recent.length?'**Recent solutions**　'+recent.map(f=>'['+f.replace(/^\d+-/,'').replaceAll('-',' ').replace(/^./,s=>s.toUpperCase())+'](https://github.com/'+user+'/ekjotleetcode/tree/HEAD/'+f+')').join(' · '):''
]
const titles=new Map([[878,'PDF evaluation'],[873,'Teacher account provisioning'],[877,'Assessment modes'],[864,'Contributor onboarding']])
const rows=merged.items.filter(p=>p.pull_request?.merged_at).sort((a,b)=>b.pull_request.merged_at.localeCompare(a.pull_request.merged_at)).slice(0,5).map(p=>{
  const project=p.repository_url.split('/').slice(-2).join('/')
  const title=project==='vicharanashala/fln'&&titles.has(p.number)?titles.get(p.number):p.title
  const safe=esc(title).replace(/[^\p{L}\p{N} .,():+–—-]/gu,' ').slice(0,95)
  return '| '+p.pull_request.merged_at.slice(0,10)+' | ['+project+' #'+p.number+']('+p.html_url+') | '+safe+' |'
})
const prs=['['+merged.total_count+' merged pull requests outside my own repositories](https://github.com/search?q=author%3A'+user+'+is%3Apr+is%3Amerged+-user%3A'+user+'&type=pullrequests)', ['| Merged | Pull request | Change |','| --- | --- | --- |',...rows].join('\n')]
activity.splice(1,0,'**GitHub streak**　'+current+' days through '+year.at(-1).date+'　 ·　 Best in the past year **'+best+' days**')
let file=readFileSync('README.md','utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
for(const [name,parts] of Object.entries({activity,prs,solutions})){
  const start='<!-- '+name+' -->',end='<!-- /'+name+' -->'
  if(!file.includes(start)||!file.includes(end))throw Error('Missing '+name)
  file=file.split(start)[0]+start+'\n'+parts.filter(Boolean).join('\n\n')+'\n'+end+file.split(end)[1]
}
writeFileSync('README.md',file)
