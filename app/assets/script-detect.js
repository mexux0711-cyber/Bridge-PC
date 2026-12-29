// Bridge Mobile · IMe and Hirxs · GPL-3.0
// Static import hints only. Never load a module or invoke the Dash compiler.
(() => {
'use strict';

const roots = {behaviorPack:'BP', resourcePack:'RP', skinPack:'SP', worldTemplate:'WT'};
const categories = ['item','block','entity'];
const paths = {script:'scripts', command:'commands', molang:'scripts/molang', function:'functions'};
function clean(value) {
 if (typeof value!=='string' || value.length>768) return '';
 const path=value.replace(/\\/g,'/').replace(/^(\.\/)+/,'').replace(/\/+$/,'');
 if (/[~:\x00-\x1f<>|?*"]/.test(path) ||
     path.split('/').some(p=>!p || p.startsWith('.') || /[ .]$/.test(p) ||
      ['builds','extensions','__proto__','constructor','prototype'].includes(p.toLowerCase()))) return '';
 return path;
}
function root(config,key='behaviorPack') {
 return clean(config?.packs?.[key] ?? config?.[key]) || roots[key];
}
function dir(kind,config,category) {
 const bp=root(config);
 if (kind==='component') return bp+'/components/'+(categories.includes(category)?category:'entity');
 if (kind==='generator') return bp;
 return Object.hasOwn(paths,kind) ? bp+'/'+paths[kind] : '';
}
function source(path,config) {
 const parent=path.split('/').slice(0,-1).join('/');
 const bp=root(config);
 let pack='',sub=parent;
 for (const key of Object.keys(roots)) {
  const name=root(config,key);
  for (const candidate of [name,roots[key]]) {
   if (parent===candidate || parent.startsWith(candidate+'/')) {
    pack=name;
    sub=parent.slice(candidate.length+1);
    break;
   }
  }
  if (pack) break;
 }
 const [first,second]=sub.split('/');
 let kind='';
 if (!pack || pack===bp) {
  if (first==='scripts') kind=second==='molang'?'molang':'script';
  if (first==='commands') kind='command';
  if (first==='functions') kind='function';
  if (first==='components') kind='component';
 }
 const reserved=['commands','scripts','components','preprocessor_scripts'].includes(first);
 return {kind, sub, pack, dir:[pack||bp,sub].filter(Boolean).join('/'),
  generator:!!pack && !reserved,
  category:kind==='component' && categories.includes(second)?second:''};
}

// Retain string offsets, not a copy of each literal. JS indexes and editor
// ranges both use UTF-16 code units. The scanner has bounded time and storage.
const maxSize=2*1024*1024, maxTokens=160000, tick=String.fromCharCode(96);
const isWord=c=>/[\w$]/.test(c) || (c>'\x7f' && !/\s/.test(c));
const isString=t=>!!t && typeof t==='object';
const pairs={'(':')','[':']','{':'}'};
function lex(text) {
 const tokens=[], mate=[], stack=[];
 let i=0, invalid=false, truncated=text.length>maxSize;
 const n=Math.min(text.length,maxSize);
 function canStartRegex() {
  if (!tokens.length) return true;
  const last=tokens[tokens.length-1];
  if (last===')') return ['if','for','while','with'].includes(tokens[mate[tokens.length-1]-1]);
  return !isString(last) && /^(?:[({[=,:;!?+*%&|\/^~<>-]|=>|return|case|throw|typeof|void|delete|await|yield|else|instanceof|in|of)$/.test(last);
 }
 function literal(quote,continuation=false) {
  const start=i;
  let escape=false;
  while (i<n) {
   const ch=text[i++];
   if (ch===quote) {
    tokens.push(continuation?'#end':{start,end:i-1,escape,quote});
    return;
   }
   if (ch==='\\') {
    escape=true;
    if (text[i++]==='\r' && text[i]==='\n') i++;
   } else if (quote===tick && ch==='$' && text[i]==='{') {
    i++;
    stack.push(tokens.length);
    tokens.push('#template');
    return;
   } else if (quote!==tick && (ch==='\n'||ch==='\r')) break;
  }
  invalid=true;
 }
 function regex() {
  let group=false;
  while (i<n) {
   const c=text[i++];
   if (c==='\\') i++;
   else if (c==='[') group=true;
   else if (c===']') group=false;
   else if (c==='\n' || c==='\r') break;
   else if (!group && c==='/') {
    while (i<n && /[a-z]/i.test(text[i])) i++;
    tokens.push('#regex');
    return;
   }
  }
  invalid=true;
 }
 while (i<n && !invalid) {
  if (tokens.length>=maxTokens || stack.length>1024) { truncated=true; break; }
  const start=i, ch=text[i++];
  if (/\s/.test(ch)) continue;
  if ((ch==='/' && text[i]==='/') || (start===0 && ch==='#' && text[i]==='!')) {
   while (i<n && !/[\r\n\u2028\u2029]/.test(text[i])) i++;
   if (text.startsWith('///',start) && (!tokens.length || tokens[tokens.length-1].directive)) {
    const m=/^\/\/\/\s*<reference\s+path\s*=\s*(["'])([^"']+)\1\s*\/>/.exec(text.slice(start,i));
    if (m) {
     const pos=start+m[0].indexOf(m[1])+1;
     tokens.push({start:pos,end:pos+m[2].length,escape:/[\\&]/.test(m[2]),directive:true});
    }
   }
   continue;
  }
  if (ch==='/' && text[i]==='*') {
   const end=text.indexOf('*/',i+1);
   if (end<0 || end>=n) invalid=true;
   else i=end+2;
   continue;
  }
  if (ch==='/' && canStartRegex()) {regex(); continue}
  if (ch==='"' || ch==="'" || ch===tick) {literal(ch); continue}
  if (isWord(ch)) {
   while (i<n && isWord(text[i])) i++;
   tokens.push(text.slice(start,i));
   continue;
  }
  if ('([{'.includes(ch)) stack.push(tokens.length);
  if (')]}'.includes(ch)) {
   const open=stack.pop(), type=tokens[open];
   if (type==='#template' && ch==='}') {
    tokens.push('#part');
    literal(tick,true);
    continue;
   }
   if (pairs[type]!==ch) {invalid=true;break}
   mate[open]=tokens.length;
   mate[tokens.length]=open;
  }
  const pair=text.slice(start,i+1);
  if (['=>','++','--','?.'].includes(pair)) {tokens.push(pair);i++}
  else tokens.push(ch);
 }
 return {tokens,mate,invalid:invalid||truncated||!!stack.length};
}

function scan(text) {
 const {tokens:t,mate,invalid}=lex(text);
 const refs=[];
 let unsafe=invalid, broken=invalid;
 function record(tok,call=false) {
  if (!isString(tok) || tok.escape || tok.end===tok.start || (!call && tok.quote===tick)) {
   unsafe=true;
   return;
  }
  const {start,end}=tok, specifier=text.slice(start,end);
  if (/[\x00-\x1f]/.test(specifier)) unsafe=true;
  else refs.push({specifier,start,end});
 }
 for (let i=0;i<t.length;i++) {
  const word=t[i];
  if (word.directive) {record(word);continue}
  if ((word==='=' && (i+1===t.length || [';',')',']','}'].includes(t[i+1]))) ||
      (['const','var','let'].includes(word) && t[i+1]==='=')) broken=true;
  if ((word!=='import' && word!=='export' && word!=='require') || ['.','?.'].includes(t[i-1])) continue;
  let j=i+1;
  if (word==='require' && t[j]==='.' && t[j+1]==='resolve') j+=2;
  if (word!=='export' && t[j]==='(') {
   // A concatenation or interpolated template has no safe literal range.
   if (t[j+2]===')' || (word==='import' && t[j+2]===',')) record(t[j+1],true);
   else unsafe=true;
   continue;
  }
  if (word==='require' || t[j]==='.' || t[j]===':') continue;
  if (word==='import' && isString(t[j])) {record(t[j]);continue}
  if (t[j]==='type' && t[j+1]!=='from') j++;
  if (word==='import' && !['{','*'].includes(t[j])) {
   j++;
   if (t[j]==='=') continue; // import foo = require('...')
   if (t[j]===',') j++;
  }
  if (t[j]==='{') j=mate[j]+1;
  else if (t[j]==='*') j+=t[j+1]==='as'?3:1;
  else if (word==='export') continue;
  if (t[j]==='from') record(t[j+1]);
  else if (word==='import') broken=true;
 }
 Object.defineProperty(refs,'unsafe',{value:unsafe||broken});
 return {tokens:t,refs,broken};
}
function refs(text) {return scan(typeof text==='string'?text:'').refs}

// Commands and components share name/schema/template. Recognize the exported
// Dash factories first, then the optional-wrapper form and v1 compatibility.
function signatures(t,text) {
 let command=false,component=false,molang=false,legacy=false,api=false,helper=false;
 let dataExport=false,callback=false,name='',named=false,template=false,create=false,category='';
 let commandSchema=false,componentSchema=false,generateData=false;
 for (let i=0;i<t.length;i++) {
  const a=t[i],b=t[i+1],c=t[i+2];
  if (isString(a)) {
   if (a.end-a.start<96) {
    const value=text.slice(a.start,a.end);
    const m=/^minecraft:(entity|item|block)(?:\/|$)/.exec(value);
    if (m) {
     category=m[1];
     if (b===':') generateData=true;
    }
   }
   continue;
  }
  if (['function','class','let','const','var','interface','enum','=>'].includes(a)) helper=true;
  if (['runCommand','runCommandAsync','registerCustomComponent','registerCommand'].includes(a) &&
      (b==='(' || (b==='?.'&&c==='('))) api=true;
  if (a==='customCommandRegistry' || (['world','system'].includes(a) && b==='.' &&
      ['beforeEvents','afterEvents','run','runInterval','getDimension'].includes(c))) api=true;
  if (a==='Bridge' && b==='.' && c==='register' && t[i+3]==='(') legacy=true;
  if (legacy && a==='type' && b==='=' && isString(c)) {
   const type=text.slice(c.start,c.end);
   if (categories.includes(type)) category=type;
  }
  if (a==='export' && b==='default') {
   dataExport=c==='{' || c==='[' || isString(c);
   let j=i+2;
   if (t[j]==='async') j++;
   if (t[j]==='defineCommand' && ['(','<'].includes(t[j+1])) command=true;
   if (t[j]==='defineComponent' && ['(','<'].includes(t[j+1])) component=true;
   if (t[j]==='function') {
    j++;
    if (t[j]!=='(') j++;
   }
   callback=t[j]==='(' || t[j+1]==='=>';
   if (t[j]==='(') j++;
   if (t[j]==='ast' && [')',':','=>'].includes(t[j+1])) molang=true;
  }
  if (a==='name' && b==='(') {
   named=true;
   if (isString(c)) name=text.slice(c.start,c.end);
  }
  if (a==='template' && b==='(') template=true;
  if (a==='create' && b==='(') create=true;
  if (a==='schema' && b==='(') {
   if (c==='[') commandSchema=true;
   if (c==='{') componentSchema=true;
  }
 }
 if (legacy) {
  if (t.includes('command_name')) command=true;
  if (t.includes('component_name')) component=true;
 }
 if (callback && named && template && !command && !component) {
  if (create || componentSchema || (name.includes(':') && !commandSchema)) component=true;
  else command=true;
 }
 return {api,helper,command,component,molang,category,dataExport,generateData};
}
const comparable=p=>p.replace(/\.[jt]s$/i,'');
function entryFor(path,origin,manifest) {
 if (!Array.isArray(manifest?.modules)) return '';
 const file=path.split('/').pop();
 const relative=origin.pack?[origin.sub,file].filter(Boolean).join('/'):path;
 for (const mod of manifest.modules) {
  const entry=mod?.type==='script'?clean(mod.entry):'';
  if (entry && (comparable(relative)===comparable(entry) ||
     (!path.includes('/') && comparable(entry.split('/').pop())===comparable(file)))) return entry;
 }
 return '';
}
function referenced(refs,path) {
 if (refs===true) return true;
 if (!(refs instanceof Set) && !Array.isArray(refs)) return false;
 const target=comparable(path);
 for (const ref of refs) if (comparable(clean(ref))===target) return true;
 return false;
}
function enabled(config,plugin) {
 if (config?.compiler===false) return false;
 const plugins=config?.compiler?.plugins;
 return !Array.isArray(plugins) || plugins.some(x=>(Array.isArray(x)?x[0]:x)===plugin);
}
function classify(input={}) {
 const {config,manifest}=input;
 const text=typeof input.text==='string'?input.text:'';
 const path=clean(input.path), folder=clean(input.folder), origin=source(path,config);
 const js=/\.[jt]s$/i.test(path);
 const {tokens,refs,broken}=scan(js?text:'');
 const explicit=folder?source(folder+'/_',config):null;
 function result(kind,reason,ambiguous=false,target=dir(kind,config)) {
  if (folder) {
   kind=explicit.kind || kind;
   target=folder;
   reason='folder';
   ambiguous=false;
  }
  return {kind,dir:target,reason,ambiguous,unsafe:refs.unsafe,refs};
 }
 if (/\.mcfunction$/i.test(path))
  return result('function','function',false,origin.kind==='function'?origin.dir:dir('function',config));
 if (!js) return result('other','other',true);

 const s=signatures(tokens,text);
 const module=refs.some(r=>/^@minecraft\/[\w.-]+(?:\/|$)/.test(r.specifier));
 const relative=refs.some(r=>/^\.\.?\//.test(r.specifier));
 const generator=refs.some(r=>r.specifier==='@bridge/generate') ||
   (s.dataExport && (s.generateData || origin.generator && enabled(config,'generatorScripts')));
 const entry=entryFor(path,origin,manifest), incoming=referenced(input.refs,path);
 const runtime=!!entry || module || s.api || incoming;
 const special=['command','component','molang','generator'].filter(k=>k==='generator'?generator:s[k]);
 if (special.length) {
  const kind=special[0], category=origin.category||s.category;
  const plugin={command:'customCommands',component:'custom'+(category?category[0].toUpperCase()+category.slice(1):'Entity')+'Components',
    molang:'molang',generator:'generatorScripts'}[kind];
  const conflict=runtime || special.length>1 || (kind==='component' && !!origin.category &&
    !!s.category && origin.category!==s.category);
  const unknown=(kind==='component' && !category) || (kind==='generator' && !origin.generator);
  const preserve=kind==='generator'?origin.generator:origin.kind===kind && (kind!=='component'||!!origin.category);
  return result(kind,conflict?'conflict':kind,conflict||unknown||broken||!enabled(config,plugin),
                preserve?origin.dir:dir(kind,config,category));
 }
 let target=origin.kind==='script'?origin.dir:dir('script',config);
 if (entry.startsWith('scripts/') && !entry.startsWith('scripts/molang/') && !path.includes('/'))
  target=root(config)+'/'+entry.slice(0,entry.lastIndexOf('/'));
 const reason=entry?'manifest':module?'module':s.api?'api':incoming?'reference':
  relative?'relative':s.helper?'helper':origin.kind==='script'?'path':'fallback';
 if (!runtime && ['component','molang'].includes(origin.kind)) {
  return result(origin.kind,'path',broken||!tokens.length||(!origin.category&&origin.kind==='component'),origin.dir);
 }
 const doubtful=broken || !tokens.length || reason==='fallback' ||
   (!runtime && origin.kind==='command') || ['component','molang'].includes(origin.kind);
 return result('script',reason,doubtful,target);
}
const api=Object.freeze({classify,refs,dir});
if (typeof module!=='undefined' && module.exports) module.exports=api;
globalThis.ScriptDetect=api;
})();
