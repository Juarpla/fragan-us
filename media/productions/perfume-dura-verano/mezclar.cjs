const {execFileSync} = require('node:child_process');
const {duration, clips} = require('./clips.json');

function ffmpeg(args) {
  execFileSync('ffmpeg',['-y','-v','error',...args],{stdio:'inherit'});
}

const voice = 'exports/voz.wav';
const delays=clips.map(({t},i)=>`[${i}:a]aresample=48000,highpass=f=72,adelay=${Math.round(t*1000)}:all=1[v${i}]`);
const labels=clips.map((_,i)=>`[v${i}]`).join('');
ffmpeg([
  ...clips.flatMap(({file})=>['-i',file]),
  '-filter_complex',[...delays,`${labels}amix=inputs=${clips.length}:normalize=0,apad=whole_dur=${duration}[out]`].join(';'),
  '-map','[out]','-t',String(duration),'-c:a','pcm_f32le',voice,
]);
if(process.argv.includes('--solo-voz')) process.exit(0);

const mix=[
  '[0:a]loudnorm=I=-28:TP=-6:LRA=9,aresample=48000[score]',
  '[1:a]loudnorm=I=-16:TP=-2:LRA=9,aresample=48000,pan=stereo|c0=c0|c1=c0[voice]',
  '[score][voice]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.84:level=false:latency=true[a]',
].join(';');
ffmpeg([
  '-i','exports/imagen-musica.mp4','-i',voice,'-filter_complex',mix,'-map','0:v:0','-map','[a]',
  '-c:v','copy','-c:a','aac','-b:a','192k','-t',String(duration),'-movflags','+faststart',
  '-metadata','title=Cómo hacer que tu perfume dure más en verano · FraganUS',
  '-metadata','artist=FraganUS',
  '-metadata','comment=Referencias visuales: Costa Verde (Rafajs77, dominio público), White moisturizer (Kulmalukko, CC BY 3.0), White coutil (Kendra Librarian, CC0). Referencias adicionales en CREDITS.md. Ilustración original.',
  'exports/fraganus-perfume-dura-en-verano.mp4',
]);
