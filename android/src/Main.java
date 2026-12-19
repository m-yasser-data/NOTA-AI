package app.notaai.mobile.preview;

import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.view.*;
import android.widget.*;
import android.speech.RecognizerIntent;
import android.speech.tts.*;
import android.Manifest;
import org.json.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;

public final class Main extends Activity {
 static final String ROOT="https://appassets.androidplatform.net", HOME=ROOT+"/index.html";
 WebView web;
 WebMessagePort port;
 PermissionRequest mic;
 ValueCallback<Uri[]> files;
 TextToSpeech speech;
 boolean ready;
 ByteArrayOutputStream output;
 int part;
 final ExecutorService disk=Executors.newSingleThreadExecutor();
 void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 boolean here(){return web!=null&&HOME.equals(web.getUrl());}
 void emit(String kind,String value){
  runOnUiThread(()->{if(port!=null&&here())try{
   port.postMessage(new WebMessage(new JSONObject().put("type",kind).put("text",value).toString()));
  }catch(Exception ignore){}});
 }
 void release(){if(port!=null)port.close();port=null;}
 void external(Uri u){
  if(!("https".equalsIgnoreCase(u.getScheme())||"mailto".equalsIgnoreCase(u.getScheme())))return;
  try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}
  catch(Exception e){toast("مفيش تطبيق مناسب للرابط.");}
 }
 WebResourceResponse asset(Uri u){
  String path=u.getPath();
  if(path==null||!path.matches("/[A-Za-z0-9_.-]+")||path.contains(".."))return denied();
  String mime;
  switch(path.substring(path.lastIndexOf('.')+1)){
   case "js":mime="application/javascript";break;
   case "css":mime="text/css";break;
   case "html":mime="text/html";break;
   case "svg":mime="image/svg+xml";break;
   case "png":mime="image/png";break;
   case "webp":mime="image/webp";break;
   case "woff2":mime="font/woff2";break;
   case "webmanifest":mime="application/manifest+json";break;
   default:return denied();
  }
  try{return new WebResourceResponse(mime,mime.startsWith("text/")||path.endsWith(".js")?"UTF-8":null,getAssets().open(path.substring(1)));}
  catch(IOException e){return denied();}
 }
 WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  FrameLayout root=new FrameLayout(this);
  web=new WebView(this);web.setBackgroundColor(0xff06090a);
  root.addView(web);setContentView(root);
  if(Build.VERSION.SDK_INT>=35)root.setOnApplyWindowInsetsListener((v,w)->{
   android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
   v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
  });
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setGeolocationEnabled(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setSupportMultipleWindows(false);s.setJavaScriptCanOpenWindowsAutomatically(false);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
    if(req.isForMainFrame()&&req.hasGesture())external(req.getUrl());
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
    Uri u=req.getUrl();
    if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getAuthority()))return asset(u);
    return req.isForMainFrame()?denied():null;
   }
   public void onPageFinished(WebView v,String url){
    if(!HOME.equals(url)||!here())return;
    release();
    WebMessagePort[] ports=v.createWebMessageChannel();port=ports[0];
    port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
     public void onMessage(WebMessagePort p,WebMessage msg){
      if(p!=port||!here())return;
      try{handle(new JSONObject(msg.getData()));}catch(Exception e){toast("تعذّر إتمام الطلب على الجهاز.");}
     }
    });
    v.postWebMessage(new WebMessage("nota-mobile",new WebMessagePort[]{ports[1]}),Uri.parse(ROOT));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest r){
    if(!here()||!ROOT.equals(r.getOrigin().toString().replaceFirst("/$",""))||mic!=null||
       !Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){r.deny();return;}
    if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
    else{mic=r;requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},9);}
   }
   public void onPermissionRequestCanceled(PermissionRequest r){if(mic==r)mic=null;}
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(!here()||files!=null)return false;
    files=callback;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE),1);}
    catch(Exception e){files=null;callback.onReceiveValue(null);}
    return true;
   }
  });
  speech=new TextToSpeech(this,status->{ready=status==TextToSpeech.SUCCESS;});
  speech.setOnUtteranceProgressListener(new UtteranceProgressListener(){
   public void onStart(String id){}
   public void onDone(String id){emit("done",id);}
   public void onError(String id){emit("failed",id);}
  });
  web.loadUrl(HOME);
 }
 public void onRequestPermissionsResult(int code,String[] names,int[] results){
  if(code==9&&mic!=null){PermissionRequest r=mic;mic=null;
   if(here()&&results.length>0&&results[0]==0)r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});else r.deny();}
 }
 void handle(JSONObject m)throws Exception{
  String text=m.optString("text","");
  switch(m.getString("type")){
   case "share":
    if(text.length()<90000)startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"مشاركة"));
    break;
   case "link":external(Uri.parse(text));break;
   case "listen":
    try{startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
     .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
     .putExtra(RecognizerIntent.EXTRA_LANGUAGE,text).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1),3);}
    catch(Exception e){emit("heard","");toast("خدمة الإملاء مش متاحة. استخدم ميكروفون الكيبورد.");}break;
   case "stop":speech.stop();break;
   case "speak":{
    String id=m.getString("id");String lang=Locale.forLanguageTag(m.getString("lang")).getLanguage();
    Voice selected=null;
    if(ready&&speech.getVoices()!=null)for(Voice v:speech.getVoices()){
     if(!lang.equals(v.getLocale().getLanguage())||v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
     if(!v.isNetworkConnectionRequired()){selected=v;break;}
     if(m.optBoolean("remote"))selected=v;
    }
    if(selected==null||speech.setVoice(selected)!=TextToSpeech.SUCCESS){emit("failed",id);break;}
    speech.setSpeechRate((float)m.optDouble("rate",1));
    if(speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,id)==TextToSpeech.ERROR)emit("failed",id);
    break;
   }
   case "begin":
    if(output!=null){toast("خلّص الحفظ الأول.");break;}
    output=new ByteArrayOutputStream();part=0;
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
     .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,text.replaceAll("[/\\\\]","_")),2);break;
   case "data":
    if(output!=null&&destination!=null&&part==m.getInt("index")){
     if(text.length()>140000||output.size()>32000000){discard();toast("الملف كبير.");break;}
     output.write(android.util.Base64.decode(text,0));emit("next",""+(++part));
    }break;
   case "end":
    if(output!=null&&destination!=null){
     ByteArrayOutputStream buffer=output;Uri target=destination;discard();
     disk.execute(()->{
      try(OutputStream f=getContentResolver().openOutputStream(target,"wt")){buffer.writeTo(f);}
      catch(Exception e){runOnUiThread(()->toast("الحفظ فشل. جرّب مكان تاني."));return;}
      runOnUiThread(()->toast("اتحفظ الملف"));
     });
    }break;
   case "cancel":discard();break;
  }
 }
 Uri destination;
 void discard(){output=null;destination=null;emit("clear","");}
 protected void onActivityResult(int code,int status,Intent data){
  super.onActivityResult(code,status,data);
  boolean ok=status==RESULT_OK&&data!=null;
  Uri uri=ok?data.getData():null;
  if(code==1&&files!=null){
   ArrayList<Uri> values=new ArrayList<>();
   if(ok&&data.getClipData()!=null){
    ClipData clip=data.getClipData();
    for(int i=0;i<clip.getItemCount();i++)values.add(clip.getItemAt(i).getUri());
   }else if(uri!=null)values.add(uri);
   values.removeIf(x->x==null||!"content".equals(x.getScheme()));
   files.onReceiveValue(values.isEmpty()?null:values.toArray(new Uri[0]));files=null;
  }else if(code==2){
   if(output!=null&&uri!=null&&"content".equals(uri.getScheme())){destination=uri;emit("next","0");}else discard();
  }else if(code==3){
   List<String> heard=ok?data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS):null;
   emit("heard",heard==null||heard.isEmpty()?"":heard.get(0));
  }
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("window.notaBack ? notaBack() : false",v->{if(!"true".equals(v))moveTaskToBack(true);});
 }
 @Override protected void onStop(){super.onStop();speech.stop();}
 @Override protected void onDestroy(){
  release();speech.shutdown();disk.shutdown();web.destroy();web=null;super.onDestroy();
 }
}
