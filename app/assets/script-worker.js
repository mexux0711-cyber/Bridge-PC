// Superior Bridge · IMe and hirxs · GPL-3.0
// A separate realm reuses Monaco's bundled compiler. It never executes user
// source, loads plugins, accesses device paths or emits compiled JavaScript.
import './assets/ts.worker-84318135.js';
import {registrationIndex,scriptGraph} from './custom-ast.js';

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
 const access=node.parent,call=access?.parent;
 const subscribe=access&&ts.isPropertyAccessExpression(access)&&access.name.text==='subscribe'&&
  call&&ts.isCallExpression(call)&&call.expression===access&&
  !node.questionDotToken&&!access.questionDotToken&&!call.questionDotToken;
 return {component:owner+'.'+(before?'beforeEvents':'afterEvents')+'.'+name,alternate,subscribe};
}
// Be conservative. A missing event behind an optional chain, catch handler or
// branch is not proof of a load failure. Never run scripts to resolve branches.
function phaseOf(node){
 let phase='startup';
 for(let n=node?.parent;n&&!ts.isSourceFile(n);n=n.parent){
  if(ts.isFunctionLike(n)||ts.isClassDeclaration(n)||ts.isClassExpression(n))return 'runtime';
  if(ts.isTryStatement(n)||ts.isIfStatement(n)||ts.isConditionalExpression(n)||
    ts.isSwitchStatement(n)||ts.isIterationStatement(n,false)||n.questionDotToken||
    ts.isBinaryExpression(n)&&[ts.SyntaxKind.AmpersandAmpersandToken,ts.SyntaxKind.BarBarToken,
     ts.SyntaxKind.QuestionQuestionToken].includes(n.operatorToken.kind))phase='conditional';
 }
 return phase;
}
// params is intentionally declared as unknown. Its shape belongs to each
// component use in JSON. Validate plain JS property reads there instead.
function customParams(node,checker){
 const d=checker.getSymbolAtLocation(node)?.declarations?.[0];
 return !!d&&official(d.getSourceFile())&&d.parent?.name?.text==='CustomComponentParameters'&&d.name?.text==='params';
}
function importDeclaration(node){
 for(let n=node;n&&!ts.isSourceFile(n);n=n.parent){
  if(n.isTypeOnly)return;
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n))return n;
 }
}
function analyze({files,types,modules,selected,provisional,incomplete,entries=[],root,compiled=false,syntaxOnly=false}){
 const input=new Map(), parsed=new Map();
 for(const [name,text] of files)input.set('/'+name,text);
 for(const [name,text] of types)input.set('/__superior__/'+name,text);
 const options={target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,
  moduleResolution:ts.ModuleResolutionKind.NodeJs,allowJs:true,checkJs:true,
  noLib:true,skipLibCheck:true,types:[],noEmit:true,alwaysStrict:true};
 const host={
  getSourceFile(name,lang){
   if(!input.has(name))return;
   if(!parsed.has(name)){
    const file=ts.createSourceFile(name,input.get(name),lang,true);
    // A JS file without imports still has module scope in a behavior pack.
    if(!file.isDeclarationFile&&!ts.isExternalModule(file))file.externalModuleIndicator=file.endOfFileToken;
    parsed.set(name,file);
   }
   return parsed.get(name);
  },
  getCanonicalFileName:name=>name,useCaseSensitiveFileNames:()=>true,
  getDefaultLibFileName:()=>'/__superior__/ecmascript.d.ts',getCurrentDirectory:()=>'/',
  getDirectories:()=>[],getNewLine:()=>'\n',fileExists:name=>input.has(name),
  readFile:name=>input.get(name),writeFile(){throw Error('Read-only analysis')}
 };
 const program=ts.createProgram([...input.keys()],options,host);
 const checker=program.getTypeChecker();
 const {active,edges,runtimeEdge,target}=scriptGraph(ts,{files,entries,compiled,root},p=>program.getSourceFile('/'+p));
 const result=[];
 for(const [path] of files){
  if(result.length>=MAX)break;
  const live=active.has(path);
  if(!live&&!path.startsWith(root+'/scripts/'))continue;
  const source=program.getSourceFile('/'+path);
  if(!source)throw Error('Missing script in parser input');
  const handled=new Set(),special=new Map(),hidden=new Set();
  function emit(start,kind,severity,component='',details='',extra={}){
   if(result.length>=MAX)return;
   const location=source.getLineAndCharacterOfPosition(start);
   const phase=!live?'unreachable':extra.phase||'startup';
   const blocked=phase==='startup'&&severity==='error';
   result.push({path,line:location.line+1,column:location.character+1,
    kind,severity:severity==='error'&&!blocked?'warning':severity,component,details,...extra,phase,blocked});
  }
  function inspect(node){
   if(result.length>=MAX)return;
   const dynamic=ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword;
   const specifier=ts.isImportDeclaration(node)||ts.isExportDeclaration(node)?node.moduleSpecifier:dynamic?node.arguments[0]:null;
   if(dynamic){
    const token=specifier||node;
    if(!ts.isStringLiteralLike(token)||!target(path,token.text,false)){
     emit(token.getStart(source),'dynamic','compatibility',token.getText(source).slice(0,100),'',{phase:phaseOf(node)});
     hidden.add(token.getStart(source));
    }
   }
   if(ts.isThrowStatement(node)&&live&&phaseOf(node)==='startup'){
    emit(node.getStart(source),'startup','error','throw');
   }
   if(specifier&&ts.isStringLiteralLike(specifier)){
    const name=specifier.text,start=specifier.getStart(source);
    // TypeScript may resolve an absent .js to a .ts or .d.ts file. Only
    // source snapshots can use a planned .ts → .js transform.
    if(!incomplete&&runtimeEdge(node)&&/^\.\.?\//.test(name)&&
       !(live?edges.get(node):target(path,name,false))){
     const extra=ts.isImportDeclaration(node)&&!node.importClause?{}:{tsCode:2307};
     emit(start,'relative','error',name,'',extra);
     hidden.add(start);
    }
    if(!dynamic&&name.startsWith('@minecraft/')){
     const onlyTypes=!runtimeEdge(node);
     const helper=name==='@minecraft/common'||name==='@minecraft/vanilla-data';
     if(!modules.has(name)&&!onlyTypes&&!helper){
      emit(start,'dependency','error',name);
      hidden.add(start);
     }else if(!selected.has(name)){
      // A missing local .d.ts says nothing about the module installed in-game.
      hidden.add(start);
      if(!modules.has(name))emit(start,'unavailable','compatibility',name);
     }
    }else if(!dynamic&&runtimeEdge(node)&&!/^\.{1,2}\//.test(name)){
     emit(start,'unavailable','compatibility',name);
     hidden.add(start);
    }
   }
   if(!syntaxOnly&&ts.isPropertyAccessExpression(node)){
    const symbol=checker.getSymbolAtLocation(node.name);
    if(symbol?.declarations?.some(d=>d.getSourceFile().fileName.startsWith('/__superior__/')&&ts.getJSDocDeprecatedTag(d))){
     emit(node.name.getStart(source),'deprecated','deprecated',node.name.text);
    }else if(!symbol||!symbol.declarations?.length){
     if(path.endsWith('.js')&&ts.isPropertyAccessExpression(node.expression)&&customParams(node.expression.name,checker)){
      hidden.add(node.name.getStart(source));
     }
     const event=events(node,checker);
     if(event)special.set(node.name.getStart(source),event);
    }
   }
   ts.forEachChild(node,inspect);
  }
  const syntax=program.getSyntacticDiagnostics(source);
  if(!syntax.length)inspect(source);
  const diagnostics=syntax.length?syntax:syntaxOnly?[]:program.getSemanticDiagnostics(source);
  for(const d of diagnostics){
   const start=d.start??0;
   if(hidden.has(start)||handled.has(start))continue;
   handled.add(start);
   const token=source.text.substring(start,start+Math.min(d.length||1,100));
   const details='TS'+d.code+' · '+ts.flattenDiagnosticMessageText(d.messageText,'\n').slice(0,1000);
   let kind='type',severity=provisional?'compatibility':'warning';
   const site=ts.getTokenAtPosition(source,start);
   const extra={tsCode:d.code,phase:syntax.length?'startup':phaseOf(site)};
   if(syntax.length){kind='syntax';severity='error'}
   else if(missingProperty.has(d.code)){
    const event=special.get(start);
    if(event){
     emit(start,'event',provisional?'compatibility':event.subscribe?'error':'warning',event.component,details,
      {...extra,alternate:event.alternate});
     continue;
    }
    kind='member';
   }else if(signature.has(d.code))kind='signature';
   else if(missingExport.has(d.code)){
    kind='export';
    const declaration=importDeclaration(site);
    // A bad named binding in a real JS module fails during module linking.
    // Type-only imports, editable TS and provisional SDK members stay advisory.
    if(declaration&&path.endsWith('.js')&&edges.get(declaration)?.endsWith('.js')&&!incomplete)
     severity='error';
   }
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
