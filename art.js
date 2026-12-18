'use strict';
const strokes={
 spark:'M10 4.5C10.9 10.3 12.8 12.1 18.5 13 12.8 13.9 10.9 15.7 10 21.5 9.1 15.7 7.2 13.9 1.5 13 7.2 12.1 9.1 10.3 10 4.5ZM19 1.5V8.5M15.5 5h7M20 17v5M17.5 19.5h5',
 eye:'M1.5 12Q12-4 22.5 12 12 28 1.5 12Zm14 0a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0Z',
 lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3',
 book:'M12 6Q8 2 2 4v15q6-2 10 1 4-3 10-1V4Q16 2 12 6Zm0 0v14',
 down:'m6 9 6 6 6-6',
 stats:'M4 19V9m8 10V4m8 15v-7',
 numbers:'M10 6h11M10 12h11M10 18h11M3 4l1-1v4m-1 3q3-1 1 2l-1 1h2m-2 4q3-.5 1 2 2 2-1 2',
 align:'M3 5h18M8 10h13M3 15h18m-9 5h9',
 textCheck:'m2 16 5-12 5 12M4 12h6m3 5 3 3 6-8',

 plus:'M12 5v14M5 12h14', x:'m6 6 12 12M18 6 6 18',
 menu:'M3 6h18M3 12h18M3 18h18',
 search:'M17.5 10.25A7.25 7.25 0 1 1 3 10.25a7.25 7.25 0 0 1 14.5 0ZM16 16l5 5',
 note:'M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9L14.5 21h-9A2.5 2.5 0 0 1 3 18.5v-13A2.5 2.5 0 0 1 5.5 3ZM14 21v-4.5a2.5 2.5 0 0 1 2.5-2.5H21M7.5 8.2h9m-9 4h4.2',
 heart:'M20.45 5.65C18.22 3.36 14.66 3.5 12 6.48 9.34 3.5 5.78 3.36 3.55 5.65c-2.06 2.14-2.06 5.63.22 8.11C6.07 16.34 12 20.6 12 20.6s5.93-4.26 8.23-6.84c2.28-2.48 2.28-5.97.22-8.11Z',
 archive:'M3 3.5h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1ZM4 8.5V19q0 1.6 2 1.6h12q2 0 2-1.6V8.5M10 13h4',
 trash:'M3 6h18M9 6V4q0-1.5 1.5-1.5h3Q15 2.5 15 4v2M5 6l1 13q.2 2 2 2h8q1.8 0 2-2l1-13M10 10v7m4-7v7',
 moon:'M20.96 13.2a9.2 9.2 0 1 1-10.4-10.3A7.2 7.2 0 0 0 20.96 13.2Z',
 settings:'M10 2h4l.6 2.4 2.2 1.3 2.4-.6 2 3.6-1.7 1.9v2.8l1.7 1.9-2 3.6-2.4-.6-2.2 1.3L14 22h-4l-.6-2.4-2.2-1.3-2.4.6-2-3.6 1.7-1.9v-2.8L2.8 8.7l2-3.6 2.4.6 2.2-1.3Zm5.5 10a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0Z',
 grid:'M3.25 5q0-1.75 1.75-1.75h3.25Q10 3.25 10 5v3.25Q10 10 8.25 10H5q-1.75 0-1.75-1.75ZM14 5q0-1.75 1.75-1.75H19q1.75 0 1.75 1.75v3.25Q20.75 10 19 10h-3.25Q14 10 14 8.25ZM3.25 15.75Q3.25 14 5 14h3.25Q10 14 10 15.75V19q0 1.75-1.75 1.75H5q-1.75 0-1.75-1.75ZM14 15.75Q14 14 15.75 14H19q1.75 0 1.75 1.75V19q0 1.75-1.75 1.75h-3.25Q14 20.75 14 19Z',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
 sort:'M7 3v18m-3.5-4L7 21l3.5-4M11 5h10m-10 5h7m-7 5h4',
 pin:'M15.2 2.8a1.3 1.3 0 0 0-1.85 0l-1.2 1.25.35 2-4.6 3.6-3.4.35L3 11.5l9.5 9.5 1.5-1.5.35-3.4 3.6-4.6 2 .35 1.25-1.2a1.3 1.3 0 0 0 0-1.85ZM7.75 16.25 2.5 21.5',
 clock:'M21.4 12A9.4 9.4 0 1 1 2.6 12a9.4 9.4 0 1 1 18.8 0ZM12 6.7v5.5l3.5 2.2',
 check:'m4.4 12.2 5 5L20 6.7', tasks:'M10 5.5h11M10 12h11M10 19h11M2.5 5l1.4 1.4L6.6 3.6M2.5 12l1.4 1.4 2.7-2.8M2.5 19l1.4 1.4 2.7-2.8',
 restore:'M4 4v6h6M4.4 9a8.4 8.4 0 1 1 .8 7.5',
 tag:'M3 4a1 1 0 0 1 1-1h8l9 9q1 1 0 2l-7 7q-1 1-2 0l-9-9ZM8.75 8a.75.75 0 1 1-1.5 0 .75.75 0 1 1 1.5 0Z',
 copy:'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 5V4q0-1.5-1.5-1.5h-10a2 2 0 0 0-2 2v10Q2.5 16 4 16h1',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 upload:'M12 15V3M7 8l5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 pen:'M14.6 5.2l4.2 4.2M3 21l5.1-1.2L21 6.9q1.1-1.1 0-2.2l-1.7-1.8q-1.1-1.1-2.2 0L4.2 15.8Z',
 palette:'M12 2.5a9.5 9.5 0 1 0 0 19c1.7 0 2.3-1.2 1.8-2.6-.6-1.9.4-3.6 2.6-3.6h1c3.2 0 4.2-1.7 4.2-4.3C21.6 6.5 17.3 2.5 12 2.5ZM7 10v.35m4-3v.35m5 1.3v.35M7.5 15v.35',
 share:'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM7.8 10.5l7.4-4M7.8 13.5l7.4 4',
 ban:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM6 6l12 12',
 expand:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6', shrink:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
 undo:'M9 5 3 11l6 6M3 11h10q8 0 8 8',redo:'M15 5l6 6-6 6m6-6H11q-8 0-8 8'
};
function icon(id,filled=false,size=21){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(id==='check'||id==='list'?2.2:1.8)+'" stroke-linecap="round" stroke-linejoin="round">'+(id==='more'?[5,12,19].map(x=>'<circle cx="'+x+'" cy="12" r="1.85" fill="currentColor" stroke="none"/>').join(''):'<path d="'+strokes[id]+'"/>')+'</svg>'
}
const doodles={};
function star(x,y,s,c='#ffcf4c'){
 return '<path transform="translate('+x+' '+y+') scale('+s+')" fill="'+c+'" stroke-width="'+(1.65/s)+'" d="M0-10Q1.2-2.2 7.8 0 1 1.5 0 10-1.8 2-8 0-1.1-2 0-10Z"/>'
}
function doodle(name){
 if(!doodles[name])return '';
 return '<svg class="doodle" aria-hidden="true" viewBox="0 0 145 118" fill="none" stroke="#302a42" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+doodles[name]+'</svg>';
}
doodles.planner=`
<ellipse cx="73" cy="102" rx="46" ry="6" fill="#9d7cef" opacity=".25" stroke="none"/>
<g transform="rotate(-11 72 66)">
<rect x="33" y="28" width="82" height="73" rx="10" fill="#9c80ee"/>
<rect x="29" y="24" width="82" height="72" rx="10" fill="#fffdf9"/>
<path fill="#b394ff" d="M29 46V34q0-10 10-10h62q10 0 10 10v12Z"/>
<path stroke="#8960dc" d="M37 42h65"/>
<g fill="#fefbff"><rect x="44" y="16" width="7.6" height="18" rx="3.8"/><rect x="87" y="16" width="7.6" height="18" rx="3.8"/></g>
<path stroke="#b39bdc" opacity=".6" stroke-width="5.5" stroke-dasharray="1 13" d="M42 58h57M42 70h57M42 82h57"/>
<circle cx="94" cy="84" r="21" fill="#9464f6"/>
<path d="m84 84 6 7 14-15" stroke="#fff" stroke-width="5"/>
</g>
<path d="m19 24 6 6m4-17 2 9m-21 12 9 4"/>`+star(123,38,.93,'#f7dc74')+star(15,83,.76,'#bf96ff');
doodles.bulb=`
<ellipse cx="72" cy="107" rx="26" ry="4" fill="#f0b352" opacity=".32" stroke="none"/>
<g transform="rotate(13 69 60)">
<path fill="#ffcb36" d="M56 80C55 66 40 64 40 47 40 8 99 8 99 47 99 66 83 68 83 80Z"/>
<path d="M93 40q7 15-11 29l-3 10h-7c0-20 24-15 21-39" fill="#ffad2f" stroke="none"/>
<path d="M49 45q1-12 13-16" stroke="#fffce3" stroke-width="5"/>
<path d="M64 79C65 61 52 53 58 50c5-3 6 8 12 8s6-11 11-8c6 4-8 12-7 29" stroke-width="2.3"/>
<path d="M62 92q7 17 16 0" fill="#8381ad"/>
<path d="M56 79h27v9q0 7-7 7H63q-7 0-7-7Z" fill="#ccc4fa"/>
<path d="m57 87 26-3m-22 9 18-3"/>
<path d="m69 8 1-7m30 18 7-8m3 31 11-1M38 20l-7-7m-2 31-11-1m19 25-9 7m73-7 10 6" stroke-width="3.3"/>
</g>`+star(22,69,1,'#ffcf42')+star(128,23,.84,'#fffdf1')+star(97,95,.56);
doodles.books=`
<ellipse cx="73" cy="101" rx="53" ry="7" fill="#47b493" opacity=".24" stroke="none"/>
<g transform="rotate(5 67 83)">
<path d="M36 72h78q-8 10-1 22H36q-14 0-14-11t14-11" fill="#fffdf1"/>
<path d="M65 77h45m-52 6h50m-44 5h45" stroke-width="1.7" stroke="#d3b991"/>
<path d="M116 70H34q-14 0-14 13t14 13h82v-5H62Q52 81 62 75h54Z" fill="#41c39f"/>
<path d="M37 74q-7 8-1 17m10-16q-7 8-1 16" stroke="#ccffeb"/>
<path d="M76 85h13v18l-6-5-7 5Z" fill="#fd8d83"/>
</g>
<g transform="rotate(-6 68 56)">
<path d="M108 50H31q5 10 0 20h77q12 0 12-10t-12-10" fill="#fffbe9"/>
<path d="M33 58h45m-45 6h39" stroke-width="1.8" stroke="#d3b991"/>
<path d="M28 47h80q14 0 14 13t-14 13H28v-5h55q6-8 0-16H28Z" fill="#ae96fa"/>
<path d="M98 52q7 9 0 16m8-16q7 9 0 16" stroke="#ebe3ff"/>
</g>
<g transform="rotate(8 64 40)">
<path d="M39 26h70q-6 8 0 18H39q-10 0-10-9t10-9" fill="#fffef6"/>
<path d="M66 32h39M62 38h43" stroke-width="1.8" stroke="#d3b991"/>
<path d="M111 24H38q-12 0-12 11t12 11h73v-4H62q-6-8 0-14h49Z" fill="#ffca57"/>
<path d="M39 28q-5 6-1 13m10-13q-4 7 0 13" stroke="#fff8cb"/>
</g>
<path d="M111 20l7-10m1 17 11-5M101 16l1-10"/>`+star(13,58,.8,'#ffd35c')+star(81,12,.85,'#75e6b9');
doodles.bag=`
<ellipse cx="73" cy="105" rx="45" ry="6" stroke="none" fill="#d88852" opacity=".26"/>
<g transform="rotate(-8 70 70)">
<path fill="#79cd82" d="M48 60Q11 35 25 25q5-3 12 6c-4-26 17-24 18 0q12-15 14-2c4 9-7 17-7 32Z"/>
<path d="m46 30 7 22m-16-14 12 6" stroke="#357255" stroke-width="2.1"/>
<path d="M72 59Q98-9 113 9c11 13-12 39-19 54Z" fill="#ffbd68"/>
<path d="m97 16 6 8m-14 4 7 8m-13 4 6 7" stroke="#c97838" stroke-width="3.8"/>
<path d="M54 51c-1-15 14-21 22-14 9-6 23-1 22 16S56 69 54 51Z" fill="#ff7964"/>
<path d="M77 37q-1-8-6-12m4 6q2-14 13-11-3 10-13 11" fill="#63bc6f"/>
<path d="M32 51h80l-3 47q0 6-7 6H40q-6 0-6-6Z" fill="#ffae77"/>
<path d="M96 51h16l-3 47q0 6-7 6H86q12-16 10-53Z" fill="#f58c5e" stroke="none"/>
<path d="M32 52h80l-3 46q0 6-7 6H40q-6 0-6-6Z"/>
<path d="M50 65q0 24 21 24t21-24" stroke-width="6"/>
<path d="M50 65q0 24 21 24t21-24" stroke="#fff1d4" stroke-width="2.8"/>
</g>`+star(125,60,.86,'#fee789')+star(19,85,.85,'#ff9875');
doodles.plane=`
<path d="M6 59c-3 36 41 56 44 37 2-12-29-1-12 13 13 10 40-6 49-27" stroke-dasharray="4 6" stroke-width="2.2"/>
<g transform="rotate(7 76 49)">
<path d="m29 53 97-43-20 83-32-19-15 16-4-28Z" fill="#fff"/>
<path d="m55 62 71-52-52 64-15 16Z" fill="#80bbff"/>
<path d="M59 90l6-20 9 4Z" fill="#5e8edf"/>
<path d="M126 10 65 70l41 23Z" fill="#baddff"/>
<path d="M126 10 65 70l41 23Z" fill="#fbfdff"/>
<path d="m123 16-19 75-36-21 7-7 26 15Z" fill="#b2dbff" stroke="none"/>
<path d="M126 10 65 70l41 23Z"/>
</g>
<path d="m35 25-10-6m17-2-4-10m-8 27-13-1" stroke="#598fe5" stroke-width="3.2"/>`+star(64,19,.8,'#ffe37b')+star(125,78,.74,'#78bfff');
doodles.mug=`
<ellipse cx="72" cy="103" rx="49" ry="6" fill="#e686ae" stroke="none" opacity=".28"/>
<path d="M55 31C39 19 64 15 54 5m18 25C59 21 85 16 73 4m15 29q-5-5 2-12" stroke-width="2.8"/>
<g transform="rotate(-6 68 68)">
<path fill="#ffabbe" fill-rule="evenodd" d="M97 54c36-18 38 39-9 35Zm2 8-5 18c25-3 24-24 5-18Z"/>
<path fill="#ffa3b8" d="M26 48q1 51 30 54h16q28-2 31-54"/>
<path fill="#f57499" stroke="none" d="M29 59q10 34 33 36 23 1 35-22-9 29-28 27H55Q34 96 29 59Z"/>
<ellipse cx="64.5" cy="48" rx="38.5" ry="10" fill="#ffe8ee"/>
<path d="M31 53q34-15 67 0-29 11-67 0Z" fill="#935b45" stroke-width="2"/>
<path d="M63 71C51 56 41 77 63 86 86 77 74 56 63 71Z" fill="#fff9e9" stroke-width="2.3"/>
<path d="M36 63q1 6 5 11" stroke="white" stroke-width="3.5"/>
</g>`+star(21,29,.9,'#ffcd47')+star(116,27,.87,'#ff91b4')+star(19,88,.58,'#fff');

