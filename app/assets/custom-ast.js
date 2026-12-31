// Superior Bridge · IMe and Hirxs · GPL-3.0
// Bounded static analysis. This module runs in the TypeScript worker. None of
// the user's modules is imported, evaluated or passed to an executable plugin.
const blockEvents=new Set(['beforeOnPlayerPlace','onBlockStateChange','onBreak','onEntity',
 'onEntityFallOn','onNamedTick','onNeighborChanged','onPlace','onPlayerBreak','onPlayerDestroy',
 'onPlayerInteract','onRandomTick','onRedstoneUpdate','onStepOff','onStepOn','onTick']);
const itemEvents=new Set(['onBeforeDurabilityDamage','onCompleteUse','onConsume','onHitEntity',
 'onMineBlock','onReleaseUse','onUse','onUseOn']);
const isTS=p=>p.endsWith('.ts');
const tsPath=p=>p.slice(0,-3)+'.ts';
// First stable v2 minor exposing the member in the shipped server declarations.
// Do not extrapolate this list to future or beta releases.
const since=new Map([['onPlayerBreak',0],['onBreak',4],['onRedstoneUpdate',5],['onEntity',6],
 ['onBlockStateChange',8],['onNamedTick',12],['onNeighborChanged',12]]);
function incompatible(name,server){
 const m=/^([12])\.(\d+)\.0$/.exec(Array.isArray(server)?server.join('.'):server);
 if(!m)return false;
 if(m[1]==='1')return +m[2]>=12&&+m[2]<=19&&since.has(name);
 return +m[2]<=12&&(name==='onPlayerDestroy'||since.has(name)&&+m[2]<since.get(name));
}

// Use the same case-sensitive runtime graph for the type checker and the
// registration index. A type-only import cannot activate code in another file.
export function scriptGraph(ts,{files,entries,compiled=false,root=''},read,fail=()=>{}){
 const active=new Set(),missing=[],edges=new Map();
 const exists=p=>files.has(p)&&(!compiled||!isTS(p))&&!p.endsWith('.d.ts');
 function resolve(path,source,required){
  const names=exists(path)?[path]:[];
  if(!compiled&&path.endsWith('.js')&&exists(tsPath(path)))names.push(tsPath(path));
  if(!/\.[jt]s$/.test(path)){
   for(const ext of ['.js','.ts','/index.js','/index.ts'])if(exists(path+ext))names.push(path+ext);
  }
  if(required&&names.length>1)fail('ambiguous');
  if(!names.length&&required){
   fail(source?'import':'entry');
   if(missing.length<800)missing.push({path,source});
  }
  return names[0];
 }
 function runtimeEdge(stmt){
  if(ts.isImportDeclaration(stmt)){
   const clause=stmt.importClause,names=clause?.namedBindings?.elements;
   return !clause?.isTypeOnly&&(!!clause?.name||!names?.length||!names.every(n=>n.isTypeOnly));
  }
  if(ts.isExportDeclaration(stmt)){
   const names=stmt.exportClause?.elements;
   return !stmt.isTypeOnly&&(!names?.length||!names.every(n=>n.isTypeOnly));
  }
  return false;
 }
 function target(path,id,required){
  if(!/^\.\.?\//.test(id))return;
  const parts=path.split('/');parts.pop();
  for(const n of id.split('/')){
   if(n==='..'){
    if(parts.length<=(root?root.split('/').length:0))return;
    parts.pop();
   }else if(n&&n!=='.')parts.push(n);
  }
  if(id.includes('\\'))return;
  return resolve(parts.join('/'),path,required);
 }
 const queue=new Set(entries.map(path=>resolve(path,'',true)).filter(Boolean));
 for(const path of queue){
  active.add(path);
  const file=read(path);
  if(!file){fail('parse');continue}
  for(const s of file.statements){
   const spec=s.moduleSpecifier;
   if(!spec||!runtimeEdge(s)||!ts.isStringLiteralLike(spec))continue;
   const id=spec.text;
   if(id.startsWith('@minecraft/'))continue;
   if(!/^\.\.?\//.test(id)){fail('external');continue}
   const linked=target(path,id,true);
   edges.set(s,linked);
   if(linked)queue.add(linked);else fail('import');
  }
 }
 return {active,missing,edges,runtimeEdge,target};
}

export function registrationIndex(ts,{files,entries,compiled=false,server='',root=''}){
 const records=[],sources=new Map(),reasons=new Set(),extensions=new Set();
 let extensionUnknown=false;
 const fail=why=>reasons.add(why);
 const finish=()=>({records,paths:[...active],missing,incomplete:reasons.size>0,
  extensions:[...extensions],extensionUnknown,
  reason:['limit','parse','startup','ambiguous','dynamic','external','entry','import'].find(x=>reasons.has(x))||''});
 const exists=p=>files.has(p)&&(!compiled||!isTS(p))&&!p.endsWith('.d.ts');
 const sourceName=file=>file.fileName.slice(1);
 const options={target:ts.ScriptTarget.Latest,module:ts.ModuleKind.ESNext,
  allowJs:true,checkJs:false,noLib:true,types:[],noEmit:true,moduleResolution:ts.ModuleResolutionKind.NodeJs};
 const host={
  getSourceFile(file,lang){
   if(!exists(file.slice(1)))return;
   if(!sources.has(file))sources.set(file,ts.createSourceFile(file,files.get(file.slice(1)),lang,true));
   return sources.get(file);
  },
  getCanonicalFileName:n=>n,useCaseSensitiveFileNames:()=>true,
  getDefaultLibFileName:()=>'/__no_lib__.d.ts',getCurrentDirectory:()=>'/',
  getDirectories:()=>[],getNewLine:()=>'\n',fileExists:file=>exists(file.slice(1)),
  readFile:file=>files.get(file.slice(1)),writeFile(){throw Error('Read-only analysis')}
 };
 const {active,missing}=scriptGraph(ts,{files,entries,compiled,root},path=>host.getSourceFile('/'+path,options.target),fail);
 const filesToParse=[...files.keys()].filter(exists).map(n=>'/'+n);
 const program=ts.createProgram(filesToParse,options,host);
 // Use lexical symbols for scope, local constants, shorthand properties and
 // cross-file aliases. Do not need a declaration cache or any ambient globals.
 const checker=program.getTypeChecker();
 const local=(node)=>{
  let symbol=checker.getSymbolAtLocation(node);
  if(symbol?.flags&ts.SymbolFlags.Alias){
   const imp=symbol.declarations?.[0];
   if(imp&&ts.isImportSpecifier(imp)&&(imp.isTypeOnly||imp.parent.parent.isTypeOnly))return;
   symbol=checker.getAliasedSymbol(symbol);
  }
  return symbol?.valueDeclaration;
 };
 const peel=node=>{
  while(node&&(ts.isParenthesizedExpression(node)||ts.isAsExpression(node)||
   ts.isTypeAssertionExpression(node)||ts.isNonNullExpression(node)))node=node.expression;
  return node;
 };
 const isFn=n=>!!n&&typeof n!=='string'&&(ts.isFunctionExpression(n)||ts.isArrowFunction(n)||ts.isFunctionDeclaration(n)||ts.isMethodDeclaration(n));
 const prop=n=>n&&(ts.isIdentifier(n)||ts.isStringLiteralLike(n))?n.text:
  n&&ts.isComputedPropertyName(n)&&ts.isStringLiteralLike(n.expression)?n.expression.text:'';
 const child=(v,key)=>typeof v==='string'&&key?v+'.'+key:undefined;
 function value(node,ctx,depth=0){
  const n=peel(node);
  if(!n||depth>20)return;
  const recurse=v=>value(v,ctx,depth+1);
  if(ts.isIdentifier(n)){
   const decl=checker.getSymbolAtLocation(n)?.declarations?.[0];
   if(!decl)return;
   if(ctx.args.has(decl))return ctx.args.get(decl);
   if(ts.isImportSpecifier(decl)||ts.isNamespaceImport(decl)){
    const one=ts.isImportSpecifier(decl),clause=one?decl.parent.parent:decl.parent;
    if(clause.isTypeOnly||decl.isTypeOnly)return;
    if(clause.parent.moduleSpecifier.text==='@minecraft/server'){
     return one?'server.'+(decl.propertyName||decl.name).text:'server';
    }
   }
   const d=local(n);
   if(!d)return;
   if(ctx.args.has(d))return ctx.args.get(d);
   if(ts.isVariableDeclaration(d)&&d.parent.flags&ts.NodeFlags.Const)return recurse(d.initializer);
   if(ts.isBindingElement(d)&&ts.isObjectBindingPattern(d.parent)){
    const parent=d.parent.parent;
    if(ts.isVariableDeclaration(parent)&&parent.parent.flags&ts.NodeFlags.Const)
     return child(recurse(parent.initializer),prop(d.propertyName||d.name));
   }
   if(isFn(d)||ts.isClassDeclaration(d))return d;
   return;
  }
  if(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)){
   const base=recurse(n.expression),key=n.name?.text||lit(recurse(n.argumentExpression));
   if(typeof base==='string')return child(base,key);
   if(base&&ts.isObjectLiteralExpression(base)){
    const p=base.properties.find(p=>prop(p.name)===key);
    if(p&&ts.isPropertyAssignment(p))return recurse(p.initializer);
   }
   const d=local(n.name||n);
   if(d&&isFn(d))return d;
   if(d&&ts.isVariableDeclaration(d)&&d.parent.flags&ts.NodeFlags.Const)return recurse(d.initializer);
   return;
  }
  return n;
 }
 function lit(v){return v&&typeof v!=='string'&&ts.isStringLiteralLike(v)?v.text:undefined}
 // Extract only direct reads tied to this registration. Dynamic keys,
 // optional paths and accesses to unrelated blocks cannot prove a mismatch.
 let contracts=0;
 function contract(fn,ctx,out){
  if(!fn.body||!fn.parameters.length||stopped)return;
  const args=new Map(ctx.args),scope={...ctx,args};
  bind(args,fn.parameters[0],'component');
  if(fn.parameters[1])bind(args,fn.parameters[1],'options');
  function scalar(expr){
   const v=value(expr,scope);
   if(!v)return;
   if(typeof v==='string'){
    if(v.startsWith('options.params.'))return {keys:v.slice(15).split('.')};
    return;
   }
   if(ts.isStringLiteralLike(v))return {literal:v.text};
   if(ts.isNumericLiteral(v))return {literal:Number(v.text)};
   if(ts.isPrefixUnaryExpression(v)&&v.operator===ts.SyntaxKind.MinusToken&&ts.isNumericLiteral(v.operand))
    return {literal:-Number(v.operand.text)};
   if([ts.SyntaxKind.TrueKeyword,ts.SyntaxKind.FalseKeyword].includes(v.kind))return {literal:v.kind===ts.SyntaxKind.TrueKeyword};
  }
  function add(n,fields){
   if(++contracts>3000){stopped=true;fail('limit');return}
   const src=n.getSourceFile(),pos=src.getLineAndCharacterOfPosition(n.getStart(src));
   out.push({...fields,path:sourceName(src),line:pos.line+1,column:pos.character+1});
  }
  function visit(n){
   if(stopped)return;
   if(++visits>300000){stopped=true;fail('limit');return}
   if(ts.isFunctionLike(n)||ts.isTypeNode(n)||ts.isConditionalExpression(n)||ts.isIfStatement(n)||
     ts.isTryStatement(n)||ts.isSwitchStatement(n)||ts.isOptionalChain(n)||
     ts.isBinaryExpression(n)&&[ts.SyntaxKind.QuestionQuestionToken,ts.SyntaxKind.AmpersandAmpersandToken,
      ts.SyntaxKind.BarBarToken].includes(n.operatorToken.kind))return;
   if(ts.isCallExpression(n)){
    const method=value(n.expression,scope);
    if(typeof method==='string'&&/^component\.(?:block\.permutation|permutationToPlace|brokenBlockPermutation|previousBlockPermutation)\.(?:getState|withState)$/.test(method)){
     const key=scalar(n.arguments[0]);
     if(key){
      const assigned=method.endsWith('.withState')?scalar(n.arguments[1]):undefined;
      add(n,{key,assigned});
      // Parameters already checked by the state operation need no second diagnostic.
      if(n.arguments.length===(assigned?2:1))return;
     }
    }
   }
   if((ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n))&&n.parent.expression!==n){
    const param=scalar(n);
    if(param?.keys?.length)add(n,{read:param});
   }
   ts.forEachChild(n,visit);
  }
  visit(fn.body);
 }
 function callback(kind,node,ctx,checks){
  let obj=value(node,ctx);
  if(!node)return 'invalid';
  if(!obj||typeof obj==='string')return 'unknown';
  if(ts.isNewExpression(obj))obj=value(obj.expression,ctx);
  if(!obj||typeof obj==='string')return 'unknown';
  if(!ts.isObjectLiteralExpression(obj)&&!ts.isClassDeclaration(obj)&&!ts.isClassExpression(obj))
   return ts.isLiteralExpression(obj)||obj.kind===ts.SyntaxKind.NullKeyword||ts.isArrayLiteralExpression(obj)?'invalid':'unknown';
  const expected=kind==='block'?blockEvents:itemEvents,other=kind==='block'?itemEvents:blockEvents;
  let valid=false,opposite=false,unknown=false;
  for(const p of obj.properties||obj.members){
   const name=prop(p.name);
   if(!name){if(!ts.isConstructorDeclaration(p))unknown=true;continue}
   if(!expected.has(name)){
    if(other.has(name))opposite=true;
    else if(/^(?:beforeOn|on)[A-Z]/.test(name))unknown=true;
    continue;
   }
   if(incompatible(name,server))return 'invalid';
   let fn=ts.isShorthandPropertyAssignment(p)?
    checker.getShorthandAssignmentValueSymbol(p)?.valueDeclaration:ts.isMethodDeclaration(p)?p:value(p.initializer,ctx);
   if(fn&&typeof fn!=='string'&&ts.isVariableDeclaration(fn)&&fn.parent.flags&ts.NodeFlags.Const)fn=value(fn.initializer,ctx);
   if(isFn(fn)){
    valid=true;
    if(kind==='block'&&checks)contract(fn,ctx,checks);
   }
   else if(fn&&typeof fn!=='string'&&(ts.isLiteralExpression(fn)||fn.kind===ts.SyntaxKind.NullKeyword||
      fn.kind===ts.SyntaxKind.FalseKeyword||fn.kind===ts.SyntaxKind.TrueKeyword))return 'invalid';
   else unknown=true;
  }
  return unknown?'unknown':valid?'valid':opposite?'invalid':'unknown';
 }
 // Dash's block component modules are build inputs, not gameplay scripts.
 // Only accept a name bound by the callback of the default definition.
 function extension(src){
  if(!src||src.parseDiagnostics.length){extensionUnknown=true;return}
  const ctx={args:new Map()};
  let known=false;
  for(const s of src.statements){
   if(!ts.isExportAssignment(s)||s.isExportEquals)continue;
   const call=peel(s.expression);
   if(!ts.isCallExpression(call)||!ts.isIdentifier(call.expression)||call.expression.text!=='defineComponent')continue;
   const fn=value(call.arguments[0],ctx);
   if(!isFn(fn)||!fn.body||!fn.parameters.length)continue;
   bind(ctx.args,fn.parameters[0],'dash');
   for(const st of ts.isBlock(fn.body)?fn.body.statements:[fn.body]){
    const n=ts.isExpressionStatement(st)?st.expression:st;
    if(!ts.isCallExpression(n)||value(n.expression,ctx)!=='dash.name')continue;
    const id=lit(value(n.arguments[0],ctx));
    if(id&&/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(id)){extensions.add(id);known=true}
    else extensionUnknown=true;
   }
  }
  if(!known)extensionUnknown=true;
 }
 const stack=new Set();
 let calls=0,visits=0,stopped=false;
 // A statement can complete in more than one way. Keep these alternatives
 // as a bounded union rather than enumerating paths through a script.
 const NEXT=1,LATE=2,RETURN=4,THROW=8,JUMP=16,FALL=NEXT|LATE;
 function bind(args,param,v){
  args.set(param,v);
  if(ts.isObjectBindingPattern(param.name)){
   for(const el of param.name.elements)bind(args,el,child(v,prop(el.propertyName||el.name)));
  }
 }
 function invoke(fn,args,ctx,phase){
  if(!isFn(fn)||!fn.body)return;
  if(stack.has(fn)||stack.size>=24||++calls>10000){
   if(ctx.active)fail('limit');return;
  }
  // Generator functions do not start by being called.
  if(fn.asteriskToken)return;
  stack.add(fn);
  const values=new Map(ctx.args);
  fn.parameters.forEach((p,i)=>bind(values,p,args[i]));
  const paths=walk(fn.body,{...ctx,args:values,phase});
  stack.delete(fn);
  // Return and suspension belong to the callee. Only a synchronous throw
  // from a directly invoked helper can prevent the caller from continuing.
  if(fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))return NEXT;
  return (paths&THROW)|(paths&~THROW?NEXT:0);
 }
 function register(n,name,ctx){
  const receiver=name?.split('.').slice(-2)[0];
  const kind=receiver==='blockComponentRegistry'?'block':receiver==='itemComponentRegistry'?'item':null;
  if(!kind){if(ctx.active)fail('dynamic');return}
  const id=lit(value(n.arguments[0],ctx));
  if(!id){if(ctx.active)fail('dynamic');return}
  const file=n.getSourceFile(),path=sourceName(file);
  const {line,character}=file.getLineAndCharacterOfPosition(n.arguments[0].getStart(file));
  const reachable=ctx.active&&active.has(path);
  const phase=ctx.uncertain?'unknown':name.startsWith('event.')?ctx.phase:'invalid';
  const checks=[];
  records.push({id,kind,path,line:line+1,column:character+1,reachable,phase,
   callback:callback(kind,n.arguments[1],ctx,reachable?checks:null),...(checks.length?{checks}:{})});
  if(records.length>=800){stopped=true;fail('limit')}
 }
 function call(n,ctx){
  const callee=value(n.expression,ctx);
  const name=typeof callee==='string'?callee:'';
  const member=n.expression.name?.text||lit(value(n.expression.argumentExpression,ctx));
  if(member==='registerCustomComponent'||name.endsWith('.registerCustomComponent')){
   const hint=n.expression.expression?.name?.text||n.expression.expression?.text;
   register(n,name||('unverified.'+hint+'.registerCustomComponent'),ctx);
   return;
  }
  if(n.expression.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(n.expression)&&
   /^(?:require|__webpack_require__|__commonJS|__require)$/.test(n.expression.text)){
   if(ctx.active)fail('dynamic');
   return;
  }
  if(name.endsWith('.subscribe')||member==='subscribe'){
   const fn=value(n.arguments[0],ctx);
   const phase=name==='server.system.beforeEvents.startup.subscribe'?'startup':
    name==='server.world.beforeEvents.worldInitialize.subscribe'?'worldInitialize':
    name.startsWith('server.')?'invalid':'unknown';
   if(!isFn(fn)&&ctx.active&&phase!=='invalid')fail('dynamic');
   if(isFn(fn)&&(phase!=='invalid'||/registerCustomComponent/.test(fn.getText())))
    invoke(fn,['event'],ctx,ctx.phase==='invalid'&&!ctx.delayed?phase:'invalid');
   return;
  }
  if(isFn(callee)){
   return invoke(callee,n.arguments.map(a=>value(a,ctx)),ctx,ctx.phase);
  }
  // Delayed code runs outside startup. Do not assume other callbacks fire.
  for(const arg of n.arguments){
   const fn=value(arg,ctx);
   if(isFn(fn)&&/registerCustomComponent/.test(fn.getText())){
    const delayed=/^server\.system\.(run|runInterval|runTimeout|runJob)$/.test(name);
    invoke(fn,[],{...ctx,delayed:true,uncertain:ctx.uncertain||!delayed},'invalid');
   }else if(ctx.active&&typeof fn==='string'&&/^event(?:\.(?:block|item)ComponentRegistry)?$/.test(fn))
    fail('dynamic');
  }
 }
 function truth(expression,ctx,depth=0){
  if(depth>12)return;
  const n=value(expression,ctx);
  if(!n||typeof n==='string')return;
  if(n.kind===ts.SyntaxKind.TrueKeyword)return true;
  if(n.kind===ts.SyntaxKind.FalseKeyword||n.kind===ts.SyntaxKind.NullKeyword)return false;
  if(ts.isNumericLiteral(n))return !!Number(n.text);
  if(ts.isStringLiteralLike(n))return !!n.text;
  if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.ExclamationToken){
   const v=truth(n.operand,ctx,depth+1);
   if(v!==undefined)return !v;
  }
 }
 function context(ctx,paths){
  if(paths===NEXT)return ctx;
  if(paths===LATE)return {...ctx,phase:'invalid',delayed:true};
  return {...ctx,uncertain:true};
 }
 // Sequence two computations. Preserve previous early exits and carry
 // suspension forward only along paths that can reach the next expression.
 function sequence(paths,next){
  return (paths&~FALL)|(next&~NEXT)|(next&NEXT?paths&FALL:0);
 }
 function step(n,ctx,paths){
  if(!(paths&FALL)||!n)return paths;
  return sequence(paths,walk(n,context(ctx,paths)));
 }
 function walk(n,ctx){
  if(!n||stopped)return NEXT;
  if(++visits>300000){stopped=true;fail('limit');return NEXT}
  if(ts.isFunctionLike(n)||ts.isClassDeclaration(n)||ts.isTypeNode(n)||ts.isImportDeclaration(n)||ts.isExportDeclaration(n))return NEXT;
  if(ts.isBlock(n)||ts.isSourceFile(n)){
   let paths=NEXT;
   for(const s of n.statements){
    paths=step(s,ctx,paths);
    if(stopped||!(paths&FALL))break;
   }
   return paths;
  }
  if(ts.isReturnStatement(n)||ts.isThrowStatement(n)||ts.isAwaitExpression(n)){
   const paths=walk(n.expression,ctx);
   return paths&FALL?sequence(paths,ts.isAwaitExpression(n)?LATE:ts.isReturnStatement(n)?RETURN:THROW):paths;
  }
  if(ts.isBreakStatement(n)||ts.isContinueStatement(n))return JUMP;
  if(ts.isIfStatement(n)||ts.isConditionalExpression(n)){
   const condition=n.expression||n.condition,paths=walk(condition,ctx);
   const test=truth(condition,ctx),yes=n.thenStatement||n.whenTrue,no=n.elseStatement||n.whenFalse;
   if(test!==undefined)return step(test?yes:no,ctx,paths);
   const branch={...ctx,uncertain:true};
   return step(yes,branch,paths)|step(no,branch,paths);
  }
  if(ts.isBinaryExpression(n)){
   const op=n.operatorToken.kind,and=op===ts.SyntaxKind.AmpersandAmpersandToken,or=op===ts.SyntaxKind.BarBarToken;
   if(and||or||op===ts.SyntaxKind.QuestionQuestionToken){
    const paths=walk(n.left,ctx),test=truth(n.left,ctx);
    if((and||or)&&test!==undefined)return test===and?step(n.right,ctx,paths):paths;
    return paths|step(n.right,{...ctx,uncertain:true},paths);
   }
  }
  if(ts.isTryStatement(n)){
   let paths=walk(n.tryBlock,ctx);
   // Calls can also fail implicitly. A catch handler is a possible path.
   if(n.catchClause)paths=(paths&~THROW)|walk(n.catchClause.block,{...ctx,uncertain:true});
   if(!n.finallyBlock)return paths;
   const end=walk(n.finallyBlock,paths&LATE?context(ctx,paths):ctx);
   return end&FALL?sequence(paths,end):end;
  }
  if(ts.isIterationStatement(n,false)||ts.isSwitchStatement(n)){
   // Keep a possible bypass. A break only exits the enclosing construct.
   let paths=NEXT;
   const branch={...ctx,uncertain:true};
   ts.forEachChild(n,child=>{paths|=walk(child,branch)});
   return paths&~JUMP;
  }
  // Evaluate the receiver and all arguments *before* the call. This also
  // catches awaits in initializers, assignment expressions and arguments.
  let paths=NEXT;
  ts.forEachChild(n,child=>{paths=step(child,ctx,paths)});
  if(ts.isCallExpression(n)&&paths&FALL)
   paths=sequence(paths,call(n,context(ctx,paths))??NEXT);
  return paths;
 }
 for(const file of new Set([...active,...filesToParse.map(s=>s.slice(1))])){
  const src=program.getSourceFile('/'+file);
  if(!compiled&&/(?:^|\/)components\/block\//.test(file)){
   extension(src);
   if(!active.has(file))continue;
  }
  if(!src||src.parseDiagnostics.length){if(active.has(file))fail('parse');continue}
  const exits=walk(src,{active:active.has(file),args:new Map(),phase:'invalid'});
  if(active.has(file)&&exits&THROW)fail('startup');
  if(stopped)break;
 }
 return finish();
}
