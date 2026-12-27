import {writeFileSync} from 'node:fs'
const username='k5Ql5o8dGA'
const profile='https://leetcode.com/u/'+username+'/'
export async function practiceCard(label,coral,white,gray){
const query=`query($username:String!){
  matchedUser(username:$username){
    username
    submitStatsGlobal { acSubmissionNum {difficulty count} }
    userCalendar { streak totalActiveDays }
  }
  recentAcSubmissionList(username:$username,limit:10){title titleSlug}
}`
const response=await fetch('https://leetcode.com/graphql/',{
  method:'POST', headers:{'Content-Type':'application/json',Referer:profile},
  body:JSON.stringify({query,variables:{username}}),signal:AbortSignal.timeout(15000)
})
if(!response.ok) throw Error('LeetCode HTTP '+response.status)
const {data,errors}=await response.json()
if(errors?.length||data?.matchedUser?.username!==username) throw Error('LeetCode profile unavailable')
const {submitStatsGlobal,userCalendar}=data.matchedUser
const counts=Object.fromEntries(submitStatsGlobal.acSubmissionNum.map(x=>[x.difficulty,x.count]))
const levels=[counts.Easy,counts.Medium,counts.Hard]
const solved=counts.All
if(![...levels,solved,userCalendar.streak,userCalendar.totalActiveDays].every(n=>Number.isInteger(n)&&n>=0)
   ||solved!==levels.reduce((a,b)=>a+b,0)||!solved) throw Error('Incomplete LeetCode statistics')
const links=new Map()
for(const {title,titleSlug} of data.recentAcSubmissionList){
  if(!/^[a-z0-9-]+$/.test(titleSlug)) continue
  links.set(titleSlug,'['+title.replace(/[<>\[\]|]/g,'')+'](https://leetcode.com/problems/'+titleSlug+'/)')
  if(links.size===3)break
}
let card='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="270" viewBox="0 0 1000 270"><rect width="1000" height="270" rx="22" fill="#091528"/><g font-family="Arial,sans-serif">'
let offset=0
levels.forEach((n,i)=>{
  const pct=100*n/(solved||1),color=['#77e1c3','#ffb06b','#c4a4ff'][i]
  card+='<circle cx="143" cy="135" r="95" transform="rotate(-90 143 135)" fill="none" stroke="'+color+'" stroke-width="16" pathLength="100" stroke-dasharray="'+Math.max(0,pct-.6)+' 100" stroke-dashoffset="-'+offset+'"/>'
  offset+=pct
  card+=label(300+205*i,105,n,44,color)+label(300+205*i,140,['Easy','Medium','Hard'][i],23,gray)
})
card+=label(143,140,solved,54,white,'middle')+label(143,171,'solved',20,gray,'middle')
card+=label(300,43,'LEETCODE   /   '+username,18,coral)
card+=label(300,204,userCalendar.streak+' day streak     /     '+userCalendar.totalActiveDays+' active days',25)
card+=label(300,241,'LeetCode calendar   ·   Updated '+new Date().toISOString().slice(0,10),18,gray)
writeFileSync('assets/practice.svg',card+'</g></svg>\n')
return [
  '[!['+solved+' solved on LeetCode · '+levels.join(' / ')+' easy, medium, hard](assets/practice.svg)]('+profile+')',
  '**[LeetCode · '+username+']('+profile+')**',
  links.size?'Recent accepted problems　'+[...links.values()].join(' · '):''
]
}
