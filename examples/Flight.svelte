<script>
  import { glass } from 'svelte-liquid-glass'
  let details = $state(false)
</script>

<button type="button" aria-expanded={details} onclick={() => details = !details}
  {@attach glass({ radius: 24, blur: 7, tint: '#ffffffbf' })}>
  <span>AZ 614 <b>On time</b></span>
  <strong>MXP
    <svg width="62" height="26" viewBox="0 0 62 26" aria-hidden="true">
      <path d="M0 13h62" stroke="currentColor" stroke-dasharray="2 4"/>
      <path d="M39 13c0-2-3-2-6-2L26 3h-3l4 8-6 1-3-3h-2l1 4-1 4h2l3-3 6 1-4 8h3l7-8c3 0 6 0 6-2" fill="#275dd2"/>
    </svg>
    JFK
  </strong>
  <span>Milan <span>New York</span></span>
  <span class="line">{details ? 'Gate B24 · Seat 18A' : 'Boarding 10:15'} <span>{details ? 'Less −' : 'Details +'}</span></span>
</button>

<style>
  button { width: min(278px, 90%); padding: 20px; border: 0; color: #152443; font: 500 13px system-ui; cursor: pointer }
  button > span, strong { display: flex; justify-content: space-between; align-items: center }
  strong { font-size: 30px; letter-spacing: -.05em; margin-top: 12px }
  b { color: #086c4c; background: #e6fff2; padding: 3px 8px; border-radius: 18px }
  .line { padding-top: 12px; border-top: 1px dashed #23375544; margin-top: 16px }
</style>
