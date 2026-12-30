import { writeFileSync } from 'node:fs'
import { rings } from '../site/forms.mjs'

const f = n => n.toFixed(2)
const art = rings(0,.42,.37,-.49,224).map(({x,y,z,r,ry,color,angle,alpha}) =>
  `<ellipse transform="translate(${f(x*40)} ${f(y*40)}) rotate(${f(angle*180/Math.PI)})" rx="${f(r*40)}" ry="${f(ry*40)}" fill="#0e1424" fill-opacity=".065" stroke="${color}" stroke-opacity="${f(alpha)}" stroke-width="1.14"/>`).join('\n')
const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="306" viewBox="0 0 1000 306">
  <title>Bhumika Sharma — open my personal site</title>
  <defs>
    <radialGradient id="glow" cx="79%" cy="54%" r="50%">
      <stop stop-color="#242a51"/><stop offset=".55" stop-color="#141b2d"/><stop offset="1" stop-color="#0c1018"/>
    </radialGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#a6b7df" opacity=".22"/></pattern>
    <linearGradient id="shade"><stop offset=".38" stop-color="#0c1018"/><stop offset=".75" stop-color="#0c1018" stop-opacity="0"/></linearGradient>
    <style>
      @media (prefers-reduced-motion:no-preference) {
        .orbit {animation:turn 14s ease-in-out infinite alternate}
        @keyframes turn{from{transform:rotate(-6deg)}to{transform:rotate(14deg)}}
      }
    </style>
  </defs>
  <rect width="1000" height="306" rx="18" fill="url(#glow)"/>
  <rect width="1000" height="306" rx="18" fill="url(#dots)"/>
  <rect width="1000" height="306" rx="18" fill="url(#shade)"/>
  <g transform="translate(775 144) scale(.90)"><g class="orbit">${art}</g></g>
  <g font-family="Arial, sans-serif">
    <circle cx="61" cy="67" r="5" fill="#8eead3"/>
    <text x="80" y="73" font-family="monospace" font-size="16" letter-spacing="3" fill="#b2c5d4">SOFTWARE / APPLIED AI</text>
    <text x="52" y="162" font-family="Georgia,serif" font-size="70" letter-spacing="-3" fill="#f6f6f0">Bhumika <tspan font-style="italic">Sharma</tspan><tspan fill="#8eead3">.</tspan></text>
    <g transform="translate(55 201)">
      <rect width="160" height="50" rx="25" fill="none" stroke="#647886"/>
      <text x="26" y="32" font-size="20" fill="#edfcfc">About me</text>
      <path d="M121 31l13-13m-12 0h12v12" stroke="#8eead3" stroke-width="2" fill="none"/>
    </g>
  </g>
</svg>`
writeFileSync(new URL('../site/intro.svg', import.meta.url), banner)
