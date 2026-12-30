import {findCoin,diameterValue} from '../src/coin.js'
import {pdf} from '../src/pdf.js'
import assert from 'node:assert/strict'
for(const [input,expected] of [['5,5','5.5'],['26.50','26.5'],['٢٥٫٢٥','25.25'],['২৬,৫','26.5'],
  ['२३','23'],['۵٫۰۱','5.01'],['１２，３','12.3'],['24.'+'0'.repeat(40),'24'],['60,00','60']])
  assert.equal(diameterValue(input),expected)
for(const input of ['','4.99','60.01','5..5','5,6.1','5e1','24.001','5,','5 5','23 mm'])assert.equal(diameterValue(input),'')
const results=[]
for(let i=0;i<40;i++){
 const width=392,height=288,data=new Uint8ClampedArray(width*height*4)
 let seed=4201+679*i;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)
 const tilt=i%2===0?20:rand()*20,r=40+rand()*39,d=20+rand()*4,axis=rand()*Math.PI,cos=Math.cos(axis),sin=Math.sin(axis),under=Math.cos(tilt*Math.PI/180)
 const patterned=i%4>=2, cx=154.3,cy=139.6
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const a=x+.5-cx,b=y+.5-cy,dist=Math.hypot(a*cos+b*sin,(b*cos-a*sin)/under)
  const p=(y*width+x)*4,grain=rand()*9
  const bg=patterned&&((x%18<6)!==(y%14<5))?[102,153,172]:[164,193,210]
  const rgb=dist<=r?[108+grain,76+grain,20+grain]:bg
  if(i>=32&&dist<r-4)rgb.splice(0,3,244,230,171)
  data.set([...rgb.map(v=>v+grain),255],p)
 }
 const coin=findCoin({width,height,data},cx+8*(rand()-.5),cy+8*(rand()-.5))
 const row={i,tilt,r,d,patterned,ring:i>=32};results.push(row)
 if(!coin)continue
 const t=rand()*Math.PI*2,L=31*r*2/d
 const x=cos*L*Math.cos(t)-sin*L*Math.sin(t)*under,y=sin*L*Math.cos(t)+cos*L*Math.sin(t)*under
 const colour=['#dd4411','#bb4422','#660011','#114411','#173e41']
 const file=pdf([{colour:0,path:[['M',0,0],['C',x/2,y/2,x/2,y/2,x,y]]}],coin,d,i%2?'Letter':'A4',colour)
 const line=file.match(/([0-9.]+) [0-9.]+ m ([0-9.]+) [0-9.]+ l S/)
 const pair=file.match(/([-0-9.]+) ([-0-9.]+) c\n/)
 row.print=Math.hypot(+pair[1],+pair[2])*25.4/72;row.err=100*Math.abs(row.print/31-1)
 row.control=(line[2]-line[1])*25.4/72;row.radius=coin.rx
}
const failures=results.filter(row=>!row.print || row.err>2 || Math.abs(row.control-50)>0.000001)
const worst=Math.max(...results.map(x=>x.err))
console.log('40 projected measurements, failed', failures.length, 'worst error', worst,'%')
assert.equal(failures.length,0)
