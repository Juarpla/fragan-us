(() => {
  const {navy,cream,coral,aqua,ease,clamp,shape,round,ellipse,text,coast}=FILM.verano;
  const frame=[85,462,850,756,30];
  function bottle(c,t){
    const leave=ease((t-1.6)/1.7);
    if(leave>=1)return;
    c.save();c.translate(338-75*leave,927+360*leave);c.rotate(-.18);
    const gold=c.createLinearGradient(-92,0,98,0);
    gold.addColorStop(0,'#ffe2a0');gold.addColorStop(.47,'#f6b665');gold.addColorStop(1,'#c7664d');
    round(c,-36,-176,72,71,9,'#c99864',navy,5);
    for(let i=0;i<6;i++) shape(c,`M${-23+i*9} -169v51`,null,'#f3d08c',2);
    round(c,-23,-187,46,24,5,cream,navy,4);
    round(c,-102,-113,204,240,40,gold,navy,6);
    round(c,-88,-99,176,210,29,null,'#ffe9a9',3);
    round(c,-51,-30,102,80,8,cream,navy,3);
    shape(c,'M-24 11q23-7 47 0M0-14v49m-17-41l33 32M18-5l-34 29',null,coral,3);
    c.restore();
    const f=ease(t/.86);
    c.save();c.globalAlpha=(1-leave)*(.75+.25*f);
    for(let i=0;i<40;i++){
      const u=((i*.618+t*.57)%1);
      const x=316+u*527,y=724-u*123+u*(i%7-3)*20;
      ellipse(c,x,y,2+(i%4),2+(i%4),i%4?cream:'#fff9ef',null);
    }
    shape(c,'M331 725Q468 629 861 579',null,'#ffeed1bb',3);
    c.restore();
  }
  function clock(c,t){
    const enter=ease((t-1.95)/.85), leave=ease((t-7.15)/.74);
    if(enter===0)return;
    const x=593,y=851,r=177*(.7+enter*.3+leave*.25);
    const dial=Math.PI*(-.99+.99*ease((t-2.7)/2.6));
    c.save();c.globalAlpha=enter;
    ellipse(c,x+7,y+11,r,r,'#18384856');
    ellipse(c,x,y,r,r,cream,navy,5);
    ellipse(c,x,y,r-18,r-18,null,'#d87855',2.1);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6, a0=r-(i%3?37:45), a1=r-26;
      shape(c,`M${x+Math.sin(a)*a0} ${y-Math.cos(a)*a0}L${x+Math.sin(a)*a1} ${y-Math.cos(a)*a1}`,null,navy,i%3?3:5);
    }
    const hour=1.1*dial, minute=dial*5;
    c.lineCap='round';
    shape(c,`M${x} ${y}l${71*Math.sin(hour)} ${-71*Math.cos(hour)} M${x} ${y}l${109*Math.sin(minute)} ${-109*Math.cos(minute)}`,null,navy,9);
    ellipse(c,x,y,12,12,coral,navy,2);
    round(c,x-96,y+58,192,49,16,aqua,navy,2);
    text(c,t<3?'07:30':t<4.25?'10:00':'12:00',x,y+92,'700 30px Arial');
    c.restore();
  }
  FILM.scene({id:'calor',draw(c,t){
    c.save();c.beginPath();c.roundRect(...frame);c.clip();
    const zoom=1+.12*ease(t/5.6);
    c.save();c.translate(535,850);c.scale(zoom,zoom);c.translate(-535,-850);
    coast(c,t,false);c.restore();
    bottle(c,t);clock(c,t);
    c.restore();
    round(c,...frame,null,navy,3);
    round(c,109,481,217,49,15,cream,navy,2);
    text(c,'COSTA VERDE · LIMA',217,513,'700 21px Arial');
  }});
})();
