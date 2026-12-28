package com.adriandem.flightledger;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebMessagePort;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

final class ReleaseUpdates {
    private static final String PATH = "/AdrianDem/Mothership_PC-Generated-List/releases";
    private static final String API = "https://api.github.com/repos" + PATH;
    private static final String WEB = "https://github.com" + PATH;
    private static final String VERSION = "\\d{1,8}\\.\\d{1,8}\\.\\d{1,8}(?:\\.\\d{1,8})?";
    private static final Pattern APK = Pattern.compile("flight-ledger-(" + VERSION + ")-android\\.apk");
    private static final Pattern TAG = Pattern.compile("href=\"" + PATH + "/tag/app-v(" + VERSION + ")\"");
    private static final int CAP = 100 * 1024 * 1024;
    private final Activity activity;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile HttpURLConnection transfer;
    private volatile boolean cancelled;
    private boolean downloading;
    private String verifiedVersion;
    private String verifiedDigest;

    ReleaseUpdates(Activity activity) {
        this.activity = activity;
    }

    private static int[] parts(String version) {
        String[] parts = version.split("\\.");
        int[] values = new int[4];
        for (int i = 0; i < parts.length; i++) values[i] = Integer.parseInt(parts[i]);
        return values;
    }

    private static boolean tagged(String version, String release) {
        if (release.equals("app-v" + version)) return true;
        int offset = version.lastIndexOf('.');
        return parts(version)[3] > 0 && release.equals("app-v" + version.substring(0, offset));
    }

    private static String asset(String version) { return "flight-ledger-" + version + "-android.apk"; }

    void choices(WebMessagePort port, int id) {
        executor.execute(() -> {
            try {
                Map<String,JSONObject> found = new LinkedHashMap<>();
                JSONArray releases;
                try {
                    releases = new JSONArray(text(API + "?per_page=30", 2 * 1024 * 1024));
                } catch (Exception apiFailure) {
                    releases = null;
                }
                if (releases != null) {
                    for (int i = 0; i < releases.length(); i++) {
                        JSONObject release = releases.getJSONObject(i);
                        if (release.optBoolean("draft", true)) continue;
                        JSONArray assets = release.optJSONArray("assets");
                        if (assets == null) continue;
                        for (int j = 0; j < assets.length(); j++) {
                            JSONObject asset = assets.getJSONObject(j);
                            Matcher matcher = APK.matcher(asset.optString("name"));
                            String tag=release.optString("tag_name");
                            if (matcher.matches() && "uploaded".equals(asset.optString("state"))
                                && tagged(matcher.group(1),tag)) {
                                String version=matcher.group(1);
                                boolean beta=release.optBoolean("prerelease",true)||!tag.equals("app-v"+version);
                                if (!beta||!found.containsKey(version)) {
                                    found.put(version,choice(version,tag,beta));
                                }
                            }
                        }
                    }
                } else {
                    Matcher matcher = TAG.matcher(text(WEB, 2 * 1024 * 1024));
                    String latest=latestStableTag();
                    while (matcher.find()) {
                        String version=matcher.group(1),tag="app-v"+version;
                        found.put(version,choice(version,tag,parts(version)[3]!=0&&!tag.equals(latest)));
                    }
                }
                List<String> sorted = new ArrayList<>(found.keySet());
                sorted.sort((a,b) -> {
                    int[] first=parts(a), second=parts(b);
                    for (int i=0;i<4;i++) if (first[i]!=second[i]) return Integer.compare(second[i], first[i]);
                    return 0;
                });
                JSONArray choices=new JSONArray();
                for (String version : sorted) choices.put(found.get(version));
                complete(port,id,choices,null);
            } catch (Exception error) {
                complete(port,id,false,"Could not load releases");
            }
        });
    }

    private static JSONObject choice(String version,String tag,boolean beta) throws org.json.JSONException {
        return new JSONObject().put("version",version).put("tag",tag).put("beta",beta);
    }

    private static String latestStableTag() {
        HttpURLConnection connection=null;
        try {
            connection=(HttpURLConnection)new URL(WEB+"/latest").openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(5000);
            connection.setRequestMethod("HEAD");
            connection.setRequestProperty("User-Agent","Flight Ledger");
            connection.getResponseCode();
            String location=connection.getHeaderField("Location");
            if (location==null) return "";
            String tag=location.substring(location.lastIndexOf('/')+1);
            return tag.matches("app-v"+VERSION)?tag:"";
        } catch (IOException ignored) {
            return "";
        } finally {
            if(connection!=null) connection.disconnect();
        }
    }

    private static HttpURLConnection connect(String address) throws IOException {
        URL url = new URL(address);
        for (int redirects=0; redirects<5; redirects++) {
            if (!"https".equals(url.getProtocol()) || url.getPort()!=-1 ||
                !Arrays.asList("api.github.com","github.com","release-assets.githubusercontent.com","objects.githubusercontent.com").contains(url.getHost())) {
                throw new IOException("Unexpected update host");
            }
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(7000);
            connection.setReadTimeout(12000);
            connection.setRequestProperty("User-Agent","Flight Ledger");
            int status = connection.getResponseCode();
            if (status >= 200 && status < 300) return connection;
            String location=connection.getHeaderField("Location");
            connection.disconnect();
            if (status < 300 || status >= 400 || location == null) throw new IOException("Release request failed");
            url=new URL(url,location);
        }
        throw new IOException("Too many redirects");
    }

    private static String text(String address, int limit) throws IOException {
        HttpURLConnection connection=connect(address);
        try (InputStream input=connection.getInputStream(); ByteArrayOutputStream bytes=new ByteArrayOutputStream()) {
            byte[] buffer=new byte[16384];
            for (int n; (n=input.read(buffer))!=-1;) {
                if (bytes.size()>limit-n) throw new IOException("Response too large");
                bytes.write(buffer,0,n);
            }
            return new String(bytes.toByteArray(),StandardCharsets.UTF_8);
        } finally { connection.disconnect(); }
    }

    private static String digest(String value) {
        return value.matches("sha256:[a-fA-F0-9]{64}") ? value.substring(7).toLowerCase(java.util.Locale.ROOT) : null;
    }

    private String[] locate(String version) throws Exception {
        List<String> tags=new ArrayList<>();
        tags.add("app-v"+version);
        if(parts(version)[3]>0) tags.add("app-v"+version.substring(0,version.lastIndexOf('.')));
        String name=asset(version);
        for (String tag:tags) {
            JSONObject release;
            try { release=new JSONObject(text(API+"/tags/"+tag,2*1024*1024)); }
            catch(Exception unavailable) { release=null; }
            if (release!=null) {
                if (release.optBoolean("draft",true)||!tagged(version,release.optString("tag_name"))) continue;
                JSONArray assets=release.optJSONArray("assets");
                if (assets==null) continue;
                for (int i=0;i<assets.length();i++) {
                    JSONObject row=assets.getJSONObject(i);
                    if (name.equals(row.optString("name")) && "uploaded".equals(row.optString("state"))) {
                        String digest=digest(row.optString("digest"));
                        if(digest!=null) return new String[]{tag,digest};
                    }
                }
            } else {
                String page;
                try {page=text(WEB+"/expanded_assets/"+tag,512*1024);}
                catch(IOException unavailable) {continue;}
                String link=PATH+"/download/"+tag+"/"+name+"\"";
                String marker="aria-label=\"Copy to clipboard digest for "+name+"\"";
                int start=page.indexOf(link), end=page.indexOf("</li>",start);
                if(start==-1||end==-1) continue;
                String row=page.substring(start,end);
                int button=row.indexOf(marker);
                if(button==-1) continue;
                Matcher value=Pattern.compile("value=\"(sha256:[a-fA-F0-9]{64})\"").matcher(row.substring(button));
                if(value.find()) return new String[]{tag,digest(value.group(1))};
            }
        }
        throw new IOException("No published APK checksum");
    }

    private void complete(WebMessagePort port,int id,Object result,String error) {
        activity.runOnUiThread(() -> MainActivity.reply(port,id,result,error));
    }

    void download(WebMessagePort port,int id,String version) {
        if (!version.matches(VERSION)||downloading) {
            MainActivity.reply(port,id,false,"Invalid or duplicate download");
            return;
        }
        downloading=true;
        cancelled=false;
        verifiedVersion=null;
        verifiedDigest=null;
        UpdateFileProvider.apk(activity).delete();
        executor.execute(() -> {
            File temporary=null;
            String expected=null;
            boolean ready=false;
            String failure=null;
            try {
                String[] located=locate(version);
                expected=located[1];
                if (cancelled) throw new IOException("Cancelled");
                temporary=File.createTempFile("update-", ".apk",activity.getCacheDir());
                transfer=connect(WEB+"/download/"+located[0]+"/"+asset(version));
                long total=transfer.getContentLengthLong(), count=0, lastReport=0;
                MessageDigest hash=MessageDigest.getInstance("SHA-256");
                try (InputStream input=transfer.getInputStream();FileOutputStream file=new FileOutputStream(temporary)) {
                    byte[] buffer=new byte[32768];
                    for (int n;(n=input.read(buffer))!=-1;) {
                        count+=n;
                        if(cancelled||count>CAP) throw new IOException("Download interrupted");
                        file.write(buffer,0,n);
                        hash.update(buffer,0,n);
                        if(count-lastReport>=65536) {
                            long received=count;
                            activity.runOnUiThread(()->MainActivity.updateProgress(port,id,received,total));
                            lastReport=count;
                        }
                    }
                }
                if (!located[1].equals(hex(hash.digest()))) throw new IOException("APK checksum mismatch");
                if (cancelled||!temporary.renameTo(UpdateFileProvider.apk(activity))) throw new IOException("Could not stage APK");
                ready=true;
            } catch(Exception error) {
                if(!cancelled) failure="Could not download or verify APK";
            } finally {
                if(transfer!=null) transfer.disconnect();
                transfer=null;
                if(temporary!=null) temporary.delete();
            }
            final boolean complete=ready;
            final String result=failure, checkedDigest=expected;
            activity.runOnUiThread(()->{
                downloading=false;
                if(complete&&!cancelled) {
                    verifiedVersion=version;
                    verifiedDigest=checkedDigest;
                }
                if(cancelled) UpdateFileProvider.apk(activity).delete();
                MainActivity.reply(port,id,verifiedVersion!=null,result);
            });
        });
    }

    private static String hex(byte[] bytes) {
        StringBuilder text=new StringBuilder(bytes.length*2);
        for(byte b:bytes){
            int octet=b&255;
            text.append(Character.forDigit(octet>>4,16)).append(Character.forDigit(octet&15,16));
        }
        return text.toString();
    }

    private static String checksum(File source) throws Exception {
        MessageDigest hash=MessageDigest.getInstance("SHA-256");
        try (InputStream input=new FileInputStream(source)) {
            byte[] bytes=new byte[32768];
            for(int n;(n=input.read(bytes))!=-1;)hash.update(bytes,0,n);
        }
        return hex(hash.digest());
    }

    void cancel() {
        cancelled=true;
        verifiedVersion=null;
        verifiedDigest=null;
        HttpURLConnection connection=transfer;
        if(connection!=null) new Thread(connection::disconnect,"flight-ledger-cancel-update").start();
        UpdateFileProvider.apk(activity).delete();
    }

    boolean install(String version) {
        if (!version.equals(verifiedVersion)||verifiedDigest==null) throw new IllegalStateException("Select the downloaded version");
        if (Build.VERSION.SDK_INT>=26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName())));
            return false;
        }
        try {
            if(!verifiedDigest.equals(checksum(UpdateFileProvider.apk(activity)))) throw new IOException("APK changed");
        } catch(Exception error) { throw new IllegalStateException("Invalid staged APK",error); }
        Uri apk=Uri.parse("content://"+activity.getPackageName()+".updates/installer.apk");
        activity.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(apk,"application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        return true;
    }

    void close() {
        cancelled=true;
        executor.shutdownNow();
    }
}
