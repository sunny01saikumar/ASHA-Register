package org.asharegister.field;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.net.Uri;
import java.time.*;
import java.util.*;

public final class ReviewAlarm extends BroadcastReceiver {
    static final String CHANNEL="calendar";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("calendar",Context.MODE_PRIVATE);}
    static boolean enabled(Context c,String id){return prefs(c).contains(id);}
    static NotificationManager manager(Context c){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(CHANNEL,"Calendar / క్యాలెండర్",NotificationManager.IMPORTANCE_DEFAULT));
        return m;
    }
    static boolean allowed(Context c){
        NotificationManager m=manager(c);
        return m.areNotificationsEnabled()&&m.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    private static PendingIntent alarm(Context c,String id){
        Intent i=new Intent(c,ReviewAlarm.class).setAction("org.asharegister.field.REVIEW").setData(Uri.parse("asha://calendar/"+id));
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static void save(Context c,String id,String dates,boolean te){
        if(id==null||!id.matches("user-[a-f0-9]{64}")||dates==null)return;
        if("off".equals(dates)){
            prefs(c).edit().remove(id).remove("sent-"+id).apply();
            c.getSystemService(AlarmManager.class).cancel(alarm(c,id));
            manager(c).cancel(id,1);return;
        }
        if(dates.length()>120000||!dates.matches("[0-9,-]*"))return;
        prefs(c).edit().putString(id,(te?"te":"en")+dates).apply();
        schedule(c,id);
    }
    static void schedule(Context c,String id){
        String saved=prefs(c).getString(id,null);
        if(saved==null)return;
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent p=alarm(c,id);
        am.cancel(p);
        if(saved.length()==2)manager(c).cancel(id,1);
        String sent=prefs(c).getString("sent-"+id,"");
        for(String d:saved.substring(2).split(",")){
            if(d.isEmpty()||d.compareTo(sent)<=0)continue;
            try{
                LocalDate date=LocalDate.parse(d);
                long at=date.atTime(9,0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,Math.max(System.currentTimeMillis()+15000,at),p);
                return;
            }catch(DateTimeException ignored){}
        }
    }
    @Override public void onReceive(Context c,Intent i){
        if(i.getData()==null){
            for(String id:prefs(c).getAll().keySet())if(id.startsWith("user-"))schedule(c,id);
            return;
        }
        String id=i.getData().getLastPathSegment();
        String saved=prefs(c).getString(id,null);
        if(saved==null)return;
        String today=LocalDate.now().toString();
        if(!today.equals(prefs(c).getString("sent-"+id,""))&&allowed(c)){
            boolean te=saved.startsWith("te");
            PendingIntent launch=PendingIntent.getActivity(c,0,new Intent(c,RegisterActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
            Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(c.getApplicationInfo().icon)
                .setContentTitle("ASHA Register").setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentText(te?"క్యాలెండర్ కోసం ఆశా రిజిస్టర్ తెరవండి.":"Open ASHA Register to review your calendar.")
                .setContentIntent(launch).setAutoCancel(true).build();
            try{manager(c).notify(id,1,n);}catch(SecurityException ignored){}
        }
        prefs(c).edit().putString("sent-"+id,today).apply();
        schedule(c,id);
    }
}
