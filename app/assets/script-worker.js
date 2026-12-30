// Superior Bridge · IMe and hirxs · GPL-3.0
// A separate realm reuses Monaco's bundled compiler. It never executes user
// source, loads plugins, accesses device paths or emits compiled JavaScript.
import './assets/ts.worker-84318135.js';
import {registrationIndex} from './custom-ast.js';

const ts=globalThis.ts;
const MAX=800;
const missingProperty=new Set([2339,2551]);
const signature=new Set([2322,2345,2349,2351,2554,2555,2556,2575,2769]);
const missingExport=new Set([1192,2305,2459,2613,2614,2724]);
const official=file=>file?.fileName?.startsWith('/__superior__/server-');
function events(node,checker){
 // Require real Minecraft declarations. Ordinary objects may use the same
 // property names. Follow aliases through TypeScript's inferred receiver.
 if(!ts.isPropertyAccessExpression(node))return;
 const type=checker.getTypeAtLocation(node.expression);
 const symbol=type.getSymbol();
 if(!symbol?.declarations?.some(d=>official(d.getSourceFile())))return;
 const match=/^(World|System)(Before|After)Events$/.exec(symbol.name);
 if(!match)return;
 const owner=match[1].toLowerCase(),before=match[2]==='Before',name=node.name.text;
 let alternate;
 if(owner==='world'&&name==='worldInitialize'){
  alternate=before?'system.beforeEvents.startup':'world.afterEvents.worldLoad';
 }else if(ts.isPropertyAccessExpression(node.expression)){
  const root=node.expression.expression;
  const opposite=before?'afterEvents':'beforeEvents';
  const member=checker.getTypeAtLocation(root).getProperty(opposite);
  if(member&&checker.getTypeOfSymbolAtLocation(member,root).getProperty(name))
   alternate=owner+'.'+opposite+'.'+name;
 }
 return {component:owner+'.'+(before?'beforeEvents':'afterEvents')+'.'+name,alternate};
}
function analyze({files,types,modules,selected,provisional,incomplete}){
 const input=new Map(), parsed=new Map();
 for(const [name,text] of files)input.set('/'+name,text);
 for(const [name,text] of types)input.set('/__superior__/'+name,text);
 const options={target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,
  moduleResolution:ts.ModuleResolutionKind.NodeJs,allowJs:true,checkJs:true,
  noLib:true,skipLibCheck:true,types:[],noEmit:true,alwaysStrict:true};
 const host={
  getSourceFile(name,lang){
   if(!input.has(name))return;
   if(!parsed.has(name))parsed.set(name,ts.createSourceFile(name,input.get(name),lang,true));
   return parsed.get(name);
  },
  getCanonicalFileName:name=>name,useCaseSensitiveFileNames:()=>true,
  getDefaultLibFileName:()=>'/__superior__/ecmascript.d.ts',getCurrentDirectory:()=>'/',
  getDirectories:()=>[],getNewLine:()=>'\n',fileExists:name=>input.has(name),
  readFile:name=>input.get(name),writeFile(){throw Error('Read-only analysis')}
 };
 const program=ts.createProgram([...input.keys()],options,host);
 const checker=program.getTypeChecker();
 const result=[];
 for(const [path] of files){
  if(result.length>=MAX)break;
  const source=program.getSourceFile('/'+path);
  if(!source)continue;
  const handled=new Set(),special=new Map(),hidden=new Set();
  function emit(start,kind,severity,component='',details='',extra={}){
   if(result.length>=MAX)return;
   const location=source.getLineAndCharacterOfPosition(start);
   result.push({path,line:location.line+1,column:location.character+1,
    kind,severity,component,details,...extra});
  }
  function inspect(node){
   if(result.length>=MAX)return;
   const specifier=ts.isImportDeclaration(node)||ts.isExportDeclaration(node)?node.moduleSpecifier:
    ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword?node.arguments[0]:null;
   if(specifier&&ts.isStringLiteralLike(specifier)){
    const name=specifier.text,start=specifier.getStart(source);
    // TS 4.5 silently accepts unresolved side-effect imports such as
    // import "./register.js". Resolve them against the same in-memory host.
    if(!incomplete&&ts.isImportDeclaration(node)&&!node.importClause&&/^\.\.?\//.test(name)&&
       !ts.resolveModuleName(name,source.fileName,options,host).resolvedModule){
     emit(start,'relative','warning',name);
     hidden.add(start);
    }
    if(name.startsWith('@minecraft/')){
     const onlyTypes=node.importClause?.isTypeOnly||node.isTypeOnly;
     const helper=name==='@minecraft/common'||name==='@minecraft/vanilla-data';
     if(!modules.has(name)&&!onlyTypes&&!helper){
      emit(start,'dependency','error',name);
      hidden.add(start);
     }else if(!selected.has(name)){
      // A missing local .d.ts says nothing about the module installed in-game.
      hidden.add(start);
      if(!modules.has(name))emit(start,'unavailable','compatibility',name);
     }
    }
   }
   if(ts.isPropertyAccessExpression(node)){
    const symbol=checker.getSymbolAtLocation(node.name);
    if(symbol?.declarations?.some(d=>d.getSourceFile().fileName.startsWith('/__superior__/')&&ts.getJSDocDeprecatedTag(d))){
     emit(node.name.getStart(source),'deprecated','deprecated',node.name.text);
    }else if(!symbol||!symbol.declarations?.length){
     const event=events(node,checker);
     if(event)special.set(node.name.getStart(source),event);
    }
   }
   ts.forEachChild(node,inspect);
  }
  const syntax=program.getSyntacticDiagnostics(source);
  if(!syntax.length)inspect(source);
  const diagnostics=syntax.length?syntax:program.getSemanticDiagnostics(source);
  for(const d of diagnostics){
   const start=d.start??0;
   if(hidden.has(start)||handled.has(start))continue;
   handled.add(start);
   const token=source.text.substring(start,start+Math.min(d.length||1,100));
   const details='TS'+d.code+' · '+ts.flattenDiagnosticMessageText(d.messageText,'\n').slice(0,1000);
   let kind='type',severity=provisional?'compatibility':'warning';
   const extra={tsCode:d.code};
   if(syntax.length){kind='syntax';severity='error'}
   else if(missingProperty.has(d.code)){
    const event=special.get(start);
    if(event){
     emit(start,'event',provisional?'compatibility':'warning',event.component,details,
      {...extra,alternate:event.alternate});
     continue;
    }
    kind='member';
   }else if(signature.has(d.code))kind='signature';
   else if(missingExport.has(d.code))kind='export';
   else if(d.code===2307||d.code===7016||d.code===2792){
    if(incomplete)continue;
    const relative=/^['"]\.\.?\//.test(token);
    kind=relative?'relative':'unavailable';
    severity=relative?'warning':'compatibility';
   }else if(d.code===2304||d.code===2552||d.code===2580||d.code===2584)kind='name';
   emit(start,kind,severity,token,details,extra);
  }
 }
 return {result,limited:result.length>=MAX};
}
self.onmessage=({data})=>{
 try{self.postMessage(data.task==='registrations'?registrationIndex(ts,data):analyze(data))}
 catch(error){self.postMessage({failure:String(error?.message||error).slice(0,180)})}
};
