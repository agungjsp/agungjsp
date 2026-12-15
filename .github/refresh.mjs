import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

function get(url) {
  return execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '30',
    '-A', 'OpenAI File Downloader, XaiImageApiFetch/1.0', url], {encoding: 'utf8'})
}

const calendar = get('https://github.com/users/agungjsp/contributions')
const days = [...calendar.matchAll(/data-date="(\d{4}-\d\d-\d\d)"[^>]*data-level="([0-4])"/g)]
  .map(([, date, level]) => ({date, level})).sort((a,b) => a.date.localeCompare(b.date))
if (days.length < 350 || days.length > 378) throw Error('Unexpected contribution calendar')

const columns = Math.ceil(days.length / 7)
const route = []
const cells = []
for (let y = 0; y < 7; y++) {
  for (let step = 0; step < columns; step++) {
    const x = y % 2 ? columns - step - 1 : step
    const day = days[x * 7 + y]
    const pos = [x * 16 + 8, y * 16 + 8]
    route.push(pos.join(' '))
    if (!day) continue
    const delay = (route.length - 1) * 80
    cells.push(`<rect x="${pos[0]-6}" y="${pos[1]-6}" width="12" height="12" rx="3" class="l${day.level}"${day.level === '0' ? '' : ` style="animation-delay:${delay}ms"`}/>`)
  }
}
const duration = (route.length - 1) * 80
const segments = Array.from({length: 9}, (_, i) =>
  `<circle r="${7-i*.38}" style="animation-delay:${i*80}ms" opacity="${1-i*.055}"/>`).reverse()
writeFileSync('art/snake.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns*16} 112" width="${columns*16}" height="112">
<title>Public contribution calendar, ${days[0].date} to ${days.at(-1).date}</title>
<style>
svg{--empty:#edeaf3} @media(prefers-color-scheme:dark){svg{--empty:#28293e}}
rect{fill:var(--tone)}.l0{fill:var(--empty)}.l1{--tone:#c2b3da}.l2{--tone:#9580bc}.l3{--tone:#705795}.l4{--tone:#503969}
g{display:none;fill:#fa8756}
@media(prefers-reduced-motion:no-preference){
  g{display:inline}
  circle{offset-path:path("M${route.join(' L')}");animation:travel ${duration}ms linear infinite both}
  rect:not(.l0){animation:eat ${duration}ms linear infinite}
}
@keyframes travel{to{offset-distance:100%}}
@keyframes eat{0%,30%{fill:var(--empty)}33%,100%{fill:var(--tone)}}
</style>
${cells.join('\n')}
<g>${segments.join('')}<circle r="1.6" cy="-2" fill="#392b54"/><circle r="1.6" cy="2" fill="#392b54"/></g>
</svg>\n`)

const articles = JSON.parse(get('https://dev.to/api/articles?username=agungjsp&per_page=3'))
const links = articles.filter(a => /^https:\/\/dev\.to\/agungjsp\/[\w-]+$/.test(a.url))
  .map(a => `- [${a.title.replace(/[\\[\]<>]/g, '')}](${a.url}) · ${a.published_at.slice(0,4)}`)
if (links.length) {
  const readme = readFileSync('README.md', 'utf8')
  writeFileSync('README.md', readme.replace(/<!-- writing -->[\s\S]*?<!-- end -->/,
    () => ['<!-- writing -->', ...links, '<!-- end -->'].join('\n')))
}
