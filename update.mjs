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
const latest = projects.slice(0, 4)
const groups = new Map()
for (const repo of projects) {
  if (!groups.has(repo.language)) groups.set(repo.language, [])
  groups.get(repo.language).push(repo)
}
const bands = [...groups].sort(([a,x],[b,y]) => y.length-x.length || a.localeCompare(b))
if (bands.length > 5) bands.push(['Other', bands.splice(4).flatMap(([,list]) => list)])
const colors = ['#ff956c','#93cfff','#ceb1ff','#77e5cd','#ffe2ad']
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let chart = ''
for (const [i,[name,list]] of bands.entries()) {
  const color = colors[i]
  const radius = 42 + i * 84 / Math.max(1,bands.length-1)
  const y = 110 + 34*i
  chart += `<circle r="${radius}" fill="none" stroke="${color}" stroke-opacity=".34"/>
    <g transform="translate(251 ${y-145})" fill="${color}">
    <circle r="5"/><text x="18" y="6">${escape(name)}</text><text x="302" y="6" text-anchor="end">${list.length}</text></g><g class="orbit" style="animation-duration:${65+i*25}s">\n`
  list.sort((a,b) => a.id-b.id).forEach((repo,j) => {
    const angle = 2*Math.PI*j/list.length + i*2.4 + .45
    const x = (radius*Math.cos(angle)).toFixed(2)
    const y = (radius*Math.sin(angle)).toFixed(2)
    chart += `<g transform="translate(${x} ${y})"><title>${escape(repo.name)}</title>
${repo===latest[0] ? '<circle class="ping" r="11" stroke="white" fill="none"/>' : ''}
      <circle r="5" fill="${color}"/></g>\n`
  })
  chart += '</g>'
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="290" viewBox="0 0 900 290">
<style>@media(prefers-reduced-motion:no-preference){.orbit{animation:spin linear infinite}.ping{animation:p 2s infinite}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes p{50%{opacity:.28}}</style>
<defs><radialGradient id="sun"><stop stop-color="#fffde3"/><stop offset=".23" stop-color="#ffa563"/><stop offset=".25" stop-color="#ff612e" stop-opacity=".5"/><stop offset="1" stop-color="#ff612e" stop-opacity="0"/></radialGradient>
<pattern id="dust" width="139" height="97" patternUnits="userSpaceOnUse" fill="#89bcff" opacity=".44"><circle cx="26" cy="17" r="1"/><circle cx="92" cy="71" r=".7"/><circle cx="56" cy="39" r=".55"/></pattern></defs>
<rect width="900" height="290" fill="#050a17"/><rect width="900" height="290" fill="url(#dust)"/>
<g font-family="monospace" font-size="19" fill="#f6f8ff">
<g transform="translate(223 145)"><circle r="48" fill="url(#sun)"/>
${chart}</g>
<text x="470" y="58" font-size="16" letter-spacing="3" fill="#bccfe9">PRIMARY LANGUAGE</text>
<path stroke="#334359" d="M470 74H780"/>
</g></svg>`
writeFileSync('orbits-still.svg', svg.replace(/<style>.*?<\/style>/,'') + '\n')
writeFileSync('orbits.svg', svg + '\n')
const snapshot = [
  `<a href="https://github.com/${user}?tab=repositories"><picture><source media="(prefers-reduced-motion: reduce)" srcset="orbits-still.svg"><img width="100%" src="orbits.svg" alt="${bands.map(([name,list]) => name+' '+list.length).join(' · ')}"></picture></a>`, '',
  'Each dot represents a public, non-archived project with a primary language. Forks are excluded. The white ring marks the latest push.', '',
  '**Latest pushes**', '',
  ...latest.map(r => `- \`${r.pushed_at.slice(0,10)}\`　[${r.name}](${r.html_url})`), '',
  `Public repositories **${profile.public_repos}** · Stars on original projects **${repos.reduce((n,r) => n + r.stargazers_count, 0)}** · Followers **${profile.followers}**`, ''
].join('\n')
const file = readFileSync('README.md','utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const pattern = /<!-- snapshot -->[\s\S]*?<!-- \/snapshot -->/
if (!pattern.test(file)) throw new Error('Missing README markers')
writeFileSync('README.md', file.replace(pattern, () => '<!-- snapshot -->\n' + snapshot + '\n<!-- /snapshot -->'))
