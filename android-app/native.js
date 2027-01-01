/* Added only to the Android app. The website does not load this file. */
(function(){
  const cap = window.Capacitor;
  if(!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const {Filesystem, Share, LocalNotifications} = cap.Plugins;

  /* A browser download does nothing inside an app, so share the backup file instead */
  window.exportData = async function(){
    try{
      const file = await Filesystem.writeFile({path:`plates-backup-${todayKey()}.json`, data:backupJSON(), directory:'CACHE', encoding:'utf8'});
      await Share.share({title:'Plates backup', files:[file.uri]});
    }catch(e){
      if(!/cancel/i.test(String(e && e.message))) showToast('Export failed');
    }
  };

  /* Keep the phone's daily reminders matching the schedule */
  let last = null, queue = Promise.resolve();
  async function sync(){
    const list = reminderList();
    const now = JSON.stringify(list);
    if(now === last) return;
    await LocalNotifications.cancel({notifications:[1,101,102,103,104,105].map(id=>({id}))});
    if(list.length){
      let perm = await LocalNotifications.checkPermissions();
      if(perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
      if(perm.display !== 'granted'){ showToast('Allow notifications in phone settings'); return; }
      await LocalNotifications.schedule({notifications:list.map(r=>({
        id:r.id, title:r.title, body:r.body,
        schedule:{on:{hour:r.hour, minute:r.minute, second:0}, allowWhileIdle:true}
      }))});
    }
    last = now;
  }
  window.onPlanChange = function(){
    queue = queue.then(sync).catch(()=>showToast('Could not set reminders'));
  };
  window.onPlanChange();
})();
