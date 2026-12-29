// GPL-3.0, IMe
package app.ime.bridgemobile;
import android.app.*;
import android.os.*;
import android.net.Uri;
import android.content.*;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.InsetDrawable;
import android.graphics.drawable.RippleDrawable;
import android.webkit.*;
import android.widget.*;
import android.view.*;
import java.io.*;
import java.util.*;

public class Main extends Activity {
 Language language;
 String tr(String key){return language.text(key);}
 WebView web;
 LinearLayout root;
 Bar bar;
 Button shortcuts;
 boolean dark;
 // Only the UI thread uses this hint. A fresh process starts in system mode.
 static Boolean bridgeDark;
 ValueCallback<Uri[]> chooser;
 final Export export=new Export();
 final ScriptDocuments scripts=new ScriptDocuments(this);
 void occupied(){note(tr("Espera a que termine la operación anterior."));}
 static final String HOST="appassets.androidplatform.net";
 void note(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
 static final int PRIMARY=0xffe50914, ACCENT=0xffff4455, PRIMARY_DARK=0xffa00012;
 static int active(boolean dark){return dark?ACCENT:PRIMARY_DARK;}
 static int dp(Context context,int size){return Math.round(size*context.getResources().getDisplayMetrics().density);}
 static boolean night(Configuration c){return (c.uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;}
 static boolean currentDark(Configuration c){return bridgeDark!=null?bridgeDark:night(c);}
 static int background(boolean dark){return dark?0xff121212:0xfffafafa;}
 static int surface(boolean dark){return dark?0xff1f1f1f:0xffe8e8e8;}
 static int label(boolean dark){return dark?0xffcccccc:0xff555555;}
 static int activityTheme(boolean dark){
  return dark?android.R.style.Theme_Material_NoActionBar:android.R.style.Theme_Material_Light_NoActionBar;
 }
 static AlertDialog.Builder dialog(Context context,boolean dark){
  return new AlertDialog.Builder(context,dark?android.R.style.Theme_Material_Dialog_Alert:android.R.style.Theme_Material_Light_Dialog_Alert);
 }
 static void show(AlertDialog.Builder builder,boolean dark){
  AlertDialog d=builder.show();
  for(int which:new int[]{DialogInterface.BUTTON_POSITIVE,DialogInterface.BUTTON_NEGATIVE,DialogInterface.BUTTON_NEUTRAL}){
   Button b=d.getButton(which);
   if(b!=null)b.setTextColor(active(dark));
  }
 }
 static LinearLayout layout(Activity a){
  LinearLayout root=new LinearLayout(a);
  root.setOrientation(LinearLayout.VERTICAL);
  root.setOnApplyWindowInsetsListener((v,i)->{
   v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
   return i.consumeSystemWindowInsets();
  });
  a.setContentView(root); return root;
 }
 // A full-width flat toolbar. With large text or a narrow screen, scroll
 // horizontally instead of shrinking touch targets or truncating labels.
 static final class Bar extends HorizontalScrollView {
  final LinearLayout row;
  Bar(LinearLayout parent){
   super(parent.getContext());
   setFillViewport(true);
   setOverScrollMode(OVER_SCROLL_IF_CONTENT_SCROLLS);
   row=new LinearLayout(getContext());
   row.setGravity(Gravity.CENTER_VERTICAL);
   addView(row,new FrameLayout.LayoutParams(-2,-2));
   parent.addView(this,new LinearLayout.LayoutParams(-1,-2));
  }
  void paint(boolean night){
   setBackgroundColor(surface(night));
   int[][] states={{android.R.attr.state_activated},{android.R.attr.state_selected},{android.R.attr.state_focused},{}};
   ColorStateList colors=new ColorStateList(states,new int[]{0xffffffff,0xffffffff,0xffffffff,label(night)});
   ColorStateList fills=new ColorStateList(states,new int[]{PRIMARY,PRIMARY,PRIMARY_DARK,0});
   for(int i=0;i<row.getChildCount();i++){
    Button b=(Button)row.getChildAt(i);
    GradientDrawable shape=new GradientDrawable();
    shape.setCornerRadius(dp(b.getContext(),4));
    shape.setColor(fills);
    GradientDrawable mask=new GradientDrawable();
    mask.setCornerRadius(dp(getContext(),4));mask.setColor(0xffffffff);
    RippleDrawable ripple=new RippleDrawable(ColorStateList.valueOf(night?0x33ff4455:0x29e50914),shape,mask);
    b.setBackground(new InsetDrawable(ripple,dp(getContext(),2),dp(getContext(),5),dp(getContext(),2),dp(getContext(),5)));
    b.setPadding(dp(getContext(),8),dp(getContext(),5),dp(getContext(),8),dp(getContext(),5));
    b.setTextColor(colors);
   }
  }
 }
 static Button action(Bar bar,String label,Runnable r){
  Context c=bar.getContext();
  Button b=new Button(c,null,android.R.attr.borderlessButtonStyle);
  b.setAllCaps(false);
  b.setText(label);
  b.setTextSize(14);
  b.setTypeface(Typeface.create("sans-serif",Typeface.NORMAL));
  b.setLetterSpacing(0);
  b.setSingleLine();
  b.setStateListAnimator(null);
  b.setElevation(0);
  b.setMinWidth(dp(c,48));b.setMinimumWidth(dp(c,48));
  b.setMinHeight(dp(c,48));b.setMinimumHeight(dp(c,48));
  b.setOnClickListener(v->r.run());
  bar.row.addView(b,new LinearLayout.LayoutParams(-2,-2,1));
  return b;
 }
 static void paint(Activity a,LinearLayout root,boolean night){
  int color=surface(night);
  root.setBackgroundColor(color);
  Window window=a.getWindow();
  if(Build.VERSION.SDK_INT<35){
   window.setStatusBarColor(color);
   window.setNavigationBarColor(color);
  }
  if(Build.VERSION.SDK_INT>=30){
   int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
   window.getInsetsController().setSystemBarsAppearance(night?0:mask,mask);
  }else{
   View decor=window.getDecorView();
   int mask=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
   int flags=decor.getSystemUiVisibility();
   decor.setSystemUiVisibility(night?flags&~mask:flags|mask);
  }
  for(int i=0;i<root.getChildCount();i++){
   View child=root.getChildAt(i);
   if(child instanceof Bar)((Bar)child).paint(night);
   else if(child instanceof WebView)child.setBackgroundColor(background(night));
  }
 }
 public void onConfigurationChanged(Configuration config){
  super.onConfigurationChanged(config);
  if(bridgeDark==null && dark!=night(config)){
   dark=night(config);
   paint(this,root,dark);
  }
 }
 public void onCreate(Bundle state){
  dark=currentDark(getResources().getConfiguration());
  setTheme(activityTheme(dark));
  super.onCreate(state);
  language=new Language(this);
  root=layout(this);
  bar=new Bar(root);
  action(bar,tr("Info"),()->show(dialog(this,dark).setTitle(tr("Superior Bridge · beta 12"))
   .setMessage(tr("Superior Bridge es una adaptación no oficial de bridge. v2.7.54 por IMe y hirxs. Licencia GPL v3.\n\nPulsa Crear para diseñar bloques, objetos, recetas, gólems y eventos. En Plantillas puedes adaptar ejemplos o guardar los tuyos. En Nodos puedes probar una habilidad. Confirma cada panel con Listo y guarda el evento para incluirlo en el add-on.\n\nEn Proyectos puedes importar scripts y guardar copias .brproject. Usa Revisar para comprobar los manifiestos y corregir la ubicación de los scripts. Antes de desinstalar la app, exporta una copia de tus proyectos.\n\nEl editor de texto trabaja por separado con archivos del teléfono."))
   .setPositiveButton(tr("Cerrar"),null).setNeutralButton(tr("Código original"),(d,w)->external(Uri.parse("https://github.com/bridge-core/editor/tree/v2.7.54"))),dark));
  action(bar,tr("Crear"),()->web.evaluateJavascript("window.openWorkshop?.(\"Crear\")",null)).setActivated(true);
  action(bar,tr("Idioma"),()->web.evaluateJavascript("window.BridgeLocale?.open()",null));
  action(bar,tr("Archivo"),()->startActivity(new Intent(this,TextEditor.class)));
  Bar keys=new Bar(root);keys.setVisibility(View.GONE);
  shortcuts=action(bar,tr("Atajos"),()->{
   boolean open=keys.getVisibility()==View.GONE;
   keys.setVisibility(open?View.VISIBLE:View.GONE);
   shortcuts.setSelected(open);
  });
  action(keys,tr("Guardar"),()->shortcut(KeyEvent.KEYCODE_S));
  action(keys,tr("Deshacer"),()->shortcut(KeyEvent.KEYCODE_Z));
  action(keys,tr("Rehacer"),()->shortcut(KeyEvent.KEYCODE_Y));
  action(keys,tr("Buscar"),()->shortcut(KeyEvent.KEYCODE_F));
  action(keys,tr("Esc"),()->shortcut(KeyEvent.KEYCODE_ESCAPE));
  action(bar,tr("Ampliar"),()->{
   keys.setVisibility(View.GONE);
   shortcuts.setSelected(false);
   bar.setVisibility(View.GONE);
   note(tr("Pulsa Atrás para recuperar la barra"));
  });
  web=new WebView(this);
  root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
  paint(this,root,dark);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.addJavascriptInterface(export,"AndroidExport");
  web.setWebViewClient(new WebViewClient(){
   public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){scripts.detach();}
   public void onPageFinished(WebView v,String url){scripts.attach(url);}
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    if(!r.isForMainFrame())return false;
    Uri u=r.getUrl();
    if(r.hasGesture() && "https".equals(u.getScheme()))external(u);
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if(!HOST.equals(u.getHost()))return null;
    String p=u.getPath().substring(1);
    if(p.isEmpty())p="index.html";
    String ext=p.substring(p.lastIndexOf('.')+1);
    String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
    switch(ext){
     case "js":mime="application/javascript";break;
     case "json":mime="application/json";break;
     case "wasm":mime="application/wasm";break;
     case "css":mime="text/css";break;
     case "svg":mime="image/svg+xml";break;
     case "html":mime="text/html";break;
     case "woff2":mime="font/woff2";break;
    }
    try{
     if(p.contains(".."))throw new IOException();
     return new WebResourceResponse(mime==null?"application/octet-stream":mime,null,getAssets().open(p));
    }catch(IOException e){return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);}
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null||scripts.busy()||export.active()){cb.onReceiveValue(null);occupied();return true;}
    chooser=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(java.util.Arrays.asList(params.getAcceptTypes()).contains("image/png")?"image/png":"*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE),1);}
    catch(Exception e){cb.onReceiveValue(null);chooser=null;}
    return true;
   }
  });
  web.loadUrl("https://"+HOST+"/index.html");
  if(state==null)scripts.view(getIntent());
 }
 protected void onNewIntent(Intent intent){super.onNewIntent(intent);scripts.view(intent);}
 void shortcut(int key){
  web.requestFocus();
  long now=SystemClock.uptimeMillis();
  int modifiers=key==KeyEvent.KEYCODE_ESCAPE?0:KeyEvent.META_CTRL_ON|KeyEvent.META_CTRL_LEFT_ON;
  for(int action=0;action<2;action++)web.dispatchKeyEvent(new KeyEvent(now,now,action,key,0,modifiers));
 }
 void external(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){note(tr("No se pudo abrir el enlace"));}}
 public void onBackPressed(){
  if(bar.getVisibility()==View.GONE)bar.setVisibility(View.VISIBLE);
  else web.evaluateJavascript("window.closeWorkshop?.() === true",handled->{if(!"true".equals(handled) && !isFinishing()) moveTaskToBack(true);});
 }
 protected void onDestroy(){scripts.destroy();web.destroy();super.onDestroy();}
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code==ScriptDocuments.PICK){scripts.result(result,data);return;}
  if(code==1 && chooser!=null){
   ArrayList<Uri> files=new ArrayList<>();
   if(result==RESULT_OK && data!=null){
    ClipData c=data.getClipData();
    if(c!=null){for(int j=0;j<c.getItemCount();j++)files.add(c.getItemAt(j).getUri());}
    else files.add(data.getData());
   }
   files.removeIf(u->u==null||!"content".equals(u.getScheme()));
   chooser.onReceiveValue(files.isEmpty()?null:files.toArray(new Uri[0]));chooser=null;
  }
  if(code==2){
   if(result==RESULT_OK && data!=null && data.getData()!=null && export.file!=null){
    new Thread(()->{
     try(InputStream in=new FileInputStream(export.file);OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){
      byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
      out.flush();
     }catch(Exception e){note(tr("Error de guardado. Vuelve a exportar."));return;}
     finally{export.reset();}
     note(tr("Archivo exportado"));
    }).start();
   }else export.reset();
  }
 }
 public class Export {
  File file;OutputStream stream;String name;long remaining;
  synchronized boolean active(){return file!=null;}
  @JavascriptInterface public String preferredLanguage(){return language.preferred;}
  @JavascriptInterface public String systemLanguage(){return language.system;}
  @JavascriptInterface public synchronized boolean saveLanguage(String value){
   if(file!=null||scripts.busy()||!language.save(value))return false;
   runOnUiThread(()->{if(!isFinishing()&&!isDestroyed())recreate();});
   return true;
  }
  @JavascriptInterface public void theme(boolean night){
   runOnUiThread(()->{
    if(isFinishing() || isDestroyed())return;
    bridgeDark=night;
    if(dark!=night){
     dark=night;
     paint(Main.this,root,dark);
    }
   });
  }
  @JavascriptInterface public synchronized boolean begin(String title,long size){
   if(file!=null||scripts.busy()||size<0||size>536870912L)return false;
   try{
    name=new File(title).getName();remaining=size;
    file=File.createTempFile("bridge",".tmp",getCacheDir());stream=new FileOutputStream(file);return true;
   }catch(IOException e){reset();return false;}
  }
  @JavascriptInterface public synchronized boolean write(String s){
   if(stream==null||s.length()>65536)return false;
   try{byte[] bytes=android.util.Base64.decode(s,0);if(bytes.length>remaining)return false;
    stream.write(bytes);remaining-=bytes.length;return true;
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public synchronized void finish(){
   if(stream==null)return;
   try{stream.close();stream=null;if(remaining!=0)throw new IOException();
    runOnUiThread(()->{
     try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,name),2);}
     catch(Exception e){reset();note(tr("No se pudo abrir el selector"));}
    });
   }catch(IOException e){reset();note(tr("Exportación incompleta"));}
  }
  @JavascriptInterface public synchronized void cancel(){if(stream!=null)reset();}
  synchronized void reset(){if(stream!=null)try{stream.close();}catch(IOException ignored){}stream=null;if(file!=null)file.delete();file=null;}
 }
}
