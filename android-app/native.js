/* Added only to the Android app. The website does not load this file. */
(function(){
  const cap = window.Capacitor;
  if(!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const {Filesystem, Share, LocalNotifications} = cap.Plugins;

  /* A browser download does nothing inside an app, so share the backup file instead */
  window.exportData = async function(){
    try{
      const json = JSON.stringify({targets:state.targets,foods:state.foods,logs:state.logs,settings:state.settings,weightLog:state.weightLog,waterLog:state.waterLog,profile:state.profile}, null, 2);
      const file = await Filesystem.writeFile({path:`plates-backup-${todayKey()}.json`, data:json, directory:'CACHE', encoding:'utf8'});
      await Share.share({title:'Plates backup', files:[file.uri]});
    }catch(e){
      if(!/cancel/i.test(String(e && e.message))) showToast('Export failed');
    }
  };

  async function testNotification(){
    try{
      const perm = await LocalNotifications.requestPermissions();
      if(perm.display !== 'granted'){ showToast('Allow notifications in phone settings'); return; }
      await LocalNotifications.schedule({notifications:[{
        id:1, title:'Plates', body:'Test reminder: notifications work.',
        schedule:{at:new Date(Date.now()+60000), allowWhileIdle:true}
      }]});
      showToast('Close the app. Reminder in 1 minute.');
    }catch(e){ showToast('Could not set the reminder'); }
  }

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = '<div class="card-title" style="font-size:19px;">Reminder test</div><div class="hint">Sends one notification a minute from now.</div><button class="btn">Send test reminder</button>';
  card.querySelector('button').onclick = testNotification;
  document.getElementById('screen-settings').appendChild(card);
})();
