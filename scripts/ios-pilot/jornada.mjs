/* Una jornada inventada i comprimida per provar el motor sencer.
 * Relleu a Selva de Mar → conducció a La Pau → trasllat de viatger → un altre tren → … → final.
 * Les regles són les del motor; aquí només hi ha horari, trens i avaries de xarxa. */
const MIN=60000,FAULTS=['tall','500','lent'],LONG=45000;
const two=n=>String(n).padStart(2,'0');

export function jornada(Motor,now,minutes){
 // Hora de Madrid, com el motor: la màquina de proves pot anar en UTC.
 const [h,m,s]=Motor.clock(now).split(':').map(Number),midnight=Math.floor(now/1000)*1000-((h*60+m)*60+(s||new Date(now).getUTCSeconds()))*1000;
 const start=Math.ceil((now-midnight)/MIN),stop=start+minutes,rows=[],drives=[],trains=['405','408','411','402'];
 // Cada tren són 7 min, i entre trens 8 de trasllat i, un de cada dos, 3 d'espera. El que sobra va a la primera espera,
 // perquè la jornada duri de debò els minuts demanats.
 let used=7;for(let i=0;used+15+(i%2?3:0)<=minutes-4;i++)used+=15+(i%2?3:0);
 const first=stop-used;let at=first;
 const add=(length,...rest)=>{rows.push([at,at+length,...rest].join());at+=length};
 rows.push([start-6,first,'EST','417','417','','',''].join());
 for(let i=0;;i++){
  const train=trains[i%trains.length];
  drives.push({train,start:midnight+at*MIN});
  add(7,'CON','417','413',train,'2','RET');
  const wait=i%2?3:0;                                   // un relleu directe i un amb espera, alternats
  if(at+8+wait+7>stop)break;
  add(8,'TRA','413','417','','','');
  if(wait)add(wait,'EST','417','417','','','');
 }
 const world=new Motor.Synthetic();
 for(let i=0;i<12;i++){const id='4'+two(i+13);world.place(id,417,2,now+(i+.4)*Motor.LAP/12)}
 // El primer tren s'endarrereix un minut abans d'arribar: l'hora prevista ha de canviar.
 drives.forEach((d,i)=>world.place(d.train,417,2,d.start,i?[]:[{from:now+90000,delayMs:60000}]));
 const end=midnight+at*MIN,faults=[];
 for(let t=now+3*MIN+20000,i=0;t+LONG+MIN<end;t+=4*MIN,i++)faults.push({mode:FAULTS[i%3],from:t,to:t+LONG});
 const iso=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return {world,date:iso,schedule:rows.join(';'),faults,end,trains:drives.map(d=>d.train),transfers:rows.filter(r=>r.includes(',TRA,')).length,minutes};
}
export const faultAt=(faults,now)=>(faults||[]).find(f=>now>=f.from&&now<f.to)?.mode||null;
