// GPL-3.0, IMe
package app.ime.bridgemobile;
import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.text.*;
import android.widget.*;
import android.view.*;
import android.util.AtomicFile;
import java.io.*;
import java.nio.*;
import java.nio.charset.*;
import java.util.concurrent.*;

public class TextEditor extends Activity {
 Language language;
 String tr(String key){return language.text(key);}
 LinearLayout root;
 boolean dark;
 EditText edit; TextView status;
 Uri current;String name="archivo.json",saved="",query="";
 boolean dirty,busy;
 AtomicFile draft;ExecutorService io=Executors.newSingleThreadExecutor();
 Runnable backup=()->{
  if(!dirty)return;
  String text=edit.getText().toString();
  io.execute(()->{FileOutputStream out=null;try{
   out=draft.startWrite();out.write(text.getBytes(StandardCharsets.UTF_8));draft.finishWrite(out);
  }catch(Exception e){draft.failWrite(out);note(tr("Error al guardar el borrador"));}});
 };
 void note(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
 void paint(){
  Main.paint(this,root,dark);
  status.setTextColor(Main.label(dark));
  status.setBackgroundColor(Main.background(dark));
  edit.setTextColor(dark?0xffededed:0xff272727);
  edit.setHintTextColor(dark?0xffbdbdbd:0xff656565);
  edit.setBackgroundColor(Main.background(dark));
  edit.setHighlightColor(dark?0x66ff3344:0x33e50914);
  if(Build.VERSION.SDK_INT>=29){
   android.graphics.drawable.GradientDrawable cursor=new android.graphics.drawable.GradientDrawable();
   cursor.setColor(Main.active(dark));cursor.setSize(Main.dp(this,2),-1);
   edit.setTextCursorDrawable(cursor);
  }
 }
 void syncTheme(Configuration config){
  boolean next=Main.currentDark(config);
  if(next!=dark){dark=next;paint();}
 }
 public void onConfigurationChanged(Configuration config){
  super.onConfigurationChanged(config);
  syncTheme(config);
 }
 protected void onResume(){super.onResume();syncTheme(getResources().getConfiguration());}
 void update(){status.setText((dirty?"●  ":"")+name+"   ·   "+edit.length()+" "+tr("caracteres"));}
 void discard(Runnable r){
  if(busy)return;
  if(!dirty){r.run();return;}
  Main.show(Main.dialog(this,dark).setMessage(tr("¿Descartar cambios sin guardar?")).setNegativeButton(tr("Cancelar"),null)
   .setPositiveButton(tr("Descartar"),(d,w)->r.run()),dark);
 }
 public void onCreate(Bundle state){
  dark=Main.currentDark(getResources().getConfiguration());
  setTheme(Main.activityTheme(dark));
  super.onCreate(state);
  language=new Language(this);draft=new AtomicFile(new File(getFilesDir(),"draft.txt"));
  root=Main.layout(this);
  Main.Bar bar=new Main.Bar(root);
  Main.action(bar,tr("Abrir"),()->discard(()->pick(1)));
  Main.action(bar,tr("Guardar"),()->{if(current==null)pick(2);else save(current,name);}).setActivated(true);
  Main.action(bar,tr("Guardar como"),()->pick(2));
  Main.Bar tools=new Main.Bar(root);
  Main.action(tools,tr("Deshacer"),()->edit.onTextContextMenuItem(android.R.id.undo));
  Main.action(tools,tr("Rehacer"),()->edit.onTextContextMenuItem(android.R.id.redo));
  Main.action(tools,tr("Buscar"),()->find());
  Main.action(tools,"JSON",()->validate());
  int edge=Main.dp(this,14),gap=Main.dp(this,6);
  status=new TextView(this);status.setPadding(edge,gap,edge,gap);status.setSingleLine();
  status.setEllipsize(TextUtils.TruncateAt.MIDDLE);
  status.setTextSize(13);root.addView(status);
  edit=new EditText(this);edit.setSaveEnabled(false);edit.setGravity(Gravity.TOP|Gravity.START);
  edit.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
  edit.setTypeface(android.graphics.Typeface.MONOSPACE);edit.setTextSize(15);
  edit.setPadding(edge,gap,edge,edge);
  edit.setLineSpacing(0,1.12f);
  edit.setHint(tr("Pulsa Abrir o escribe aquí"));
  root.addView(edit,new LinearLayout.LayoutParams(-1,0,1));
  Main.Bar keys=new Main.Bar(root);
  String[][] symbols={{"  ",tr("Insertar dos espacios")},{"{",tr("Abrir llave")},{"}",tr("Cerrar llave")},{"[",tr("Abrir corchete")},
    {"]",tr("Cerrar corchete")},{"\"",tr("Comillas")},{":",tr("Dos puntos")},{",",tr("Coma")},{"/",tr("Barra")}};
  for(String[] symbol:symbols){
   String key=symbol[0];
   Button button=Main.action(keys,key.equals("  ")?"⇥":key,()->{
    int a=edit.getSelectionStart(),b=edit.getSelectionEnd();
    if(a>=0&&b>=0)edit.getText().replace(Math.min(a,b),Math.max(a,b),key);
   });
   button.setTextSize(18);button.setContentDescription(symbol[1]);
  }
  paint();
  edit.addTextChangedListener(new TextWatcher(){
   public void beforeTextChanged(CharSequence s,int a,int b,int c){}
   public void onTextChanged(CharSequence s,int a,int b,int c){}
   public void afterTextChanged(Editable e){dirty=true;update();edit.removeCallbacks(backup);edit.postDelayed(backup,1200);}
  });
  update();
  if(draft.getBaseFile().exists())Main.show(Main.dialog(this,dark).setMessage(tr("¿Recuperar el último borrador como copia?"))
   .setCancelable(false).setPositiveButton(tr("Recuperar"),(d,w)->{
    try{edit.setText(new String(draft.readFully(),StandardCharsets.UTF_8));}catch(IOException e){note(tr("No se pudo leer el borrador"));}
   }).setNegativeButton(tr("Descartar"),(d,w)->draft.delete()),dark);
 }
 void pick(int code){
  if(busy)return;
  Intent i=new Intent(code==1?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
  if(code==2)i.setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,name);
  try{startActivityForResult(i,code);}catch(Exception e){note(tr("Selector no disponible"));}
 }
 String title(Uri u){
  try(Cursor c=getContentResolver().query(u,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
   if(c!=null&&c.moveToFirst())return c.getString(0);
  }catch(Exception ignored){}
  return "archivo.json";
 }
 void clean(){dirty=false;edit.removeCallbacks(backup);io.execute(()->draft.delete());update();}
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(result!=RESULT_OK||data==null||data.getData()==null)return;
  Uri u=data.getData();
  if(code==2){save(u,title(u));return;}
  busy=true;edit.setEnabled(false);
  io.execute(()->{
   try(InputStream in=getContentResolver().openInputStream(u)){
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] block=new byte[8192];int n;
    while((n=in.read(block))!=-1){
     if(bytes.size()+n>2097152)throw new IOException();bytes.write(block,0,n);
    }
    String text=StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes.toByteArray())).toString();
    if(text.indexOf(0)>=0)throw new IOException();
    String label=title(u);
    runOnUiThread(()->{current=u;name=label;saved=text;edit.setText(text);edit.setSelection(0);clean();});
   }catch(Exception e){note(tr("Solo archivos de texto UTF-8 de hasta 2 MiB"));}
   finally{runOnUiThread(()->{busy=false;edit.setEnabled(true);});}
  });
 }
 void save(Uri u,String label){
  if(busy)return;
  String text=edit.getText().toString();
  if(text.getBytes(StandardCharsets.UTF_8).length>2097152){note(tr("Límite de 2 MiB"));return;}
  busy=true;
  io.execute(()->{
   try(OutputStream out=getContentResolver().openOutputStream(u,"wt")){out.write(text.getBytes(StandardCharsets.UTF_8));}
   catch(Exception e){runOnUiThread(()->busy=false);note(tr("Error de escritura. Usa Guardar como."));return;}
   runOnUiThread(()->{busy=false;current=u;name=label;saved=text;if(text.contentEquals(edit.getText()))clean();note(tr("Guardado"));});
  });
 }
 void find(){
  AlertDialog.Builder dialog=Main.dialog(this,dark);
  EditText input=new EditText(dialog.getContext());input.setText(query);input.setSingleLine();
  input.setHint(tr("Texto que quieres buscar"));
  input.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Main.active(dark)));
  int space=Main.dp(this,22);
  FrameLayout box=new FrameLayout(dialog.getContext());
  box.setPadding(space,0,space,0);box.addView(input,new FrameLayout.LayoutParams(-1,-2));
  Main.show(dialog.setTitle(tr("Buscar en el archivo")).setView(box).setPositiveButton(tr("Siguiente"),(d,w)->{
   query=input.getText().toString();if(query.isEmpty())return;
   String text=edit.getText().toString();int i=text.indexOf(query,edit.getSelectionEnd());if(i<0)i=text.indexOf(query);
   if(i<0)note(tr("Sin coincidencias"));else{edit.requestFocus();edit.setSelection(i,i+query.length());}
  }).setNegativeButton(tr("Cancelar"),null),dark);
 }
 void validate(){
  JsonCheck j=new JsonCheck(edit.getText().toString(),this::tr);
  try{j.check();note(tr("Sintaxis JSON correcta. Se admiten comentarios."));}
  catch(IllegalArgumentException e){
   int line=1;for(int i=0;i<j.p;i++)if(j.s.charAt(i)=='\n')line++;
   edit.requestFocus();edit.setSelection(j.p);note(tr("Línea")+" "+line+" · "+e.getMessage());
  }
 }
 protected void onPause(){edit.removeCallbacks(backup);if(dirty)backup.run();super.onPause();}
 public void onBackPressed(){discard(()->{clean();finish();});}
}
