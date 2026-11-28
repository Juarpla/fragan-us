const fs=require('node:fs');
const voice=require('./locucion/duraciones.json');
const start=[0,8,16,27,36,44];
const lead=.125;
const plan=[
  ['calor','MAÑANA → MEDIODÍA',['Que tu perfume','dure en verano'],[[.19,'Te perfumas al salir.'],[1.72,'Al mediodía,'],[2.81,'casi no lo sientes.'],[4.24,'¿Qué puedes hacer'],[5.25,'para que te acompañe'],[6.14,'más en verano?']]],
  ['piel','01 / ANTES DE SALIR',['Hidrata la piel'],[[.18,'Primero, si tienes la piel seca,'],[2.30,'ponte una crema sin perfume.'],[4.25,'Deja que se absorba'],[5.55,'y luego aplica tu fragancia.']]],
  ['ropa','02 / ANTES DE VESTIRTE',['Prueba en la ropa'],[[.19,'Segundo,'],[1.17,'la ropa puede conservar'],[2.59,'el aroma más tiempo.'],[4.20,'Si la tela lo permite,'],[5.75,'prueba un rocío ligero'],[6.85,'en una parte escondida,'],[8.51,'por si deja marca.']]],
  ['retoque','03 / AL CAER LA TARDE',['Lleva un atomizador'],[[.18,'Y si vas a pasar el día fuera,'],[2.18,'lleva un atomizador pequeño.'],[4.27,'Al caer la tarde,'],[5.68,'puedes retocar con un solo rocío.']]],
  ['marca','',[],[[.20,'Así puedes seguir disfrutando'],[1.60,'tu aroma cuando baja el sol.'],[3.78,'Encuentra tu perfume favorito'],[5.53,'en fraganus.link.']]],
];
const duration=start.at(-1);
const clips=voice.map(({archivo,muestras,frecuencia_hz},i)=>{
  const t=start[i]+lead;
  if(t+muestras/frecuencia_hz>start[i+1]) throw Error('Speech extends beyond its scene.');
  return {file:`locucion/${archivo}`,t};
});
const shots=plan.map(([id,label,title,lines],i)=>({
  id,label,title,start:start[i],end:start[i+1],file:`0${i+1}-${id}.js`,
  mode:'illustrated', spokenUntil:voice[i].segundos+lead-.33,
  phrases:lines.map(([at,text])=>({at:at+lead,text})),
}));
const cues=[[0,'spray'],[2.35,'tick'],[3.25,'tick'],[4.15,'tick'],[8,'cut'],[10.25,'drop'],[14.625,'spray'],
  [16,'cut'],[21.4,'spray'],[27,'zip'],[31,'cut'],[34.1,'spray'],[36,'sea'],[39.5,'resolve']].map(([t,kind])=>({t,kind}));
fs.writeFileSync('src/timeline.js','FILM.TIMELINE = '+JSON.stringify({title:'Cómo hacer que tu perfume dure más en verano · FraganUS',width:1080,height:1920,fps:24,bpm:120,safeBottom:1510,duration,shots,cues},null,2)+';\n');
fs.writeFileSync('clips.json',JSON.stringify({duration,clips}));
