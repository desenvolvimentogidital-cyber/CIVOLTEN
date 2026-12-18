package br.com.civolten.teste;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.OutputStream;
import java.util.Collections;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] pendingCsv;
    private static final int PICK=41, SAVE=42;
    private boolean trusted(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) &&
            "appassets.androidplatform.net".equals(uri.getHost()) && uri.getPort()==-1;
    }
    private void toast(String msg) { Toast.makeText(this,msg,Toast.LENGTH_LONG).show(); }
    private void external(Uri uri) {
        if(uri==null)return;
        String scheme=uri.getScheme();
        if(!("https".equals(scheme)||"http".equals(scheme)||"mailto".equals(scheme)||
             "tel".equals(scheme)||"whatsapp".equals(scheme))) { toast("Link não suportado."); return; }
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
        catch(Exception ex) { toast("Não foi possível abrir o link."); }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web=new WebView(this);
        setContentView(web);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setBuiltInZoomControls(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        WebViewAssetLoader assets=new WebViewAssetLoader.Builder()
            .addPathHandler("/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request) {
                Uri u=request.getUrl();
                if(trusted(u)) return assets.shouldInterceptRequest(u);
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request) {
                Uri u=request.getUrl();
                if(!request.isForMainFrame()) return !trusted(u);
                if(trusted(u))return false;
                external(u);return true;
            }
            @Override public void onPageFinished(WebView v,String url) {
                if(!trusted(Uri.parse(url)))return;
                if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                    v.evaluateJavascript("(function(){if(window.__cvNativeReady)return;window.__cvNativeReady=true;window.print=function(){CivoltenNative.postMessage(JSON.stringify({type:'print'}));};var click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download&&this.href.startsWith('blob:')){var name=this.download;fetch(this.href).then(r=>r.blob()).then(b=>{if(b.size>4194304)throw Error('Arquivo muito grande');var fr=new FileReader();fr.onload=()=>CivoltenNative.postMessage(JSON.stringify({type:'csv',name:name,data:String(fr.result).split(',')[1]}));fr.readAsDataURL(b);}).catch(()=>alert('Não foi possível salvar o arquivo.'));return;}return click.call(this);};})()",null);
                }
            }
        });
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web,"CivoltenNative",Collections.singleton(ORIGIN),
                (view,message,sourceOrigin,isMainFrame,reply)->{
                    if(!isMainFrame||!trusted(sourceOrigin))return;
                    try {
                        String raw=message.getData();
                        if(raw==null||raw.length()>6000000)return;
                        JSONObject msg=new JSONObject(raw);
                        if("print".equals(msg.optString("type"))) {
                            PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);
                            if(pm!=null)pm.print("CIVOLTEN",web.createPrintDocumentAdapter("CIVOLTEN"),new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                        } else if("csv".equals(msg.optString("type")) && pendingCsv==null) {
                            String name=msg.optString("name");
                            if(!name.matches("[a-zA-Z0-9_.-]{1,120}\\.csv"))name="civolten.csv";
                            byte[] data=Base64.decode(msg.optString("data"),Base64.DEFAULT);
                            if(data.length>4194304)return;
                            pendingCsv=data;
                            Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                            save.setType("text/csv");save.addCategory(Intent.CATEGORY_OPENABLE);
                            save.putExtra(Intent.EXTRA_TITLE,name);
                            startActivityForResult(save,SAVE);
                        }
                    } catch(Exception ex){pendingCsv=null;toast("Não foi possível concluir a exportação.");}
                });
        }
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> callback,FileChooserParams params) {
                if(fileCallback!=null)fileCallback.onReceiveValue(null);
                fileCallback=callback;
                try { startActivityForResult(params.createIntent(),PICK);return true; }
                catch(Exception ex){fileCallback=null;callback.onReceiveValue(null);return true;}
            }
        });
        web.loadUrl(ORIGIN+"/index.html");
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request==PICK && fileCallback!=null){
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
            fileCallback=null;
        }
        if(request==SAVE){
            byte[] bytes=pendingCsv;pendingCsv=null;
            if(result==RESULT_OK && data!=null && data.getData()!=null && bytes!=null){
                try(OutputStream out=getContentResolver().openOutputStream(data.getData())){
                    if(out==null)throw new Exception("sem arquivo");out.write(bytes);toast("Arquivo salvo.");
                }catch(Exception ex){toast("Não foi possível salvar o arquivo.");}
            }
        }
    }
    @Override public void onBackPressed(){
        new AlertDialog.Builder(this).setMessage("Sair do CIVOLTEN? Alterações não salvas poderão ser perdidas.")
            .setNegativeButton("Continuar",null).setPositiveButton("Sair",(d,w)->finish()).show();
    }
    @Override protected void onDestroy(){
        if(fileCallback!=null){fileCallback.onReceiveValue(null);fileCallback=null;}
        if(web!=null){web.destroy();web=null;}super.onDestroy();
    }
}
