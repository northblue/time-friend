import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardGroups } from '../src/lib/dashboard.ts';
const todo=(id,plannedDate,completedAt=null)=>({id,title:id,notes:null,plannedDate,completedAt,subgoal:null});
test('dashboard separates today, overdue and the next seven calendar days without including completed plans',()=>{
 const data=[todo('today','2026-12-29'),todo('overdue','2026-12-28'),todo('tomorrow','2026-12-30'),todo('last','2027-01-05'),todo('outside','2027-01-06'),todo('done','2026-12-30','2026-12-28T22:00:00Z')];
 const result=dashboardGroups(data,'2026-12-29');
 assert.deepEqual(result.today.map(t=>t.id),['today']);assert.deepEqual(result.overdue.map(t=>t.id),['overdue']);assert.deepEqual(result.upcoming.map(t=>t.id),['tomorrow','last']);assert.equal(result.doneToday,1);
});
test('completed uses Sydney calendar dates, includes today and six preceding days, newest first',()=>{
 const data=[todo('first','2026-11-01','2026-11-16T13:00:00Z'),todo('old','2026-11-01','2026-11-16T12:59:59Z'),todo('today','2026-11-01','2026-11-22T13:00:00Z'),todo('future','2026-11-01','2026-11-23T13:00:00Z')];
 const result=dashboardGroups(data,'2026-11-23');assert.deepEqual(result.recent.map(t=>t.id),['today','first']);assert.equal(result.doneToday,1);
});
test('completion and undo reclassify real tasks without mutating the input',()=>{
 const data=[todo('task','2026-11-23')];
 assert.equal(dashboardGroups(data,'2026-11-23').today.length,1);
 const updated=data.map(t=>({...t,completedAt:'2026-11-23T01:00:00Z'}));
 const result=dashboardGroups(updated,'2026-11-23');assert.equal(result.today.length,0);assert.equal(result.recent.length,1);assert.equal(data[0].completedAt,null);
 assert.equal(dashboardGroups(updated.map(t=>({...t,completedAt:null})),'2026-11-23').today.length,1);
});
