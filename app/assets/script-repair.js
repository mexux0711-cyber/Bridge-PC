// Bridge Mobile · IMe and Hirxs · GPL-3.0. Pure planning over a project snapshot.
// Never import a module, run either project's build, or write to its file system.
(() => {
'use strict';
const modulePath = /\.(?:js|ts)$/i;
const fold = path => path.normalize('NFC').toLowerCase();
const directory = path => path.slice(0,path.lastIndexOf('/'));
const safe = path => typeof path === 'string' && path.length <= 768 && path.split('/').length <= 24 &&
 !/[\\:*?"<>|~#%\x00-\x1f]/.test(path) && path.split('/').every(p =>
  p && !p.startsWith('.') && p.trim() === p && !p.endsWith('.') && p.length <= 255 &&
  !/^(?:aux|con|prn|nul|com\d|lpt\d)(?:\.|$)/i.test(p) &&
  !['__proto__','prototype','constructor','extensions','builds'].includes(p.toLowerCase()));

// A regular expression over the manifest would also match examples in comments
// or arbitrary "entry" fields. Record string spans while reading JSON with
// comments and trailing commas. Preserve every byte outside modules[i].entry.
function readManifest(raw) {
 const tokens = /\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|[{}[\],:]|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
 let pos = 0, token, start;
 const entries = new Map();
 function invalid() { throw Error('manifest') }
 function advance() {
  do {
   if (pos === raw.length) { token = null; return }
   tokens.lastIndex = start = pos;
   const part = tokens.exec(raw);
   if (!part) invalid();
   token = part[0];
   pos = tokens.lastIndex;
  } while (/^[\s/]/.test(token));
 }
 function read(path) {
  if (path.length > 80 || !token) invalid();
  if (token !== '{' && token !== '[') {
   if (path.length === 3 && path[0] === 'modules' && path[2] === 'entry' && token[0] === '"')
    entries.set(path[1],{start,end:pos});
   const value = JSON.parse(token);
   advance();
   return value;
  }
  const list = token === '[', close = list ? ']' : '}', result = list ? [] : Object.create(null);
  advance();
  while (token !== close) {
   let name = result.length;
   if (!list) {
    if (token?.[0] !== '"') invalid();
    name = JSON.parse(token);
    if (Object.hasOwn(result,name)) invalid();
    advance();
    if (token !== ':') invalid();
    advance();
   }
   result[name] = read([...path,name]);
   if (token === close) break;
   if (token !== ',') invalid();
   advance();
  }
  advance();
  return result;
 }
 advance();
 const data = read([]);
 if (token !== null || !Array.isArray(data?.modules)) invalid();
 return {data,entries};
}

function relative(from,to) {
 const left = directory(from).split('/'), right = to.split('/');
 let equal = 0;
 while (equal < left.length && left[equal] === right[equal]) equal++;
 const path = '../'.repeat(left.length-equal) + right.slice(equal).join('/');
 return path.startsWith('../') ? path : './' + path;
}
function normalize(parent,spec) {
 const parts = parent.split('/');
 if (/[\\?#%\x00-\x1f]/.test(spec) || spec.startsWith('/')) return null;
 for (const part of spec.split('/')) {
  if (part === '.' || !part) continue;
  if (part === '..') {
   if (!parts.length) return null;
   parts.pop();
  } else parts.push(part);
 }
 return parts.join('/');
}
function catalogue(files,dirs) {
 // Keep exact spellings for resolution and a second index for collisions on
 // case-insensitive providers. A file cannot become another file's directory.
 const names = new Map(), folders = new Map(), collisions = new Set();
 for (const dir of dirs) folders.set(fold(dir),dir);
 function add(path) {
  if (names.has(fold(path))) collisions.add(fold(path));
  names.set(fold(path),path);
  let slash = path.indexOf('/');
  while (slash !== -1) {
   const part = path.slice(0,slash);
   folders.set(fold(part),part);
   slash = path.indexOf('/',slash+1);
  }
 }
 for (const path of files) add(path);
 function conflict(path) {
  const key = fold(path);
  let hit = names.get(key) || folders.get(key) || names.get(key.replace(/\.(js|ts)$/,(_,ext)=>ext === 'js' ? '.ts' : '.js'));
  let slash = path.indexOf('/');
  while (!hit && slash !== -1) {
   const part = path.slice(0,slash), dir = folders.get(fold(part));
   hit = names.get(fold(part)) || (dir && dir !== part ? dir : null);
   slash = path.indexOf('/',slash+1);
  }
  return hit;
 }
 function resolve(parent,spec) {
  const path = normalize(parent,spec);
  if (!path) return {invalid:true,paths:[]};
  // TypeScript commonly imports ./thing.js while the pack contains thing.ts.
  // Remember the spelling so moving a source does not change runtime imports.
  let possible = [[path,'exact']];
  if (/\.js$/i.test(path)) possible.push([path.slice(0,-3)+'.ts','compiled']);
  else if (!/\.ts$/i.test(path)) {
   if (!spec.endsWith('/') && !/(?:^|\/)\.\.?$/.test(spec))
    possible.push([path+'.js','stem'],[path+'.ts','stem']);
   possible.push([path+'/index.js','index'],[path+'/index.ts','index']);
  }
  const matches = possible.filter(([p]) => names.has(fold(p)));
  const paths = matches.map(([p]) => names.get(fold(p)));
  if (!matches.length) return {paths};
  if (matches.length > 1 || paths[0] !== matches[0][0] || collisions.has(fold(paths[0])) ||
      (matches[0][1] === 'index' && names.has(fold(path+'/package.json')))) return {ambiguous:true,paths};
  return {path:paths[0],form:matches[0][1],paths};
 }
 return {add,conflict,resolve};
}
function spelled(path,form) {
 if (form === 'compiled') return path.slice(0,-3)+'.js';
 if (form === 'stem') return path.slice(0,-3);
 if (form === 'index') return directory(path);
 return path;
}
function patch(raw,edits) {
 let next = '', cursor = 0;
 for (const {start,end,value} of edits.sort((a,b)=>a.start-b.start)) {
  next += raw.slice(cursor,start) + value;
  cursor = end;
 }
 return next + raw.slice(cursor);
}

function plan({files,manifest,config,selected=[],bp='BP',dirs=[]}) {
 const candidates = [], issues = [];
 const preview = {candidates,changes:[],issues};
 const selectedPaths = new Set(selected);
 const commands = bp+'/commands/', scripts = bp+'/scripts/', manifestPath = bp+'/manifest.json';
 const report = (code,path,detail) => issues.push({code,path,...(detail ? {detail} : {})});
 if (!safe(bp)) { report('unsafe',bp); return preview }
 if (!selectedPaths.size && ![...files.keys()].some(p=>p.startsWith(commands) && modulePath.test(p))) return preview;
 const detect = globalThis.ScriptDetect;
 const original = catalogue(files.keys(),dirs), records = new Map(), entries = [], entryFiles = new Set();
 const raw = files.get(manifestPath);
 let invalidManifest = false, spans;
 try {
  // Prefer the exact text that will be shown and committed. A stale external
  // manifest must not make us change the wrong module after a concurrent edit.
  if (typeof raw === 'string') {
   const parsed = readManifest(raw);
   if (manifest?.modules && manifest.modules.some((m,i)=>m?.entry !== parsed.data.modules[i]?.entry)) invalidManifest = true;
   manifest = parsed.data;
   spans = parsed.entries;
  } else if (files.has(manifestPath)) invalidManifest = true;
  if (!Array.isArray(manifest?.modules)) invalidManifest = true;
  else for (const [i,row] of manifest.modules.entries()) {
   if (row?.type !== 'script') continue;
   const entry = row.entry;
   if (typeof entry !== 'string' || !safe(entry.replace(/^(?:\.\/)+/,''))) { invalidManifest = true; continue }
   const resolved = original.resolve(bp,entry);
   if (resolved.path) entryFiles.add(resolved.path);
   entries.push({entry,resolved,span:spans?.get(i)});
  }
 } catch { invalidManifest = true }

 // Build the whole graph before finding candidates. This includes incoming
 // edges from files the user has no intention of moving, and cycles.
 for (const [path,text] of files) {
  if (!modulePath.test(path)) continue;
  if (typeof text !== 'string') {
   if (selectedPaths.size) report('unreadable',path);
   continue;
  }
  const kind = path.startsWith(bp+'/') ? classify({path,text},entryFiles.has(path)) : null;
  const refs = kind?.refs || detect.refs(text), edges = [];
  for (const ref of refs) {
   const spec = ref.specifier;
   // TypeScript treats a reference path as file-relative even without "./".
   if (!/^\.\.?(?:\/|$)/.test(spec) &&
       !/\/\/\/\s*<reference\s+path\s*=\s*["']$/.test(text.slice(Math.max(0,ref.start-128),ref.start))) continue;
   edges.push({ref,resolved:original.resolve(directory(path),spec)});
  }
  records.set(path,{path,text,kind,edges,incoming:new Set(),unsafe:!!refs.unsafe});
 }
 for (const file of records.values()) for (const {resolved} of file.edges)
  records.get(resolved.path)?.incoming.add(file.path);
 for (const path of entryFiles) records.get(path)?.incoming.add(manifestPath);

 function classify(file,linked) {
  return detect.classify({path:file.path,text:file.text,manifest,config,refs:linked});
 }
 const sources = new Set();
 for (const file of records.values()) {
  const path = file.path;
  if (!path.startsWith(bp+'/')) continue;
  const result = file.kind;
  if (result.kind === 'script' && !result.ambiguous && !result.unsafe) sources.add(path);
 }
 // Only a known Minecraft source is evidence for a helper. In particular an
 // unrelated Dash command or a pair of ambiguous imports cannot seed a chain.
 const linked = new Set();
 for (const path of sources) {
  for (const {resolved} of records.get(path).edges) {
   const file = records.get(resolved.path);
   if (!file || linked.has(file.path) || !file.path.startsWith(bp+'/')) continue;
   linked.add(file.path);
   if (!sources.has(file.path)) {
    file.kind = classify(file,true);
    if (file.kind.kind === 'script' && !file.kind.ambiguous && !file.kind.unsafe) sources.add(file.path);
   }
  }
 }
 for (const path of sources) {
  const file = records.get(path);
  if (!path.startsWith(commands) || !safe(path) || /\.d\.ts$/i.test(path) || file.unsafe) continue;
  const to = scripts + path.slice(commands.length);
  if (fold(to).startsWith(fold(scripts+'molang/'))) continue;
  const reason = entryFiles.has(path) ? 'entry' :
   ['module','api'].includes(file.kind.reason) ? 'minecraft' : linked.has(path) ? 'linked' : 'helper';
  candidates.push({path,to,reason,incoming:[...file.incoming],
   outgoing:[...new Set(file.edges.map(e=>e.resolved.path).filter(Boolean))]});
 }
 candidates.sort((a,b)=>a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
 if (!selectedPaths.size) return preview;

 if (invalidManifest) report('manifest',manifestPath);
 const eligible = new Map(candidates.map(c=>[c.path,c.to])), moves = new Map();
 const updated = catalogue([...files.keys()].filter(path=>!selectedPaths.has(path)),dirs);
 for (const path of selectedPaths) {
  const to = eligible.get(path);
  if (!to) { report(records.get(path)?.unsafe ? 'dynamic' : 'unsafe',path); continue }
  const hit = updated.conflict(to);
  if (hit) { report('conflict',to,hit); continue }
  updated.add(to);
  moves.set(path,to);
 }
 if (issues.length) return preview;

 const writes = new Map();
 for (const file of records.values()) {
  const {path,text} = file, next = moves.get(path) || path;
  // An opaque dynamic import may point at any selected module. Never assume
  // that a merely similar string elsewhere in the code is its destination.
  if (file.unsafe) { report('dynamic',path); continue }
  const edits = [];
  for (const {ref,resolved} of file.edges) {
   const {specifier:spec,start,end} = ref;
   const after = updated.resolve(directory(next),spec);
   if (!resolved.path) {
    if (resolved.ambiguous && (moves.has(path) || resolved.paths.some(p=>moves.has(p)))) report('ambiguous',path,spec);
    else if (moves.has(path) && !after.path) report(after.ambiguous ? 'ambiguous' : 'missing',path,spec);
    continue;
   }
   const target = moves.get(resolved.path) || resolved.path;
   // Keep sibling references within a moved subtree verbatim. When only
   // one end moves, use the shortest path (../scripts/foo.js becomes ./foo.js).
   if (after.path === target && moves.has(path) === moves.has(resolved.path)) continue;
   if (!moves.has(path) && !moves.has(resolved.path)) { report('ambiguous',path,spec); continue }
   if (!sources.has(path)) { report('protected',path,spec); continue }
   const value = relative(next,spelled(target,resolved.form));
   if (!safe(path) || !safe(target) || !target.startsWith(bp+'/') || text.slice(start,end) !== spec ||
       value.includes(text[start-1]) || /\$\{/.test(value)) {
    report('unsafe',path,spec); continue;
   }
   if (updated.resolve(directory(next),value).path !== target) { report('ambiguous',path,spec); continue }
   edits.push({start,end,value});
  }
  if (edits.length || moves.has(path)) writes.set(next,patch(text,edits));
 }
 const edits = [];
 for (const {entry,resolved,span} of entries) {
  if (resolved.ambiguous && resolved.paths.some(path=>moves.has(path))) { report('ambiguous',manifestPath,entry); continue }
  const target = moves.get(resolved.path);
  if (!target) continue;
  const value = (entry.match(/^(?:\.\/)+/)?.[0] || '') + spelled(target,resolved.form).slice(bp.length+1);
  if (!span || updated.resolve(bp,value).path !== target) { report('manifest',manifestPath,entry); continue }
  edits.push({...span,value:JSON.stringify(value)});
 }
 if (issues.length) return preview;
 if (edits.length) writes.set(manifestPath,patch(raw,edits));
 for (const [path,text] of writes) preview.changes.push({path,text});
 // Consumers can stage every write before removing a single source file.
 for (const path of moves.keys()) preview.changes.push({path,text:null});
 return preview;
}
globalThis.ScriptRepair = Object.freeze({plan});
})();
