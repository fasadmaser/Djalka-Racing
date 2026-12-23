package com.djalka.racing;
import android.app.Activity;import android.Manifest;import android.content.pm.PackageManager;import android.os.Bundle;import android.view.View;import android.webkit.*;import android.content.Intent;import android.net.Uri;
public class MainActivity extends Activity {
 WebView web; PermissionRequest pendingMic; static final int MIC_REQUEST=42;
 boolean gameOrigin(Uri u){return u!=null&&"https".equals(u.getScheme())&&"fasadmaser.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
 void finishMic(boolean allowed){PermissionRequest p=pendingMic;pendingMic=null;if(p!=null){if(allowed&&gameOrigin(p.getOrigin())&&web!=null&&gameOrigin(Uri.parse(web.getUrl()==null?"":web.getUrl())))p.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});else p.deny();}}
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){super.onRequestPermissionsResult(code,permissions,results);if(code==MIC_REQUEST)finishMic(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED);}
 @Override protected void onPause(){if(web!=null)web.evaluateJavascript("if(typeof voiceRadio!=='undefined')voiceRadio.release()",null);super.onPause();}
 @Override protected void onDestroy(){finishMic(false);super.onDestroy();}
 void immersive(){getWindow().getDecorView().setSystemUiVisibility(5894|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);}
 @Override public void onCreate(Bundle b){super.onCreate(b);setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);immersive();web=new WebView(this);setContentView(web);WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setCacheMode(WebSettings.LOAD_DEFAULT);web.setWebChromeClient(new WebChromeClient(){@Override public void onPermissionRequest(PermissionRequest r){runOnUiThread(()->{if(!gameOrigin(r.getOrigin())||r.getResources().length!=1||!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r.getResources()[0])){r.deny();return;}if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED){r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});return;}if(pendingMic!=null){r.deny();return;}pendingMic=r;requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},MIC_REQUEST);});}@Override public void onPermissionRequestCanceled(PermissionRequest r){if(pendingMic==r)pendingMic=null;}});web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if("https".equals(u.getScheme())&&"fasadmaser.github.io".equals(u.getHost()))return false;if("https".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){}return true;}});if(b==null||web.restoreState(b)==null)web.loadUrl("https://fasadmaser.github.io/Djalka-Racing/");}
 @Override protected void onPause(){
  if(web!=null)web.onPause();
  super.onPause();
 }
 @Override protected void onResume(){
  super.onResume();
  if(web!=null)web.onResume();
 }
 @Override protected void onDestroy(){
  finishMic(false);
  if(web!=null){
   if(web.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)web.getParent()).removeView(web);
   web.destroy();
   web=null;
  }
  super.onDestroy();
 }
 @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)immersive();}
 @Override protected void onSaveInstanceState(Bundle b){web.saveState(b);super.onSaveInstanceState(b);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}