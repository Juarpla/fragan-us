(() => {
  const {navy,cream,ease,shape,round,ellipse,text,coast}=FILM.verano;
  const night='#3a2949';
  const oct='M-37-64h74l27 27v74L37 64h-74l-27-27v-74Z';
  const glints='M-30-33l-14 14 M30-33l14 14 M-30 33l-14-14 M30 33l14-14';
  FILM.scene({id:'marca',draw(c,t){
    const sky=c.createRadialGradient(543,820,60,543,895,1240);
    sky.addColorStop(0,'#fde4c4');sky.addColorStop(.55,'#eab49f');sky.addColorStop(1,'#8c6090');
    c.fillStyle=sky;c.fillRect(0,0,1080,1920);
    c.save();c.scale(1,1.42);coast(c,t,true);c.restore();
    const overlay=c.createLinearGradient(0,790,0,1550);
    overlay.addColorStop(0,'#fae1d000');overlay.addColorStop(.35,'#f5d5b9');
    overlay.addColorStop(.8,'#e9bca8');overlay.addColorStop(1,'#d8a4a700');
    c.fillStyle=overlay;c.fillRect(0,790,1080,800);
    c.save();c.globalAlpha=ease((t-.18)/.92);
    const s=.73+ease((t-.32)/.86)*.62;
    c.save();c.translate(512,654);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
    ellipse(c,0,0,105,105,null,'#6f496b80',1.6);
    round(c,-84,-84,168,168,34,night);
    shape(c,oct,null,cream,5.5);shape(c,glints,null,cream,3.5);
    text(c,'F',0,35,'700 108px Arial',cream);
    c.restore();
    text(c,'FraganUS',514,961,'700 127px Georgia',night);
    text(c,'Compra perfumes en Perú',513,1050,'700 49px Arial',night);
    round(c,248,1132,528,108,54,cream,night,3);
    text(c,'fraganus.link',512,1201,'700 55px Arial',night);
    c.restore();
  }});
})();
