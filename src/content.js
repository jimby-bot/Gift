// ============================================
//  EDIT ALL YOUR TEXT IN THIS FILE ONLY
// ============================================
export default {
  herName: 'My Love',        // CHANGE: her name or nickname
  yourName: 'Jimboy',        // CHANGE: your name

  // First screen
  introTitle: 'I made something just for you',
  introHint: 'Tap the box to open it',

  // Photos: put 1.jpg to 10.jpg in public/photos/
  // CHANGE the captions. Keep one line per photo: delete lines you don't need
  photos: [
    { src: '/photos/1.jpg', caption: 'The smile I never get tired of' },
    { src: '/photos/2.jpg', caption: 'One of my favorite days with you' },
    { src: '/photos/3.jpg', caption: 'Us, just being us' },
    { src: '/photos/4.jpg', caption: 'I love this moment' },
    { src: '/photos/5.jpg', caption: 'You, being beautiful' },
    { src: '/photos/6.jpg', caption: 'Our little adventure' },
    { src: '/photos/7.jpg', caption: 'A memory I will keep' },
    { src: '/photos/8.jpg', caption: 'My favorite person' },
    { src: '/photos/9.jpg', caption: 'Still my favorite view' },
    { src: '/photos/10.jpg', caption: 'More of these with you' },
  ],

  // CHANGE: your real dates and moments
  timeline: [
    { date: 'The beginning', text: 'You came into my life, and it got brighter.' },
    { date: 'Along the way', text: 'You stayed with me, even on the hard days.' },
    { date: 'Today', text: 'I am still choosing you, one step at a time.' },
  ],

  // Cards she taps to flip. CHANGE the reasons
  reasons: [
    'You listen to me, even when I talk too much.',
    'You believe in me when I doubt myself.',
    'Your laugh can fix my whole day.',
    'You are patient with me.',
    'With you, I feel at home.',
  ],

  // CHANGE: your letter. Each line in quotes is one paragraph
  letter: [
    'I am not always good at saying what I feel, so I built this for you.',
    'Thank you for staying. Thank you for understanding me when I am tired, busy or quiet. Thank you for the little things you do that you think I do not notice. I notice them all.',
    'You make me want to be better, not because you ask me to, but because you deserve the best of me.',
    'I am sorry for all the times we fought, and most of all for the hurtful words I said to you. You never deserved them. Being upset was never a good reason to hurt the person I love most.',
    'I am so thankful for you. You are such a kind girlfriend, so hardworking, so loving, and so patient with me, even on the days when I make it hard. I do not take that for granted.',
    'I cannot take back what I said, but I can be more careful with your heart. I want my words to make you feel safe and loved, and I want to show you that through what I do.',
    'I hope you will never stop loving me the way you do. I will do my best to love you just as gently in return.',
    'I love you so much, more than I can fit inside this box. I am so grateful that it is you.',
  ],
  signOff: 'Always yours,',

  // Real-life surprise at the end. CHANGE or set to '' to hide
  lastSurprise: 'Now look up from your screen. I have one more thing for you.',

  // Challenge before the box opens (catch the box, find the key, enter the date, fake-out)
  // Set on: false to skip it. CHANGE the date and any wording you like
  challenge: {
    on: true,
    date: { month: 9, day: 16, year: 25 }, // CHANGE: your special date (year = last 2 digits)
    dodges: 4, // how many times the box runs away before it gets tired

    runTitle: 'A little gift is hiding from you.',
    runHint: 'Catch the box before it runs away, love!',
    dodgeLines: ['Ha! Too slow, love.', 'The box is shy. Try again!', 'Whoops, it ran away!', 'So close! It is fast.'],
    dodgeHint: 'Try again, love.',
    tiredTitle: 'The box is out of breath.',
    tiredHint: 'Quick, catch it now, love!',
    caughtTitle: 'Gotcha! Caught you, box.',
    caughtHint: 'Now it is locked up tight. Find the tiny key.',

    keyTitle: 'Oops, love... this box is locked.',
    keyHint: 'One of these hearts is hiding a golden key.',
    heartLines: ['Aww, just a heart. But I love it.', 'Not the key. Keep going, love.', 'That heart is yours, by the way.', 'Cute, but still no key.', 'So many hearts, and every one is yours.', 'Warmer... or maybe not. Try another.'],
    keyExtraHint: 'Psst... watch the heart that is wiggling.',
    dropTitle: 'A key fell down!',
    dropHint: 'Tap the key to pick it up, love.',
    foundTitle: 'You found it, love!',
    foundHint: 'Click. The padlock pops right off.',

    codeTitle: 'One more lock, love.',
    codeHint: 'Enter the day that changed everything: month, day, year.',
    wrongLines: ['Hmm... do you not remember our day? I am hurt. (Just kidding.)', 'Aww, so close. Or maybe not. Try again, love.', 'The lock is giggling at you. One more try.'],
    dateHint: 'Psst... it is in September.', // CHANGE with your date
    unlockButton: 'Open the lock',
    hintButton: 'Give me a hint',

    fakeOpening: 'Click... it is opening!',
    fakeEmpty: '...nothing here.',
    fakeEmptyHint: 'Wait. Did I forget your gift?',
    fakeBack: 'Just kidding, love!',
    fakeBackHint: 'Tap the box once more. This time, for real.',
  },

  // Optional music: put song.mp3 in public/
  song: '/song.mp3',
}
