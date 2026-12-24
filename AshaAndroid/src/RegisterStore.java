package org.asharegister.field;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.database.sqlite.SQLiteStatement;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONObject;

// One offline register per username. The JS side sends only encrypted fields.
public final class RegisterStore extends SQLiteOpenHelper {
    private final Context context;
    public RegisterStore(Context context){this(context,"asha-register.db");}
    private RegisterStore(Context context,String filename){
        super(context,filename,null,1);
        this.context=context;
    }
    private String filename(String id){
        if("asha-person-v1".equals(id))return "asha-register.db";
        if(id==null || !id.matches("user-[0-9a-f]{64}"))throw new IllegalArgumentException();
        return "asha-"+id+".db";
    }
    @JavascriptInterface public synchronized String load(String id){
        try{
            String name=filename(id);
            if(!context.getDatabasePath(name).exists())return "";
            try(RegisterStore db=new RegisterStore(context,name)){return db.readRows();}
        }catch(Exception ex){return "ERROR";}
    }
    @JavascriptInterface public synchronized boolean commit(String id,String expected,String payload){
        try(RegisterStore db=new RegisterStore(context,filename(id))){return db.writeRows(expected,payload);}
        catch(Exception ex){return false;}
    }
    @Override public void onConfigure(SQLiteDatabase db){db.setForeignKeyConstraintsEnabled(true);}
    @Override public void onCreate(SQLiteDatabase db){
        db.execSQL("CREATE TABLE workers(worker_id INTEGER PRIMARY KEY CHECK(worker_id=1), revision TEXT NOT NULL, salt TEXT NOT NULL, encrypted_profile TEXT NOT NULL)");
        db.execSQL("CREATE TABLE patient_visits(worker_id INTEGER NOT NULL REFERENCES workers(worker_id) ON DELETE RESTRICT, position INTEGER NOT NULL CHECK(position>=0), encrypted_visit TEXT NOT NULL, PRIMARY KEY(worker_id,position))");
    }
    @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion){throw new IllegalStateException("Unknown register version");}

    private String readRows(){
        try{
            SQLiteDatabase db=getReadableDatabase();
            JSONObject result=new JSONObject();
            try(Cursor c=db.rawQuery("SELECT revision,salt,encrypted_profile FROM workers WHERE worker_id=1",null)){
                if(!c.moveToFirst())return "";
                result.put("version",2).put("revision",c.getString(0)).put("salt",c.getString(1)).put("profile",c.getString(2));
            }
            JSONArray visits=new JSONArray();
            try(Cursor c=db.rawQuery("SELECT encrypted_visit FROM patient_visits WHERE worker_id=1 ORDER BY position",null)){
                while(c.moveToNext())visits.put(c.getString(0));
            }
            return result.put("visits",visits).toString();
        }catch(Exception ex){return "ERROR";}
    }
    private boolean writeRows(String expected,String payload){
        try{
            JSONObject snapshot=new JSONObject(payload);
            JSONArray visits=snapshot.getJSONArray("visits");
            SQLiteDatabase db=getWritableDatabase();
            db.beginTransaction();
            try{
                try(Cursor c=db.rawQuery("SELECT revision FROM workers WHERE worker_id=1",null)){
                    String current=c.moveToFirst()?c.getString(0):"";
                    if(!current.equals(expected))return false;
                }
                db.execSQL("INSERT OR IGNORE INTO workers(worker_id,revision,salt,encrypted_profile) VALUES(1,?,?,?)",
                      new Object[]{snapshot.getString("revision"),snapshot.getString("salt"),snapshot.getString("profile")});
                db.execSQL("UPDATE workers SET revision=?,salt=?,encrypted_profile=? WHERE worker_id=1",
                      new Object[]{snapshot.getString("revision"),snapshot.getString("salt"),snapshot.getString("profile")});
                db.delete("patient_visits","worker_id=1 AND position>=?",new String[]{String.valueOf(visits.length())});
                try(SQLiteStatement insert=db.compileStatement("INSERT OR REPLACE INTO patient_visits(worker_id,position,encrypted_visit) SELECT 1,?,? WHERE NOT EXISTS (SELECT 1 FROM patient_visits WHERE worker_id=1 AND position=? AND encrypted_visit=?)")){
                    for(int i=0;i<visits.length();i++){
                        insert.bindLong(1,i);insert.bindString(2,visits.getString(i));insert.bindLong(3,i);insert.bindString(4,visits.getString(i));insert.execute();
                    }
                }
                db.setTransactionSuccessful();
            }finally{db.endTransaction();}
            return true;
        }catch(Exception ex){return false;}
    }
}

