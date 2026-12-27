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

const counts = new Map()
for (const {language} of repos) {
  if (language) counts.set(language, (counts.get(language) || 0) + 1)
}
const languages = [...counts].sort((a,b) => b[1] - a[1]).slice(0,5)
const rows = repos.filter(r => !r.archived && r.language).slice(0,4)
  .map(r => `| [${r.name}](${r.html_url}) | ${r.language} | ${r.pushed_at.slice(0,10)} |`)
const snapshot = [
  '### Recently updated projects', '',
  '| Project | Main language | Last push (UTC) |', '| --- | --- | --- |', ...rows, '',
  '### On GitHub', '',
  `Public repositories **${profile.public_repos}** · Stars on original projects **${repos.reduce((n,r) => n + r.stargazers_count, 0)}** · Followers **${profile.followers}**`, '',
  'Most common primary languages · ' + languages.map(([name,n]) => `**${name}** (${n})`).join(' · ')
].join('\n')
const file = readFileSync('README.md','utf8').replaceAll('\r\n','\n')
const pattern = /<!-- snapshot -->[\s\S]*?<!-- \/snapshot -->/
if (!pattern.test(file)) throw new Error('Missing README markers')
writeFileSync('README.md', file.replace(pattern, () => '<!-- snapshot -->\n' + snapshot + '\n<!-- /snapshot -->'))
