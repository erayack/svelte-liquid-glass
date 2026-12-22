import { readdirSync, readFileSync } from 'node:fs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const skill = 'skills/svelte-liquid-glass/SKILL.md'
const names = readdirSync(new URL('./examples/', import.meta.url))
  .filter(name => name.endsWith('.svelte')).sort()
const examples = new Map(names.map(name => ['examples/' + name.toLowerCase(), 'examples/' + name]))

function resource(path) {
  if (examples.has(path)) return read(examples.get(path))
  if (path === skill) return read('.agents/' + skill)
  if (path === 'llms.txt') return [
    '# Svelte Liquid Glass', '', '> Svelte Liquid Glass 0.3.0: glass(), glare() and motion() attachments for Svelte 5.29+. The examples are standalone, not library exports.',
    '', '## Documentation', '- [Guide and source](/llms-full.txt)', '- [Agent skill](/' + skill + ')',
    '', '## Examples', ...Array.from(examples, ([url, file]) => '- [' + file.slice(9) + '](/' + url + ')'), ''
  ].join('\n')
  if (path === 'llms-full.txt') return [
    read('library/README.md'), resource(skill), '## Standalone gallery examples (not package exports)',
    ...Array.from(examples.values(), file => '### ' + file + '\n\n```svelte\n' + read(file).trimEnd() + '\n```')
  ].join('\n\n')
}

export function siteResources() {
  return {
    name: 'gallery-resources',
    transformIndexHtml(html) {
      return html.replace('{{exampleCount}}', String(examples.size))
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = resource(req.url.slice(1))
        if (body === undefined) return next()
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(body)
      })
    },
    generateBundle() {
      for (const fileName of ['llms.txt', 'llms-full.txt', skill, ...examples.keys()]) {
        this.emitFile({ type: 'asset', fileName, source: resource(fileName) })
      }
    }
  }
}
