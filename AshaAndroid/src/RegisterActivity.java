package org.asharegister.field;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public final class RegisterActivity extends Activity {
    private static final int SAVE=10, OPEN=11;
    private static final String HOME="https://appassets.androidplatform.net/register.html";
    private WebView view;
    private RegisterStore registerStore;
    private ValueCallback<Uri[]> picker;
    private byte[] export;
    private long stopped;
    private final ExecutorService io=Executors.newSingleThreadExecutor();

    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        view=new WebView(this);
        view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        view.setBackgroundColor(0xfff3f7f6);
        if(android.os.Build.VERSION.SDK_INT>=35){
            view.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(view);
        if(android.os.Build.VERSION.SDK_INT>=33){
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setBlockNetworkLoads(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> result,FileChooserParams params){
                if(picker!=null) picker.onReceiveValue(null);
                picker=result;
                Intent choose=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(choose,OPEN);}
                catch(Exception error){picker=null;result.onReceiveValue(null);message("File picker unavailable");}
                return true;
            }
        });
        registerStore=new RegisterStore(getApplicationContext());
        view.addJavascriptInterface(registerStore,"RegisterDB");
        view.addJavascriptInterface(new Files(),"RegisterFiles");
        // Supply the document directly so the first launch also works in airplane mode.
        try(InputStream in=getAssets().open("register.html")){
            ByteArrayOutputStream html=new ByteArrayOutputStream();
            byte[] chunk=new byte[8192];
            int length;
            while((length=in.read(chunk))!=-1)html.write(chunk,0,length);
            view.loadDataWithBaseURL(HOME,html.toString("UTF-8"),"text/html","UTF-8",HOME);
        }catch(IOException e){message("Could not open the register");finish();}
    }

    private android.speech.SpeechRecognizer listener;
    private void voiceAnswer(String value){
        if(listener!=null){listener.destroy();listener=null;}
        if(!isFinishing()&&!isDestroyed())view.evaluateJavascript("voiceResult("+org.json.JSONObject.quote(value)+")",null);
    }
    private void startTelugu(){
        if(android.os.Build.VERSION.SDK_INT<31||!android.speech.SpeechRecognizer.isOnDeviceRecognitionAvailable(this)){
            voiceAnswer("");return;
        }
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},56);return;
        }
        try{
            listener=android.speech.SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            listener.setRecognitionListener(new android.speech.RecognitionListener(){
                public void onReadyForSpeech(Bundle b){}
                public void onBeginningOfSpeech(){}
                public void onRmsChanged(float f){}
                public void onBufferReceived(byte[] b){}
                public void onEndOfSpeech(){}
                public void onError(int code){voiceAnswer("");}
                public void onResults(Bundle b){
                    java.util.ArrayList<String> matches=b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
                    voiceAnswer(matches==null||matches.isEmpty()?"":matches.get(0));
                }
                public void onPartialResults(Bundle b){}
                public void onEvent(int i,Bundle b){}
            });
            listener.startListening(new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"te-IN")
                .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true));
        }catch(Exception e){voiceAnswer("");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==56){if(results.length>0&&results[0]==0)startTelugu();else voiceAnswer("");}
    }
    public final class Files {
        @JavascriptInterface public void telugu(){runOnUiThread(()->startTelugu());}
        @JavascriptInterface public void portal(String code){
            final String url="RCH".equals(code)?"https://rch.mohfw.gov.in/RCH/":"U-WIN".equals(code)?"https://uwin.mohfw.gov.in/":"ABDM".equals(code)?"https://abdm.gov.in/":null;
            if(url!=null)runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(Exception ex){message("No browser");}});
        }
        @JavascriptInterface public boolean allowed(){return ReviewAlarm.allowed(RegisterActivity.this);}
        @JavascriptInterface public boolean enabled(String id){return ReviewAlarm.enabled(RegisterActivity.this,id);}
        @JavascriptInterface public void remind(String id,String dates,boolean telugu,boolean ask){
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed())return;
                ReviewAlarm.save(RegisterActivity.this,id,dates,telugu);
                if(ask&&!"off".equals(dates)&&android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},55);
            });
        }
        @JavascriptInterface public void save(String name,String payload){
            if(name==null || payload==null || !name.matches("ASHA-(?:family[.]png|case[.]json|card[.]png|calendar[.]ics|dose[.]json|certificate[.](?:jpg|png|pdf))|(SAMPLE-)?ASHA-(?:[a-z]+-)?(?:all|[0-9]{4}-[0-9]{2})\\.xlsx|ASHA-backup-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json"))return;
            try{
                final byte[] bytes=Base64.decode(payload,Base64.NO_WRAP);
                runOnUiThread(()->{
                    if(isFinishing() || isDestroyed() || export!=null)return;
                    export=bytes;
                    String mime=name.endsWith(".png")?"image/png":name.endsWith(".jpg")?"image/jpeg":name.endsWith(".pdf")?"application/pdf":name.endsWith(".ics")?"text/calendar":name.endsWith(".xlsx")?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"application/json";
                    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(mime).putExtra(Intent.EXTRA_TITLE,name);
                    try{startActivityForResult(intent,SAVE);}
                    catch(Exception e){export=null;message("Unable to open file picker");}
                });
            }catch(IllegalArgumentException e){runOnUiThread(()->message("Export failed"));}
        }
    }
    private void message(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    @Override protected void onActivityResult(int req,int res,Intent intent){
        super.onActivityResult(req,res,intent);
        Uri uri=(res==RESULT_OK && intent!=null)?intent.getData():null;
        if(uri!=null && !"content".equals(uri.getScheme()))uri=null;
        final Uri target=uri;
        if(req==OPEN && picker!=null){
            ValueCallback<Uri[]> callback=picker;picker=null;
            callback.onReceiveValue(target==null?null:new Uri[]{target});
        }
        if(req==SAVE){
            final byte[] bytes=export;export=null;
            if(target==null || bytes==null){message("No file saved");return;}
            io.execute(()->{
                try{
                    try(OutputStream out=getContentResolver().openOutputStream(target,"wt")){
                        if(out==null)throw new IOException();
                        out.write(bytes);
                    }
                    runOnUiThread(()->message("File saved / ఫైల్ సేవ్ అయింది"));
                }catch(Exception e){runOnUiThread(()->message("Save failed. Choose another folder."));}
            });
        }
    }
    @Override protected void onStop(){stopped=SystemClock.elapsedRealtime();super.onStop();}
    @Override protected void onResume(){
        super.onResume();
        if(stopped>0 && SystemClock.elapsedRealtime()-stopped>=300000 && view!=null)
            view.evaluateJavascript("if(typeof lock==='function')lock()",null);
        stopped=0;
    }
    @Override public void onBackPressed(){handleBack();}
    private void handleBack(){
        view.evaluateJavascript("typeof goBackInRegister==='function' && goBackInRegister()",r->{if(!"true".equals(r))finish();});
    }
    @Override protected void onDestroy(){
        if(listener!=null)listener.destroy();
        if(picker!=null)picker.onReceiveValue(null);
        export=null;io.shutdown();view.removeJavascriptInterface("RegisterFiles");view.removeJavascriptInterface("RegisterDB");view.destroy();registerStore.close();super.onDestroy();
    }
}



