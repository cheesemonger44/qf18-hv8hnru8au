// Tutorial steps shared by both guns (src/guns/*.js have the rest).
//
// Each step's run is a script in beats. A beat is a caption (await d.say), which waits until you have
// pressed Continue on the one before, then what goes with it: the part labels for what it names
// (d.labels), the lines drawn on the gun (d.show), the camera (d.cam, d.man, d.eye) and the gun itself
// (d.setRange, d.fire …). So the demonstration never runs on ahead of you. See director() in main.js.

// The detachment, man by man: who: [[role, caption], …] in the order to visit them
export const detachmentStep = (who, close) => ({
  title: 'The detachment',
  crew: true,
  body: '<p>Six men served each gun, each with his own number and his own work.</p>',
  run: async (d) => {
    for (const [role, text] of who) {
      await d.say(text);
      d.labels([role]);
      await d.man(role);
    }
    await d.say(close);
    d.labels(['no1', 'no2', 'no3', 'no4', 'no5', 'no6']);
    await d.cam('crew');
  },
});

// Aiming posts: what they are, where they stand and why, and the angle the dial sight reads between them
// and the gun's line of fire. The plan from above (d.plan) shows the same thing as the sight.
// (o: where the posts stand, for a piece that plants them elsewhere than the field guns: near and far in
// yards, the angle left of the line of fire, and a note on it)
export const aimingPostsStep = (o = {}) => ({
  title: 'Aiming posts',
  body: "<p>The gun can't see its target. It is laid for line on two posts, through its dial sight.</p>",
  run: async (d) => {
    const { near = 25, far = 50, ang = 30, note = '', where = 'Not straight in front, where they would be in the gun’s blast and smoke. Anywhere the layer can see them will do, because the head of the dial sight turns right round.' } = o;
    d.plan(true);
    await d.say(`Two <b>aiming posts</b>, red and white, are planted out from the gun: one about ${near} yards off, the other about ${far}, in line with its dial sight.${note ? ' ' + note : ''}`);
    d.labels(['sight']);
    await d.cam('posts');
    await d.say(where);
    await d.say('Through the dial sight, turned onto them: the near post hides the far one. The posts are his fixed mark.');
    d.eye('posts');
    await d.say(`The dial reads the angle the sight’s head is turned through: here about <b>${ang}° left</b> of the line the gun points along. The plan, top right, shows it from above.`);
    await d.say('That angle ties the gun to the posts. Change the reading, lay the posts back on the cross-hair, and the gun has turned by just as much. That is the next step.');
  },
});

// Laying for line by the posts: an order to switch, the dial turned, the posts off the cross-hair, the gun
// traversed until they are back on it
export const layingForLineStep = (deg = 2.5, turner = 'He turns his') => {
  const n = deg === 2.5 ? '2½' : String(deg);
  return {
    title: 'Laying for line',
    body: `<p><b>Line</b> is the direction the gun points. An order to switch: right ${n}°.</p>`,
    run: async (d) => {
      d.plan(true);
      d.eye('posts');
      await d.say(`The order comes: <b>Right ${n}°</b>. The layer turns his dial by ${n}° the other way…`);
      await d.wait(0.6); await d.dial(deg, 1.6);
      await d.say('…and the posts swing off his cross-hair. The gun hasn’t moved yet.');
      await d.say(`${turner} <b>traversing handwheel</b>, swinging the gun to the right. On the ground: the battery’s <b>zero line</b> and the gun’s <b>line of fire</b>.`);
      d.labels(['travWheel']); d.show('line');
      await d.cam('rearhigh'); d.setDefl(deg); await d.laid();
      await d.say(`Through the sight again: the posts are back on the cross-hair. The gun now points ${n}° further right, and the posts never moved.`);
      d.show(); d.labels([]); d.eye('posts');
      await d.say('Every gun in the battery does the same on its own posts, so all four switch together. A bigger switch than the handwheel allows means shifting the trail round with a handspike first.');
      d.show('line'); await d.cam('rearhigh');
      await d.say(`Back onto the first line: the order <b>Left ${n}°</b>, the same the other way.`);
      await d.dial(-deg, 1.2); d.setDefl(0); await d.laid();
    },
  };
};

// After every round: a gun jolted off its place shows as the posts standing apart; it is run back
export const afterRoundStep = () => ({
  title: 'After every round',
  body: '<p>The posts also tell the layer when the gun itself has moved.</p>',
  run: async (d) => {
    d.plan(true, '(the shift of the gun drawn ten times larger)', 10);
    d.eye('posts');
    await d.say('Every round jolts the gun on its platform. Watch the posts as it fires.');
    await d.wait(2.5);
    await d.fire();
    await d.shift(0.32, 0.14, 0.18);
    await d.say('Now they stand apart: the <b>gun has moved</b>, a foot or so. Laid on the posts as they are, the next round would go off its line.');
    await d.say('The detachment runs the gun back into its place, and the posts close up again.');
    await d.shift(0, 0, 1.8);
    await d.say('So after every round the layer checks his posts, and lays back on them.');
  },
});
