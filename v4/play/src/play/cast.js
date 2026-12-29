// Chapter one, the words. Ritu and her people are made up for the game. Nothing here is said by, or about, a real client.
export const RITU = {
  hello: 'Zyeta? I am Ritu. Half my people have stopped coming in. I would like to know why.',
  people: 'How many are we? Drag, and they will come.',
  crowd: (n) => (n < 60 ? 'Small enough to know every name.' : n < 260 ? 'On a good day, yes.' : n < 600 ? 'All of them? On a Monday?' : 'I have never seen them in one place.'),
  floor: 'Now the floor. Drag to stretch it.',
  room: (q) => (q < 75 ? 'Somebody is standing on my foot.' : q < 175 ? 'Room to breathe.' : q < 320 ? 'We could hear ourselves think.' : 'We could play cricket in here.'),
  go: 'Do not take my word for it. Go and ask them.', late: 'It is eleven. Come and show me, whenever you like.',
  end: (well, all) => (well === all && all === 5 ? 'I would come in for this. Do not tell them I said so.' : well === all ? 'They look happy. Who did you leave out?' : well >= 3 ? 'Better than ours. Somebody will still write to me about it.' : 'Hm. That is very like the office we have.'),
};
/** need: what decides whether a place suits them. at: where to pull up (x, z), and where they stand */
export const CAST = [
  { id: 'farah', name: 'Farah', kind: 'woman', top: '#5B7FA6', need: 'Needs quiet', at: [-44.5, -1.7, -44.5, -5.3], col: '#7FA8D1', wait: 'Are you the one asking?',
    ride: ['I check contracts. One phone call beside me and I start the page again.', 'I do my real work at home now. After nine at night.'], fast: 'I would like to arrive with my papers in order.', jump: 'My papers!', horn: 'Was that necessary?', bump: 'That is going in my notes.', turn: 'Left a little sooner, next time.', good: 'Listen. Nothing. Lovely.', bad: (o) => `${o} is on the phone. Again.` },
  { id: 'dev', name: 'Dev', kind: 'man', top: '#D9632B', need: 'Loud team', at: [-5, -1.7, -5, -5.4], col: '#F08A4B', wait: 'Hop in? No, I hop in. Right.',
    ride: ['Eleven of us, all on calls, all standing up.', 'When someone closes a deal we ring a bell. A real one.'], fast: 'Yes! Go!', jump: 'Again! Do it again!', horn: 'I like this driver.', bump: 'We hit something! Brilliant.', turn: 'Whoa. Whoa. Good.', good: 'Nobody has complained since Monday.', bad: () => 'She keeps looking at me.' },
  { id: 'arjun', name: 'Arjun', kind: 'man', top: '#3F7D58', need: 'Needs daylight', at: [41.4, -14, 38.2, -14], col: '#F2C94C', wait: 'Mind the roll. It is longer than it looks.',
    ride: ['My drawings are two metres wide. My desk is not.', 'I work on the floor. My knees know it.'], fast: 'Careful. That roll is the only copy.', jump: 'The roll! Hold the roll!', horn: 'He heard you.', bump: 'Is it bent? It is bent.', turn: 'I am mostly holding the roll.', good: 'Daylight, and a table I can lose a pencil on.', bad: () => 'By four I am drawing by phone light.' },
  { id: 'kavita', name: 'Kavita', kind: 'woman', top: '#A23B72', need: 'Has visitors', at: [20.6, 43.2, 22.6, 40.5], col: '#E48BB5', wait: 'You found me. Nobody finds me.',
    ride: ['Visitors ring me from the lift. Every time.', 'Last week one sat through the wrong meeting.'], fast: 'If only my visitors were this quick.', jump: 'Oh! Fine. I am fine.', horn: 'That is one way to announce me.', bump: 'I will say it was like that already.', turn: 'Is this the way? I am asking for a friend.', good: 'They walked straight in.', bad: () => 'Two of them are lost at the back.' },
  { id: 'joseph', name: 'Joseph', kind: 'man', top: '#6B6A8C', need: 'Needs a short walk', at: [-31, 46.6, -31, 49.4], col: '#A9A6D6', wait: 'Take your time. I do.',
    ride: ['Thirty-one years here. Two new knees.', 'Put me near the door and I will be first in, every day.'], fast: 'I have time. The knees have time.', jump: 'I felt that in both of them.', horn: 'We had one just like it in 1994.', bump: 'Never mind. I have had worse.', turn: 'Nicely done.', good: 'Eleven steps. I counted.', bad: () => 'By the time I sit down, it is lunch.' },
  { id: 'nila', name: 'Nila', kind: 'woman', top: '#E0B23C', need: 'Needs company', at: [-57.2, 15, -60.2, 15], col: '#8FD3B6', wait: 'Hello! Is this for me?',
    ride: ['I joined in March. I have met four people.', 'I eat at my desk, so nobody sees I eat alone.'], fast: 'Is it always like this? I love it.', jump: 'I am telling everyone about this!', horn: 'Can I press it?', bump: 'Are we allowed to do that?', turn: 'My first auto ride at work.', good: 'Someone asked if I wanted tea.', bad: () => 'It is very tidy over here. And very empty.' },
  { id: 'meera', name: 'Meera', kind: 'woman', top: '#2E9AA6', need: 'Needs a door', at: [38.4, 33, 38.4, 33], runs: [38.4, 33, 38.4, -20], col: '#79C7D3', wait: 'Wait! Wait for me!',
    ride: ['Forty calls a day. I take them on the fire stairs.', 'I am not asking for much. A door that shuts.'], fast: 'You are on mute. Drive how you like.', jump: 'No, no, that was the line. Go on.', horn: 'Sorry, that was a horn. My horn.', bump: 'I will call you back.', turn: 'I am in a tunnel. Nearly.', good: 'It shuts.', bad: () => 'Everyone walks past and waves.', gone: 'Meera caught her train. She will be back tomorrow.' },
];
/** what two of them say to each other in the back */
export const TOGETHER = {
  'dev farah': [['dev', 'So I told him, buy now!'], ['farah', 'The whole street knows, Dev.']], 'joseph kavita': [['joseph', 'There is one place by the door.'], ['kavita', 'I saw it first.']], 'arjun farah': [['farah', 'Is that thing in my ear?'], ['arjun', 'It is a very important corner.']],
  'dev nila': [['nila', 'What does the bell sound like?'], ['dev', 'DING! Like that. But louder.']], 'joseph nila': [['nila', 'Thirty-one years? I am twenty-four.'], ['joseph', 'Then we should have tea.']], 'dev meera': [['meera', 'I can hear your calls on my calls.'], ['dev', 'Did we close it?']], 'arjun dev': [['dev', 'Two metres! Can I put my lunch on it?'], ['arjun', 'No.']],
  'arjun joseph': [['joseph', 'I had a drawing table once.'], ['arjun', 'What happened to it?'], ['joseph', 'Sales.']], 'farah joseph': [['joseph', 'You are very quiet.'], ['farah', 'Thank you.']], 'farah nila': [['nila', 'Do you ever talk at work?'], ['farah', 'In March, once.'], ['nila', 'I was there!']], 'farah meera': [['meera', 'Sorry, could I just take this?'], ['farah', 'Outside. While we are moving.']],
  'kavita nila': [['kavita', 'You were at my door in March.'], ['nila', 'I was lost.'], ['kavita', 'They all are.']], 'dev kavita': [['kavita', 'My visitors think your team is the television.'], ['dev', 'Which channel?']], 'arjun kavita': [['kavita', 'Is that a plan of our floor?'], ['arjun', 'It is a plan of a table.']], 'arjun meera': [['meera', 'Could that roll be a door?'], ['arjun', 'It could be a very small one.']],
  'joseph meera': [['joseph', 'You run every day?'], ['meera', 'Only when I am late. So, yes.']], 'kavita meera': [['meera', 'I had a visitor on hold. Is she one of yours?'], ['kavita', 'She is always one of mine.']], 'meera nila': [['nila', 'I waved at you on the stairs.'], ['meera', 'I thought you were the client.']], 'arjun nila': [['nila', 'Is it a telescope?'], ['arjun', 'It is a reception.']], 'farah kavita': [['kavita', 'Your visitor waited an hour last week.'], ['farah', 'I know. I heard every minute.']], 'dev joseph': [['dev', 'Uncle, how many deals in thirty-one years?'], ['joseph', 'I work in the stores.']],
};
/** the five places on the plate. street: by the entrance. park: on the side with the light. near: who sits beside whom */
export const BAYS = [{ name: 'By the door', x: -1, z: -1, street: 1, near: [1, 2, 3] }, { name: 'By the door', x: 1, z: -1, street: 1, near: [0, 2, 4] }, { name: 'In the middle', x: 0, z: 0, near: [0, 1, 3, 4] }, { name: 'Daylight side', x: -1, z: 1, park: 1, near: [0, 2, 4] }, { name: 'Daylight side', x: 1, z: 1, park: 1, near: [1, 2, 3] }];
/** who is content, and why not. at: for each of the cast a place 0 to 4, or less if not on the plate. tight: noise carries across the whole floor */
export function feelings(at, tight) {
  const who = (b) => CAST[at.findIndex((q) => q === b)], out = {}; CAST.forEach((c, i) => {
    const b = at[i]; if (!(b >= 0 && b < 5)) return; const B = BAYS[b], near = (tight ? [0, 1, 2, 3, 4].filter((q) => q !== b) : B.near).map(who).filter(Boolean), ids = near.map((q) => q.id); let ok = true, by = '';
    if (c.id === 'farah') { by = ids.includes('dev') ? 'Dev' : ''; ok = !by; } if (c.id === 'dev') ok = !ids.includes('farah'); if (c.id === 'arjun') ok = !!B.park; if (c.id === 'kavita' || c.id === 'joseph') ok = !!B.street; if (c.id === 'nila') ok = near.length >= 2; if (c.id === 'meera') ok = b !== 2; out[c.id] = { ok, say: ok ? c.good : c.bad(by) };
  }); return out;
}
