/* KALYRA STATICS — lluvia y relámpagos ambientales */
(()=>{
  if(document.getElementById("kalyra-storm")) return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas=document.createElement("canvas");
  canvas.id="kalyra-storm";
  canvas.setAttribute("aria-hidden","true");
  document.body.prepend(canvas);
  const ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx) return;
  let w=0,h=0,dpr=1, drops=[], bolts=[], flash=0,nextStrike=0,last=0;
  const rand=(a,b)=>Math.random()*(b-a)+a;
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    w=window.innerWidth;h=window.innerHeight;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width=w+"px";canvas.style.height=h+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
    drops=Array.from({length:Math.min(115,Math.round(w/9))},()=>({
      x:rand(0,w),y:rand(0,h),len:rand(7,19),speed:rand(360,680),drift:rand(-35,-12),alpha:rand(.08,.25)
    }));
  }
  function branch(x,y,angle,length,width,depth){
    if(depth<=0||length<5)return;
    const nx=x+Math.cos(angle)*length,ny=y+Math.sin(angle)*length;
    ctx.lineWidth=width;ctx.strokeStyle="rgba(205,225,255,.95)";
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);ctx.stroke();
    if(depth>1){
      branch(nx,ny,angle+rand(-.42,.42),length*rand(.58,.76),width*.68,depth-1);
      if(Math.random()>.38)branch(nx,ny,angle+rand(-1.0,1.0),length*rand(.35,.55),width*.55,depth-2);
    }
  }
  function strike(){
    const x=rand(w*.12,w*.88),y=rand(0,h*.12),end=rand(h*.38,h*.82);
    ctx.save();ctx.shadowColor="#b7d7ff";ctx.shadowBlur=24;
    ctx.strokeStyle="rgba(225,238,255,.98)";ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(x,y);
    let px=x,py=y;
    while(py<end){px+=rand(-35,35);py+=rand(18,48);ctx.lineTo(px,py);}
    ctx.stroke();
    branch(px,py,rand(.9,1.8),rand(35,70),1.2,4);
    ctx.restore();
    flash=rand(.10,.2);
    if(Math.random()>.55) nextStrike=performance.now()+rand(90,220);
  }
  function frame(now){
    const dt=Math.min((now-last)/1000||0,.04);last=now;
    ctx.clearRect(0,0,w,h);
    // Lluvia fina y discreta
    ctx.lineWidth=1;
    for(const d of drops){
      d.x+=d.drift*dt;d.y+=d.speed*dt;
      if(d.y>h+25||d.x<-25){d.x=rand(0,w+30);d.y=-25;}
      ctx.strokeStyle="rgba(170,190,220,"+d.alpha+")";
      ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-3,d.y+d.len);ctx.stroke();
    }
    if(now>nextStrike){strike();nextStrike=now+rand(3600,8200);}
    if(flash>0){ctx.fillStyle="rgba(165,195,255,"+flash+")";ctx.fillRect(0,0,w,h);flash*=.84;if(flash<.008)flash=0;}
    requestAnimationFrame(frame);
  }
  resize();nextStrike=performance.now()+rand(1300,3200);
  window.addEventListener("resize",resize,{passive:true});
  requestAnimationFrame(frame);
})();