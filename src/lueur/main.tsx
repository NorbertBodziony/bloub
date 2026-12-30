import { For, createSignal } from 'solid-js'
import { render } from '@solidjs/web'
import { EXPRESSIONS } from '../bot/expressions.js'
import {
  GLOW_BADGES,
  GLOW_CHARACTERS,
  GLOW_STATES,
  GLOW_TRANSITIONS,
  GlowBadge,
  GlowBot,
  type GlowBotRef,
  type GlowCharacterId,
  type GlowEyes,
  type GlowLookId,
  type GlowState,
  type GlowTransition
} from '../glow/index.js'

/*
 * La galerie des personnages lumineux (`/glow.html`, dev seulement). Les reglages se lisent
 * aussi dans l'adresse, pour ouvrir un cas precis : `#state=thinking&eyes=dark&clair&fige`.
 */
const h = new URLSearchParams(location.hash.slice(1))
const TAILLES = [100, 64, 46, 32, 24]

function Galerie() {
  const [clair, setClair] = createSignal(h.has('clair'))
  const [glow, setGlow] = createSignal(!h.has('sans'))
  const [pause, setPause] = createSignal(h.has('pause'))
  const [eyes, setEyes] = createSignal((h.get('eyes') ?? 'auto') as GlowEyes)
  const [state, setState] = createSignal((h.get('state') ?? 'idle') as GlowState)
  const [humeur, setHumeur] = createSignal(h.get('humeur') ?? 'neutre')
  const [transition, setTransition] = createSignal((h.get('transition') ?? 'flip') as GlowTransition)
  const [choisi, setChoisi] = createSignal((h.get('perso') ?? 'openbot') as GlowCharacterId)
  const [look, setLook] = createSignal<GlowLookId | undefined>((h.get('look') ?? undefined) as GlowLookId | undefined)
  const [color, setColor] = createSignal(h.has('color') ? `#${h.get('color')}` : undefined)
  const [dernier, setDernier] = createSignal('')
  const [hote, setHote] = createSignal<HTMLElement>()
  const fige = h.has('fige') ? { frozenAt: Number(h.get('t') ?? 1) } : {}
  const commun = () => ({
    eyes: eyes(),
    glow: glow(),
    state: state(),
    expression: humeur() as never,
    paused: pause(),
    transition: transition(),
    ...fige
  })
  const bots: Record<string, GlowBotRef> = {}
  Object.assign(window, {
    __bots: bots,
    __regle: { setClair, setGlow, setPause, setEyes, setState, setHumeur, setTransition, setChoisi, setLook, setColor }
  })
  const Choix = (p: { nom: string; valeurs: readonly string[]; vaut: string; mets: (v: string) => void }) => (
    <label>
      {p.nom}{' '}
      <select value={p.vaut} onChange={(e) => p.mets(e.currentTarget.value)}>
        <For each={p.valeurs}>{(v) => <option value={v} selected={v === p.vaut}>{v}</option>}</For>
      </select>
    </label>
  )
  const Case = (p: { nom: string; vaut: boolean; mets: (v: boolean) => void }) => (
    <label><input type="checkbox" checked={p.vaut} onChange={(e) => p.mets(e.currentTarget.checked)} /> {p.nom}</label>
  )
  return (
    <main
      style={{
        'min-height': '100vh', padding: '24px', 'box-sizing': 'border-box',
        background: clair() ? '#f6f6f7' : '#121214', color: clair() ? '#1b1b1f' : '#e8e8ea',
        '--bloub-glow': clair() ? '.55' : '1', '--bloub-rim': clair() ? '.7' : '1'
      }}
    >
      <p style={{ display: 'flex', gap: '16px', 'flex-wrap': 'wrap', margin: '0 0 40px' }}>
        <Choix nom="etat" valeurs={GLOW_STATES} vaut={state()} mets={(v) => setState(v as GlowState)} />
        <Choix nom="visage" valeurs={EXPRESSIONS.map((e) => e.id)} vaut={humeur()} mets={setHumeur} />
        <Choix nom="yeux" valeurs={['auto', 'light', 'dark']} vaut={eyes()} mets={(v) => setEyes(v as GlowEyes)} />
        <Choix nom="passage" valeurs={GLOW_TRANSITIONS} vaut={transition()} mets={(v) => setTransition(v as GlowTransition)} />
        <Case nom="lueur" vaut={glow()} mets={setGlow} />
        <Case nom="page claire" vaut={clair()} mets={setClair} />
        <Case nom="pause" vaut={pause()} mets={setPause} />
        <span>{dernier()}</span>
      </p>
      <section style={{ display: 'flex', gap: '70px', 'flex-wrap': 'wrap', padding: '30px 40px 60px' }}>
        <For each={GLOW_CHARACTERS}>
          {(c) => (
            <GlowBot
              character={c.id} size={180} surprises onSurprise={setDernier} {...commun()}
              ref={(b) => (bots[c.id] = b)}
            />
          )}
        </For>
      </section>
      <section style={{ display: 'flex', gap: '40px', 'align-items': 'center', 'flex-wrap': 'wrap', padding: '20px 40px 50px' }}>
        <div ref={setHote} style={{ position: 'relative', width: '180px', height: '180px' }}>
          <GlowBot
            character={choisi()} look={look()} color={color()} size={180} follow fps={30} dotsHost={hote()} {...commun()}
            ref={(b) => (bots.choisi = b)}
          />
        </div>
        <div style={{ display: 'grid', gap: '8px' }}>
          <For each={GLOW_CHARACTERS}>
            {(c) => (
              <span style={{ display: 'flex', gap: '6px' }}>
                <For each={c.looks}>
                  {(l) => (
                    <button
                      title={`${c.id} ${l.id}`}
                      onClick={() => { setColor(undefined); setChoisi(c.id); setLook(l.id) }}
                      style={{ width: '34px', height: '26px', border: 0, 'border-radius': '8px', background: `linear-gradient(${l.colors.join()})` }}
                    />
                  )}
                </For>
              </span>
            )}
          </For>
          <input type="color" value={color() ?? '#2d8cff'} onInput={(e) => { setLook(undefined); setColor(e.currentTarget.value) }} />
        </div>
        <For each={TAILLES}>
          {(t) => <GlowBot character={choisi()} look={look()} color={color()} size={t} fps={30} {...commun()} />}
        </For>
      </section>
      <section style={{ display: 'grid', 'grid-template-columns': 'repeat(5, 100px)', gap: '50px 60px', padding: '10px 50px 60px' }}>
        <For each={GLOW_CHARACTERS}>
          {(c) => <For each={c.looks}>{(l) => <GlowBot character={c.id} look={l.id} size={100} fps={30} {...commun()} />}</For>}
        </For>
      </section>
      <section style={{ display: 'grid', gap: '26px', padding: '10px 50px 60px' }}>
        <For each={[64, 32, 20, 16]}>
          {(taille) => (
            <div style={{ display: 'flex', gap: `${taille * 0.8}px`, 'align-items': 'center' }}>
              <For each={GLOW_BADGES}>
                {(kind) => (
                  <GlowBadge kind={kind} size={taille} glow={glow()} paused={pause() || h.has('fige')}>
                    {kind === 'count' ? 3 : undefined}
                  </GlowBadge>
                )}
              </For>
              <GlowBadge kind="count" size={taille} glow={glow()}>12</GlowBadge>
              <GlowBadge kind="count" size={taille} glow={glow()} color="#2d8cff">+3</GlowBadge>
              <GlowBadge kind="working" size={taille} glow={glow()} color="#ff7a3d" paused={pause() || h.has('fige')} />
            </div>
          )}
        </For>
        <div style={{ display: 'flex', gap: '34px', 'flex-wrap': 'wrap' }}>
          <For each={GLOW_CHARACTERS}>
            {(c, i) => (
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <GlowBot character={c.id} size={46} glowFit fps={30} {...commun()} />
                <GlowBadge
                  kind={(['working', 'question', 'count', 'failed', 'ready', 'queued'] as const)[i() % 6]!}
                  size={18} glow={glow()} ring={clair() ? '#f6f6f7' : '#121214'}
                  style={{ position: 'absolute', right: '-6px', bottom: '-3px' }}
                >
                  {i() % 6 === 2 ? 3 : undefined}
                </GlowBadge>
              </span>
            )}
          </For>
        </div>
      </section>
    </main>
  )
}

render(() => <Galerie />, document.getElementById('lueur')!)
