// A reproducible test chart drawn here, with off-centre landmarks for checking crops.
export function sample() {
  const c = document.createElement('canvas');
  c.width = c.height = 1600;
  const g = c.getContext('2d');
  g.scale(1.6,1.6);
  let seed = 47;
  const rnd = () => (seed = seed * 16807 % 2147483647)/2147483647;
  const shape = (color,...pts) => {
    g.fillStyle = color; g.beginPath();
    for (const [x,y] of pts) g.lineTo(x,y);
    g.closePath(); g.fill();
  };
  const rect = (color,...box) => {g.fillStyle=color; g.fillRect(...box);};
  const ink = '#112d38', pine = '#175661', foam = '#fbe5b9', red = '#eb552d';
  const sky = g.createLinearGradient(0,0,0,613);
  sky.addColorStop(0,'#1a646c'); sky.addColorStop(.51,'#8dccb0'); sky.addColorStop(1,'#ffe2a4');
  rect(sky,0,0,1000,618);
  g.fillStyle='#ff773c';g.beginPath();g.arc(605,426,149,0,2*Math.PI);g.fill();
  for(let i=0;i<42;i++) rect('#fff4c12e',rnd()*980,200+rnd()*310,20+rnd()*100,1+rnd()*4);
  for(const [x,y,s] of [[292,354,15],[323,330,9],[355,362,13],[731,288,11],[760,308,7]])
    shape(ink,[x-s,y-s*.45],[x,y-2],[x+s,y-s*.5],[x,y+3]);
  function ridge(y,color,offset) {
    const pts = [];
    for(let x=0;x<=1020;x+=10){
      const h=y-0.46*Math.abs(x-500)+Math.sin(x*.021+offset)*21+Math.cos(x*.054)*6-rnd()*12;
      pts.push([x,h]);
    }
    shape(color,...pts,[1010,690],[0,690]);
  }
  ridge(635,'#669884',2);ridge(669,'#337b76',5);ridge(728,pine,0);
  const sea=g.createLinearGradient(0,615,0,1000);
  sea.addColorStop(0,'#6bc3ae');sea.addColorStop(1,'#114158');
  rect(sea,0,610,1000,390);
  for(let i=0;i<1480;i++){
    const y=610+rnd()*390,x=rnd()*1050-65;
    rect(Math.abs(x-587)<rnd()*114?'#ffd27da8':rnd()>.5?'#bce3c73c':'#15454e42',x,y,6+rnd()*64,1+rnd()*3);
  }
  shape(ink,[0,506],[135,572],[239,590],[278,574],[368,556],[438,562],[482,540],[536,559],[568,610],[636,658],[691,661],[765,718],[582,718],[564,688],[228,772],[0,777]);
  shape(pine,[0,540],[209,626],[422,562],[289,625],[330,680],[178,657],[0,721]);
  shape('#27596a',[322,626],[450,564],[489,608],[461,593],[421,646],[363,688]);
  shape('#dd713c',[486,539],[531,555],[580,630],[513,581]);
  for(let x=0;x<365;x+=8+rnd()*15){
    const y=559+Math.sin(x/102)*35,h=20+(1-x/365)*rnd()*200;
    for(let j=0;j<3;j++) shape(ink,[x,y-h+j*h*.23],[x-h*.14,y-h*.51+j*h*.3],[x+h*.14,y-h*.51+j*h*.3]);
    rect(ink,x-2,y-h*.6,5,h*.78);
  }
  rect(foam,357,512,83,49);rect('#c7a581',414,512,28,49);
  shape(red,[342,514],[366,488],[422,488],[451,514]);rect(ink,371,529,13,16);rect(ink,395,529,13,32);
  shape(foam,[455,371],[503,371],[523,556],[434,556]);
  shape('#e6b07f',[485,371],[503,371],[523,556],[493,556]);
  shape(red,[448,427],[509,427],[514,468],[443,468]);
  rect(ink,441,362,76,13);rect(ink,452,323,54,39);rect('#ffbb48',457,329,44,28);rect(foam,469,329,19,28);
  rect(ink,477,288,4,30);shape(ink,[442,325],[479,300],[516,325]);rect(ink,464,388,10,19);rect(ink,465,484,9,16);rect(ink,463,521,18,35);
  for(let x=438;x<=522;x+=14) rect(ink,x,345,2,21);
  rect(ink,437,345,87,2);
  shape(ink,[0,727],[116,776],[280,743],[238,825],[349,850],[435,948],[561,1000],[0,1000]);
  shape(ink,[1000,661],[938,718],[912,725],[881,788],[801,831],[758,915],[651,958],[604,1000],[1000,1000]);
  const grain=g.getImageData(0,0,c.width,c.height);
  for(let i=0;i<grain.data.length;i+=4){
    const d=(rnd()-.5)*18;
    for(let j=0;j<3;j++) grain.data[i+j]+=d;
  }
  g.putImageData(grain,0,0);
  return c;
}
