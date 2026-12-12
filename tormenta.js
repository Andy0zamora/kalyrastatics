/* KALYRA STATICS — tormenta eléctrica ambiental */
(()=>{
  if(document.getElementById("kalyra-storm")) return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas=document.createElement("canvas");
  canvas.id="kalyra-storm";
  canvas.setAttribute("aria-hidden","true");
  document.body.prepend(canvas);
  const ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx) return;

  let w=0,h=0,dpr=1,drops=[],bolts=[],flash=0,nextStrike=0,last=0,burstQueue=0;
  const rand=(a,b)=>Math.random()*(b-a)+a;

  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,1.5);
    w=window.innerWidth;h=window.innerHeight;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width=w+"px";canvas.style.height=h+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
    drops=Array.from({length:Math.min(190,Math.round(w/6))},()=>({
      x:rand(0,w),y:rand(0,h),len:rand(9,23),speed:rand(380,760),
      drift:rand(-55,-18),alpha:rand(.10,.32)
    }));
  }

  // Los segmentos se guardan para que cada descarga permanezca visible
  // durante varios fotogramas, en lugar de desaparecer inmediatamente.
  function makeBranch(points,depth,width,segments){
    if(depth<=0||points.length<2)return;
    for(let i=1;i<points.length;i++){
      segments.push({x1:points[i-1].x,y1:points[i-1].y,x2:points[i].x,y2:points[i].y,width});
    }
    if(depth>1){
      const p=points[points.length-1];
      const angle=Math.atan2(p.y-points[points.length-2].y,p.x-points[points.length-2].x);
      const branches=Math.random()>.3?2:1;
      for(let b=0;b<branches;b++){
        const a=angle+rand(-.95,.95),len=rand(45,105);
        const branchPoints=[p];let x=p.x,y=p.y;
        for(let j=0;j<3;j++){
          x+=Math.cos(a+rand(-.3,.3))*len/3;
          y+=Math.sin(a+rand(-.3,.3))*len/3;
          branchPoints.push({x,y});
        }
        makeBranch(branchPoints,depth-1,width*.62,segments);
      }
    }
  }

  function createBolt(){
    const x=rand(w*.06,w*.94),startY=rand(-35,h*.08);
    const endY=rand(h*.48,h*.92),points=[{x,y:startY}];
    let px=x,py=startY;
    while(py<endY){
      px+=rand(-42,42);py+=rand(22,Math.max(30,h*.055));
      points.push({x:px,y:Math.min(py,endY)});
    }
    const segments=[];
    makeBranch(points,4,rand(1.5,2.8),segments);
    // Una descarga secundaria cercana, como ramificación de la principal.
    if(Math.random()>.32){
      const anchor=points[Math.floor(points.length*rand(.35,.75))];
      const side=[anchor];let sx=anchor.x,sy=anchor.y;
      for(let i=0;i<4;i++){sx+=rand(-35,35);sy+=rand(18,42);side.push({x:sx,y:sy});}
      makeBranch(side,3,1.15,segments);
    }
    bolts.push({segments,born:performance.now(),life:rand(360,620),phase:rand(0,10)});
    flash=Math.max(flash,rand(.09,.19));
  }

  function lightning(now){
    // Descargas en ráfagas: varios rayos en diferentes zonas del cielo.
    if(burstQueue>0&&now>=nextStrike){
      createBolt();burstQueue--;
      nextStrike=now+rand(100,260);
      return;
    }
    if(now>=nextStrike){
      createBolt();
      burstQueue=Math.random()>.28?Math.floor(rand(1,3)):0;
      nextStrike=now+rand(1700,3900);
    }
  }

  function drawBolts(now){
    bolts=bolts.filter(b=>now-b.born<b.life);
    for(const b of bolts){
      const age=(now-b.born)/b.life;
      const flicker=(Math.sin((now-b.born)*.045+b.phase)>-.45)?1:.34;
      const alpha=(1-age)*flicker;
      ctx.save();
      ctx.globalAlpha=alpha;
      ctx.shadowColor="#a9ccff";ctx.shadowBlur=28;
      ctx.strokeStyle="rgba(191,218,255,.98)";
      ctx.lineCap="round";ctx.lineJoin="round";
      for(const s of b.segments){
        ctx.lineWidth=s.width;
        ctx.beginPath();ctx.moveTo(s.x1,s.y1);ctx.lineTo(s.x2,s.y2);ctx.stroke();
      }
      ctx.shadowBlur=7;ctx.strokeStyle="rgba(255,255,255,.98)";
      for(const s of b.segments){
        ctx.lineWidth=Math.max(.55,s.width*.38);
        ctx.beginPath();ctx.moveTo(s.x1,s.y1);ctx.lineTo(s.x2,s.y2);ctx.stroke();
      }
      ctx.restore();
    }
  }

  function frame(now){
    const dt=Math.min((now-last)/1000||0,.04);last=now;
    ctx.clearRect(0,0,w,h);

    // Lluvia constante, visible pero sin tapar el contenido.
    ctx.lineWidth=1;
    for(const d of drops){
      d.x+=d.drift*dt;d.y+=d.speed*dt;
      if(d.y>h+28||d.x<-28){d.x=rand(0,w+35);d.y=-28;}
      ctx.strokeStyle="rgba(177,198,229,"+d.alpha+")";
      ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-4,d.y+d.len);ctx.stroke();
    }

    lightning(now);
    drawBolts(now);

    if(flash>0){
      ctx.fillStyle="rgba(160,190,255,"+flash+")";
      ctx.fillRect(0,0,w,h);
      flash*=.82;if(flash<.006)flash=0;
    }
    requestAnimationFrame(frame);
  }

  resize();
  nextStrike=performance.now()+rand(700,1500);
  window.addEventListener("resize",resize,{passive:true});
  requestAnimationFrame(frame);
})();