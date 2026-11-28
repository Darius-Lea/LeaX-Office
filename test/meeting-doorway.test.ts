import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url)),scene=readFileSync(join(root,'public/office3d.js'),'utf8');
// Darius (2026-11-27): the glass meeting room must be enterable on foot,
// walking through the doorway gap between the front rails, like a real room.
// The old canExploreAt blocked the whole meeting quadrant (invisible wall).
// Extract the real collision functions from the scene source and exercise them.
function extract(name){
 const start=scene.indexOf(`function ${name}(`);assert.ok(start>=0,`${name} exists in office3d.js`);
 let depth=0,end=-1;for(let i=scene.indexOf('{',start);i<scene.length;i++){if(scene[i]==='{')depth++;else if(scene[i]==='}'&&--depth===0){end=i+1;break;}}
 assert.ok(end>start,`${name} body closes`);return scene.slice(start,end);
}
const canExploreAt=new Function('workforce','campusOffice',`${extract('canExploreAt')};return canExploreAt;`)({children:[]},'hq');
const inMeetingInterior=new Function(`${extract('inMeetingInterior')};return inMeetingInterior;`)();
test('meeting doorway: collision follows the glass walls, rails and table',()=>{
 // The doorway gap between the front rails (x -8.05..-6.55 at z -5.18) is walkable.
 assert.equal(canExploreAt(-7.3,-5.18),true,'doorway gap centre is walkable');
 assert.equal(canExploreAt(-6.8,-5.18),true,'doorway gap right edge is walkable');
 assert.equal(canExploreAt(-7.8,-5.18),true,'doorway gap left edge is walkable');
 // The two front rail segments block.
 assert.equal(canExploreAt(-5.5,-5.18),false,'right front rail blocks');
 assert.equal(canExploreAt(-9.1,-5.18),false,'left front rail blocks');
 assert.equal(canExploreAt(-4.6,-5.18),false,'rail segment near right wall blocks');
 // The glass side walls block along their whole span.
 assert.equal(canExploreAt(-4.35,-7),false,'right glass wall blocks');
 assert.equal(canExploreAt(-4.35,-5.5),false,'right glass wall blocks near the front');
 assert.equal(canExploreAt(-10.12,-7),false,'left glass wall blocks');
 // Inside the room is walkable (the old quadrant block is gone), table is not.
 assert.equal(canExploreAt(-7.3,-6),true,'inside the room, in front of the table');
 assert.equal(canExploreAt(-7,-6.2),true,'inside the room beside the chairs');
 assert.equal(canExploreAt(-7.3,-7.3),false,'table footprint blocks');
 assert.equal(canExploreAt(-9,-7.3),false,'table end blocks');
 // Outside the room stays as before.
 assert.equal(canExploreAt(-7.3,-4.6),true,'just outside the doorway');
 assert.equal(canExploreAt(-3.9,-7),true,'beside the glass wall, outside the room');
 assert.equal(canExploreAt(-10.2,0),false,'outer bounds still block');
 assert.equal(canExploreAt(0,8.5),true,'entrance spawn still walkable');
 // Desk blocking is unchanged.
 const withDesk=new Function('workforce','campusOffice',`${extract('canExploreAt')};return canExploreAt;`)({children:[{userData:{id:'Alpha'},position:{x:0,z:0}}]},'hq');
 assert.equal(withDesk(0,0),false,'desk footprint still blocks');
 assert.equal(withDesk(3,0),true,'clear of the desk still walks');
});
test('meeting doorway: interior zone and entry/exit wiring',()=>{
 assert.equal(inMeetingInterior(-7.3,-5.4),true,'just inside the doorway counts as inside');
 assert.equal(inMeetingInterior(-7.3,-5.2),false,'in the doorway itself is not yet inside');
 assert.equal(inMeetingInterior(-7.3,-4.6),false,'outside the doorway is not inside');
 assert.equal(inMeetingInterior(-3.9,-7),false,'beside the room is not inside');
 assert.ok(!scene.includes('if(x< -4.02&&z< -4.85)return false;'),'old invisible quadrant wall is gone');
 assert.ok(scene.includes('enterMeetingRoom(true)'),'walking in calls enterMeetingRoom as a walk-in');
 assert.ok((scene.match(/checkMeetingDoorway\(\)/g)||[]).length>=3,'doorway check runs from movement paths');
 assert.ok(scene.includes('explorePosition.set(-7.3,1.65,-4.6)'),'walk-in exit places the founder just outside the doorway');
 assert.ok(scene.includes("meetingHit.userData.action='meeting'"),'click marker entry is unchanged');
 assert.ok(scene.includes("walkTarget={x:-7.3,z:-5.18}"),'tap-to-walk into the room routes via the doorway');
});
