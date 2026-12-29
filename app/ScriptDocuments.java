// Bridge Mobile · IMe and Hirxs · GPL-3.0
package app.ime.bridgemobile;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Process;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import java.io.IOException;
import java.io.InputStream;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Locale;
import java.util.UUID;

/** One user-selected file or tree. Only relative names and content cross into
 * the editor. No JS interface accepts a URI or requests a storage permission. */
final class ScriptDocuments {
 static final int PICK=3;
 private static final int READ=Intent.FLAG_GRANT_READ_URI_PERMISSION;
 private static final String ORIGIN="https://"+Main.HOST, PAGE=ORIGIN+"/index.html";
 private static final int MAX_FILES=256, MAX_ONE=2*1024*1024, MAX_TOTAL=8*1024*1024, MAX_DEPTH=24;
 private final Main main;
 private final CancellationSignal stop=new CancellationSignal();
 private WebMessagePort port;
 private boolean ready, picking, checking;
 private volatile boolean active;
 private Uri queued;
 private ArrayList<String> packets;
 private int position;

 ScriptDocuments(Main activity){main=activity;}
 boolean busy(){return active;}

 // A JavascriptInterface is available to every iframe. Instead, transfer a
 // private port ONLY to the editor's top-level document and a fixed HTTPS
 // origin. File data is never interpolated into executable JavaScript.
 private static final String CHANNEL=
  "(()=>{if(window!==top||location.href!=='"+PAGE+"')return false;"+
  "function connect(event){if(event.data!=='BRIDGE_TOKEN'||event.ports.length!==1)return;"+
  "window.removeEventListener('message',connect);"+
  "const port=event.ports[0],send=data=>port.postMessage(data);"+
  "let source,rows=[],locked=false;"+
  "function pick(){if(locked||!navigator.userActivation?.isActive||!document.hasFocus()||document.activeElement?.tagName==='IFRAME')return false;"+
  "locked=true;send('pick');return true}"+
  "window.pickScriptFolder=pick;"+
  "try{Object.defineProperty(window.AndroidExport,'pickScriptFolder',{value:pick,configurable:true})}catch{}"+
  "port.onmessage=({data})=>{"+
   "if(data==='check'){send(locked||window.workshopBusy?.()||window.ScriptImport.busy?.()?'busy':'view');return}"+
   "if(data==='denied'){locked=false;window.ScriptImport.receive(null,'folder');return}"+
   "if(data==='view'||data==='folder'){locked=true;source=data;rows=[]}"+
   "else if(data[0]===':')rows.push({path:data.slice(1),base64:''});"+
   "else if(data[0]==='+')rows[rows.length-1].base64+=data.slice(1);"+
   "else{const batch=data==='error'?null:data==='cancel'?[]:rows;rows=[];locked=false;"+
    "if(source==='view'&&(window.workshopBusy?.()||window.ScriptImport.busy?.())){send('busy');return}"+
    "send('received');window.ScriptImport.receive(batch,source);return}"+
   "send('next')};"+
  "function ready(){if(typeof window.ScriptImport?.receive==='function')send('ready');else setTimeout(ready,150)}ready()}"+
  "window.addEventListener('message',connect);return true})()";

 void attach(String url){
  if(!PAGE.equals(url)||port!=null||stop.isCanceled())return;
  String token=UUID.randomUUID().toString();
  WebMessagePort[] channel=main.web.createWebMessageChannel();
  port=channel[0];
  port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
   @Override public void onMessage(WebMessagePort sender,WebMessage message){
    if(sender==port&&!stop.isCanceled()&&PAGE.equals(main.web.getUrl()))command(message.getData());
   }
  });
  main.web.evaluateJavascript(CHANNEL.replace("BRIDGE_TOKEN",token),ok->{
   if(channel[0]!=port||!"true".equals(ok)||!PAGE.equals(main.web.getUrl())){channel[1].close();return;}
   main.web.postWebMessage(new WebMessage(token,new WebMessagePort[]{channel[1]}),Uri.parse(ORIGIN));
  });
 }
 void detach(){
  if(port!=null)port.close();
  port=null;ready=false;checking=false;position=0;
 }
 void destroy(){stop.cancel();detach();clear();}
 private void clear(){queued=null;packets=null;position=0;checking=false;picking=false;active=false;}
 private void send(String message){port.postMessage(new WebMessage(message));}
 private void command(String data){
  if("ready".equals(data)){ready=true;pump();}
  else if("pick".equals(data)){
   if(!ready||active||main.chooser!=null||main.export.active()||!main.web.hasWindowFocus()){
    main.occupied();send("denied");return;
   }
   active=picking=true;
   try{main.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(READ),PICK);}
   catch(Exception e){picking=false;finish("folder",null,"error");}
  }else if("view".equals(data)&&checking&&queued!=null){
   checking=false;Uri uri=queued;queued=null;
   load(uri,false);
  }else if("next".equals(data)&&packets!=null)pump();
  else if("received".equals(data)&&packets!=null&&position==packets.size())clear();
  else if("busy".equals(data)&&!picking){clear();main.occupied();}
 }
 private void pump(){
  if(!ready||port==null)return;
  if(queued!=null&&!checking){checking=true;send("check");}
  else if(packets!=null&&position<packets.size())send(packets.get(position++));
 }
 private void finish(String source,ArrayList<String> data,String status){
  if(stop.isCanceled())return;
  packets=data==null?new ArrayList<>():data;
  packets.add(0,source);packets.add(status);position=0;
  pump();
 }
 private boolean granted(Intent intent){
  Uri uri=intent.getData();
  return uri!=null&&"content".equals(uri.getScheme())&&uri.getAuthority()!=null&&
   (intent.getFlags()&READ)!=0&&main.checkUriPermission(uri,Process.myPid(),Process.myUid(),READ)==PackageManager.PERMISSION_GRANTED;
 }
 void view(Intent intent){
  if(intent==null||!Intent.ACTION_VIEW.equals(intent.getAction()))return;
  if(active||main.chooser!=null||main.export.active()){main.occupied();return;}
  active=true;
  String type=intent.getType();
  if(!granted(intent)||type==null||!type.matches("(?:application|text)/(?:x-)?(?:javascript|typescript|mcfunction)")){
   finish("view",null,"error");return;
  }
  // Keep just the URI while the initial document, editor and receiver load.
  queued=intent.getData();pump();
 }
 void result(int code,Intent intent){
  if(!picking)return;
  picking=false;
  if(code!=Activity.RESULT_OK){finish("folder",null,"cancel");return;}
  if(intent==null||!granted(intent)||!DocumentsContract.isTreeUri(intent.getData())){
   finish("folder",null,"error");return;
  }
  load(intent.getData(),true);
 }
 private void load(Uri uri,boolean folder){
  final String source=folder?"folder":"view";
  new Thread(()->{
   Reader reader=new Reader();
   try{
    if(folder)reader.tree(uri);else reader.single(uri);
    if(reader.paths.isEmpty())throw new IOException();
    main.runOnUiThread(()->finish(source,reader.out,"end"));
   }catch(Exception e){main.runOnUiThread(()->finish(source,null,"error"));}
  },"Bridge script documents").start();
 }

 private final class Reader {
  final ContentResolver resolver=main.getContentResolver();
  final ArrayList<String> out=new ArrayList<>();
  final HashSet<String> paths=new HashSet<>(), ids=new HashSet<>();
  final byte[] buffer=new byte[45*1024]; // Base64 expands this to 60 KiB.
  int total;
  private String name(String value)throws IOException{
   if(value==null||value.isEmpty()||value.length()>255||value.startsWith(".")||value.endsWith(".")||
    !value.equals(value.trim())||!value.matches("[^\\\\/:*?\"<>|~\\x00-\\x1f]+"))throw new IOException();
   return value;
  }
  void single(Uri uri)throws IOException{
   String title;
   try(Cursor cursor=resolver.query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null,stop)){
    if(cursor==null||!cursor.moveToFirst())throw new IOException();
    title=name(cursor.getString(0));
    if(cursor.moveToNext()||!title.toLowerCase(Locale.ROOT).matches(".+\\.(js|ts|mcfunction)"))throw new IOException();
   }
   read(uri,title);
  }
  void tree(Uri tree)throws IOException{
   String id=DocumentsContract.getTreeDocumentId(tree);
   String root;
   Uri document=DocumentsContract.buildDocumentUriUsingTree(tree,id);
   try(Cursor cursor=resolver.query(document,new String[]{Document.COLUMN_DISPLAY_NAME,Document.COLUMN_MIME_TYPE},null,null,null,stop)){
    if(cursor==null||!cursor.moveToFirst()||!Document.MIME_TYPE_DIR.equals(cursor.getString(1)))throw new IOException();
    root=name(cursor.getString(0));
   }
   ids.add(id);
   walk(tree,id,root,1);
  }
  void walk(Uri tree,String id,String parent,int depth)throws IOException{
   stop.throwIfCanceled();
   // Only IDs returned by this provider are accepted, always with the tree
   // URI issued by the system picker. No persistent read or write grants.
   Uri children=DocumentsContract.buildChildDocumentsUriUsingTree(tree,id);
   String[] columns={Document.COLUMN_DOCUMENT_ID,Document.COLUMN_DISPLAY_NAME,Document.COLUMN_MIME_TYPE};
   try(Cursor cursor=resolver.query(children,columns,null,null,null,stop)){
    if(cursor==null||cursor.getExtras().getBoolean(DocumentsContract.EXTRA_LOADING))throw new IOException();
    while(cursor.moveToNext()){
     stop.throwIfCanceled();
     String child=cursor.getString(0),path=parent+"/"+name(cursor.getString(1));
     if(child==null||!ids.add(child)||ids.size()>4096||depth>=MAX_DEPTH||path.length()>768)throw new IOException();
     if(Document.MIME_TYPE_DIR.equals(cursor.getString(2)))walk(tree,child,path,depth+1);
     else read(DocumentsContract.buildDocumentUriUsingTree(tree,child),path);
    }
   }
  }
  void read(Uri uri,String path)throws IOException{
   if(paths.size()>=MAX_FILES||!paths.add(Normalizer.normalize(path,Normalizer.Form.NFC).toLowerCase(Locale.ROOT)))throw new IOException();
   out.add(":"+path);
   try(AssetFileDescriptor fd=resolver.openAssetFileDescriptor(uri,"r",stop)){
    if(fd==null)throw new IOException();
    long expected=fd.getLength();
    if(expected>MAX_ONE||expected>MAX_TOTAL-total)throw new IOException();
    try(InputStream input=fd.createInputStream()){
     int count=0,filled=0;
     while(true){
      stop.throwIfCanceled();
      int n=input.read(buffer,filled,buffer.length-filled);
      if(n<0)break;
      if(n==0||(count+=n)>MAX_ONE||(total+=n)>MAX_TOTAL)throw new IOException();
      filled+=n;
      if(filled==buffer.length){
       out.add("+"+Base64.encodeToString(buffer,Base64.NO_WRAP));
       filled=0;
      }
     }
     if(expected>=0&&count!=expected)throw new IOException();
     if(filled>0)out.add("+"+Base64.encodeToString(buffer,0,filled,Base64.NO_WRAP));
    }
   }
  }
 }
}
