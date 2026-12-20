<script>
  // Fixed terrain across material changes makes the refraction easy to compare.
  function ridge(seed, profile, roughness, trees = false) {
    let state = seed
    const random = () => (state = state * 16807 % 2147483647) / 2147483647
    const interpolate = (a,b,l,r) => {
      if (b-a <= 4) return [[a,l]]
      const mid = (a+b)/2
      const y = (l+r)/2 + (random()-.5)*roughness*Math.pow((b-a)/100,.72)
      return [...interpolate(a,mid,l,y), ...interpolate(mid,b,y,r)]
    }
    const steps = []
    for (let i=1;i<profile.length;i++) {
      const [a,l] = profile[i-1], [b,r] = profile[i]
      for (const [x,y] of interpolate(a,b,l,r)) {
        const h = trees ? 5 + random() ** 3 * 38 : 0
        steps.push(x.toFixed(1)+','+y.toFixed(1))
        if (trees) steps.push((x+1).toFixed(1)+','+(y-h).toFixed(1), (x+4).toFixed(1)+','+(y+1).toFixed(1))
      }
    }
    return 'M0 400L' + steps.join(' ') + ' 1440,' + profile.at(-1)[1] + 'V400Z'
  }
  const layers = [
    ['#d48789',ridge(77,[[0,245],[300,156],[450,241],[640,135],[787,250],[1040,204],[1170,278],[1440,113]],49)],
    ['#925d83',ridge(100,[[0,180],[150,84],[300,255],[420,185],[730,280],[918,220],[1040,295],[1240,163],[1440,185]],55)],
    ['#594e79',ridge(214,[[0,140],[227,247],[362,198],[523,290],[790,320],[993,280],[1043,319],[1210,268],[1440,125]],30)],
    ['#373961',ridge(49,[[0,155],[255,261],[325,242],[581,339],[768,378],[1056,337],[1264,232],[1440,180]],22)],
    ['#1a2848',ridge(374,[[0,280],[195,323],[402,368],[708,399],[923,388],[1215,326],[1440,252]],14,true)]
  ]
</script>
<svg viewBox="0 0 1440 580" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#515281"/><stop offset=".32" stop-color="#c8889d"/>
      <stop offset=".58" stop-color="#ffbf89"/><stop offset="1" stop-color="#774f79"/>
    </linearGradient>
    <radialGradient id="sun">
      <stop stop-color="#ffdf93"/><stop offset="1" stop-color="#ff9151" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="water" x2="0" y2="1">
      <stop stop-color="#251e45" stop-opacity=".1"/><stop offset="1" stop-color="#101731" stop-opacity=".83"/>
    </linearGradient>
    <g id="hills">
      {#each layers as layer}<path d={layer[1]} fill={layer[0]}/>{/each}
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0H1440V580H0Z"/>
  <ellipse fill="url(#sun)" cx="1020" cy="190" rx="590" ry="340"/>
  <circle fill="#fff1c6" cx="1020" cy="175" r="53"/>
  <use href="#hills"/>
  <use href="#hills" transform="translate(0 680) scale(1 -.7)" opacity=".75"/>
  <path fill="url(#water)" d="M0 400H1440V580H0Z"/>
  {#each Array(155) as _,i}
    <rect x={(i*373)%1440} y={400+(i*37)%180} width={6+(i*31)%110} height={i%3===0?1.4:.7}
      fill="#fce8db" opacity={.04+.1*(i%7)/7}/>
  {/each}
  <path d="M0 182Q109 269 182 344L292 400L0 450ZM1440 313L1325 397L1440 416Z" fill="#101a33"/>
</svg>
<style>
  svg { position:absolute; inset:0; width:100%; height:100% }
</style>
