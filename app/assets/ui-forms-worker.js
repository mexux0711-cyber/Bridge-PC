// Superior Bridge · IMe and hirxs · GPL-3.0
// Bundled Monaco compiler, isolated from the app. Never evaluate a source file.
import './assets/ts.worker-84318135.js';

const ts=globalThis.ts;
const names=['CustomForm','MessageBox','ActionFormData','MessageFormData','ModalFormData'];
const aliases=new Map();
const namespaces=new Set();
const plain=(node)=>node&&ts.isIdentifier(node)?node.text:'';
const imported=(node)=>aliases.get(plain(node))||
 (node&&ts.isPropertyAccessExpression(node)&&namespaces.has(plain(node.expression))?node.name.text:'');
const literal=node=>!node?undefined:ts.isStringLiteralLike(node)?node.text:
 ts.isNumericLiteral(node)?Number(node.text):
 node.kind===ts.SyntaxKind.TrueKeyword?true:node.kind===ts.SyntaxKind.FalseKeyword?false:
 ts.isPrefixUnaryExpression(node)&&node.operator===ts.SyntaxKind.MinusToken&&ts.isNumericLiteral(node.operand)?-Number(node.operand.text):undefined;
function property(node,key){
 if(!node||!ts.isObjectLiteralExpression(node))return;
 const props=node.properties.filter(p=>ts.isPropertyAssignment(p)&&p.name.text===key);
 if(props.length===1)return props[0].initializer;
}
function inspect(source,path){
 aliases.clear();namespaces.clear();
 const file=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,path.endsWith('.ts')?ts.ScriptKind.TS:ts.ScriptKind.JS);
 if(file.parseDiagnostics.length){
  const d=file.parseDiagnostics[0];
  return {error:'parse',offset:d.start,detail:ts.flattenDiagnosticMessageText(d.messageText,' ')};
 }
 const constructors=[],decls=new Map(),calls=[];
 let layout;
 for(const node of file.statements){
  if(ts.isImportDeclaration(node)&&node.moduleSpecifier.text==='@minecraft/server-ui'){
   const parts=node.importClause?.namedBindings;
   if(parts&&ts.isNamespaceImport(parts))namespaces.add(parts.name.text);
   if(parts&&ts.isNamedImports(parts))for(const spec of parts.elements)aliases.set(spec.name.text,(spec.propertyName||spec.name).text);
  }
 }
 function visit(n){
  if(ts.isNewExpression(n)&&names.includes(imported(n.expression)))constructors.push(n);
  if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)){
   const name=n.name.text;
   decls.set(name,decls.has(name)?null:n.initializer);
   if(name==='layout'&&n.initializer&&ts.isObjectLiteralExpression(n.initializer)){
    try{layout=JSON.parse(n.initializer.getText(file))}catch{/* Preserve edited code verbatim. */}
   }
  }
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression))calls.push(n);
  ts.forEachChild(n,visit);
 }
 visit(file);
 if(constructors.length!==1)return {items:[],fields:[],partial:true};
 const root=constructors[0],form=imported(root.expression),custom=form==='CustomForm',box=form==='MessageBox';
 const result={form,items:[],fields:[],partial:false};
 if(layout?.form===form&&Array.isArray(layout.items))result.definition=layout;
 function field(n,target,key){
  const value=literal(n);
  if(value===undefined){result.partial=true;return}
  target[key]=value;
  result.fields.push({id:target.id||'',key,start:n.getStart(file),end:n.getEnd(),value});
 }
 function ref(n){
  if(!n)return;
  if(ts.isIdentifier(n))n=decls.get(n.text);
  if(n&&ts.isNewExpression(n)&&['ObservableNumber','ObservableString','ObservableBoolean'].includes(imported(n.expression)))return n.arguments?.[0];
  return n;
 }
 if(custom||box)field(ref(root.arguments?.[1]),result,'title');
 function unwrap(node){
  while(node&&ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression))node=node.expression.expression;
  return node;
 }
 const alias=new Set([...decls].filter(([,node])=>unwrap(node)===root).map(([key])=>key));
 const methods=calls.filter(call=>{
  const base=unwrap(call.expression.expression);
  return base===root||alias.has(plain(base));
 }).sort((a,b)=>a.expression.name.getStart(file)-b.expression.name.getStart(file));
 for(const call of methods){
  const key=call.expression.name.text,args=call.arguments;
  if(['title','body','submitButton'].includes(key)){field(ref(args[0]),result,key==='submitButton'?'submit':key);continue}
  if(['show','close','isShowing'].includes(key))continue;
  const type=/^button[123](?:WithOptions)?$/.test(key)?'button':key;
  if(!['header','label','button','image','toggle','textField','dropdown','slider','spacer','divider','closeButton','multiButtonRow'].includes(type)){
   result.partial=true;continue;
  }
  const i={id:'control_'+(result.items.length+1),parent:null,type};
  result.items.push(i);
  if(type==='image'){
   field(ref(args[0]),i,'texture');field(ref(args[1]),i,'pack');
  }else if(type==='multiButtonRow'){
   if(args[0]&&ts.isArrayLiteralExpression(args[0]))i.buttons=args[0].elements.map(x=>({text:literal(property(x,'label'))||'…'}));
   result.partial=true;
  }else if(!['spacer','divider','closeButton'].includes(type)){
   field(ref(args[0]),i,'text');
   if(i.text===undefined)i.text='…';
  }
  if(type==='button'){
   if(form==='ActionFormData'&&args[1])field(args[1],i,'texture');
   if(custom)result.partial=true;
  }
  if(type==='dropdown'){
   const opts=args[custom?2:1];
   if(opts&&ts.isArrayLiteralExpression(opts))i.options=opts.elements.map(n=>literal(custom?property(n,'label'):n)||'…');
   else {i.options=[];result.partial=true}
  }
  if(type==='slider'){
   field(ref(args[custom?2:1]),i,'min');
   field(ref(args[custom?3:2]),i,'max');
   const step=property(args[custom?4:3],custom?'step':'valueStep');
   if(step)field(ref(step),i,'step');
   else i.step=1;
  }
  if(['toggle','textField','dropdown','slider'].includes(type)){
   const options=args[{toggle:1,textField:2,dropdown:2,slider:3}[type]];
   const initial=custom?ref(args[1]):property(options,type==='dropdown'?'defaultValueIndex':'defaultValue');
   if(initial)field(initial,i,'value');
   if(i.value===undefined)i.value=type==='toggle'?false:type==='textField'?'':type==='slider'?i.min??0:0;
  }
 }
 return result;
}
self.onmessage=({data})=>{
 try{self.postMessage(inspect(data.source,data.path))}
 catch{self.postMessage({error:'parse'})}
};
