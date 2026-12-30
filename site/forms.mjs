// Project circular cross-sections of a space curve onto the screen.
// The same set of ellipses drives the live canvas and the GitHub banner.
const {sin,cos,PI,hypot,atan2,abs} = Math
export const forms = [
  ['Trefoil', t => [(2+cos(3*t))*cos(2*t), (2+cos(3*t))*sin(2*t), 1.5*sin(3*t)], .63],
  ['Orbit', t => [2.55*cos(t), 2.4*sin(t), 1.75*sin(3*t+.8)], 1.02],
  ['Figure eight', t => [2.9*sin(t), 1.72*sin(2*t), 1.3*cos(t)], .84],
  ['Cinquefoil', t => [(2.25+cos(5*t))*cos(2*t), (2.25+cos(5*t))*sin(2*t), 1.2*sin(5*t)], .43]
]
function project([a,b,c], yaw, tilt) {
  const d = a*sin(yaw)+c*cos(yaw)
  return [a*cos(yaw)-c*sin(yaw), b*cos(tilt)-d*sin(tilt), b*sin(tilt)+d*cos(tilt)]
}
const palette = [[95,225,198],[166,249,232],[93,174,237],[148,132,250],[227,202,255],[121,160,254],[95,225,198]]
export function rings(index=0, yaw=.32, tilt=.28, roll=-.4, count=242, light=false) {
  const [,path,radius] = forms[index]
  const all = []
  for(let i=0;i<count;i++){
    const t = i/count*2*PI
    const [x,y,z] = project(path(t),yaw,tilt)
    const [a,b,c] = project(path(t+.001),yaw,tilt)
    const r = radius*(1+.09*sin(5*t+.7))
    const angle = atan2(b-y,a-x)+PI/2 + roll
    const ry = Math.max(.002, r*abs(c-z)/hypot(a-x,b-y,c-z))
    const p = i/count*6, k = Math.floor(p), l = p-k
    const rgb = palette[k].map((v,j)=> Math.round((v*(1-l) + palette[k+1][j]*l)*(light?.66:1)))
    all.push({x:x*cos(roll)-y*sin(roll),y:x*sin(roll)+y*cos(roll),z,r,ry,angle,
      color:'rgb('+rgb.join(',')+')',alpha:Math.min(.99,.73+z*.105)})
  }
  return all.sort((a,b)=>a.z-b.z)
}
