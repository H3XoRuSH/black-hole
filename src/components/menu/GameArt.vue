<template>
  <span class="art" :style="{ backgroundColor: colors[id] }" aria-hidden="true">
    <svg class="backdrop" viewBox="0 0 240 136" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="3">
      <g v-if="id === 'black-hole'" transform="rotate(-20 120 68)">
        <ellipse v-for="n in 4" :key="n" cx="120" cy="68" :rx="80+n*17" :ry="12+n*12" :stroke="n === 2 ? 'white' : 'currentColor'" />
        <path fill="white" stroke="none" d="M-10 66Q32 44 80 53Q34 53-10 84zM246 70Q193 89 158 83Q208 80 246 54Z"/>
      </g>
      <g v-else-if="id === 'connect-four'" transform="rotate(-8 120 68)">
        <g v-for="(y,i) in [40,91,64,25,100,57]" :key="i" :transform="'translate('+(15+i*42)+' '+y+')'">
          <path stroke="white" stroke-width="6" d="M-6-160V-24m12-60v50"/>
          <circle r="17" fill="currentColor" stroke="none"/>
          <circle r="11"/>
        </g>
      </g>
      <g v-else-if="id === 'dots-and-boxes'" transform="rotate(9 120 68)">
        <path d="M-15 5h48v44h44v44H33v44H-15M77 5v44m86-44h44v44h44m-88 44h44v44m0-44V49"/>
        <path fill="white" stroke="none" d="M-11 49h44v44h-44zM207 5h44v44h-44zM163 93h44v44h-44z"/>
        <path stroke-width="10" stroke-linecap="round" d="M33 5h0m0 44h0m0 44h0m44 0h0M207 5h0m0 44h0m0 44h0m-44 0h0"/>
      </g>
      <g v-else-if="id === 'battleship'">
        <circle cx="175" cy="64" r="47" fill="white" stroke="none"/>
        <path d="M-5 34h60m-35 9h21m150 9h60m-40-9h15" stroke="white" stroke-width="5"/>
        <path v-for="n in 4" :key="n" :transform="'translate('+(-n*7)+' '+(68+n*16)+')'"
          d="M-24 0q12 12 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0" :stroke="n === 2 ? 'white' : 'currentColor'" stroke-width="6"/>
      </g>
      <g v-else-if="id === 'checkers'" transform="translate(120 68) scale(1 .56) rotate(45)" stroke="none" fill="currentColor">
        <g v-for="row in 6" :key="row" :transform="'translate(-210 '+(row*70-280)+')'">
          <path v-for="col in 6" :key="col" :transform="'translate('+((col-1)*70)+' 0)'" d="M0 0h35v35H0zM35 35h35v35H35z"/>
        </g>
      </g>
      <g v-else-if="id === 'trivia'" stroke-width="9">
        <path d="M-12 64l27-27 15 15 51-51M155 135l39-39 16 16 42-42"/>
        <path stroke="white" d="M-14 110l46-46 18 18 32-32M153 90l34-34 16 16 55-55"/>
      </g>
      <g v-else-if="id === 'infinite-word-chain'" transform="rotate(-30 120 68)" stroke-width="9">
        <g v-for="n in 3" :key="n" :transform="'translate(0 '+(n*54-40)+')'">
          <rect v-for="i in 7" :key="i" :x="i*52-110" width="68" height="28" rx="14" :stroke="i%2 ? 'currentColor' : 'white'"/>
        </g>
      </g>
      <g v-else-if="id === 'pictionary'" stroke="none">
        <path fill="currentColor" d="M-10 72L181-8H94L12 35l26-19-48 22zM50 146L246 49v44l-57 26 17-13-90 40z"/>
        <path fill="white" d="M-10 102L46 78 24 93 254-17v32L20 133l40-28-70 33zM192 136l58-32v10z"/>
      </g>
      <g v-else-if="id === 'bingo'" transform="rotate(13 120 68)" stroke-width="6">
        <path d="M-10 19H250M-10 68H250M-10 117H250M22-25v186M71-25v186M169-25v186M218-25v186"/>
        <path stroke="white" d="M32 29l29 29m0-29L32 58m147 20l29 29m0-29-29 29"/>
      </g>
      <g v-else-if="id === 'escape-room'" stroke-width="6">
        <path d="M-5 18h49v35H21V36M0 74h65V32h24M24 141V95h41v21H45M240 119h-49V84h23v17m31-40h-76v46m44-46V21h-42v18h19"/>
        <path stroke="white" d="M-10 107h21V84h66M251 31h-24v41h-50"/>
      </g>
      <g v-else-if="id === 'snakes-ladders'" stroke-width="19">
        <path d="M16-12v46q0 16 16 16h8q16 0 16 16v11q0 16-16 16H28q-16 0-16 16v40M233-9v34q0 16-16 16h-4q-16 0-16 16v30q0 16 16 16h40"/>
        <path stroke="white" stroke-width="4" d="M16-12v46q0 16 16 16h8q16 0 16 16v11q0 16-16 16H28q-16 0-16 16v40"/>
      </g>
      <g v-else-if="id === 'spot-it'" stroke-width="6">
        <circle cx="32" cy="30" r="24"/><circle cx="204" cy="94" r="24"/>
        <path stroke="white" d="M8 104l27-28 28 28-28 28zM180 39l26-36 26 36z"/>
      </g>
      <g v-else-if="id === 'blazing-eights'" stroke="none">
        <path fill="currentColor" d="M0 136V62l18 25Q9 54 38 11q-4 36 19 52L62 42l22 94zm240 0V39l-21 41Q203 60 218 8q-41 47-31 84l-24 44z"/>
        <path fill="white" d="M0 136V99l28 22-1-22 11 9q-4-19 7-37l32 65zm240 0V88l-28 27-7-31-25 52z"/>
      </g>
      <g v-else-if="id === 'jigsaw'" transform="rotate(-10 120 68)" stroke-width="5">
        <path fill="white" stroke="none" d="M-8 14h46v46H-8zM198 64h46v46h-46zM86-22h46v46H86z"/>
        <path d="M-20 22h44c-2-12 18-12 16 0h44c-2 12 18 12 16 0h44c-2-12 18-12 16 0h44c-2 12 18 12 16 0h40"/>
        <path stroke="white" d="M-20 74h44c-2 12 18 12 16 0h44c-2-12 18-12 16 0h44c-2 12 18 12 16 0h44c-2-12 18-12 16 0h40"/>
        <path d="M40-24v38c12-2 12 18 0 16v36c-12-2-12 18 0 16v60M116-24v38c-12-2-12 18 0 16v36c12-2 12 18 0 16v60M192-24v38c12-2 12 18 0 16v36c-12-2-12 18 0 16v60"/>
      </g>
      <path v-else fill="currentColor" stroke="none" d="M0 0l77 45-12-42 50 58 112-61-30 46 43-6-51 32 51 37-67-13 26 40H49l21-32-70 16 45-41-45-9 35-14z"/>
    </svg>
    <svg viewBox="0 0 240 136" fill="#fffcef" stroke="#191529" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <g class="sprite">
        <g v-if="id === 'starwake'" transform="rotate(-18 120 68)">
          <path fill="#ffac39" d="M83 53H51v9H28v12h24v9h31z"/>
          <path d="M77 52h23L85 26h26l32 26h20v8h20v16h-20v8h-20l-32 26H85l15-26H77z"/>
          <path fill="#65efff" d="M124 60h27v16h-27z"/>
          <path d="M89 64v8m110-4h15M48 24h12m-6-6v12m116 76h12m-6-6v12"/>
        </g>
        <g v-else-if="id === 'black-hole'" transform="rotate(-20 120 68)">
          <circle cx="120" cy="68" r="46" fill="#ff9be4"/>
          <circle cx="120" cy="68" r="37" fill="#191529"/>
          <path fill="#ffda60" d="M80 56C-28 85 258 85 160 56c139 38-217 52-80 0Z"/>
          <path stroke="white" fill="none" d="M97 53q7-12 21-13"/>
          <circle cx="55" cy="44" r="8" fill="#60f5fe"/>
          <circle cx="177" cy="100" r="6" fill="#ffda60"/>
        </g>
        <g v-else-if="id === 'connect-four'" transform="rotate(-8 120 68)">
          <rect x="67" y="25" width="106" height="90" rx="6" fill="#2458ce"/>
          <rect x="67" y="20" width="106" height="88" rx="6" fill="#479fff"/>
          <circle v-for="n in 20" :key="n" :cx="80+(n-1)%5*20" :cy="34+Math.floor((n-1)/5)*20" r="8"
            stroke-width="3" :fill="['#e7f5ff','#ff565e','#ffe034'][Number('00010001210122111212'[n-1])]" />
          <path d="M59 114h22m78 0h22" stroke-width="7"/>
        </g>
        <g v-else-if="id === 'dots-and-boxes'" transform="rotate(9 120 68)">
          <rect x="73" y="21" width="94" height="94" rx="8"/>
          <path fill="#ff7179" d="M86 34h34v34H86z"/>
          <path fill="#54bfff" d="M120 68h34v34h-34z"/>
          <path fill="none" d="M120 34h34M86 68v34"/>
          <circle v-for="n in 9" :key="n" :cx="86+(n-1)%3*34" :cy="34+Math.floor((n-1)/3)*34" r="4" fill="#191529"/>
        </g>
        <g v-else-if="id === 'battleship'">
          <path d="M119 55V15l25 8-25 7" fill="#ff515a"/>
          <path d="M105 66V42h27v24m-41 9V58h54v17" fill="#c5d3e6"/>
          <path d="M111 50h6m7 0h2m15 23 13-15 22-9" fill="none" stroke-width="6"/>
          <path d="M53 73h85l47-11-25 40H74z" fill="#8497bb"/>
          <path d="M68 92h98l-7 14H78z" fill="#ff5963"/>
          <path stroke-width="6" d="M88 82h1m14 0h1m14 0h1"/>
          <path fill="#3a93ff" d="M54 102q10 10 22 0 11 10 22 0 11 10 22 0 11 10 22 0 11 10 22 0 11 10 22 0l-13 15H67z"/>
        </g>
        <g v-else-if="id === 'checkers'">
          <g v-for="(x,i) in [95,95,143]" :key="i" :transform="'translate('+x+','+[87,64,79][i]+')'">
            <path d="M-36 0v16a36 17 0 0 0 72 0V0" :fill="i===2?'#34324a':'#c83247'"/>
            <ellipse rx="36" ry="17" :fill="i===2?'#545271':'#ff5961'"/>
            <ellipse rx="24" ry="10" fill="none" stroke-width="3"/>
          </g>
          <path fill="#ffda40" d="m74 24 14 9 8-14 9 14 13-10-6 23H79z"/>
        </g>
        <g v-else-if="id === 'trivia'" transform="rotate(-9 120 68)">
          <path d="M93 99q-24 0-24-24V46q0-24 24-24h54q24 0 24 24v29q0 24-24 24h-23l-28 18 4-18z"/>
          <text x="120" y="85" font-size="72" fill="#ffcf35">?</text>
        </g>
        <g v-else-if="id === 'infinite-word-chain'">
          <g v-for="(letter,i) in 'ABC'" :key="letter" :transform="'translate('+(78+i*43)+','+[78,48,79][i]+') rotate('+[-13,4,15][i]+')'">
            <rect x="-24" y="-24" width="48" height="51" rx="6" :fill="['#ffdb55','white','#70e9ee'][i]"/>
            <text y="13" font-size="34" fill="#191529" stroke="none">{{ letter }}</text>
          </g>
        </g>
        <g v-else-if="id === 'pictionary'" transform="rotate(40 120 68)">
          <rect x="101" y="10" width="38" height="93" rx="8" fill="#ff818a"/>
          <path fill="#ffdc37" d="M101 35h38v57h-38z"/>
          <path fill="#ffdfb1" d="M101 92h38l-19 32z"/>
          <path fill="#191529" d="M114 113h12l-6 11z"/>
          <path d="M101 27h38v12h-38z"/>
          <path d="M112 46v39" stroke="white"/>
        </g>
        <g v-else-if="id === 'bingo'" transform="rotate(-12 120 68)">
          <circle cx="120" cy="68" r="48" fill="#ff5365"/>
          <circle cx="120" cy="68" r="34"/>
          <text x="120" y="81" font-size="38" fill="#191529" stroke="none">42</text>
        </g>
        <g v-else-if="id === 'escape-room'" transform="rotate(10 120 68)">
          <rect x="94" y="19" width="52" height="76" rx="26" stroke-width="13" fill="none"/>
          <rect x="81" y="51" width="78" height="61" rx="8" fill="#ffcf43"/>
          <path fill="#191529" d="M115 82a10 10 0 1 1 10 0l3 14h-16z"/>
        </g>
        <g v-else-if="id === 'snakes-ladders'">
          <path stroke-width="7" d="M109 114l42-94m-4 94 42-94m-44 18h35m-45 22h35m-45 22h34m-44 22h34"/>
          <path v-for="color in ['#191529','#81e745']" :key="color" :stroke="color" :stroke-width="color === '#191529'?26:18" fill="none" d="M64 101q72 11 25-22T97 42"/>
          <ellipse cx="99" cy="39" rx="23" ry="17" fill="#81e745"/>
          <path d="M103 35v3m10-3v3m0 13 14 7" />
        </g>
        <g v-else-if="id === 'spot-it'">
          <path stroke-width="19" d="m133 83 32 32"/>
          <circle cx="112" cy="57" r="42" fill="#83ebff"/>
          <path fill="#ffdf44" d="m112 30 8 17 19 3-14 13 3 19-16-9-17 9 4-19-14-13 19-3z"/>
        </g>
        <g v-else-if="id === 'blazing-eights'">
          <rect x="73" y="23" width="66" height="89" rx="8" transform="rotate(-15 106 68)"/>
          <g transform="rotate(14 137 68)">
            <rect x="104" y="23" width="66" height="89" rx="8" fill="#ff4c50"/>
            <text x="137" y="91" font-size="68">8</text>
          </g>
        </g>
        <g v-else-if="id === 'jigsaw'">
          <g transform="rotate(-8 96 76)">
            <path fill="#ffdc42" d="M68 50h17c-2-14 22-14 20 0h17v17c14-2 14 22 0 20v17H68V87c14 2 14-22 0-20Z"/>
            <path stroke="white" fill="none" stroke-width="3.5" d="M77 61h11"/>
          </g>
          <g transform="translate(8 -10) rotate(11 146 72)">
            <path fill="#ff5e6c" d="M118 46h17c-2-14 22-14 20 0h17v17c14-2 14 22 0 20v17h-17c2-14-22-14-20 0h-17V83c14 2 14-22 0-20Z"/>
            <path stroke="white" fill="none" stroke-width="3.5" d="M132 57h12"/>
          </g>
        </g>
        <g v-else>
          <path d="M124 54q6-48 36-26" fill="none"/>
          <path fill="#ffdb33" d="m158 24 4-15 6 11 15-2-10 11 8 12-15-4-9 10 1-14-11-6z"/>
          <circle cx="113" cy="79" r="40" fill="#373553"/>
          <path d="M86 73q3-13 16-17" stroke="white" fill="none"/>
        </g>
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
defineProps<{ id: string }>();
const colors: Record<string, string> = {
  'black-hole': '#ac87ff', 'connect-four': '#71cfff', 'dots-and-boxes': '#62e4b0',
  'battleship': '#ff927c', 'checkers': '#ffc55d', 'trivia': '#ff90cf',
  'infinite-word-chain': '#79e0dc', 'pictionary': '#b598ff', 'bingo': '#83baff',
  'escape-room': '#fd936a', 'snakes-ladders': '#ffda71', 'spot-it': '#ff9cc5',
  'starwake': '#ade778',
  'blazing-eights': '#68e4b5', 'word-bomb': '#ff967a', 'jigsaw': '#9c94ff',
};
</script>

<style scoped>
.art {
  display: grid;
  place-items: center;
  aspect-ratio: 1.8;
  width: 100%;
  position: relative;
  overflow: hidden;
}
svg { position: relative; width: 100%; }
.backdrop {
  position: absolute;
  inset: 0;
  height: 100%;
  color: #20133588;
  opacity: .32;
}
.sprite { filter: drop-shadow(3px 4px #191529); }
text { font-family: var(--font-display); font-weight: 900; text-anchor: middle; }
</style>
