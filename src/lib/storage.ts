import { useCallback, useEffect, useState } from 'react';
export type Progress = { completed: string[]; saved: string[]; projects: Record<string, number[]>; drafts: Record<string,string>; reviewed: string[]; activity: Record<string,number>; minutes: number };
export const todayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const empty: Progress = {completed:[],saved:[],projects:{},drafts:{},reviewed:[],activity:{},minutes:0};
export function readStorage<T>(key:string,fallback:T):T { try {const raw=localStorage.getItem(key); return raw===null?fallback:JSON.parse(raw) as T;} catch {return fallback;} }
export function readProgress():Progress {
 const value=readStorage<Partial<Progress>|null>('devspace-progress-v1',null);
 if(!value || typeof value!=='object' || Array.isArray(value)) return empty;
 return {
 completed:Array.isArray(value.completed)?value.completed.filter((v):v is string=>typeof v==='string'):[],
 saved:Array.isArray(value.saved)?value.saved.filter((v):v is string=>typeof v==='string'):[],
 reviewed:Array.isArray(value.reviewed)?value.reviewed.filter((v):v is string=>typeof v==='string'):[],
 projects:value.projects && typeof value.projects==='object'?Object.fromEntries(Object.entries(value.projects).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.filter(n=>Number.isInteger(n)&&n>=0)])): {},
 drafts:value.drafts && typeof value.drafts==='object'?Object.fromEntries(Object.entries(value.drafts).filter(([,v])=>typeof v==='string')):{},
 activity:value.activity && typeof value.activity==='object'?Object.fromEntries(Object.entries(value.activity).filter(([,v])=>typeof v==='number'&&Number.isFinite(v)&&v>=0)):{},
 minutes:typeof value.minutes==='number'&&Number.isFinite(value.minutes)&&value.minutes>=0?value.minutes:0
 };
}
export function useProgress() {
 const [progress,setProgress] = useState<Progress>(readProgress);
 const [storageError,setStorageError]=useState(false);
 const update = useCallback((transform:(current:Progress)=>Progress) => setProgress(transform), []);
 useEffect(()=>{try{localStorage.setItem('devspace-progress-v1',JSON.stringify(progress));setStorageError(false);}catch{setStorageError(true);}},[progress]);
 return {progress,update,storageError};
}
export function streakFor(activity:Record<string,number>):number {
 const date=new Date();if(!activity[todayKey(date)])date.setDate(date.getDate()-1);
 let count=0;while(activity[todayKey(date)] && count<3650){count++;date.setDate(date.getDate()-1);}return count;
}
