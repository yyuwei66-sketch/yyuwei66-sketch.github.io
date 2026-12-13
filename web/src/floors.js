import {tr} from './language.js';

// Hit regions for the four storeys built in tower.js.
export const FLOORS = [
  { id: 1, name: 'Parlor', time: 'morning',   y0: 0.13, y1: 0.64, r: 0.56 },
  { id: 2, name: 'Study',   time: 'afternoon', y0: 0.64, y1: 1.02, r: 0.47 },
  { id: 3, name: 'Robot Workshop', time: 'dusk', y0: 1.02, y1: 1.31, r: 0.49 },
  { id: 4, name: 'Observatory', time: 'night',     y0: 1.31, y1: 1.92, r: 0.42 },
];

export function floorTitle(floor) {
  return tr(`Floor ${floor.id} · ${floor.name}`,['','一楼 · 会客厅','二楼 · 书房','三楼 · 机器人工作室','四楼 · 观星台'][floor.id]);
}


// Azimuth from the front door. The interior bays use the opposite wall normal.
// The only movable side window is the parlor's flower window.
export function windowOpen(id,flowerOpen=false){
  return id===2||id===4||(id===1&&flowerOpen);
}

export const parlorBays=[
  {angle:-54,view:'parlor-left'},
  {angle:54,view:'parlor-right'},
  {angle:-126,view:'parlor-flower',working:true}
];
