export const worlds = ['Mars','Europa','Titan']
export function tally(issues,today){
  const days = new Map()
  for(const issue of issues.sort((a,b)=>a.number-b.number)){
    if(issue.pull_request || issue.user?.type !== 'User') continue
    const destination = worlds.find(w=>issue.title==='BEYOND vote / '+w)
    if(!destination) continue
    const day=issue.created_at.slice(0,10)
    if(!days.has(day)) days.set(day,new Map())
    days.get(day).set(issue.user.id,{destination,number:issue.number})
  }
  const log=[]
  for(const [day,users] of days){
    if(day>=today) continue
    const scores=new Map()
    let winner,high=0
    for(const {destination} of [...users.values()].sort((a,b)=>a.number-b.number)){
      const n=(scores.get(destination)||0)+1
      scores.set(destination,n)
      if(n>high){high=n;winner=destination}
    }
    log.push({day,winner,votes:users.size})
  }
  return log
}
