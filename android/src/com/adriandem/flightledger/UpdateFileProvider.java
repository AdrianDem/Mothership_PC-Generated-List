package com.adriandem.flightledger;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public final class UpdateFileProvider extends ContentProvider {
    static File apk(Context context) { return new File(context.getCacheDir(),"flight-ledger-verified-update.apk"); }
    private boolean valid(Uri uri) {
        return (getContext().getPackageName()+".updates").equals(uri.getAuthority())
            && "/installer.apk".equals(uri.getEncodedPath()) && uri.getQuery()==null;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return valid(uri) ? "application/vnd.android.package-archive" : null; }

    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        if (!valid(uri)||!"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(apk(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String order) {
        if(!valid(uri)) return null;
        String[] columns=projection!=null?projection:new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(columns,1);
        Object[] values=new Object[columns.length];
        for(int i=0;i<columns.length;i++){
            if(OpenableColumns.DISPLAY_NAME.equals(columns[i])) values[i]="Flight-Ledger-update.apk";
            if(OpenableColumns.SIZE.equals(columns[i])) values[i]=apk(getContext()).length();
        }
        cursor.addRow(values);
        return cursor;
    }

    @Override public Uri insert(Uri uri,ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri,ContentValues values,String selection,String[] args) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri,String selection,String[] args) { throw new UnsupportedOperationException(); }
}
