<script>
  import { glass, glare, motion } from 'svelte-liquid-glass'
  import Copy from './Copy.svelte'
  let position = $state(48)
  let liked = $state(false)
  const features = [
    ['Refraction', 'Slide the lens across the lines. The rim bends the pattern while the center stays clear.', 'glass', '<div {@attach glass({ radius: 54 })}>Aa</div>'],
    ['Reflection', 'Move the pointer around the edge. A soft highlight follows it and fades near the center.', 'glass, glare', '<section {@attach glass()} {@attach glare()}>Glare</section>'],
    ['Motion', 'Press the heart. The glass springs back while the button and focus ring stay in place.', 'glass, motion', '<button type="button" {@attach motion()}>\n  <span data-motion-surface {@attach glass()}>Like</span>\n</button>\n\n<style>\n  button { border: 0; padding: 0; background: none }\n  span { display: block; padding: 1rem 2rem; pointer-events: none }\n</style>']
  ]
  const snippet = (names, markup) => '<script>\n  import { ' + names + " } from 'svelte-liquid-glass'\n</" + 'script>\n\n' + markup
</script>

<section aria-labelledby="features">
  <div class="heading"><h2 id="features">Three ways to use glass</h2><a href="#examples">Explore the gallery →</a></div>
  <div class="studies">
    {#each features as [title, description, imports, markup], i}
      <article>
        <div class={'sample study-' + i}>
          {#if i === 0}
            <div class="track">
              <div class="lens" style:left={position + '%'} {@attach glass({ radius: 54 })}>Aa</div>
              <input aria-label="Lens position" type="range" bind:value={position} />
            </div>
          {:else if i === 1}
            <section class="glint" {@attach glass()} {@attach glare()}>Glare</section>
          {:else}
            <button type="button" aria-label="Like example" aria-pressed={liked} onclick={() => liked = !liked} {@attach motion()}>
              <span data-motion-surface {@attach glass({ radius: 45 })}>
                <svg width="36" height="36" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill={liked ? 'currentColor' : 'none'} aria-hidden="true"><path d="M12 21 3 12C-2 6 6 0 12 6c6-6 14 0 9 6Z"/></svg>
              </span>
            </button>
          {/if}
        </div>
        <h3>{title}</h3>
        <p>{description}</p>
        <details>
          <summary>{['glass()', 'glare()', 'motion()'][i]}</summary>
          <pre>{snippet(imports, markup)}</pre>
          <Copy text={snippet(imports, markup)} />
        </details>
      </article>
    {/each}
  </div>
</section>

<style>
  .heading {display:flex;align-items:center;justify-content:space-between;margin:72px 0 26px;gap:12px;flex-wrap:wrap}
  a {font-weight:550;font-size:15px;color:#245b51}
  .studies {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}
  .sample {height:clamp(210px,19vw,288px);border-radius:22px;display:grid;place-items:center;overflow:hidden;color:white;isolation:isolate;text-shadow:0 1px 5px #18143369}
  .study-0 {background:repeating-linear-gradient(120deg,#07394400 0 17px,#eefaff9e 17px 19px),linear-gradient(33deg,#164942,#61aca4)}
  .study-1 {background:url(/scenes/city.webp) center 64%/cover}
  .study-2 {background:url(/scenes/beach.webp) center/cover}
  .track {width:calc(100% - 112px);position:relative;height:112px}
  .lens {position:absolute;width:108px;height:108px;translate:-50% 0;display:grid;place-items:center;font:46px Georgia,serif;letter-spacing:-.06em}
  input {margin:0;width:calc(100% + 24px);height:100%;position:absolute;left:-12px;opacity:0;cursor:ew-resize}
  .track:focus-within .lens {outline:3px solid white;outline-offset:4px}
  .glint {height:110px;width:min(220px,74%);display:grid;place-items:center;font:38px Georgia,serif;letter-spacing:-.05em}
  button {border:none;background:none;padding:0;cursor:pointer;border-radius:50%;color:#762639}
  button span {display:grid;place-items:center;width:90px;height:90px}
  h3 {font-size:23px;margin:20px 0 6px;font-weight:595;letter-spacing:-.04em}
  p {margin:0 0 14px;text-wrap:pretty}
  summary {cursor:pointer;font:14px ui-monospace,monospace;color:#215b52;width:fit-content;padding:6px 0}
  pre {padding:16px;background:#f0f3f2;overflow:auto;line-height:1.55;border-radius:14px;font-size:13px}
  @media(max-width:800px){.studies{grid-template-columns:minmax(0,1fr);gap:32px}.heading{margin:40px 0 18px;gap:2px}.sample{height:250px}}
</style>
