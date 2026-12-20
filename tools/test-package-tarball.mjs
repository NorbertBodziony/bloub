import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rootPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const temporary = mkdtempSync(join(tmpdir(), 'bloub-package-'))
const packageSpec = process.argv[2]
const solidVersion = process.env.BLOUB_SOLID_VERSION ?? rootPackage.devDependencies['solid-js']

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' })
}

try {
  const output = JSON.parse(
    execFileSync('npm', ['pack', ...(packageSpec ? [packageSpec] : []), '--json', '--pack-destination', temporary], {
      cwd: root,
      encoding: 'utf8'
    })
  )
  // npm 11 rend un tableau, npm 12 un objet indexe par nom de paquet.
  const packed = Array.isArray(output) ? output[0] : Object.values(output)[0]
  if (!packed?.files) throw new Error(`Unexpected npm pack output: ${JSON.stringify(output).slice(0, 200)}`)
  const packedPaths = packed.files.map((file) => file.path)
  const forbidden = packedPaths.filter(
    (path) => path.endsWith('.map') || path.startsWith('src/') || path.includes('mediabunny')
  )
  if (forbidden.length) throw new Error(`Forbidden package files: ${forbidden.join(', ')}`)

  for (const required of [
    'LICENSE',
    'LICENSE-PLUSH.md',
    'README.md',
    'package.json',
    'dist/package/index.js',
    'dist/package/server.js',
    'dist/package/types/index.d.ts',
    'dist/package/plush.js',
    'dist/package/plush-server.js',
    'dist/package/types/plush/index.d.ts',
    'dist/package/appearance.js',
    'dist/package/appearance-server.js',
    'dist/package/types/plush/appearance.d.ts',
    'dist/package/openbot.js',
    'dist/package/openbot-server.js',
    'dist/package/types/plush/openbot.d.ts',
    'dist/package/types/plush/openbot-felt.d.ts',
    'dist/package/openbot-appearance.js',
    'dist/package/openbot-appearance-server.js',
    'dist/package/types/openbot/appearance.d.ts',
    'dist/package/assets/forme-carre.webp',
    'dist/package/assets/fred-oeil0-x.webp',
    'dist/package/assets/fred-oeil0-y.webp',
    'dist/package/assets/openbot-charcoal-left.webp',
    'dist/package/assets/openbot-charcoal-right.webp',
    'dist/package/assets/boule.webp'
  ]) {
    if (!packedPaths.includes(required)) throw new Error(`Missing package file: ${required}`)
  }

  const consumer = join(temporary, 'consumer')
  const source = join(consumer, 'src')
  mkdirSync(source, { recursive: true })
  const tarball = join(temporary, packed.filename)

  writeFileSync(
    join(consumer, 'package.json'),
    JSON.stringify(
      {
        private: true,
        type: 'module',
        dependencies: {
          '@norbert_bodziony/bloub': `file:${tarball}`,
          '@solidjs/web': rootPackage.devDependencies['@solidjs/web'],
          'solid-js': solidVersion
        },
        devDependencies: {
          '@types/node': rootPackage.devDependencies['@types/node'],
          typescript: rootPackage.devDependencies.typescript,
          vite: rootPackage.devDependencies.vite,
          '@solidjs/vite-plugin': rootPackage.devDependencies['@solidjs/vite-plugin']
        }
      },
      null,
      2
    )
  )
  writeFileSync(
    join(consumer, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          target: 'ES2022',
          lib: ['ESNext', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'preserve',
          jsxImportSource: '@solidjs/web',
          noEmit: true,
          types: ['node', 'vite/client']
        },
        include: ['src', 'vite.config.ts']
      },
      null,
      2
    )
  )
  writeFileSync(
    join(consumer, 'vite.config.ts'),
    "import solid from '@solidjs/vite-plugin'\nimport { defineConfig } from 'vite'\nexport default defineConfig({ plugins: [solid()] })\n"
  )
  writeFileSync(
    join(consumer, 'index.html'),
    '<!doctype html><html><body><div id="app"></div><script type="module" src="/src/main.tsx"></script></body></html>\n'
  )
  writeFileSync(
    join(source, 'main.tsx'),
    `import { render } from '@solidjs/web'
import { BloubBot, defaultCycle, type BloubBotRef } from '@norbert_bodziony/bloub'

let bot: BloubBotRef | undefined
render(
  () => <BloubBot ref={(value) => { bot = value }} cycle={defaultCycle().blocks} playing />,
  document.getElementById('app')!
)
export const controller = () => bot
`
  )

  run('bun', ['install'], consumer)
  const installed = join(consumer, 'node_modules', rootPackage.name)
  const textures = ['forme-carre', 'openbot-charcoal-left', 'openbot-charcoal-right', 'boule']
  for (const name of ['plush.js', 'plush-server.js', 'openbot.js', 'openbot-server.js']) {
    const file = 'dist/package/' + name
    const code = readFileSync(join(installed, file), 'utf8')
    const paths = [...code.matchAll(/new URL\(\s*["'`]([^"'`?]+\.webp)(?:\?[^"'`]*)?["'`]/g)]
      .map(([, path]) => posix.join(posix.dirname(file), path))
    if (name.startsWith('openbot')) {
      for (const id of textures) {
        if (!paths.includes('dist/package/assets/' + id + '.webp')) {
          throw new Error(name + ' cannot resolve ' + id + '.webp in the package')
        }
      }
    } else if (paths.length < 12 || paths.some((path) => path.includes('openbot-'))) {
      throw new Error(name + ' has an unexpected set of plush images')
    }
    const missing = paths.filter((path) => !packedPaths.includes(path))
    if (missing.length) throw new Error(name + ' refers to missing files: ' + missing.join(', '))
    if (/data:image/.test(code)) throw new Error(name + ' inlines an image')
  }

  const mainFiles = ['dist/package/index.js', 'dist/package/server.js']
  for (const file of mainFiles) {
    const code = readFileSync(join(installed, file), 'utf8')
    const imports = [...code.matchAll(/from ?"(\.\/[^"]+)"/g)].map((m) => join(dirname(file), m[1]))
    for (const path of [file, ...imports]) {
      const text = readFileSync(join(installed, path), 'utf8')
      if (/\.webp|PlushBot|plush/i.test(text)) throw new Error(`${path} pulls plush code into the main entry`)
    }
  }

  const pending = new Set([
    'dist/package/appearance.js',
    'dist/package/appearance-server.js',
    'dist/package/openbot-appearance.js',
    'dist/package/openbot-appearance-server.js'
  ])
  for (const file of pending) {
    const code = readFileSync(join(installed, file), 'utf8')
    if (/\.webp|import\.meta|document\.|FileReader|solid-js|@solidjs\/web/.test(code)) {
      throw new Error(`${file} needs a browser or a UI runtime`)
    }
    for (const [, path] of code.matchAll(/from\s*["'](\.\/[^"']+)["']/g)) {
      pending.add(join(dirname(file), path))
    }
  }

  run('bunx', ['tsc', '--noEmit'], consumer)
  run('bunx', ['vite', 'build'], consumer)
  run(
    'node',
    [
      '--input-type=module',
      '--eval',
      "import { BloubBot, BotEngine, defaultCycle } from '@norbert_bodziony/bloub'; if (typeof BloubBot !== 'function' || !new BotEngine().sample(0).bodyPath || defaultCycle().blocks.length !== 14) process.exit(1)"
    ],
    consumer
  )

  const assets = join(consumer, 'dist', 'assets')
  const browserBytes = readdirSync(assets)
    .filter((name) => name.endsWith('.js'))
    .reduce((total, name) => total + gzipSync(readFileSync(join(assets, name))).length, 0)
  if (browserBytes > 40_000) {
    throw new Error(`Consumer JavaScript is too large: ${browserBytes} gzip bytes`)
  }

  /*
   * La peluche dans un vrai projet : le bundler du consommateur doit emettre les images
   * que le bot affiche, puisque le paquet ne les incruste pas.
   */
  writeFileSync(
    join(source, 'main.tsx'),
    `import { render } from '@solidjs/web'
import { PlushBot } from '@norbert_bodziony/bloub/plush'

render(
  () => <PlushBot character="nexo" state="thinking" />,
  document.getElementById('app')!
)
`
  )
  run('bunx', ['tsc', '--noEmit'], consumer)
  run('bunx', ['vite', 'build', '--outDir', 'dist-plush'], consumer)
  const plushAssets = readdirSync(join(consumer, 'dist-plush', 'assets'))
  if (plushAssets.some((name) => name.startsWith('openbot-'))) {
    throw new Error('The plush entry includes OpenBot images')
  }
  for (const image of ['nexo-corps', 'nexo-oeil0', 'boule']) {
    if (!plushAssets.some((name) => name.startsWith(image) && name.endsWith('.webp'))) {
      throw new Error(`The consumer build did not emit ${image}.webp`)
    }
  }
  run(
    'node',
    [
      '--input-type=module',
      '--eval',
      "import { PlushBot, PLUSH_CHARACTERS } from '@norbert_bodziony/bloub/plush'; if (typeof PlushBot !== 'function' || PLUSH_CHARACTERS.length !== 6) process.exit(1)"
    ],
    consumer
  )

  writeFileSync(
    join(source, 'main.tsx'),
    `import { render } from '@solidjs/web'
import { BloubBot } from '@norbert_bodziony/bloub'
import { OPENBOT_AVATAR, OPENBOT_PLUSH_AVATAR } from '@norbert_bodziony/bloub/openbot'

render(
  () => <><BloubBot {...OPENBOT_AVATAR} /><BloubBot {...OPENBOT_PLUSH_AVATAR} /></>,
  document.getElementById('app')!
)
`
  )
  run('bunx', ['tsc', '--noEmit'], consumer)
  run('bunx', ['vite', 'build', '--outDir', 'dist-openbot'], consumer)
  const openBotImages = readdirSync(join(consumer, 'dist-openbot', 'assets')).filter((name) => name.endsWith('.webp'))
  const missing = textures.filter((id) => !openBotImages.some((name) => name.startsWith(id)))
  if (openBotImages.length !== textures.length || missing.length) {
    throw new Error(`Expected only the OpenBot body, eyes and notification dot. Found: ${openBotImages.join(', ')}`)
  }
  run(
    'node',
    [
      '--input-type=module',
      '--eval',
      `import assert from 'node:assert/strict'
import { createComponent, renderToString } from '@solidjs/web'
import { BloubBot, POSES } from '@norbert_bodziony/bloub'
import { OPENBOT_AVATAR, OPENBOT_PLUSH_AVATAR } from '@norbert_bodziony/bloub/openbot'
import { OPENBOT_MARK, OPENBOT_EXPRESSION, OPENBOT_FELT_EXPRESSION } from '@norbert_bodziony/bloub/openbot/appearance'
assert.equal(OPENBOT_PLUSH_AVATAR.gaze().mix, 0)
for (const preset of [OPENBOT_AVATAR, OPENBOT_PLUSH_AVATAR]) {
  assert.equal(preset.expression, preset === OPENBOT_AVATAR ? OPENBOT_EXPRESSION : OPENBOT_FELT_EXPRESSION)
  for (const state of ['idle', 'wink', 'wide', 'notify']) {
    const svg = renderToString(() => createComponent(BloubBot, { ...preset, state, frozenAt: POSES[state] }))
    assert.ok(svg.includes(OPENBOT_MARK.color))
    assert.ok(svg.includes(OPENBOT_MARK.eyes.left))
    assert.ok(svg.includes(OPENBOT_MARK.eyes.right))
    assert.doesNotMatch(svg, /file:|NaN|undefined/)
  }
}`
    ],
    consumer
  )

  console.log(
    `bloub tarball with solid-js@${solidVersion}: ${packed.size} bytes, ${packed.entryCount} files; consumer JS: ${browserBytes} gzip bytes`
  )
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
