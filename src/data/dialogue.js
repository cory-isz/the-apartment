// Every interaction, per stage. Each entry: (c) => [lines].
// Line forms: 'narration' | {s:'Speaker', t:'text'} | {t, doc:true} | {t, c:[{l:'choice', f:()=>lines?}]} | function (side effect)
// c = { ws, stage, scene, obj, once(k), today(k), note(t,x,odd), truth(id,t,x), loopc(id,t,x), after(fn), sfx(n,o) }
APT.DIALOGUE = {
  // ---------------- LIVING ROOM ----------------
  tv(c) {
    const s = c.stage, ws = c.ws;
    const wasOn = ws.tvOn;
    const pre = (wasOn && s >= 2 && s <= 4) ? ['The TV turned itself on while you were gone.'] : [];
    const off = () => { ws.tvOn = false; };
    if (s === 1) {
      if (!ws.routine.tv) return [() => { ws.tvOn = true; c.sfx('staticBurst'); }, 'You turn on the TV.', 'The local news. "...clear and cold tonight, this Monday, November 30th."',
        '"...and in other news, a reminder from the gas company: if you smell something sweet, open a window and call..."', 'You change the channel. Infomercials.', () => { ws.routine.tv = true; off(); }];
      return [() => { ws.tvOn = true; }, 'Nothing on. Just a man selling knives to nobody.', off];
    }
    if (s === 2 && c.once('tvLive2')) return pre.concat([
      () => { ws.tvOn = true; c.sfx('staticBurst'); }, 'Static. Then the static settles into a picture.',
      () => c.scene.tvLive('bed'), 'It\'s a room. A dark room, filmed from high up in a corner.', 'It\'s your bedroom.',
      'A timestamp in the corner: LIVE  03:00:00 AM. The seconds aren\'t moving.',
      () => c.scene.tvBrighten(), 'The bedroom light turns on. In the picture.', 'Nobody touched the switch.',
      () => { c.scene.tvLiveEnd(); ws.lights.bed = true; off(); c.note('The television', 'The TV showed my bedroom. Live. The light came on by itself.'); }]);
    if (s === 3 && c.once('tvLive3')) return pre.concat([
      () => { ws.tvOn = true; c.sfx('staticBurst'); }, () => c.scene.tvLive('behind'),
      'The living room. Filmed from in front of the TV. You can see yourself, watching.', 'There is someone standing behind you on the screen.', 'Close. Close enough to touch your hair.',
      { t: '', c: [{ l: 'Turn around.', f: () => [() => { c.scene.tvLiveEnd(); c.scene.flicker('living', 900); c.sfx('sting'); }, 'Nothing. The couch. The rug. Your own shadow.', 'The TV is showing an infomercial now.', off] },
        { l: 'Don\'t turn around.', f: () => ['You keep watching. It leans down, slowly, until its face is beside yours.', () => { c.scene.tvLiveEnd(); c.sfx('whisper'); }, 'The screen goes black. Something exhales against your neck.', off] }] }]);
    if (s === 4 && c.once('tvLive4')) return pre.concat([
      () => { ws.tvOn = true; }, () => c.scene.tvLive('bed'), () => c.scene.tvBrighten(),
      'Your bedroom again. Someone is asleep in your bed.', 'It\'s you.', 'You\'re breathing very slowly. Every breath a little further apart.',
      'You wait for the next one.', 'You wait.',
      () => { c.scene.tvLiveEnd(); off(); c.truth('tvSleeper', 'The sleeper', 'The TV showed me asleep in my own bed. My breathing kept slowing down.'); }]);
    if (s === 5) return ['A flat screen. Newer than anything you own. It isn\'t plugged in.',
      'A small camera sits on top of it, pointed at the couch. A red light blinks.',
      () => c.truth('cameras', 'Cameras', 'There are cameras in the apartment now. Someone installed them to watch for something. For me?')];
    return pre.concat([() => { ws.tvOn = true; }, s >= 3 ? 'Only static. If you stare, the static seems to have a shape, standing still.' : 'Static. You turn it off.', off]);
  },

  radio(c) {
    const s = c.stage, ws = c.ws;
    if (ws.radioOn) return [() => { ws.radioOn = false; c.scene.syncRadio(); }, 'You switch the radio off. The silence it leaves is very large.'];
    const on = () => { ws.radioOn = true; c.scene.syncRadio(); };
    if (s === 1) return [on, 'Late-night jazz. A host with a voice like warm tea:', { s: 'RADIO', t: '"...it\'s a cold one, folks. November 30th. Stay in, stay warm, keep those windows shut tight..."' }, () => { ws.flags.radio1 = true; }];
    if (s === 2) return [on, { s: 'RADIO', t: '"...it\'s a cold one, folks. November 30th. Stay in, stay warm, keep those windows shut tight..."' },
      'Same host. Same song. The same words, exactly. Even the same cough after "tight."',
      () => c.loopc('radioRepeat', 'The radio', 'The radio broadcast was word-for-word identical to yesterday. November 30th. Again.')];
    if (s === 3) return [on, { s: 'RADIO', t: '"...they\'re walking to the radio now. They\'re reaching out. They\'re listening, folks. Say hello."' }, 'The host is describing you.', { s: 'RADIO', t: '"...they don\'t remember. They never remember."' }];
    if (s === 4) return [on, 'No music. Just breathing, very close to the microphone.', 'It matches yours. When you hold your breath, it holds its breath.'];
    return [on, { s: 'RADIO', t: '"...twenty-eight years ago tonight, a gas leak at the Bellweather Apartments claimed the life of tenant Eli Holloway, thirty-four."' },
      { s: 'RADIO', t: '"Residents of the building say the unit is... well. Let\'s just say people don\'t stay long in 4B."' },
      () => c.truth('radioNews', 'The broadcast', 'The radio said a tenant died in 4B, twenty-eight years ago tonight. Eli Holloway. That is my name.')];
  },

  couch(c) {
    return [['', 'Your couch. It sags where you always sit.', 'Your couch. Still warm, as if someone just got up.', 'The cushions have been slashed open. Inside: newspaper, packed tight. All dated 1998.', '', 'A grey couch you have never seen. There\'s a dent at one end, where someone sits curled up, facing the door.'][c.stage]];
  },
  chairs() { return ['Rows of chairs, all facing the same way. One of them is still warm.']; },
  ctable(c) { return [c.stage === 1 ? 'A mug, a magazine. The magazine is from 1998. You keep meaning to throw it out.' : 'Two mugs now. Both still warm. You only own one.']; },
  shelf(c) { return c.stage === 1 ? ['Books you remember buying. You don\'t remember reading any of them.'] : ['One book has been pulled out and left on top: "Home Safety: Gas Appliances (1996)".', 'A page is dog-eared: "Symptoms include headache, drowsiness, and confusion."']; },
  outline() { return ['A clean rectangle in the dust. Something stood here for a long time.', 'You can\'t remember what.']; },
  plant(c) {
    const moved = c.ws.moved.plant;
    if (c.stage === 5) return ['A plastic plant. Someone else\'s.'];
    return [moved ? 'It wasn\'t here before. You\'re sure it wasn\'t here before.' : 'It needs water. It always needs water. It never dies.'];
  },
  lamp(c) { return [c.ws.moved.lamp ? 'The lamp is on the wrong side of the room. Its cord doesn\'t reach the outlet.' : 'A floor lamp. The bulb is warm even when it\'s off.']; },
  window(c) {
    if (c.stage === 3 && c.ws.today.windowFace) return ['Fourth floor. Someone is standing outside the window, looking in.', () => { c.ws.today.windowFace = false; c.scene.refreshObjects(); c.sfx('sting'); }, 'You blink. Just your reflection. It\'s just your reflection.'];
    return [['', 'The street, four floors down. Cold. Empty.', 'The streetlights are out. All of them.', 'No street. No city. Just the dark, pressed flat against the glass.', 'You can see the building across the street. It\'s this building. In its window, someone is looking at a window.', 'Morning traffic. Cars you don\'t recognize. Everyone is holding a little glowing rectangle.'][c.stage]];
  },
  photo2(c) {
    return [['', 'Graduation day. You look happy. You look like someone else.', 'Graduation day. Someone in the back of the crowd is looking at the camera instead of you.', 'Graduation day. Everyone in the crowd is looking at the camera.', 'Black. If you stare, the black is deeper than the frame.', 'A stranger\'s graduation photo. Mara, the back reads. Class of 2019.'][c.stage]];
  },
  wallcam(c) { return ['A small security camera, pointed into the room. The red light blinks when you move.', () => c.truth('cameras', 'Cameras', 'There are cameras in the apartment now. Someone installed them to watch for something. For me?')]; },

  // ---------------- KITCHEN ----------------
  fridge(c) {
    const s = c.stage, ws = c.ws;
    c.sfx('fridge');
    if (s === 1) return ['Milk, eggs, last night\'s leftovers. Normal.', 'You stand in the cold light longer than you need to.'];
    if (s === 2) {
      if (!ws.hasItem('closetKey')) return ['Milk, eggs... and a key. Ice cold. Sitting on a plate, like something served.',
        () => { ws.addItem('closetKey', 'Small brass key (ice cold)'); c.note('A key', 'There was a key in the fridge. I think it opens the storage closet. I never had a key to the storage closet.'); },
        'It looks like the key to the storage closet. You\'ve never had a key to the storage closet.'];
      return ['The milk is sour. You bought it yesterday.', 'You buy it every yesterday.'];
    }
    if (s === 3) return ['Every shelf holds the same thing: milk cartons, rows and rows of them.', 'Every carton is stamped with the same date. NOV 30.'];
    if (s === 4) return ['The fridge hangs open, breathing cold.', 'Inside there are no shelves. Just dark, going back much further than the wall.', 'Far back, something small and white is moving toward you.', () => c.sfx('sting'), 'You shut it. It won\'t stay shut.'];
    return ['Oat milk. Kombucha. Meal-prep boxes labelled MARA — DO NOT TOUCH.', { t: 'A note taped inside the door: "Moved the chair again. Still finds it. Still makes coffee at 3. I can\'t do this anymore."', doc: true },
      () => c.truth('maraNote', 'Note on the fridge', '"Moved the chair again. Still finds it. Still makes coffee at 3." The note is signed by someone named Mara. Who is Mara?')];
  },
  coffee(c) {
    const s = c.stage, ws = c.ws;
    if (s === 1) {
      if (!ws.routine.coffee) return [() => c.sfx('coffee'), 'You make coffee. The machine gurgles and spits. The smell fills the kitchen.', 'Good. Normal. This is what normal smells like.', () => { ws.routine.coffee = true; }];
      return ['You\'ve had enough coffee. Your hands are already shaking.'];
    }
    if (s === 2) return [() => c.sfx('coffee'), 'You make coffee.', 'There are already two cups poured on the counter. Both are still warm.'];
    if (s === 3) return ['The machine is already running.', 'It\'s 3:00 AM. You didn\'t turn it on. You always turn it on.'];
    if (s === 4) return [() => c.sfx('coffee'), 'It pours something black and slow that isn\'t coffee. It keeps pouring after the pot is full.'];
    return ['A modern machine with little pods. You don\'t know how to use it.', 'You never did. It was never yours.'];
  },
  counter(c) { return [['', 'Crumbs. Mail. A bill from the gas company, unopened.', 'The mail is all addressed to "Current Resident."', 'Scratched into the counter, over and over: 11/30 11/30 11/30', 'The counter is cold and slick, like the inside of a mouth.', 'Clean. Nothing of yours. Not a single thing.'][c.stage]]; },
  ksink(c) { return [c.stage >= 4 ? 'The tap runs. Nothing comes out but the sound of water, very far below.' : c.stage === 3 ? 'The drain is gurgling. It sounds like words.' : 'A dripping tap. You count the drips without meaning to.']; },
  stove(c) {
    const s = c.stage;
    if (s === 4) return ['All four knobs are turned to ON. No flame. Just the long, patient hiss.', 'You turn them off. The hiss continues.', () => c.truth('gasSmell', 'The hiss', 'The gas was on. No flame, just the hiss. My head hurts.')];
    if (s === 5) return ['An electric cooktop. No gas. The building replaced all of them in 1999.'];
    return ['The pilot light flickers blue.', s >= 2 ? 'The smell of gas is stronger than yesterday. Sweet, like rotten flowers.' : 'It smells faintly of gas. It always has. You\'ve stopped noticing.'];
  },
  calendar(c) {
    if (c.stage === 1) return ['November. Today\'s square is circled. 30.', c.ws.loop > 0 ? 'Your hand moves to circle it again before you realise it\'s already circled.' : 'Last day of the month.'];
    if (c.stage === 5) return [{ t: 'A 2026 calendar. Neat handwriting in the squares: "Landlord — AGAIN." "Priest?" "Sleep at Jen\'s." "MOVE OUT."', doc: true }];
    return ['Every single square on the calendar says 30.', 'Every month says November.',
      () => c.loopc('calendar', 'The calendar', 'Every square on the calendar says 30. Every month says November. It has been November 30th for a very long time.')];
  },
  ktable(c) { return [c.stage === 5 ? 'A small table. One chair is tied to the leg with an extension cord.' : 'The kitchen table. Two place mats. You live alone.']; },
  chair(c) {
    const ws = c.ws;
    if (ws.chair === 'wall') return ['The chair is facing the wall.', 'You didn\'t move it. You know you didn\'t move it.', { t: '', c: [
      { l: 'Turn it back.', f: () => [() => { ws.chair = 'table'; ws.today.chairFixed = true; c.scene.refreshObjects(); c.sfx('creak'); }, 'You drag it back to the table. It feels heavier than a chair should.'] },
      { l: 'Leave it.', f: () => ['You leave it facing the wall. Like it\'s being punished. Like it\'s waiting.'] }] }];
    if (ws.chair === 'tied') return ['Someone has tied this chair to the table with an extension cord. Knotted many times.', 'As if to stop it from being moved. Or turned.', () => c.truth('chairTied', 'The tied chair', 'Someone tied the kitchen chair down so it couldn\'t be turned to face the wall. Someone else lives with this too.')];
    return ['A kitchen chair. Yours. It creaks when you sit, so you never sit in it.'];
  },

  // ---------------- BATHROOM ----------------
  mirror(c) {
    const s = c.stage;
    if (s === 1) return ['You look tired. You always look tired.', c.ws.loop > 0 ? 'For a moment you\'re sure you\'ve looked at this exact face, at this exact moment, before.' : 'You should sleep more.'];
    if (s === 2) return ['Your reflection is... a beat behind you.', 'Just a little. Like a bad phone line.', 'Move. Watch it catch up.', () => c.note('The mirror', 'My reflection moves about a second after I do.')];
    if (s === 3) return ['Your reflection isn\'t looking at you.', 'It\'s looking past your shoulder. At the door.'];
    if (s === 4) return [() => { c.ws.seen.mirrorText = true; c.scene.refreshObjects(); }, 'The glass fogs over, though the room is cold.', 'Letters appear in the fog. Written from the other side.', { t: 'AGAIN AGAIN AGAIN AGAIN', doc: true },
      () => c.loopc('mirrorText', 'The mirror', 'Something wrote AGAIN in the fog on the mirror. From the inside.')];
    return ['The mirror is clean. The bathroom is behind you, perfectly reflected.', 'You are not in it.', () => c.truth('noReflection', 'No reflection', 'I have no reflection.')];
  },
  bsink(c) { return [c.stage >= 3 ? 'There\'s a long dark hair in the drain. Your hair is short.' : 'You splash cold water on your face. It doesn\'t help.']; },
  cabinet(c) {
    const s = c.stage;
    if (s === 1) return ['Aspirin. Toothpaste. A prescription bottle:', { t: 'E. HOLLOWAY — for headaches. Take as needed.', doc: true }, 'You\'ve had a headache for as long as you can remember.'];
    if (s === 5) return ['Someone else\'s things. Sleeping pills. Lots of sleeping pills.', { t: 'M. QUINN — for insomnia.', doc: true }];
    return ['The same prescription, over and over. The dates on the labels: 11/30/98. 11/30/98. 11/30/98.'];
  },
  toilet(c) { return [() => c.sfx('flush'), c.stage >= 4 ? 'You flush. The sound goes on far too long, like it\'s draining something very large.' : 'You flush. The pipes groan somewhere deep in the building.']; },
  tub(c) {
    return [['', 'Dry. A ring of old soap scum.', 'There\'s an inch of water in it. You haven\'t had a bath in weeks.', 'Full to the brim with still, black water. You can\'t see the bottom.', 'Full of black water. Something under the surface has your shape.', 'Clean and white. A rubber duck. A child\'s drawing taped to the tiles: a stick-figure woman, and a grey scribble in the corner.'][c.stage]];
  },

  // ---------------- BEDROOM ----------------
  bed(c) {
    const s = c.stage, ws = c.ws;
    if (s === 5) {
      if (!ws.knowsTruth) return ['You can\'t sleep. Not yet.', 'There\'s something you need to know first. The storage closet is open. It\'s never open.'];
      return ['A bed that isn\'t yours. It never was.', { t: '', c: [
        { l: 'Lie down. Let go.', f: () => ['You lie down. The pillow smells like someone else\'s shampoo.', () => c.after(() => c.scene.ending('acceptance'))] },
        { l: 'Not yet.', f: () => ['Not yet.'] }] }];
    }
    if (!ws.canSleep()) {
      if (s === 1) {
        const todo = [];
        if (!ws.routine.coffee) todo.push('make coffee');
        if (!ws.routine.tv) todo.push('watch the news');
        if (!ws.routine.phone) todo.push('check your phone');
        return ['It\'s still early. You haven\'t even done your routine.', 'You still need to ' + todo.join(', ') + '.'];
      }
      return [s === 4 ? 'There\'s someone in your bed. You\'re not ready to look closer.' : 'You aren\'t tired. Not yet. Something in the apartment is waiting to be noticed.'];
    }
    if (s === 4) return ['There\'s someone in your bed. Under the covers. Breathing slowly.', 'The shape of the head on the pillow. The dark hair. You know that shape.', { t: '', c: [
      { l: 'Lie down anyway.', f: () => ['You lie down beside it. It\'s warm. It\'s you. It\'s always been you.', () => c.after(() => c.scene.sleep())] },
      { l: 'Back away.', f: () => ['You back away. The breathing doesn\'t change.'] }] }];
    return [s === 1 ? 'Another normal day. Time for bed.' : s === 2 ? 'You\'re exhausted. Your head is pounding.' : 'The bed looks wrong. Too long. Too narrow. Like it was made for someone lying very still.',
      { t: '', c: [{ l: 'Go to sleep.', f: () => [() => c.after(() => c.scene.sleep())] }, { l: 'Not yet.', f: () => [] }] }];
  },
  phone(c) {
    const s = c.stage, ws = c.ws, sc = c.scene;
    if (sc.phoneRinging) return [() => sc.stopRing(true), 'You answer.', 'Breathing on the line. Slow. Patient.', 'Then a voice. Your voice. Very close, as if their lips are touching the phone:',
      { s: 'YOU', t: '"Don\'t go to sleep."' }, 'The line goes dead.', () => c.note('The call', 'I answered the phone. It was my own voice. It told me not to go to sleep.')];
    if (s === 1) {
      if (!ws.routine.phone) return ['Your flip phone. No new messages.', { t: 'REMINDER: Call landlord about the heater smell!!', doc: true }, 'You\'ll do it tomorrow.', () => { ws.routine.phone = true; }];
      return ['Nothing new. Nobody calls you. You\'re not sure anyone has your number.'];
    }
    if (s === 2) return ['1 missed call. 3:00 AM.', 'Caller ID: your own number.', 'No voicemail. Just a call log entry, from the phone in your hand, to the phone in your hand.',
      () => c.note('Missed call', 'A missed call at 3:00 AM. From my own number.')];
    if (s === 3) return ['1 new voicemail. From your own number.', { s: 'YOU', t: '"If you\'re hearing this... don\'t go to sleep. Please. I\'ve tried everything. Don\'t go to—"' }, 'The message ends.', 'The display reads: SAVED MESSAGE 41 OF 41.',
      () => c.loopc('voicemail', 'Voicemail', 'A voicemail in my own voice: "don\'t go to sleep." It is message 41 of 41. I have left myself 41 messages.')];
    if (s === 4) return ['A call in progress. The timer reads 28:00:00:00 and climbing.', 'You put it to your ear. Somewhere, someone is knocking on a door. Three times. Then three times. Then three times.'];
    if (ws.loopCount >= 3) return ['Your flip phone. Nobody has made these in twenty years.', 'You know your own number by heart. You\'ve dialled it before. Forty-one times.', { t: '', c: [
      { l: 'Call your own number.', f: () => ['You dial. It rings once.', () => c.after(() => c.scene.ending('loop'))] },
      { l: 'Put it down.', f: () => ['You put it down. The screen stays lit for a long time.'] }] }];
    return ['Your flip phone is dead. The battery has corroded into green powder.', 'Nobody has made these in twenty years.'];
  },
  computer(c) {
    const s = c.stage;
    if (s === 1) return ['Your old computer hums to life.', { t: 'FROM: Bellweather Property Mgmt\n"Residents: heating inspection rescheduled to December. Please report any gas odour immediately."', doc: true }];
    if (s === 2) return [{ t: 'FROM: Bellweather Property Mgmt\n"We have received another complaint from the tenant in 4B regarding noises at 3 AM. Footsteps, a coffee machine, a television."', doc: true }, 'You are the tenant in 4B.', 'Aren\'t you?'];
    if (s === 3) return [{ t: 'FROM: you\nSENT: November 30, 1998, 2:58 AM\nSUBJECT: (none)\n\n"wake up"', doc: true }, () => c.note('An email', 'An email from myself, sent November 30, 1998 at 2:58 AM. It says: "wake up".')];
    if (s === 4) return ['The webcam light is on. On the screen: the back of your own head, from very close.', 'A hand comes into frame, reaching toward your neck.', () => { c.sfx('sting'); c.scene.pulse(1.2); }, 'You spin around. There\'s no one. There\'s no webcam on this computer.'];
    return ['A laptop, left open. The search history:', { t: '"bellweather apartments 4B death"\n"carbon monoxide gas leak 1998 holloway"\n"how to make a ghost leave"\n"is it normal to hear someone making coffee at 3am"', doc: true },
      () => c.truth('maraSearch', 'Search history', 'Someone searched "how to make a ghost leave" and "Holloway gas leak 1998" on this laptop.')];
  },
  heater(c) {
    return [['', 'The old gas heater ticks as it warms. It smells sweet. Sickly sweet.', 'It\'s ticking faster. Your headache syncs with it.', 'Cold to the touch, but the room is so warm. So heavy.', 'Hissing. The smell is everywhere. It\'s in your mouth. You\'re so sleepy.', 'No heater. Four bolt holes in the floor and a scorched outline where one used to be.'][c.stage],
      () => { if (c.stage === 5) c.truth('heater', 'The heater', 'The heater is gone. Only a scorched outline. It was the heater. It leaked while I slept.'); }];
  },
  wardrobe(c) { return [['', 'Your clothes. Grey, grey, grey, the one nice shirt.', 'Your clothes. One coat is wet, though it hasn\'t rained.', 'Your clothes, and clothes that aren\'t yours. Smaller. Brighter.', 'Empty. The back panel is a door. It\'s locked from the other side.', 'A stranger\'s clothes. Yellow raincoat. Running shoes. A label sewn in a jacket: M. QUINN.'][c.stage]]; },
  mara(c) {
    return ['A woman sits pressed into the corner, knees to her chest, a phone glowing in her hand.', 'She is staring right at you. Through you.', { s: 'MARA', t: '"...please. Please. I know you\'re there. I can hear you."' },
      { s: 'MARA', t: '"You make coffee every night at three. You walk to the bed and lie down and then you... start again. Every night. For two years."' },
      { s: 'MARA', t: '"I looked you up. I know what happened to you. I\'m so sorry. But this is my home now. Please. Please just go."' },
      () => c.truth('mara', 'Mara', 'There is a woman in my bedroom. Mara. She can hear me. She thinks I am the one haunting her.')];
  },

  // ---------------- HALL ----------------
  frontdoor(c) {
    const s = c.stage;
    const go = () => c.after(() => c.scene.toCorridor());
    if (s === 4) return ['The door is warm. Something on the other side is breathing in time with you.', () => c.sfx('door', { x: c.obj.x + 8, y: c.obj.y + 28 }), 'You open it anyway.', go];
    return [() => c.sfx('door', { x: c.obj.x + 8, y: c.obj.y + 28 }), s === 5 ? 'The door is unlocked. It\'s always been unlocked.' : 'You open the front door.', go];
  },
  coatrack(c) { return [c.stage === 5 ? 'A yellow raincoat. Not yours. Your coat isn\'t here.' : 'Your coat. Your keys should be in the pocket. They never are.']; },
  photo1(c) {
    const p = c.ws.photo1;
    if (c.stage === 4) return ['The photograph is black. If you stare long enough, something inside it turns to look at you.'];
    if (c.stage === 5) return ['A woman, smiling, holding up a set of keys in front of this building.', { t: 'On the back: "Mara — new place!! 2024"', doc: true }, 'Behind her, in a fourth-floor window, there is a pale smudge. A face.', 'Your window.',
      () => c.truth('photoWindow', 'The photograph', 'The photo shows a woman named Mara outside the building in 2024. There is a pale face in the window of 4B behind her.')];
    if (p === 'family') return ['You, your mother, your sister. The lake, summer of \'89.', 'Everyone squinting into the sun.'];
    if (p === 'noface') return ['Your mother. Your sister. And where you should be, a smooth pale blur.', 'Like your face was rubbed out with a thumb.', () => c.note('The photograph', 'My face is gone from the family photograph.')];
    return ['A family you have never seen, standing in your living room. Smiling.', 'Your couch is behind them. Your lamp. Your life, with other people in it.'];
  },
  photoExt() { return ['Another photograph you don\'t remember hanging. Strangers, standing in your rooms, in different decades.']; },
  clock(c) { return [c.stage === 5 ? 'A digital clock. 3:00 AM. The numbers change. Time moves here now.' : c.stage === 1 ? '3:00. The clock stopped. You keep meaning to fix it.' : '3:00. The second hand twitches, trying to move forward. It can\'t.']; },
  switch(c) {
    const room = c.obj.def.room, ws = c.ws;
    if (c.stage === 4 && Math.random() < 0.35) return [() => c.sfx('click', { x: c.obj.x, y: c.obj.y, room }), 'Click. Nothing happens. Then, in another room, a light turns on.', () => { const o = APT.pick(['living', 'kitchen', 'bath', 'hall']); ws.lights[o] = !ws.lights[o]; c.scene.refreshObjects(); }];
    ws.lights[room] = !ws.lights[room];
    c.sfx('click', { x: c.obj.x, y: c.obj.y, room });
    if (ws.lights[room]) c.scene.flicker(room, c.scene.layout.rooms[room].light === 'fluor' ? 500 : 120);
    c.scene.refreshObjects();
    return [];
  },

  // ---------------- HIDDEN ROOM ----------------
  mattress() { return ['A bare mattress on the floor. There is a dent in it the exact shape of a person lying on their back.', 'You know the shape. You\'ve been lying in it every night.']; },
  heaterOld() { return ['An old gas heater, the same model as yours. The pilot light is out. The valve is open.', 'It\'s hissing.']; },
  calendarOld(c) { return ['A calendar. NOVEMBER 1998.', 'The 30th is circled. Every page after it is blank.', () => c.loopc('calendar1998', 'November 1998', 'In the room that shouldn\'t exist: a calendar from November 1998. Nothing written after the 30th. Ever.')]; },
  lastNote(c) { return [{ t: '"Headache again. Neighbour knocking — couldn\'t get up. So tired. Going to lie down for a minute. Will call the landlord about the smell in the morning."', doc: true }, 'It\'s your handwriting.',
    () => c.truth('lastNote', 'A note', 'A note in my handwriting: "Going to lie down for a minute. Will call the landlord about the smell in the morning."')]; },

  // ---------------- CLOSET ----------------
  closetdoor(c) {
    const ws = c.ws;
    if (ws.hasItem('closetKey')) return [() => { ws.closetOpen = true; c.scene.refreshObjects(); c.sfx('door', { x: c.obj.x + 8, y: c.obj.y + 8 }); }, 'The cold key turns easily, like the lock was waiting for it.'];
    return ['The storage closet. Locked.', 'You don\'t remember ever having the key. You don\'t remember ever opening it.'];
  },
  boxes(c) { return [['', 'Moving boxes you never unpacked.', 'Boxes labelled in your handwriting: KITCHEN. BOOKS. ELI.', 'A box labelled ELI — DO NOT THROW OUT. It\'s empty.', 'The boxes are full of dirt. Damp dirt, and the smell of flowers.', 'Taped shut: "PREV. TENANT\'S BELONGINGS — FOR LANDLORD". The tape is very old.'][c.stage]]; },
  cshelf() { return ['Paint cans. Light bulbs. A carbon monoxide detector, still in its package. The receipt is from November 1998.']; },
  journals(c) { return ['A stack of notebooks in your handwriting. Dozens of them.', { t: '"Woke up. Made coffee. Watched the news. Checked my phone. Went to bed."', doc: true }, 'Every notebook. Every page. The same entry.',
    () => c.loopc('journals', 'The notebooks', 'Dozens of notebooks in my handwriting, every page the same: woke up, coffee, news, phone, bed. I have lived this day over and over.')]; },
  truthbox(c) {
    return ['A shoebox. Inside, a yellowed newspaper clipping.',
      { t: 'BELLWEATHER APTS. TENANT DIES IN GAS LEAK — Eli Holloway, 34, was found in bed in unit 4B on the morning of November 30, 1998. A faulty gas heater is believed to be the cause.', doc: true },
      { t: 'A neighbour, Mr. T. Okafor of 4A, told reporters he smelled gas late that night and knocked repeatedly. "Three times, then three more. Nobody answered. I thought they were asleep."', doc: true },
      'Underneath, a letter:',
      { t: '"Dear Ms. Quinn, We are sorry for the continued disturbances in 4B. The unit has been inspected three times. We assure you, there is nothing in the apartment. — Bellweather Property Mgmt, 2026"', doc: true },
      'Nothing in the apartment.',
      () => { c.ws.knowsTruth = true; c.truth('obituary', 'The clipping', 'Eli Holloway died in bed in 4B on November 30, 1998. Gas leak. The neighbour knocked three times. Nobody answered. I am Eli Holloway. I did not wake up.'); }];
  },

  // ---------------- CORRIDOR ----------------
  aptdoor(c) {
    const d = c.obj.def.data, s = c.stage;
    if (d.home || s === 3 || s === 4) {
      const lines = [() => c.sfx('door', { x: c.obj.x + 8, y: c.obj.y + 28 })];
      if (!d.home) lines.push('4B. All of them are 4B now.');
      lines.push(() => c.after(() => c.scene.toApartment(!d.home || s === 4)));
      return lines;
    }
    if (d.label === '4A') {
      if (s === 5) return ['4A. A new name on the door: J. PARK. You knew the Okafors. The Okafors moved out in 1999.'];
      return [() => c.sfx('knock3', { x: c.obj.x + 8, y: c.obj.y + 28 }), s === 1 ? '4A. Mr. Okafor. You knock. A TV murmurs inside, then goes quiet. Nobody comes.' : 'You knock on 4A. From inside, someone knocks back. Three times.'];
    }
    return [APT.pick(['No answer.', 'You knock. Nothing. Under the door, the light goes out.', 'A TV is on in there. It\'s playing the same channel as yours.', 'Someone inside is standing very close to the door. You can hear them not breathing.'])];
  },
  notice(c) {
    const s = c.stage;
    if (s <= 2) return [{ t: 'MANAGEMENT NOTICE — Nov. 1998\nThe building heating system is scheduled for inspection. Tenants, please report any smell of gas immediately.', doc: true }];
    if (s === 3) return ['The same notice. The date has been crossed out and rewritten so many times the paper has worn through.'];
    if (s === 4) return [{ t: '4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B 4B', doc: true }];
    return [{ t: 'NOTICE — 2026\nTenants: please stop calling management about 4B. Maintenance has inspected the unit. There is nothing there.', doc: true },
      () => c.truth('notice', 'The notice', 'A notice from 2026: tenants keep calling about 4B. "There is nothing there."')];
  },
  stairs(c) {
    if (c.stage <= 3) return ['The stairwell door is chained shut. A padlock the size of your fist.', { t: 'CLOSED FOR RENOVATION — DEC 1998', doc: true }, 'It\'s been chained as long as you can remember. You\'ve never wondered how you get in and out.'];
    return ['The chain is gone. The door stands open. Stairs go down into the dark, and somewhere far below, there\'s daylight.', { t: '', c: [
      { l: 'Leave. Don\'t look back.', f: () => ['You step through.', () => c.after(() => c.scene.ending('escape'))] },
      { l: 'Not yet.', f: () => ['Not yet. The apartment is still waiting.'] }] }];
  }
};
